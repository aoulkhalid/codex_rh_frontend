// Same-origin proxy: the browser only talks to the frontend origin, so the HttpOnly session cookie, the CSRF check and the
// Origin check work identically on localhost, 127.0.0.1, a LAN address or a real domain (no cross-site cookie problems).
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000";
/** @type {import("next").NextConfig} */
const nextConfig = { async rewrites() { return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }]; } };
export default nextConfig;
