import { defineConfig } from 'vitest/config';

// Component tests run under jsdom with the shared setup in src/test/setup.ts.
// JSX uses the automatic runtime already configured in tsconfig.json, so no
// React plugin is needed. Binary assets imported by the asset registry are
// served as plain URLs, mirroring Next's asset/resource rule.
export default defineConfig({
  // Binary assets imported by the asset registry are served as plain URLs,
  // mirroring Next's asset/resource rule. This is a Vite-level option, so it
  // lives outside the `test` block.
  assetsInclude: ['**/*.glb', '**/*.ogg', '**/*.wav', '**/*.hdr'],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    env: {
      // Dummy public values so auth UI renders its interactive form. No real
      // network calls succeed during tests, and that is part of what is asserted.
      NEXT_PUBLIC_SUPABASE_URL: 'https://supabase.test.invalid',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
    },
  },
});
