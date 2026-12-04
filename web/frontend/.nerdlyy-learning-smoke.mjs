import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { setTimeout as delay } from 'node:timers/promises';
const base = 'http://127.0.0.1:3000';
const server = spawn('npx', ['next', 'start', '--hostname', '127.0.0.1', '--port', '3000'], { stdio: 'ignore' });
let browser;
const failures = [];
const results = [];
const pageErrors = [];
async function ready() {
  for (let i = 0; i < 90; i += 1) {
    try { const response = await fetch(base); if (response.ok) return; } catch {}
    await delay(500);
  }
  throw new Error('Production server did not become ready.');
}
function record(name, passed, detail = '') {
  results.push({ name, passed, detail });
  if (!passed) failures.push({ name, detail });
}
try {
  await ready();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && !/favicon|third-party|extension/i.test(message.text())) pageErrors.push(message.text()); });
  const routeTests = [
    ['home', '/'], ['physics curriculum', '/physics/curriculum'], ['maths curriculum', '/maths/curriculum'],
    ['computer curriculum', '/computer/curriculum'], ['physics labs', '/physics/labs'], ['maths labs', '/maths/labs'],
    ['computer labs', '/computer/labs'], ['physics topic destination', '/physics/lessons/physical-quantities'],
    ['maths topic destination', '/maths/lessons/complex-numbers'], ['computer topic destination', '/computer/lesson/soft-sdlc'],
    ['physics lab destination', '/physics/labs/quantities-units'], ['maths lab destination', '/maths/labs/complex-workbench'],
    ['subjects hub', '/subjects'],
  ];
  for (const [name, path] of routeTests) {
    const response = await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    const status = response?.status() ?? 0;
    const heading = await page.locator('h1').first().textContent().catch(() => '');
    record(name, status >= 200 && status < 400 && Boolean(heading?.trim()), 'HTTP ' + status + '; h1=' + (heading || '').trim().slice(0, 70));
  }
  for (const path of ['/dashboard', '/classroom', '/profile', '/connect', '/test-yourself']) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    const redirected = new URL(page.url()).pathname === '/signin';
    record('auth guard ' + path, redirected, 'landed at ' + new URL(page.url()).pathname);
  }
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 820 : 900 });
    await page.waitForTimeout(100);
    const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
    record('homepage layout ' + width + 'px', metrics.scrollWidth <= metrics.clientWidth + 1, 'scroll=' + metrics.scrollWidth + '; client=' + metrics.clientWidth);
  }
  const apiResult = await page.evaluate(async () => {
    const response = await fetch('/api/learning/recommendations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'Explain projectile motion', explanation: 'Projectile motion follows a curved trajectory under gravity.' }) });
    return { status: response.status, body: await response.json().catch(() => ({})) };
  });
  record('recommendation API requires authentication', apiResult.status === 401, 'HTTP ' + apiResult.status + '; ' + JSON.stringify(apiResult.body).slice(0, 160));
  record('browser runtime errors', pageErrors.length === 0, pageErrors.slice(0, 5).join(' | '));
  console.log(JSON.stringify({ passed: results.filter((x) => x.passed).length, total: results.length, results, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
} catch (error) { console.error(error); process.exitCode = 1; }
finally { await browser?.close(); server.kill('SIGTERM'); }
