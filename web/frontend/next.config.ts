import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(frontendRoot, '../..');

const nextConfig: NextConfig = {
  outputFileTracingRoot: repositoryRoot,
  transpilePackages: ['@nerdlyy/board', '@nerdlyy/renderer'],
  async headers() {
    return [
      {
        source: '/legacy/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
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
