import { expect, test } from '@playwright/test';
import { createVault, TODAY } from './helpers';

test('both period shortcuts edit the same entry and deleting it in History clears predictions', async ({ page }) => {
  await createVault(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const today = page.getByRole('button', { name: TODAY });
  const edit = page.getByRole('dialog', { name: 'Edit Period' });

  await button('Check in today').click();
  await button('Period').click();
  await button('Add a note').click();
  await button('Light').click();
  await page.getByPlaceholder('Any additional notes...').fill('Before work');
  await button('Save').click();
  await expect(today).toHaveAccessibleName(/Light flow, cycle day 1/);

  await button('Check in today').click();
  await button('Period').click();
  await expect(edit).toBeVisible();
  await expect(button('Light')).toHaveAttribute('aria-pressed', 'true');
  await expect(edit.getByPlaceholder('Any additional notes...')).toHaveValue('Before work');
  await button('Heavy').click();
  await button('Save').click();
  await expect(today).toHaveAccessibleName(/Heavy flow, cycle day 1/);
  await expect(page.getByText('1 entry today', { exact: true })).toBeVisible();

  await today.click();
  await button('Log Period').click();
  await expect(edit).toBeVisible();
  await expect(button('Heavy')).toHaveAttribute('aria-pressed', 'true');
  await button('Cancel').click();
  await button('Close').click();

  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByText('Cycle 1', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'History' }).click();
  await expect(button('Edit Period entry')).toHaveCount(1);
  await button('Edit Period entry').click();
  await button('Delete').click();
  await button('Confirm Delete').click();
  await expect(page.getByText('No records found.')).toBeVisible();
  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByText('Start logging your period to see insights and predictions.')).toBeVisible();
  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page.getByRole('heading', { name: "Let's get to know your cycle" })).toBeVisible();
  await expect(today).not.toHaveAccessibleName(/period logged|cycle day/);
});

test('removing a later period reopens the cycle supplied during setup', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const original = page.getByRole('heading', { name: 'Day 12 of your cycle' });
  await expect(original).toBeVisible();
  await button('Check in today').click();
  await button('Period').click();
  await button('Medium').click();
  await expect(page.getByRole('button', { name: TODAY })).toHaveAccessibleName(/cycle day 1$/);
  await page.getByRole('button', { name: TODAY }).click();
  await button('Log Period').click();
  await button('Delete').click();
  await button('Confirm Delete').click();
  await expect(original).toBeVisible();
  await expect(page.getByText('Next period in about 17 days.')).toBeVisible();
});

test('backdating a range updates earlier days and a conflicting range keeps the draft', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-11-21' });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const start = page.getByRole('button', { name: /November 2, 2026/ });
  await start.click();
  await button('Log Period').click();
  await button('Multiple Days').click();
  await page.getByLabel('End Date', { exact: true }).fill('2026-11-04');
  await button('Medium').click();
  await button('Save').click();
  await button('Close').click();
  await expect(start).toHaveAccessibleName(/Medium flow, cycle day 1$/);
  await expect(page.getByRole('button', { name: /November 4, 2026/ })).toHaveAccessibleName(/Medium flow, cycle day 3$/);
  await expect(page.getByRole('button', { name: TODAY })).toHaveAccessibleName(/cycle day 1$/);

  const first = page.getByRole('button', { name: /November 1, 2026/ });
  await first.click();
  await button('Log Period').click();
  await button('Multiple Days').click();
  await page.getByLabel('End Date', { exact: true }).fill('2026-11-02');
  await button('Heavy').click();
  await button('Save').click();
  await expect(page.getByRole('alert')).toContainText('already logged');
  await expect(page.getByLabel('End Date', { exact: true })).toHaveValue('2026-11-02');
  await button('Cancel').click();
  await button('Discard').click();
  await button('Close').click();
  await expect(first).not.toHaveAccessibleName(/period logged/);
  await expect(start).toHaveAccessibleName(/Medium flow, cycle day 1$/);
  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByText('Cycle 1', { exact: true })).toHaveCount(1);
  await expect(page.getByText('Cycle 2', { exact: true })).toBeVisible();
  await expect(page.getByText('3 day period', { exact: true })).toBeVisible();
});
