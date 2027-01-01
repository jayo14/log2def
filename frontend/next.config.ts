import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
  async redirects() {
    // skipTrailingSlashRedirect is on for the Django API, so pages need their own rule.
    return [
      {
        source: '/:page(about|login|privacy|register|terms|siwes-report-format|siwes-report-from-logbook)/',
        destination: '/:page',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // Built-in reverse proxy rewrite: forwards /api/* to the Django backend
    const backendTarget = (
      process.env.BACKEND_API_URL ||
      process.env.BACKEND_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      'http://127.0.0.1:8000'
    ).trim().replace(/\/+$/, '');

    const destination = backendTarget.endsWith('/api')
      ? `${backendTarget}/:path*`
      : `${backendTarget}/api/:path*`;

    const backendRoot = backendTarget.endsWith('/api')
      ? backendTarget.replace(/\/api$/, '')
      : backendTarget;

    return [
      {
        source: '/api/:path*',
        destination,
      },
      {
        source: '/media/:path*',
        destination: `${backendRoot}/media/:path*`,
      },
      {
        source: '/health',
        destination: `${backendRoot}/health/`,
      },
    ];
  },
};

export default nextConfig;
