import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'Only-for-tests!Cycle-Companion-2026';
export const TODAY = /Saturday, November 21, 2026/;

/** Create a real encrypted vault and leave the last setup question open. */
export async function reachLastPeriodStep(page: Page, monday = false) {
  await page.clock.setFixedTime(new Date('2026-11-21T12:00:00+01:00'));
  await page.goto('/');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create Vault', exact: true }).click();
  await page.getByRole('button', { name: 'Get Started', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  if (monday) await page.getByRole('button', { name: 'Monday', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
}

export async function createVault(
  page: Page,
  { lastPeriod, monday = false }: { lastPeriod?: string; monday?: boolean } = {},
) {
  await reachLastPeriodStep(page, monday);
  if (lastPeriod) await page.getByLabel('Start date', { exact: true }).fill(lastPeriod);
  await page.getByRole('button', { name: 'Complete Setup', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Next month', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
