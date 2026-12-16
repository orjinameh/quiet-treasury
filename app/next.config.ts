import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
let echoOrigin = "https://api.ipify.org";
try {
  echoOrigin = new URL(process.env.NEXT_PUBLIC_ECHO_URL || "https://api.ipify.org").origin;
} catch {
  echoOrigin = "https://api.ipify.org";
}

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self' wss:${isDev ? " ws:" : ""} https://validator.nymtech.net ${echoOrigin}`,
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  allowedDevOrigins: isDev ? ["127.0.0.1", "localhost"] : [],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
