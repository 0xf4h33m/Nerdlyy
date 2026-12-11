import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(frontendRoot, '../..');

const isProdBuild = process.env.NODE_ENV === 'production';

// In webpack dev mode React Refresh evaluates compiled module strings, which
// a strict CSP blocks: hydration dies with "EvalError … violates …
// script-src" and client components stay frozen in their SSR state (e.g. the
// /achievements loading indicator never clears). Production bundles never
// eval, so 'unsafe-eval' is added for non-production servers only.
const devScriptEval = isProdBuild ? '' : " 'unsafe-eval'";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" + devScriptEval + " https://challenges.cloudflare.com https://accounts.google.com/gsi/client",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' blob: https: wss:",
  "frame-src 'self' https://challenges.cloudflare.com https://accounts.google.com/gsi/",
  "worker-src 'self' blob:",
  "media-src 'self' data: blob: https:",
  "manifest-src 'self'",
  'upgrade-insecure-requests',
].join('; ');

const baselineSecurityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self), payment=(), usb=()' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
];

const isolationHeaders = [
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
];

const privateNoIndexSources = [
  '/admin/:path*',
  '/achievements',
  '/auth/:path*',
  // The wildcard path rule does not cover the bare live match page.
  '/arena',
  '/arena/:path*',
  '/classroom/:path*',
  '/computer/arena/:path*',
  '/computer/ide/:path*',
  '/computer/playground/:path*',
  '/computer/practice',
  '/computer/practice/:path*',
  '/maths/practice',
  '/maths/practice/:path*',
  '/physics/practice',
  '/physics/practice/:path*',
  '/connect',
  '/dashboard/:path*',
  '/forgot-password',
  '/ide/:path*',
  '/leaderboard/:path*',
  '/presentation',
  '/profile/:path*',
  '/paths',
  '/paths/:path*',
  '/reset-password',
  '/room/:path*',
  '/settings/:path*',
  '/test-yourself',
  '/signin',
  '/signup',
  '/studio/:path*',
];

const interactiveIdeSources = [
  '/studio',
  '/studio/:path*',
  '/ide',
  '/ide/:path*',
  '/computer/ide',
  '/computer/ide/:path*',
  '/computer/playground',
  '/computer/playground/:path*',
  '/computer/labs',
  '/computer/labs/:path*',
  '/python-track/:path*',
  '/arena',
  '/arena/:path*',
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: repositoryRoot,
  // Keep local credentials out of serverless file traces. Vercel receives
  // runtime secrets through project environment variables, never .env.local.
  outputFileTracingExcludes: {
    '/*': ['**/.env*', './**/.env*', './web/frontend/.env*'],
  },
  transpilePackages: ['@nerdlyy/board', '@nerdlyy/renderer'],
  async redirects() {
    return [
      { source: '/computer', destination: '/computer-science', permanent: true },
      { source: '/python', destination: '/python-track', permanent: true },
    ];
  },
  async headers() {
    return [
      // Baseline browser security headers for all document, API and asset routes.
      { source: '/:path*', headers: baselineSecurityHeaders },
      ...interactiveIdeSources.map((source) => ({
        source,
        headers: isolationHeaders,
      })),
      // Search engines should not index authenticated spaces or interactive workbenches.
      ...privateNoIndexSources.map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      // API responses may contain sessions, profiles, progress, AI output, or admin data.
      // Keep every API response out of shared and browser caches unless a handler deliberately
      // implements a narrower, reviewed caching policy in its own response.
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      // Public-folder assets use stable filenames, so browsers must revalidate while Vercel's
      // edge keeps a warm copy. A deploy gets a fresh deployment cache; no unsafe one-year
      // immutable browser caching is applied to mutable public URLs.
      ...[
        '/generated/:path*',
        '/nerdlyy/:path*',
        '/physics-models/:path*',
        '/maths-models/:path*',
        '/python/js/cs/:path*',
        '/physics-legacy/:path*',
        '/social-icons/:path*',
        // The room runtime (studio app.js and friends) is mutable and not
        // content-hashed; without must-revalidate clients pinned the stale
        // room runtime after deploys until the CDN entry expired.
        '/rooms/:path*',
      ].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Vercel-CDN-Cache-Control', value: 'public, s-maxage=604800, stale-while-revalidate=86400' },
        ],
      })),
      // Pyodide's large runtime changes less often, but its filenames are not content-hashed.
      // Keep a longer edge TTL only; clients still revalidate so an updated runtime is not pinned.
      {
        source: '/python/js/lib/pyodide/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Vercel-CDN-Cache-Control', value: 'public, s-maxage=2592000, stale-while-revalidate=86400' },
        ],
      },
    ];
  },
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      'typebox$': path.join(frontendRoot, 'node_modules/typebox/build/index.mjs'),
      'typebox/value$': path.join(frontendRoot, 'node_modules/typebox/build/value/index.mjs'),
    };
    config.module.rules.push({
      test: /\.(glb|ogg|wav)$/i,
      type: 'asset/resource',
      generator: { filename: 'static/media/[name].[contenthash][ext]' },
    });
    return config;
  },
};

export default nextConfig;
