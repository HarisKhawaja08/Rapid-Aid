"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

const tabs = [
  { id: "home", label: "Home", icon: "⌂" },
  { id: "profile", label: "Profile", icon: "♙" },
  { id: "contacts", label: "Contacts", icon: "☎" },
  { id: "settings", label: "Settings", icon: "⚙" },
] as const;

const emergencyTypes = [
  { category: "security", label: "Crime scene", icon: "🚨" },
  { category: "medical", label: "Medical emergency", icon: "🚑" },
  { category: "fire", label: "Fire fighting", icon: "🔥" },
  { category: "flood", label: "Flood", icon: "🌊" },
  { category: "wild_animal", label: "Wild animal attack", icon: "🐾" },
  { category: "accident", label: "Road accident", icon: "⚠️" },
] as const;

const contacts = [
  { name: "Police emergency", purpose: "Crime and immediate threats", number: "15", icon: "🚨" },
  { name: "Rescue 1122", purpose: "Medical emergencies, fires and rescue", number: "1122", icon: "🚑" },
  { name: "Fire brigade", purpose: "Fire response", number: "16", icon: "🔥" },
  { name: "Edhi Ambulance", purpose: "Emergency ambulance service", number: "115", icon: "✚" },
];

type Tab = typeof tabs[number]["id"];
type EmergencyType = typeof emergencyTypes[number];
type LocationResult =
  | { status: "idle" | "checking" | "blocked" | "unavailable" | "unsupported" }
  | { status: "ready"; coordinates?: GeolocationCoordinates };

const locationMessages: Record<LocationResult["status"], string> = {
  idle: "Allow location to help locate an emergency when you report it.",
  checking: "Getting your location…",
  blocked: "Turn on location services and allow Rapid AID to use your location in your browser’s site settings. Then try again.",
  unavailable: "Your location couldn’t be found. Turn on location services in your device settings, then try again.",
  unsupported: "Location is unavailable on this page. On your phone, open Rapid AID using its secure HTTPS link.",
  ready: "Location access is on.",
};

