import { test, expect } from '@playwright/test';
import { createVault, TODAY } from './helpers';

test('a real vault can browse months and inspect today', async ({ page }, testInfo) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  await page.screenshot({ path: testInfo.outputPath('companion-cycle.png'), fullPage: true });
  await page.getByRole('button', { name: 'Previous month', exact: true }).click();
  await expect(page.getByRole('button', { name: /October 15, 2026/ })).toBeVisible();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: TODAY }).click();
  await expect(page.getByRole('dialog', { name: TODAY })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a supportive check-in precedes the month instead of a floating scheduler action', async ({ page }, testInfo) => {
  await createVault(page);
  await expect(page.getByRole('heading', { name: 'Your cycle, your pace' })).toBeVisible();
  const heading = await page.getByRole('heading', { name: 'Your cycle, your pace' }).boundingBox();
  const companion = await page.getByRole('article', { name: 'Your cycle today' }).boundingBox();
  expect(heading!.y + heading!.height).toBeLessThan(companion!.y);
  if (testInfo.project.name === 'mobile') {
    expect(companion!.width).toBeGreaterThan(page.viewportSize()!.width * 0.85);
  }
  const checkIn = page.getByRole('button', { name: 'Check in today', exact: true });
  const month = page.getByRole('button', { name: /Choose month/ });
  await expect(checkIn).toBeInViewport();
  const actionBox = await checkIn.boundingBox();
  const monthBox = await month.boundingBox();
  if (testInfo.project.name === 'mobile') expect(actionBox!.y).toBeLessThan(monthBox!.y);
  else expect(actionBox!.x).toBeLessThan(monthBox!.x);
  await expect(page.locator('button.fab')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('companion-empty.png'), fullPage: true });
  await checkIn.click();
  await expect(page.getByRole('dialog', { name: 'Check in today' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mood', exact: true })).toBeVisible();
});
