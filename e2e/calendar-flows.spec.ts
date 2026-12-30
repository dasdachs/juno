import { test, expect } from '@playwright/test';
import { createVault, PASSWORD, TODAY } from './helpers';
import { contrastRatio } from './contrast';

test('today stays anchored while browsing; notes update immediately and survive lock/reload', async ({ page }) => {
  await createVault(page);
  await page.getByRole('button', { name: 'Previous month', exact: true }).click();
  await page.getByRole('button', { name: 'Check in today', exact: true }).click();
  await page.getByRole('button', { name: 'Note', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Add Note' });
  await expect(form.getByText('November 21, 2026', { exact: true })).toBeVisible();
  await form.getByLabel('Title (optional)', { exact: true }).fill('A quiet morning');
  await form.getByLabel('Content', { exact: true }).pressSequentially('Feeling rested.');
  await expect(form.getByLabel('Content', { exact: true })).toHaveValue('Feeling rested.');
  await form.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('1 entry today', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose month, October 2026' })).toBeVisible();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: TODAY }).click();
  await expect(page.getByRole('dialog', { name: TODAY })).toBeVisible();
  await page.getByRole('button', { name: 'Edit A quiet morning' }).click();
  await page.getByLabel('Content', { exact: true }).fill('Feeling rested after a walk.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Edit Note' })).toHaveCount(0);
  await page.reload();
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Unlock Vault', exact: true }).click();
  await page.getByRole('button', { name: TODAY }).click();
  await expect(page.getByText('Feeling rested after a walk.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit A quiet morning' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm Delete', exact: true }).click();
  await expect(page.getByText('1 entry today', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: TODAY })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit A quiet morning' })).toHaveCount(0);
});

test('a period check-in immediately updates the companion and the day marker', async ({ page }, testInfo) => {
  await createVault(page);
  await page.getByRole('button', { name: 'Check in today', exact: true }).click();
  await page.getByRole('button', { name: 'Period', exact: true }).click();
  await page.getByRole('button', { name: 'Medium', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Period logged today', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: TODAY })).toHaveAccessibleName(/period logged, Medium flow, cycle day 1/);
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator('body')).toHaveClass(theme);
    const marker = page.getByRole('button', { name: TODAY }).locator('.day-number');
    const colors = await marker.evaluate(element => {
      const style = getComputedStyle(element);
      return { text: style.color, fill: style.backgroundColor, ring: style.outlineStyle };
    });
    expect(colors.ring).toBe('solid');
    expect(contrastRatio(colors.text, colors.fill)).toBeGreaterThanOrEqual(4.5);
    await page.screenshot({ path: testInfo.outputPath(`companion-period-${theme}.png`), fullPage: true });
  }
});

test('a selected past day keeps its date and updates its marker without losing the browsed month', async ({ page }) => {
  await createVault(page, { monday: true, lastPeriod: '2026-11-10' });
  const grid = page.getByRole('group', { name: 'Days of the month' });
  await expect(grid.locator('.calendar-weekday').first()).toHaveText('Mon');
  // Monday-start November 2026 starts with October 26, unlike Sunday-start November 1.
  await expect(grid.getByRole('button').first()).toHaveAccessibleName(/October 26, 2026/);
  await page.getByRole('button', { name: /Choose month/ }).click();
  await page.getByLabel('Month', { exact: true }).selectOption('1');
  await page.getByLabel('Year', { exact: true }).selectOption('2024');
  await page.getByRole('button', { name: 'Show month' }).click();
  await page.getByRole('button', { name: /February 29, 2024/ }).click();
  await page.getByRole('button', { name: 'Log Note', exact: true }).click();
  await expect(page.getByRole('dialog').getByText('February 29, 2024', { exact: true })).toBeVisible();
  await page.getByLabel('Content', { exact: true }).fill('A leap-day memory.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: /February 29, 2024/ })).toHaveAccessibleName(/note logged/);
  await expect(page.getByRole('button', { name: 'Choose month, February 2024' })).toBeVisible();
  await expect(page.getByText('1 entry today', { exact: true })).toHaveCount(0);
});