function useCurrentLocation(promptOnMount?: boolean) {
  const [location, setLocation] = useState<LocationResult>({ status: "idle" });
  const request = useRef(0);

  function locate() {
    const attempt = ++request.current;
    if (!window.isSecureContext || !navigator.geolocation) {
      setLocation({ status: "unsupported" });
      return;
    }
    setLocation({ status: "checking" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (attempt === request.current) setLocation({ status: "ready", coordinates: coords });
      },
      (error) => {
        if (attempt === request.current) setLocation({ status: error.code === 1 ? "blocked" : "unavailable" });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  function reset() {
    request.current++;
    setLocation({ status: "idle" });
  }

  useEffect(() => {
    const attempt = request.current;
    if (promptOnMount) {
      queueMicrotask(() => {
        if (attempt === request.current) locate();
      });
    } else if (promptOnMount === false && window.isSecureContext && navigator.permissions) {
      void navigator.permissions.query({ name: "geolocation" }).then(({ state }) => {
        if (attempt !== request.current) return;
        if (state === "granted") setLocation({ status: "ready" });
        if (state === "denied") setLocation({ status: "blocked" });
      }).catch(() => {});
    }
    return () => { request.current++; };
  }, [promptOnMount]);

  return { location, locate, reset };
}

export default function UserDashboard({ account, promptLocation, busy, message, onSignOut }: {
  account: { name: string; email: string };
  promptLocation: boolean;
  busy: boolean;
  message: string;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<Tab>("home");
  const [emergency, setEmergency] = useState<EmergencyType | null>(null);
  const [reportId, setReportId] = useState<number | null>(null);
  const [reportError, setReportError] = useState("");
  const [sending, setSending] = useState(false);
  const settingsLocation = useCurrentLocation(promptLocation);
  const reportLocation = useCurrentLocation();
  const dialog = useRef<HTMLDialogElement>(null);

  function closeReport() {
    reportLocation.reset();
    setEmergency(null);
    setReportId(null);
    setReportError("");
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!emergency || reportLocation.location.status !== "ready" || !reportLocation.location.coordinates) return;
    const { latitude, longitude } = reportLocation.location.coordinates;
    const form = new FormData(event.currentTarget);
    setSending(true);
    setReportError("");
    try {
      const response = await fetch("/api/emergencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: emergency.category,
          severity: form.get("severity"),
          description: form.get("description"),
          affected_people: Number(form.get("affected_people")),
          immediate_danger: form.has("immediate_danger"),
          latitude,
          longitude,
        }),
      });
      if (!response.ok) throw new Error("Report submission failed");
      const receipt: { id: number } = await response.json();
      setReportId(receipt.id);
    } catch {
      setReportError("We couldn’t submit your report. Check the details and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <main className="frame user-dashboard">
        {tab === "home" && (
          <section className="dashboard-home">
            <div className="dashboard-greeting">
              <p className="simulation-label">Emergency response simulation</p>
              <h1>Is everything okay, {account.name}?</h1>
            </div>
            <button type="button" className="report-button" onClick={() => dialog.current?.showModal()}>
              <span className="report-icon" aria-hidden="true">!</span>
              Report an emergency
            </button>
          </section>
        )}

        {tab === "profile" && <Profile account={account} />}

        {tab === "contacts" && (
          <section aria-labelledby="contacts-heading">
            <h1 id="contacts-heading">Emergency contacts</h1>
            <p className="dashboard-caption">Punjab, Pakistan. Tap a number to open your phone dialer.</p>
            <ul className="contact-list">
              {contacts.map((contact) => (
                <li key={contact.number}>
                  <a href={`tel:${contact.number}`} aria-label={`Call ${contact.name} at ${contact.number}`}>
                    <span className="contact-icon" aria-hidden="true">{contact.icon}</span>
                    <span className="contact-copy"><strong>{contact.name}</strong><small>{contact.purpose}</small></span>
                    <strong className="contact-number">{contact.number}</strong>
                  </a>
                </li>
              ))}
            </ul>
            <a className="text-button" href="https://punjabpolice.gov.pk/emergency_help" target="_blank" rel="noreferrer">Punjab Police helpline directory</a>
          </section>
        )}

        {tab === "settings" && (
          <section aria-labelledby="settings-heading">
            <h1 id="settings-heading">Settings</h1>
            <section className="panel dashboard-panel">
              <h2>Location access</h2>
              <p className="panel-copy" role="status">{locationMessages[settingsLocation.location.status]}</p>
              <button className="button secondary" type="button" disabled={settingsLocation.location.status === "checking"} onClick={settingsLocation.locate}>
                {settingsLocation.location.status === "ready" ? "Check location" : "Allow location"}
              </button>
            </section>
            <section className="panel dashboard-panel">
              <h2>Appearance</h2>
              <p className="panel-copy">Follows your device’s light or dark setting.</p>
            </section>
            {message && <p className="form-error" role="alert">{message}</p>}
            <button className="text-button" type="button" disabled={busy} onClick={onSignOut}>{busy ? "Signing out…" : "Sign out"}</button>
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="User dashboard">
        <div className="bottom-nav-inner">
          {tabs.map(({ id, label, icon }) => (
            <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
              <span className="nav-icon" aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      <dialog className="emergency-dialog" ref={dialog} onClose={closeReport} onCancel={(event) => {
        if (sending) event.preventDefault();
      }} aria-labelledby="emergency-heading">
        <div className="emergency-body">
          <header className="emergency-header">
            <h2 id="emergency-heading">Report an emergency</h2>
            <button type="button" className="close-dialog" aria-label="Close emergency menu" disabled={sending} onClick={() => dialog.current?.close()}>×</button>
          </header>
          {reportId !== null ? (
            <div className="selected-emergency" role="status">
              <p className="form-notice">Simulation report #{reportId} was submitted for Office review.</p>
              <button type="button" className="button secondary" onClick={() => dialog.current?.close()}>Done</button>
            </div>
          ) : emergency ? (
            <div className="selected-emergency">
              <h3><span aria-hidden="true">{emergency.icon}</span> {emergency.label}</h3>
              <div className="location-result" role="status">
                {reportLocation.location.status === "ready" && reportLocation.location.coordinates ? (
                  <>
                    <strong>Location found</strong>
                    <p>{reportLocation.location.coordinates.latitude.toFixed(5)}, {reportLocation.location.coordinates.longitude.toFixed(5)}</p>
                  </>
                ) : <p>{locationMessages[reportLocation.location.status]}</p>}
              </div>
              {reportLocation.location.status !== "ready" && reportLocation.location.status !== "checking" && (
                <button className="button primary" type="button" onClick={reportLocation.locate}>Try location again</button>
              )}
              {reportLocation.location.status === "ready" && reportLocation.location.coordinates && (
                <form className="account-form report-form" onSubmit={submitReport}>
                  <label>What happened?<textarea name="description" rows={3} maxLength={2000} required /></label>
                  <label>Severity<select name="severity" defaultValue="medium">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select></label>
                  <label>People affected<input name="affected_people" type="number" inputMode="numeric" min={0} max={1000000} defaultValue={1} required /></label>
                  <label className="report-checkbox"><input name="immediate_danger" type="checkbox" /> Someone is in immediate danger</label>
                  {reportError && <p className="form-error" role="alert">{reportError}</p>}
                  <button className="button primary" type="submit" disabled={sending}>{sending ? "Submitting…" : "Submit simulation report"}</button>
                </form>
              )}
              <button className="text-button" type="button" disabled={sending} onClick={closeReport}>Choose another type</button>
            </div>
          ) : (
            <>
              <p className="dashboard-caption">Choose the type of emergency.</p>
              <div className="emergency-grid">
                {emergencyTypes.map((type) => (
                  <button className="emergency-option" type="button" key={type.label} onClick={() => {
                    setEmergency(type);
                    reportLocation.locate();
                  }}>
                    <span aria-hidden="true">{type.icon}</span>
                    {type.label}
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="simulation-note">This simulation does not contact emergency services.</p>
        </div>
      </dialog>
    </>
  );
}

type SavedProfile = {
  birthplace: string;
  phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relation: string;
  blood_group: string | null;
  medical_history: string | null;
  disability: string | null;
};

function Profile({ account }: { account: { name: string; email: string } }) {
  const [profile, setProfile] = useState<SavedProfile | null>(null);
  const [photo, setPhoto] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let photoUrl: string | undefined;

    async function loadProfile() {
      try {
        const response = await fetch("/api/account/profile", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Profile could not be loaded");
        const saved: SavedProfile | null = await response.json();
        if (!controller.signal.aborted) setProfile(saved);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    async function loadPhoto() {
      try {
        const response = await fetch("/api/account/profile/photo", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const image = await response.blob();
        if (controller.signal.aborted) return;
        photoUrl = URL.createObjectURL(image);
        setPhoto(photoUrl);
      } catch {
        // Users without a photo can still see their profile.
      }
    }

    void loadProfile();
    void loadPhoto();
    return () => {
      controller.abort();
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, []);

  return (
    <section aria-labelledby="profile-heading">
      <h1 id="profile-heading">Profile</h1>
      <div className="panel dashboard-panel">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="profile-photo" src={photo} alt="Your profile photo" width={88} height={88} />
        )}
        {failed && <p className="form-error" role="alert">We couldn’t load all your profile details.</p>}
        <dl className="account-details">
          <div><dt>Full name</dt><dd>{account.name}</dd></div>
          <div><dt>Email</dt><dd>{account.email}</dd></div>
          {profile && (
            <>
              <div><dt>Place of birth</dt><dd>{profile.birthplace}</dd></div>
              <div><dt>Phone</dt><dd>{profile.phone}</dd></div>
              <div><dt>Emergency contact</dt><dd>{profile.emergency_contact_name} ({profile.emergency_contact_relation})</dd></div>
              <div><dt>Emergency contact phone</dt><dd>{profile.emergency_contact_phone}</dd></div>
              {profile.blood_group && <div><dt>Blood group</dt><dd>{profile.blood_group}</dd></div>}
              {profile.medical_history && <div><dt>Medical history</dt><dd>{profile.medical_history}</dd></div>}
              {profile.disability && <div><dt>Disability or accessibility needs</dt><dd>{profile.disability}</dd></div>}
            </>
          )}
        </dl>
      </div>
    </section>
  );
}
