/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";

// 'unsafe-eval' is only needed for Next.js dev-mode tooling (webpack HMR,
// React Refresh). It must not ship in production: it's the single biggest
// thing weakening this CSP against XSS. 'unsafe-inline' for scripts is still
// kept because the app relies on a couple of inline <script> tags (see
// src/app/layout.tsx) and Next's own inline bootstrap data; removing it
// would require moving to a nonce/hash-based CSP, which is a larger change.
const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval'" : ""} https://meet.jit.si;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' blob: data: https://*.supabase.co https://*.r2.cloudflarestorage.com https://*.r2.dev https://pub-*.r2.dev;
    media-src 'self' blob: data: wss://*.livekit.cloud wss://*.livekit.connection;
    connect-src 'self' capacitor://localhost http://localhost https://*.supabase.co wss://*.supabase.co wss://*.livekit.cloud https://*.livekit.cloud wss://*.livekit.connection https://*.livekit.connection https://*.r2.cloudflarestorage.com https://*.r2.dev;
    font-src 'self' data: https://fonts.gstatic.com;
    frame-src 'self' https://meet.jit.si https://www.youtube.com https://www.youtube-nocookie.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'self' capacitor://localhost http://localhost;
    block-all-mixed-content;
    upgrade-insecure-requests;
`;

const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg"],
  experimental: {
    optimizePackageImports: ["clsx"],
  },
  webpack: (config) => {
    config.externals.push("pg");
    return config;
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: cspHeader.replace(/\s{2,}/g, ' ').trim(),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
