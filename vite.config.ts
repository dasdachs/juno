import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { beerLocalFonts } from './vite.beerFonts'
import { pwaOptions } from './vite.pwa'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { resolveBuildLabel } from './scripts/ci/build-label.mjs'
import { resolveReleaseNotes } from './scripts/ci/release-notes.mjs'

export default defineConfig({
  define: {
    __JUNO_BUILD_LABEL__: JSON.stringify(resolveBuildLabel(process.env)),
    __JUNO_RELEASE_NOTES__: JSON.stringify(resolveReleaseNotes(process.env, __dirname)),
  },
  plugins: [
    react(),
    beerLocalFonts(),
    VitePWA(pwaOptions),
  ],
  resolve: {
    alias: {
      'libsodium-wrappers-sumo': path.resolve(__dirname, 'node_modules/libsodium-wrappers-sumo/dist/modules-sumo/libsodium-wrappers.js'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{js,ts,tsx}'],
    // Argon2id (128 MB) is deliberately slow; allow for it on loaded CI machines
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage',
      // UI flows are proven by Playwright (e2e/); unit coverage is for the logic beneath
      include: ['src/{vault,lib,services,contexts}/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts', '**/*.{test,spec}.{ts,tsx}'],
      thresholds: {
        lines: 60,
        functions: 60,
        branches: 50,
        statements: 60,
      },
    },
  },
})
