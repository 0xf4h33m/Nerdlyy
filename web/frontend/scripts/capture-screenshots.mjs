import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:3000';
const OUT_DIR = new URL('../docs/screenshots/nextjs/', import.meta.url).pathname;
const CHROMIUM = process.env.CHROMIUM_PATH ?? '/usr/bin/chromium';

const pages = [
  { name: 'home-1440', path: '/', width: 1440, height: 900 },
  { name: 'home-1366', path: '/', width: 1366, height: 768 },
  { name: 'home-1024', path: '/', width: 1024, height: 768 },
  { name: 'home-768', path: '/', width: 768, height: 1024 },
  { name: 'home-390', path: '/', width: 390, height: 844 },
  { name: 'home-360', path: '/', width: 360, height: 800 },
  { name: 'about-1440', path: '/about', width: 1440, height: 900 },
  { name: 'classroom-1440', path: '/classroom', width: 1440, height: 900 },
  { name: 'signin-1440', path: '/signin', width: 1440, height: 900 },
  { name: 'not-found-1440', path: '/missing-page', width: 1440, height: 900 },
];

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(BASE_URL);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await delay(500);
  }
  throw new Error(`Preview server did not start at ${BASE_URL}`);
}

async function main() {
  if (!existsSync('.next/BUILD_ID')) {
    throw new Error('Run `npm run build` before capturing screenshots.');
  }
  mkdirSync(OUT_DIR, { recursive: true });

  const server = spawn(
    'npx',
    ['next', 'start', '--hostname', '127.0.0.1', '--port', '3000'],
    { stdio: 'ignore' },
  );

  let browser;
  const overflow = [];

  try {
    await waitForServer();
    browser = await chromium.launch({
      executablePath: CHROMIUM,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });

    for (const target of pages) {
      const page = await browser.newPage({
        viewport: { width: target.width, height: target.height },
        deviceScaleFactor: 1,
      });
      await page.goto(`${BASE_URL}${target.path}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        title: document.title,
      }));

      if (metrics.scrollWidth > metrics.clientWidth + 1) {
        overflow.push({ ...target, ...metrics });
      }

      await page.screenshot({
        path: `${OUT_DIR}${target.name}.png`,
        fullPage: true,
      });

      console.log(
        `${target.name.padEnd(18)} ${target.width}x${target.height}  ` +
          `scrollWidth=${metrics.scrollWidth}  title="${metrics.title}"`,
      );
      await page.close();
    }
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
  }

  if (overflow.length > 0) {
    console.error('Horizontal overflow detected:', overflow);
    process.exitCode = 1;
  } else {
    console.log('No horizontal overflow at any captured width.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
