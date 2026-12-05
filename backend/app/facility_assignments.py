from sqlalchemy import select

from .ai.facility_routes import nearest_node, road_route
from .capabilities import REQUIREMENTS
from .models import Facility, FacilityAlert, User


def assign_facilities(session, report):
    candidates = session.scalars(select(Facility).join(User).where(
        Facility.status == "approved", User.active.is_(True),
        Facility.kind.in_(REQUIREMENTS[report.category]),
    ).order_by(Facility.user_id)).all()
    if not candidates:
        return []
    destination = nearest_node(report.latitude, report.longitude)
    if destination is None:
        return []

    best = {}
    for facility in candidates:
        origin = nearest_node(facility.latitude, facility.longitude)
        if origin is None:
            continue
        route = road_route(origin, destination)
        if route and (facility.kind not in best or route[0] < best[facility.kind].distance_m):
            best[facility.kind] = FacilityAlert(
                facility_id=facility.user_id, report_id=report.id, distance_m=route[0], route=route[1],
            )
    session.add_all(best.values())
    return [alert.facility_id for alert in best.values()]
