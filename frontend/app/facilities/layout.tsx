import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

export const metadata: Metadata = { title: "Facility portal · Rapid AID" };

export default function FacilityLayout({ children }: { children: ReactNode }) {
  return <div className="facility-site">{children}
    <footer className="frame facility-footer"><Link className="office-link" href="/facilities">Facility home</Link>
      <Link className="office-link" href="/office">Office</Link></footer>
  </div>;
}
