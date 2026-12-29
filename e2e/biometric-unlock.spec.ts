import { expect, test, type Page } from '@playwright/test';
import { createVault, PASSWORD } from './helpers';

// Passkeys need a domain name; an IP address is refused
test.use({ baseURL: 'http://localhost:4173' });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const biometric = 'Unlock with fingerprint or face';
const toggle = (page: Page) => page.getByRole('switch', { name: biometric });

/** A phone's built-in passkey store, with a finger always on the sensor. */
async function addSensor(page: Page) {
  const client = await page.context().newCDPSession(page);
  await client.send('WebAuthn.enable');
  const { authenticatorId } = await client.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasPrf: true,
      hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true,
    },
  });
  return (isUserVerified: boolean) =>
    client.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified });
}

test('the vault opens with a fingerprint once turned on, and the password still works', async ({ page }, testInfo) => {
  const recogniseFinger = await addSensor(page);
  await createVault(page);
  await page.getByRole('link', { name: 'Settings' }).click();

  await toggle(page).locator('..').click();
  await page.getByLabel('Juno password').fill('not the password');
  await button(page, 'Continue').click();
  await expect(page.getByRole('alert')).toContainText('Incorrect password');
  await page.screenshot({ path: testInfo.outputPath('1-password.png') });
  await page.getByLabel('Juno password').fill(PASSWORD);
  await button(page, 'Continue').click();
  await button(page, 'Turn on').click();
  await expect(toggle(page)).toBeChecked();
  await page.screenshot({ path: testInfo.outputPath('2-on.png') });

  await page.goto('/');
  await button(page, biometric).click();
  await expect(button(page, 'Next month')).toBeVisible();

  // The simulated sensor blocks itself after a refusal, so this comes last
  await page.reload();
  await recogniseFinger(false);
  await button(page, biometric).click();
  await expect(page.getByRole('alert')).toContainText('use your password');
  await page.screenshot({ path: testInfo.outputPath('3-refused.png') });
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await button(page, 'Unlock Vault').click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await toggle(page).locator('..').click();
  await expect(toggle(page)).not.toBeChecked();
  await page.reload();
  await expect(button(page, 'Unlock Vault')).toBeVisible();
  await expect(button(page, biometric)).toHaveCount(0);
});
