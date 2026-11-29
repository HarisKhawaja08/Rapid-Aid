import type { NextConfig } from "next";

const apiUrl = (
  process.env.RAPID_AID_API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim() || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const config: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/account/:path*", destination: `${apiUrl}/auth/:path*` },
      { source: "/api/office/:path*", destination: `${apiUrl}/office/:path*` },
      { source: "/api/emergencies", destination: `${apiUrl}/emergencies` },
    ];
  },
};

export default config;
