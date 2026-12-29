import { expect, test, type Page } from '@playwright/test';
import { createVault, PASSWORD, TODAY } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const dialog = (page: Page, name: string | RegExp) => page.getByRole('dialog', { name });
const day = (page: Page) => page.getByRole('button', { name: /November 19, 2026/ });

async function draftNote(page: Page, text: string) {
  await button(page, 'Check in today').click();
  await button(page, 'Note').click();
  await page.getByLabel('Content', { exact: true }).fill(text);
}

test('saving, cancelling and deleting return to the day being edited', async ({ page }) => {
  await createVault(page);
  await day(page).click();
  const sheet = dialog(page, /November 19, 2026/);

  await button(page, 'Log Mood').click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeVisible();
  await expect(button(page, 'Log Mood')).toBeFocused();

  await button(page, 'Log Note').click();
  await page.getByLabel('Content', { exact: true }).fill('Slept badly');
  await button(page, 'Save').click();
  const entry = button(page, 'Edit Slept badly');
  await expect(entry).toBeVisible();

  await entry.click();
  await button(page, 'Cancel').click();
  await expect(entry).toBeFocused();

  await entry.click();
  await button(page, 'Delete').click();
  await button(page, 'Confirm Delete').click();
  await expect(sheet).toBeVisible();
  await expect(entry).toHaveCount(0);
  await button(page, 'Close').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(day(page)).toBeFocused();
});

test('a day sheet left open shows what was just logged', async ({ page }) => {
  await createVault(page);
  await day(page).click();
  await button(page, 'Log Period').click();
  await button(page, 'Medium').click();
  await button(page, 'Save').click();
  await expect(dialog(page, /November 19, 2026/).getByText('Cycle Day 1')).toBeVisible();
});

test('the check-in picker returns on dismissal but not after saving', async ({ page }) => {
  await createVault(page);
  await button(page, 'Check in today').click();
  await button(page, 'Mood').click();
  await button(page, 'Cancel').click();
  await expect(dialog(page, 'Check in today')).toBeVisible();
  await expect(button(page, 'Mood')).toBeFocused();
  await button(page, 'Mood').click();
  await page.getByRole('button', { name: /Calm/ }).click();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('1 entry today', { exact: true })).toBeVisible();
  await expect(button(page, 'Check in today')).toBeFocused();
});

test('every way out of an unsaved entry asks first', async ({ page }) => {
  await createVault(page);
  await draftNote(page, 'Do not lose this');
  const leave = [
    () => page.mouse.click(200, 20),
    () => page.keyboard.press('Escape'),
    () => button(page, 'Close Add Note').click(),
    () => button(page, 'Cancel').click(),
    () => page.goBack(),
  ];
  for (const attempt of leave) {
    await attempt();
    await expect(page.getByRole('alert')).toContainText('Discard');
    await expect(button(page, 'Keep editing')).toBeFocused();
    await button(page, 'Keep editing').click();
    await expect(page.getByLabel('Content', { exact: true })).toHaveValue('Do not lose this');
  }
  await button(page, 'Cancel').click();
  await button(page, 'Discard').click();
  await expect(dialog(page, 'Check in today')).toBeVisible();
});

test('Back closes one sheet at a time, then leaves the page as usual', async ({ page }) => {
  await createVault(page);
  await page.getByRole('link', { name: 'History' }).click();
  await page.getByRole('link', { name: 'Calendar' }).click();
  await day(page).click();
  await button(page, 'Log Mood').click();
  await expect(dialog(page, 'Log Mood')).toBeVisible();
  await page.goBack();
  await expect(dialog(page, /November 19, 2026/)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/history$/);
});

test('closing a sheet by hand leaves nothing extra to go Back through', async ({ page }) => {
  await createVault(page);
  await page.getByRole('link', { name: 'History' }).click();
  await page.getByRole('link', { name: 'Calendar' }).click();
  await day(page).click();
  await button(page, 'Close').click();
  await expect.poll(() => page.evaluate(() => Boolean(history.state?.junoDialog))).toBe(false);
  await page.goBack();
  await expect(page).toHaveURL(/\/history$/);
});

test('importing still reloads to a locked vault with the dialog history in place', async ({ page }, testInfo) => {
  await createVault(page);
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Export Data/ }).click();
  await page.getByLabel('Backup Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm Password', { exact: true }).fill(PASSWORD);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export').click()]);
  const file = testInfo.outputPath('b.juno');
  await download.saveAs(file);
  await page.getByRole('button', { name: /Import Data/ }).click();
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByLabel('Backup Password', { exact: true }).fill(PASSWORD);
  page.on('dialog', alert => void alert.accept());
  await button(page, 'Import').click();
  await expect(button(page, 'Unlock Vault')).toBeVisible();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await button(page, 'Unlock Vault').click();
  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page.getByRole('button', { name: TODAY })).toBeVisible();
});
