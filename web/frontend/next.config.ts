import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(frontendRoot, '../..');

const baselineSecurityHeaders = [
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
  '/arena/:path*',
  '/classroom/:path*',
  '/computer/arena/:path*',
  '/computer/ide/:path*',
  '/computer/playground/:path*',
  '/connect',
  '/dashboard/:path*',
  '/forgot-password',
  '/ide/:path*',
  '/leaderboard/:path*',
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
  '/python/:path*',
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
      // The bundled CPython/WASM runtime is content-stable; keep it off the network across visits.
      {
        source: '/generated/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/nerdlyy/studio/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/physics-models/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/maths-models/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/python/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/python/js/lib/pyodide/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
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
