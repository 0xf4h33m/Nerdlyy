import { test, expect } from '@playwright/test';

test('Teacher, board, hologram, room controls and deterministic demo work together', async ({ page }) => {
  const pageErrors = [];
  const failedRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('requestfailed', (request) => failedRequests.push(`${request.url()} · ${request.failure()?.errorText}`));

  await page.goto('/dev/room-lab');
  await expect(page.getByText('DEVELOPMENT TEST LAB — NOT FOR PRODUCTION')).toBeVisible();
  await page.getByTestId('load-room').click();
  await expect(page.getByTestId('scene-status')).toContainText('ROOM + Teacher READY', { timeout: 60000 });
  const clipOptions = page.getByTestId('clip-select').locator('option');
  expect(await clipOptions.count()).toBeGreaterThan(1);
  await expect(page.getByTestId('board-screen')).toContainText('Projectile Motion');

  const animationSelect = page.getByLabel('Available Teacher animation');
  await animationSelect.selectOption({ index: 1 });
  const selectedClip = await animationSelect.inputValue();
  expect(selectedClip).toBeTruthy();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('teacher-status')).toContainText(selectedClip);

  await page.getByRole('button', { name: 'Activate table' }).click();
  await expect(page.getByRole('button', { name: 'Deactivate table' })).toBeVisible();
  await page.getByRole('button', { name: 'Deactivate table' }).click();

  await page.getByLabel('Material preset').selectOption('arctic');
  const rendererBefore = await page.evaluate(() => {
    const runtime = window.__ROOM_LAB__;
    let meshes = 0;
    runtime?.scene?.traverse((object) => { if (object.isMesh) meshes += 1; });
    return { meshes, memory: runtime?.memory?.() ?? null };
  });
  expect(rendererBefore.meshes).toBeGreaterThan(0);
  expect(rendererBefore.memory).not.toBeNull();

  await page.locator('.speed-select select').selectOption('6');
  await page.getByTestId('play-demo').click();
  await expect(page.getByTestId('event-state')).toHaveText('Demo complete', { timeout: 20000 });
  await expect(page.getByTestId('event-log')).toContainText('Animate the 3D trajectory');
  await expect(page.getByRole('button', { name: 'Activate table' })).toBeVisible();
  await expect(page.getByTestId('board-screen')).toContainText('Same gravity, changing direction');

  await page.getByTestId('play-demo').click();
  await expect(page.getByTestId('event-state')).toHaveText('Demo complete', { timeout: 20000 });
  const rendererAfter = await page.evaluate(() => {
    const runtime = window.__ROOM_LAB__;
    let meshes = 0;
    runtime?.scene?.traverse((object) => { if (object.isMesh) meshes += 1; });
    return { meshes, memory: runtime?.memory?.() ?? null };
  });
  expect(rendererAfter.meshes).toBe(rendererBefore.meshes);
  expect(rendererAfter.memory.geometries).toBeLessThanOrEqual(rendererBefore.memory.geometries + 2);
  expect(rendererAfter.memory.textures).toBeLessThanOrEqual(rendererBefore.memory.textures + 1);
  expect(pageErrors).toEqual([]);
  expect(failedRequests).toEqual([]);

  await page.screenshot({ path: 'test-results/room-lab-final.png', fullPage: true });
});
