import { test, expect } from '@playwright/test';
import { createVault, TODAY } from './helpers';

test('days are one tab stop, arrow navigable, and dialogs restore keyboard focus', async ({ page }) => {
  await createVault(page, { lastPeriod: '2026-11-10' });
  const today = page.getByRole('button', { name: TODAY });
  await page.getByRole('button', { name: 'Next month', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(today).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  const previousDay = page.getByRole('button', { name: /Friday, November 20, 2026/ });
  await expect(previousDay).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: /November 20, 2026/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(previousDay).toBeFocused();
  await page.keyboard.press('Tab');
  const guideButton = page.getByRole('button', { name: 'About the calendar markers' });
  await expect(guideButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'A guide to your days' })).toBeVisible();
  await expect(page.getByText(/not confirmed dates/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guideButton).toBeFocused();
  const picker = page.getByRole('button', { name: /Choose month/ });
  await picker.focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('Month', { exact: true }).selectOption('0');
  await page.keyboard.press('Escape');
  await expect(picker).toBeFocused();
  await expect(picker).toHaveAccessibleName('Choose month, November 2026');
});

test('light and dark layouts stay usable with small screens and larger text', async ({ page }, testInfo) => {
  const remoteRequests: string[] = [];
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== '127.0.0.1') {
      remoteRequests.push(request.url());
    }
  });
  await createVault(page, { lastPeriod: '2026-11-10' });
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator('body')).toHaveClass(theme);
    await page.getByRole('button', { name: 'Next month', exact: true }).click();
    const estimatedDay = page.getByRole('button', { name: /December 8, 2026/ });
    await expect(estimatedDay).toHaveAccessibleName(/predicted period/);
    await expect(estimatedDay.locator('.day-number')).toHaveCSS('border-top-style', 'dashed');
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath(`companion-${theme}.png`), fullPage: true });
    await page.screenshot({ path: testInfo.outputPath(`companion-${theme}-viewport.png`) });
  }
  expect(remoteRequests).toEqual([]);

  // Check real element bounds as main's overflow:clip can hide overflow from scrollWidth.
  for (const [width, textSize] of [[320, 16], [393, 24], [393, 32], [768, 16]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, textSize);
    const measurements = await page.locator('.cycle-page').evaluate(root => {
      const boxes = Array.from(root.querySelectorAll('button, h1, h2')).map(element => {
        const box = element.getBoundingClientRect();
        return { label: element.getAttribute('aria-label') || element.textContent, left: box.left, right: box.right };
      });
      return { boxes, width: innerWidth, scrollWidth: document.documentElement.scrollWidth };
    });
    expect(measurements.scrollWidth).toBeLessThanOrEqual(width);
    for (const box of measurements.boxes) {
      expect(box.left, `${width}px ${box.label} left`).toBeGreaterThanOrEqual(0);
      expect(box.right, `${width}px ${box.label} right`).toBeLessThanOrEqual(width);
    }
    // Allow BeerCSS's responsive padding transition to settle, without fixed sleeps.
    await expect.poll(() => page.locator('.calendar-day').evaluateAll(days =>
      Math.min(...days.map(day => day.getBoundingClientRect().width)),
    )).toBeGreaterThanOrEqual(width === 320 ? 40 : 44);
    await expect.poll(() => page.locator('.calendar-day').evaluateAll(days =>
      Math.min(...days.map(day => day.getBoundingClientRect().height)),
    )).toBeGreaterThanOrEqual(48);
    const markersFit = await page.locator('.calendar-day').evaluateAll(days => days.every(day =>
      day.querySelector('.day-number')!.getBoundingClientRect().width <= day.getBoundingClientRect().width,
    ));
    expect(markersFit).toBe(true);
    await page.getByRole('button', { name: 'About the calendar markers' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'About the calendar markers' })).toBeInViewport();
    await page.getByRole('button', { name: 'About the calendar markers' }).click();
    await expect(page.getByRole('dialog', { name: 'A guide to your days' })).toBeVisible();
    await page.keyboard.press('Escape');
    if (width === 320) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath('companion-320-dark.png'), fullPage: true });
    }
    await page.getByRole('button', { name: 'View today', exact: true }).click();
    const tiles = page.getByRole('dialog').locator('.tile');
    const tileSizes = await tiles.evaluateAll(elements => elements.map(element => {
      const label = element.querySelector('span')!.getBoundingClientRect();
      const tile = element.getBoundingClientRect();
      return { width: tile.width, labelFits: label.left >= tile.left && label.right <= tile.right };
    }));
    for (const tile of tileSizes) {
      expect(tile.width).toBeGreaterThanOrEqual(44);
      expect(tile.labelFits).toBe(true);
    }
    await page.keyboard.press('Escape');
  }
});
