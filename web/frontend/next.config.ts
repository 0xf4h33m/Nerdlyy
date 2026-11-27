import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(frontendRoot, '../..');

const isolationHeaders = [
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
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
  '/arena',
  '/arena/:path*',
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: repositoryRoot,
  transpilePackages: ['@nerdlyy/board', '@nerdlyy/renderer'],
  async headers() {
    return [
      ...interactiveIdeSources.map((source) => ({
        source,
        headers: isolationHeaders,
      })),
      // The bundled CPython/WASM runtime is content-stable; keep it off the network across visits.
      {
        source: '/physics-models/:path*',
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
