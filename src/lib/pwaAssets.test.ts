import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pwaOptions } from '../../vite.pwa';

const root = resolve(__dirname, '../..');

function readPublicAsset(path: string): Buffer {
  return readFileSync(resolve(root, 'public', path.replace(/^\//, '')));
}

/** Width and height from a PNG header; throws if the file is missing. */
function pngSize(path: string): string {
  const png = readPublicAsset(path);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

const manifest = pwaOptions.manifest || {};

// The host answers a missing file with index.html, so a wrong icon path fails
// silently: the app just cannot be installed.
describe('PWA assets', () => {
  it('has every manifest icon at its stated size, including those needed to install', () => {
    for (const icon of manifest.icons ?? []) expect(pngSize(icon.src), icon.src).toBe(icon.sizes);
    const plain = manifest.icons?.filter((icon) => !icon.purpose).map((icon) => icon.sizes);
    expect(plain).toEqual(expect.arrayContaining(['192x192', '512x512']));
  });

  it('precaches the texts, which are fetched at startup, also when offline', () => {
    expect(pwaOptions.workbox?.globPatterns).toContain('locales/**/*.json');
  });

  it('has the Home Screen icon that index.html names', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    const href = html.match(/rel="apple-touch-icon" href="([^"]+)"/)?.[1];
    expect(pngSize(href!)).toBe('180x180');
  });

  it('serves the SVG and raster favicons named in index.html', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    const { head } = new DOMParser().parseFromString(html, 'text/html');
    const favicon = (attributes: string) => head.querySelector(`link[rel="icon"]${attributes}`)?.getAttribute('href');

    expect(readPublicAsset(favicon('[type="image/svg+xml"][sizes="any"]')!).toString()).toMatch(/<svg\b/);
    for (const size of ['16x16', '32x32']) {
      expect(pngSize(favicon(`[type="image/png"][sizes="${size}"]`)!)).toBe(size);
    }
    expect(readPublicAsset(favicon('[type="image/x-icon"]')!).subarray(0, 4)).toEqual(Buffer.from([0, 0, 1, 0]));
  });
});
