import { expect, test, type Page } from '@playwright/test';
import { createVault, PASSWORD } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const toggle = (page: Page) => page.getByRole('switch', { name: 'Stay unlocked' });

test('the installed app reopens unlocked until the user locks it', async ({ page }, testInfo) => {
  // How iOS marks a page opened from the Home Screen
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await createVault(page);
  await page.reload();
  await expect(button(page, 'Next month')).toBeVisible();

  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(toggle(page)).toBeChecked();
  await expect(page.getByText('Session Timeout')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('1-on.png') });
  await button(page, 'Lock App').last().click();
  await expect(button(page, 'Unlock Vault')).toBeVisible();
  await page.reload();
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await button(page, 'Unlock Vault').click();

  // Still on Settings, where it was locked
  await toggle(page).locator('..').click();
  await expect(page.getByText('Session Timeout')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Unlock Vault')).toBeVisible();
});

test('a browser tab suggests installing until that is closed', async ({ page }, testInfo) => {
  await createVault(page);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')));
  await expect(button(page, 'Install')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('install.png') });
  await button(page, 'Close install suggestion').click();
  await expect(button(page, 'Install')).toHaveCount(0);

  await page.reload();
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await button(page, 'Unlock Vault').click();
  await expect(button(page, 'Next month')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')));
  await expect(button(page, 'Install')).toHaveCount(0);
});
