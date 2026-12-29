import { expect, test } from '@playwright/test';
import { reachLastPeriodStep } from './helpers';

test('Calendar marks five estimated days across the clock change and both views recognize a passed estimate', async ({ page }) => {
  await reachLastPeriodStep(page);
  await page.clock.setSystemTime(new Date('2026-11-17T23:58:00+01:00'));
  await page.getByLabel('Start date', { exact: true }).fill('2026-10-20');
  await page.getByRole('button', { name: 'Complete Setup' }).click();
  await expect(page.getByText('Your period may start today.')).toBeVisible();

  const grid = page.getByRole('group', { name: 'Days of the month' });
  const estimatedDays = grid.getByRole('button', { name: /predicted period/ });
  await expect(estimatedDays).toHaveCount(5);
  await expect(estimatedDays.first()).toHaveAccessibleName(/November 17, 2026/);
  await expect(estimatedDays.last()).toHaveAccessibleName(/November 21, 2026/);

  await page.clock.fastForward(120_000);
  await expect(page.getByText(/1 day later than estimated/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Day 30 of your cycle' })).toBeVisible();
  await expect(grid.getByRole('button', { name: /November 18, 2026, today/ })).toHaveAttribute('aria-current', 'date');
  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByText('Estimated Period Start', { exact: true })).toBeVisible();
  await expect(page.getByText('Passed', { exact: true })).toBeVisible();
});
