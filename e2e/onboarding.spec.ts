import { expect, test } from '@playwright/test';
import { PASSWORD, reachLastPeriodStep } from './helpers';

// Date-only strings parsed as UTC would land on the previous day here.
test.use({ timezoneId: 'America/Los_Angeles' });

test('vault creation can reveal and hide both password fields', async ({ page }) => {
  await page.goto('/');
  const password = page.getByLabel('Password', { exact: true });
  const confirmation = page.getByLabel('Confirm Password', { exact: true });
  await password.fill(PASSWORD);
  await confirmation.fill(PASSWORD);
  await expect(password).toHaveAttribute('type', 'password');
  await expect(confirmation).toHaveAttribute('type', 'password');

  await page.getByRole('button', { name: 'Show password', exact: true }).click({ timeout: 5000 });
  await expect(password).toHaveAttribute('type', 'text');
  await expect(confirmation).toHaveAttribute('type', 'text');

  await page.getByRole('button', { name: 'Hide password', exact: true }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(confirmation).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue(PASSWORD);
  await expect(confirmation).toHaveValue(PASSWORD);
});

test('the chosen local date survives setup and reopening the vault', async ({ page }) => {
  await reachLastPeriodStep(page);
  const date = page.getByLabel('Start date', { exact: true });
  await date.fill('2026-11-10');
  await expect(date).toHaveValue('2026-11-10');
  await expect(page.getByText('November 10, 2026', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Complete Setup' }).click();
  const status = page.getByRole('heading', { name: 'Day 12 of your cycle' });
  await expect(status).toBeVisible();
  await page.reload();
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Unlock Vault' }).click();
  await expect(status).toBeVisible();
  await expect(page.getByRole('button', { name: /November 10, 2026/ })).toHaveAccessibleName(/cycle day 1$/);
});

test('skipping after picking a date leaves Calendar and Insights without a cycle', async ({ page }) => {
  await reachLastPeriodStep(page);
  await page.getByLabel('Start date', { exact: true }).fill('2026-11-10');
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.getByRole('heading', { name: "Let's get to know your cycle" })).toBeVisible();
  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByText('Start logging your period to see insights and predictions.')).toBeVisible();
});
