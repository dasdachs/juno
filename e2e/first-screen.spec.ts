import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { createVault, PASSWORD } from './helpers';

const NEW_PASSWORD = 'Another-device!Fresh-Vault-2026';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });

async function exportBackup(page: Page, testInfo: TestInfo) {
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Export Data/ }).click();
  await field(page, 'Backup Password').fill(PASSWORD);
  await field(page, 'Confirm Password').fill(PASSWORD);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export').click()]);
  const file = testInfo.outputPath('backup.juno');
  await download.saveAs(file);
  // Closing the sheet goes back in the history; a reload before that is cancelled.
  await expect.poll(() => page.evaluate(() => Boolean(history.state?.junoDialog))).toBe(false);
  return file;
}

async function eraseFromUnlockScreen(page: Page) {
  await page.reload();
  await button(page, "Can't unlock?").click();
  await expect(page.getByRole('dialog')).toContainText("can't be reset");
  await expect(button(page, 'Erase and start over')).toBeDisabled();
  await page.getByPlaceholder('Type DELETE').fill('DELETE');
  await button(page, 'Erase and start over').click();
  await expect(button(page, 'Create Vault')).toBeVisible();
}

test('the first screen warns that a forgotten password cannot be recovered', async ({ page }) => {
  await page.goto('/');
  await expect(button(page, 'Create Vault')).toBeVisible();
  await expect(page.getByText(/can't reset a forgotten password/)).toBeVisible();
});

test('a forgotten password leads to a fresh start, and backing out changes nothing', async ({ page }) => {
  await createVault(page);
  await page.reload();
  await button(page, "Can't unlock?").click();
  await button(page, 'Cancel').click();
  await field(page, 'Password').fill(PASSWORD);
  await button(page, 'Unlock Vault').click();
  await expect(button(page, 'Check in today')).toBeVisible();
  await eraseFromUnlockScreen(page);
});

test('a backup can be restored from the first screen without repeating setup', async ({ page }, testInfo) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  const file = await exportBackup(page, testInfo);
  await eraseFromUnlockScreen(page);

  await button(page, 'Restore a backup').click();
  await page.locator('input[type=file]').setInputFiles(file);
  await field(page, 'Backup Password').fill('not the backup password');
  await field(page, 'New Vault Password').fill(NEW_PASSWORD);
  await field(page, 'Confirm Password').fill(NEW_PASSWORD);
  await button(page, 'Restore Backup').click();
  await expect(page.getByRole('alert')).toContainText('Incorrect backup password');

  // The failed attempt must not have left a half-made vault behind.
  await page.reload();
  await expect(button(page, 'Create Vault')).toBeVisible();
  await button(page, 'Restore a backup').click();
  await page.locator('input[type=file]').setInputFiles(file);
  await field(page, 'Backup Password').fill(PASSWORD);
  await field(page, 'New Vault Password').fill(NEW_PASSWORD);
  await field(page, 'Confirm Password').fill(NEW_PASSWORD);
  await button(page, 'Restore Backup').click();
  // Back to the page the browser was on, with no setup questions first.
  await expect(page.getByText('Backup restored')).toBeVisible();
  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page.getByRole('heading', { name: 'Day 12 of your cycle' })).toBeVisible();

  await page.reload();
  await field(page, 'Password').fill(NEW_PASSWORD);
  await button(page, 'Unlock Vault').click();
  await expect(page.getByRole('heading', { name: 'Day 12 of your cycle' })).toBeVisible();
});
