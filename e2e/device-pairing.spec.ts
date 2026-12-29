import { expect, test, type Page } from '@playwright/test';
import { createVault, PASSWORD } from './helpers';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const password = (page: Page) => page.getByLabel('Password', { exact: true });

/** Replace the camera with a canvas that shows whatever `point` is given. */
async function installCamera(page: Page) {
  await page.addInitScript(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
    const context = canvas.getContext('2d')!;
    const tracks: MediaStreamTrack[] = [];
    Object.assign(window, {
      cameraIsOff: () => tracks.length > 0 && tracks.every((track) => track.readyState === 'ended'),
      pointCameraAt: async (png: string) => {
        const image = new Image();
        image.src = png;
        await image.decode();
        // A hand-held shot: tilted, a little out of focus, on a grey background
        context.fillStyle = 'gray';
        context.fillRect(0, 0, 1280, 720);
        context.save();
        context.translate(640, 360);
        context.rotate(0.1);
        context.filter = 'blur(0.7px)';
        context.drawImage(image, -280, -280, 560, 560);
        context.restore();
      },
    });
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream();
      tracks.push(...stream.getTracks());
      return stream;
    };
  });
}

/** Film the sender's screen until the receiver has everything. */
async function film(sender: Page, receiver: Page) {
  const code = sender.getByRole('img', { name: /Moving code/ });
  await expect(async () => {
    const png = `data:image/png;base64,${(await code.screenshot()).toString('base64')}`;
    await receiver.evaluate(
      (src) => (window as unknown as { pointCameraAt(src: string): Promise<void> }).pointCameraAt(src), png);
    await expect(receiver.getByText('Data received', { exact: true })).toBeVisible({ timeout: 150 });
  }).toPass({ intervals: [0], timeout: 45_000 });
}

test('a new device is set up by scanning the old one', async ({ page, browser }, testInfo) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /Add a device/ }).click();
  await expect(page.getByRole('img', { name: /web address/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('1-open.png') });
  await button(page, 'Next').click();

  await password(page).fill('not the password');
  await button(page, 'Show codes').click();
  await expect(page.getByRole('alert')).toContainText('Incorrect password');
  await expect(page.getByRole('img', { name: /Moving code/ })).toHaveCount(0);
  await password(page).fill(PASSWORD);
  await password(page).press('Enter');
  await expect(page.getByRole('img', { name: /Moving code/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('2-send.png') });

  const context = await browser.newContext(testInfo.project.use);
  const fresh = await context.newPage();
  const requests: string[] = [];
  await installCamera(fresh);
  await fresh.clock.setFixedTime(new Date('2026-11-21T12:00:00+01:00'));
  await fresh.goto('/');
  await button(fresh, 'Set up from another device').click();
  await expect(fresh.getByText('Looking for a code...')).toBeVisible();
  await fresh.screenshot({ path: testInfo.outputPath('3-scan.png') });
  fresh.on('request', (request) => {
    if (!request.url().startsWith('data:')) requests.push(request.url());
  });
  await film(page, fresh);
  await fresh.screenshot({ path: testInfo.outputPath('4-password.png') });
  expect(await fresh.evaluate(() => (window as unknown as { cameraIsOff(): boolean }).cameraIsOff())).toBe(true);

  await password(fresh).fill('not the password');
  await button(fresh, 'Set up this device').click();
  await expect(fresh.getByRole('alert')).toContainText('Incorrect password');
  await password(fresh).fill(PASSWORD);
  await button(fresh, 'Set up this device').click();
  const status = fresh.getByRole('heading', { name: 'Day 12 of your cycle' });
  await expect(status).toBeVisible();
  expect(requests, 'pairing uses no network').toEqual([]);

  // The copy stands on its own
  await fresh.reload();
  await password(fresh).fill(PASSWORD);
  await button(fresh, 'Unlock Vault').click();
  await expect(status).toBeVisible();
  await context.close();
});

test('without camera access the new device explains what to do', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.goto('/');
  await button(page, 'Set up from another device').click();
  await expect(page.getByRole('alert')).toContainText('Allow it in your browser');
  await button(page, 'Start without another device').click();
  await expect(button(page, 'Create Vault')).toBeVisible();
});
