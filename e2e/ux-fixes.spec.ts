import { expect, test, type Page } from '@playwright/test';
import { createVault, PASSWORD } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const visibleLink = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true }).filter({ visible: true });

test('period notes survive real typing, including spaces', async ({ page }) => {
  await createVault(page);
  await button(page, 'Check in today').click();
  await button(page, 'Period').click();
  await button(page, 'Add a note').click();
  await button(page, 'Medium').click();
  const notes = page.getByLabel('Notes (optional)', { exact: true });
  await notes.click();
  await page.keyboard.type('felt fine today');
  await expect(notes).toBeFocused();
  await expect(notes).toHaveValue('felt fine today');
});

test.describe('west of UTC', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('History files an entry under the day it was logged for', async ({ page }) => {
    await createVault(page);
    await page.getByRole('button', { name: /November 20, 2026/ }).click();
    await button(page, 'Log Period').click();
    await button(page, 'Medium').click();
    await button(page, 'Close').click();
    await visibleLink(page, 'History').click();
    await expect(page.getByRole('heading', { name: 'Friday, November 20, 2026' })).toBeVisible();
  });
});

test('a period cannot be logged on a day that has not happened', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  await page.getByRole('button', { name: /November 28, 2026/ }).click();
  await expect(button(page, 'Log Period')).toBeDisabled();
  await expect(button(page, 'Log Note')).toBeEnabled();
  await button(page, 'Close').click();
  await expect(page.getByRole('heading', { name: 'Day 12 of your cycle' })).toBeVisible();
});

test('a failed replace explains itself next to the password field', async ({ page }, testInfo) => {
  await createVault(page);
  await visibleLink(page, 'Settings').click();
  await page.getByRole('button', { name: /Export Data/ }).click();
  await page.getByLabel('Backup Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm Password', { exact: true }).fill(PASSWORD);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export').click()]);
  const backup = testInfo.outputPath('backup.juno');
  await download.saveAs(backup);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: /Import Data/ }).click();
  await page.locator('input[type=file]').setInputFiles(backup);
  await page.getByLabel('Backup Password', { exact: true }).fill('wrong password');
  await page.getByLabel('Replace all data').check({ force: true });
  await button(page, 'Import').click();
  await button(page, 'Replace All Data').click();
  await expect(page.getByRole('alert')).toContainText('Incorrect backup password');
  await expect(page.getByLabel('Backup Password', { exact: true })).toBeVisible();
});

test('one header button cycles the theme on every screen size, and Settings has no unfinished sync', async ({ page }, testInfo) => {
  await createVault(page);
  const body = page.locator('body');
  await button(page, 'Theme: auto. Switch to dark').click();
  await expect(body).toHaveClass('dark');
  await page.screenshot({ path: testInfo.outputPath('theme-dark.png') });
  await button(page, 'Theme: dark. Switch to light').click();
  await expect(body).toHaveClass('light');
  await page.screenshot({ path: testInfo.outputPath('theme-light.png') });
  await button(page, 'Theme: light. Switch to auto').click();
  await page.screenshot({ path: testInfo.outputPath('theme-auto.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(body).toHaveClass('dark');
  await expect(button(page, 'Theme: auto. Switch to light')).toBeVisible();
  await visibleLink(page, 'Settings').click();
  await expect(page.getByRole('button', { name: /Pull/ })).toHaveCount(0);
});
