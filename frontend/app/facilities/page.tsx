import Link from "next/link";

export default function FacilityHome() {
  return <main className="frame facility-welcome">
    <section className="welcome-content">
      <p className="simulation-label">Rapid AID · Facility portal</p>
      <h1>Emergency<br />response desk.</h1>
      <p className="intro-copy">Receive simulated incident alerts and see the road route from your station to the scene.</p>
      <div className="actions">
        <Link className="button primary" href="/facilities/sign-in">Facility sign in</Link>
        <Link className="button secondary" href="/facilities/register">Register a facility</Link>
      </div>
      <p className="simulation-note">For police, medical, fire and rescue facilities.</p>
    </section>
    <figure className="facility-map-art" aria-label="Street map of Islamabad and Rawalpindi">
      <span className="facility-map-symbol" aria-hidden="true">+</span>
      <figcaption><strong>Islamabad & Rawalpindi</strong><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></figcaption>
    </figure>
  </main>;
}
