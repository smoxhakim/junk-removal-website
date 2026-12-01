/** @type {import('next').NextConfig} */
// TODO: tighten CSP once third-party scripts (GA4, Turnstile) are finalized.
const nextConfig = {
  reactStrictMode: true,
  // Fixed into the build (server code included), so every cached read of one
  // build uses the same data-cache scope at build time and at runtime: the
  // Vercel deployment, or a per-build value elsewhere. See src/lib/cached-read.ts.
  env: {
    CONTENT_CACHE_SCOPE: process.env.VERCEL_DEPLOYMENT_ID || `build-${Date.now()}`,
  },
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        // TODO: replace with actual R2 public bucket domain
        hostname: '*.r2.dev',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          // TODO: add full CSP header
        ],
      },
    ];
  },
  async redirects() {
    // TODO: add legacy URL redirects as needed
    return [];
  },
};

module.exports = nextConfig;
