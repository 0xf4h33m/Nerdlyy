# Nerdlyy 3D Room Integration Test Lab

This standalone Vite application is a **development-only integration prototype**. It does not replace or modify a production Nerdlyy interface and contains no AI, account, voice-generation, or backend integrations.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4173/dev/room-lab`. Click **Load room** to load the production room and animated Teacher GLBs. The assets are symlinked from `~/Nerdlyy/assets`, so the source files remain in their original locations.

## Playwright QA

```bash
npm run build
npm run test:e2e
```

The supplied Playwright configuration uses the system Chromium at `/usr/bin/chromium` and SwiftShader for headless WebGL when available.
