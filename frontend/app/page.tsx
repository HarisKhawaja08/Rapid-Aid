import Link from "next/link";

export default function Home() {
  return (
    <main className="frame welcome">
      <section className="welcome-content" aria-labelledby="welcome-title">
        <p className="simulation-label">Emergency response simulation</p>
        <h1 id="welcome-title">Be ready to<br />ask for help.</h1>
        <p className="intro-copy">Set up your profile and emergency contact before you need to report an incident.</p>
        <div className="actions">
          <Link href="/account#signup" className="button primary">Create an account</Link>
          <Link href="/account" className="button secondary">Sign in</Link>
        </div>
        <p className="simulation-note">Use fictional information in this academic simulation.</p>
      </section>
      <div className="welcome-visual" aria-hidden="true">
        <div className="signal-ring signal-ring-outer" />
        <div className="signal-ring signal-ring-inner" />
        <div className="signal-mark">+</div>
      </div>
      <footer className="welcome-footer">
        <Link className="office-link" href="/facilities">Facility portal</Link>
        <Link className="office-link" href="/office">Office</Link>
      </footer>
    </main>
  );
}
