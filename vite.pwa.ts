import type { VitePWAOptions } from 'vite-plugin-pwa'

/**
 * A new version downloads in the background and then waits. Only the user's
 * tap on the update banner activates it, because the reload that follows drops
 * unsaved input and, unless the user stays unlocked, locks the vault. See src/hooks/usePWAUpdate.ts, which is
 * the one place that registers the service worker.
 */
export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'prompt',
  manifest: {
    id: '/',
    name: 'Juno',
    short_name: 'Juno',
    description: 'Private period tracker - your data stays on your device',
    theme_color: '#e11d48',
    background_color: '#fff1f2',
    display: 'standalone',
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // The precache holds the whole app, so no runtime caching is needed
    // The texts are fetched at startup, so without them it would not open offline
    globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,woff2}', 'locales/**/*.json'],
    cleanupOutdatedCaches: true,
    clientsClaim: true,
    maximumFileSizeToCacheInBytes: 3000000, // 3MB to accommodate libsodium
  },
}
