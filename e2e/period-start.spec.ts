import { expect, test, type Page } from '@playwright/test';
import { createVault, TODAY } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const nov = (page: Page, day: number) => page.getByRole('button', { name: new RegExp(`November ${day}, 2026`) });

test('a wrong setup date can be corrected and deleted from its day', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  await expect(nov(page, 10)).toHaveAccessibleName(/period start/);
  await nov(page, 10).click();
  await button(page, 'Edit period start').click();
  await page.getByLabel('Start date', { exact: true }).fill('2026-11-12');
  await button(page, 'Save').click();

  // The sheet follows the entry to its new day.
  await expect(page.getByRole('dialog', { name: /November 12, 2026/ })).toBeVisible();
  await expect(button(page, 'Edit period start')).toBeVisible();
  await button(page, 'Close').click();
  await expect(page.getByRole('heading', { name: 'Day 10 of your cycle' })).toBeVisible();
  await expect(nov(page, 10)).not.toHaveAccessibleName(/period start|cycle day/);

  await nov(page, 12).click();
  await button(page, 'Edit period start').click();
  await button(page, 'Delete').click();
  await button(page, 'Confirm Delete').click();
  await expect(page.getByRole('dialog', { name: /November 12, 2026/ })).toBeVisible();
  await expect(button(page, 'Edit period start')).toHaveCount(0);
  await button(page, 'Close').click();
  await expect(page.getByRole('heading', { name: "Let's get to know your cycle" })).toBeVisible();
});

test('changing the setup date can be cancelled, and a future date is refused', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  await nov(page, 10).click();
  await button(page, 'Edit period start').click();
  await page.getByLabel('Start date', { exact: true }).fill('2026-11-28');
  await button(page, 'Save').click();
  await expect(page.getByRole('alert')).toContainText('future');
  await button(page, 'Cancel').click();
  await button(page, 'Discard').click();
  await expect(button(page, 'Edit period start')).toBeFocused();
  await button(page, 'Close').click();
  await expect(page.getByRole('heading', { name: 'Day 12 of your cycle' })).toBeVisible();
});

test('a late period says so and can be logged from the home card', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-10-21' });
  await expect(page.getByText(/3 days later than estimated/)).toBeVisible();
  await button(page, 'Log period').click();
  await expect(page.getByRole('dialog', { name: 'Log Period' })).toBeVisible();
  await button(page, 'Medium').click();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Period logged today' })).toBeVisible();
  await expect(page.getByRole('button', { name: TODAY })).toHaveAccessibleName(/cycle day 1$/);
  await expect(button(page, 'Log period')).toHaveCount(0);
});
