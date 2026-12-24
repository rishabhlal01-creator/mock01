import { cpSync } from 'node:fs';
import { basename } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** The preview build is one HTML file for sandboxed hosts: no service worker, no split chunks. */
const preview = Boolean(process.env.VITE_HASH_ROUTER);
/** Where the site lives: "/" normally, "/mock01/" on GitHub Pages (see build:pages). */
const base = process.env.BASE_PATH ?? '/';

// The reader for photos, copied from its packages so nothing is loaded from another site.
// A browser downloads one engine of the three, whichever it can run.
if (!preview) {
  for (const file of [
    'tesseract.js/dist/worker.min.js',
    ...['lstm', 'simd-lstm', 'relaxedsimd-lstm'].map((x) => `tesseract.js-core/tesseract-core-${x}.wasm.js`),
    '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  ])
    cpSync(`node_modules/${file}`, `public/ocr/${basename(file)}`);
}

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    !preview &&
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Mock Analysis: see where you lose marks',
          short_name: 'Mock Analysis',
          description: 'Add any mock or exam result and see what to study next.',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#3b4238',
          theme_color: '#3b4238',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Cache the whole app, fonts included, so tests work offline.
          globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
          navigateFallback: `${base}index.html`,
          // Big and only for photos and PDFs, so kept after the first use instead of downloaded by everyone.
          globIgnores: ['ocr/**', 'assets/pdf*'],
          runtimeCaching: [{ urlPattern: /\/(ocr|assets)\/(worker|tesseract|eng|pdf)[^/]*$/, handler: 'CacheFirst', options: { cacheName: 'photo-reader', expiration: { maxEntries: 8 } } }],
        },
      }),
  ],
  build: preview ? { assetsInlineLimit: 10_000_000, rolldownOptions: { output: { inlineDynamicImports: true } } } : {},
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
});
