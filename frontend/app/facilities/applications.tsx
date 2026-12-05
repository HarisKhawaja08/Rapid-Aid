"use client";

import { useState } from "react";
import { useApiData } from "../use-api-data";
import IncidentMap, { type MapArea } from "../incident-map";
import { facilityTypes, type Facility } from "./types";

export default function FacilityApplications() {
  const [revision, setRevision] = useState(0);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number>();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const result = useApiData<{items: Facility[]; more: boolean}>(`/api/office/facilities?offset=${offset}`, revision);
  const area = useApiData<MapArea>("/api/map/area");
  async function review(id: number, status: "approved" | "declined") {
    setWorking(true); setMessage("");
    try {
      const response = await fetch(`/api/office/facilities/${id}`, {
        method: "PATCH", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error("Couldn’t update this application. Refresh and try again.");
      setRevision(n => n + 1);
      setMessage(`Application ${status}.`);
    } catch (err) { setMessage(err instanceof Error ? err.message : "Review failed."); }
    finally { setWorking(false); }
  }
  return <section><header className="office-heading"><div><h1>Facility registrations</h1>
    <p>Review each station’s service and entrance before approving alert access.</p></div>
    <button className="button secondary" onClick={() => setRevision(n => n + 1)}>Refresh</button></header>
    {message && <p role="status">{message}</p>}
    {result?.error && <p role="alert" className="form-error">{result.error}</p>}
    {!result && <p role="status">Loading facilities…</p>}
    {result?.data?.items.length === 0 && <p className="panel">No facility registrations yet.</p>}
    {result?.data?.items.map(f => <article key={f.id} className="panel facility-card"><p className="simulation-label">{facilityTypes[f.kind]} · {f.status}</p>
      <h2>{f.name}</h2><p>{f.email} · {f.phone}</p>
      {f.registration_details && <dl className="station-details">
        <div><dt>Duty contact</dt><dd>{f.registration_details.contact_name}</dd></div>
        <div><dt>Address</dt><dd>{f.registration_details.address}</dd></div>
        <div><dt>Staff per shift · {f.registration_details.staff_count}</dt><dd>{f.registration_details.staff_roles}</dd></div>
        <div><dt>Vehicles and equipment</dt><dd>{f.registration_details.equipment}</dd></div>
      </dl>}
      <button className="text-button" onClick={() => setSelected(selected === f.id ? undefined : f.id)} aria-expanded={selected === f.id}>Station entrance</button>
      {selected === f.id && <><p>{f.latitude.toFixed(5)}, {f.longitude.toFixed(5)}</p>{area?.data && <IncidentMap area={area.data} point={f} facilityPoint />}</>}
      {f.status === "pending" && <div className="facility-controls">
        <button className="button primary" disabled={working} onClick={() => review(f.id, "approved")}>Approve</button>
        <button className="button secondary" disabled={working} onClick={() => review(f.id, "declined")}>Decline</button></div>}
    </article>)}
    {(offset > 0 || result?.data?.more) && <div className="facility-controls">
      <button className="button secondary" disabled={!offset} onClick={() => setOffset(offset - 20)}>Previous</button>
      <button className="button secondary" disabled={!result?.data?.more} onClick={() => setOffset(offset + 20)}>Next</button></div>}
  </section>;
}
