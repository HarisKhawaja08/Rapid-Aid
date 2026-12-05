from tempfile import TemporaryDirectory
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import accounts, facilities, reports
from app.database import Base
from app.main import app
from app.models import User


class FacilityTests(TestCase):
    def setUp(self):
        directory = self.enterContext(TemporaryDirectory())
        engine = create_engine("sqlite:///" + str(Path(directory) / "test.sqlite3"))
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        sessions = sessionmaker(engine)
        for module in (accounts, facilities, reports):
            self.enterContext(patch.object(module, "SessionLocal", sessions))
        self.password = "fictional-simulation-password"
        with sessions.begin() as session:
            for role in ("admin", "public"):
                session.add(User(role=role, name=role, email=role + "@example.test",
                                 password_hash=accounts.password_hasher.hash(self.password)))
        self.client = self.enterContext(TestClient(app))

    def login(self, role, email):
        response = self.client.post("/auth/login", json={"portal": role, "email": email, "password": self.password})
        self.assertEqual(response.status_code, 200, response.text)

    def test_registration_approval_cross_city_alert_and_acknowledgement(self):
        application = {"kind": "ambulance", "email": "station@example.test", "name": "Example facility",
                       "password": self.password, "phone": "0515550100", "latitude": 33.5975, "longitude": 73.0529}
        details = {"contact_name": "Demo Medic", "address": "Example response station", "staff_count": 4,
                   "staff_roles": "Two drivers and two medics", "equipment": "Two ambulances"}
        self.assertEqual(self.client.post("/facilities/register", json=application).status_code, 422)
        application["registration_details"] = details
        self.assertEqual(self.client.post("/facilities/register", json=application).status_code, 201)
        self.assertEqual(self.client.post("/facilities/register", json=application).status_code, 409)
        self.login("facility", application["email"])
        inbox = self.client.get("/facilities/inbox").json()
        self.assertEqual((inbox["facility"]["status"], inbox["alerts"]), ("pending", []))
        self.assertEqual(inbox["facility"]["registration_details"], details)
        events = "/facilities/notifications"
        self.assertEqual(self.client.get(events).status_code, 403)
        cursor = "/facilities/latest-alert"
        self.assertEqual(self.client.get(cursor).status_code, 403)
        facility_id = inbox["facility"]["id"]
        review = f"/office/facilities/{facility_id}"
        self.assertEqual(self.client.patch(review, json={"status":"approved"}).status_code, 401)
        self.login("admin", "admin@example.test")
        self.assertEqual(self.client.patch(review, json={"status":"approved"}).status_code, 200)
        self.login("public", "public@example.test")
        incident = {"severity":"high", "category":"medical", "description":"Simulated cross-city incident",
                    "affected_people":1, "immediate_danger":False, "latitude":33.7120, "longitude":73.0415}
        report = self.client.post("/emergencies", json=incident)
        self.assertEqual(report.status_code, 201, report.text)
        report_id = report.json()["id"]
        inbox = self.client.get("/facilities/inbox").json()
        self.assertEqual(self.client.get(cursor).json(), {"facility_id": facility_id, "latest_id": report_id})
        self.assertEqual(self.client.get(events).json()["report_ids"], [report_id])
        self.assertEqual(self.client.get(events, params={"account":facility_id, "after":report_id}).json()["report_ids"], [])
        alert, = inbox["alerts"]
        self.assertEqual(alert["id"], report_id)
        self.assertGreater(len(alert["route"]), 2)
        self.assertGreater(alert["distance_m"], 10000)
        ack = f"/facilities/alerts/{report_id}/acknowledge"
        for _ in range(2):
            self.assertEqual(self.client.post(ack).status_code, 200)
        self.assertEqual(self.client.get(f"/emergencies/{report_id}").json()["status"], "under_review")

        self.assertEqual(self.client.get(events).json()["report_ids"], [])
        second = application | {"email":"other@example.test", "kind":"police"}
        self.assertEqual(self.client.post("/facilities/register", json=second).status_code, 201)
        self.login("facility", second["email"])
        second_id = self.client.get("/facilities/inbox").json()["facility"]["id"]
        self.login("admin", "admin@example.test")
        self.client.patch(f"/office/facilities/{second_id}", json={"status":"approved"}).raise_for_status()
        self.assertEqual(self.client.get("/facilities/inbox").json()["alerts"], [])
        self.assertEqual(self.client.get(cursor).json(), {"facility_id": second_id, "latest_id": 0})
        self.assertEqual(self.client.post(ack).status_code, 404)
        self.client.post("/auth/logout?portal=facility").raise_for_status()
        self.assertEqual(self.client.get("/facilities/inbox").status_code, 401)
        self.assertEqual(self.client.get(cursor).status_code, 401)
        self.assertEqual(self.client.get(events).status_code, 401)
        self.assertEqual(self.client.get("/auth/me").json()["role"], "admin")
