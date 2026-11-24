import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(frontendRoot, '../..');

const nextConfig: NextConfig = {
  outputFileTracingRoot: repositoryRoot,
  transpilePackages: ['@nerdlyy/board', '@nerdlyy/renderer'],
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      'typebox$': path.join(frontendRoot, 'node_modules/typebox/build/index.mjs'),
      'typebox/value$': path.join(frontendRoot, 'node_modules/typebox/build/value/index.mjs'),
    };
    config.module.rules.push({
      test: /\.glb$/i,
      type: 'asset/resource',
      generator: { filename: 'static/media/[name].[contenthash][ext]' },
    });
    return config;
  },
};

export default nextConfig;
