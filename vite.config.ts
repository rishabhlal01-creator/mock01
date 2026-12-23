import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** The preview build is one HTML file for sandboxed hosts: no service worker, no split chunks. */
const preview = Boolean(process.env.VITE_HASH_ROUTER);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    !preview &&
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Mock Test: free exam practice',
          short_name: 'Mock Test',
          description: 'Free, open-source mock tests that show you what to study next.',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#faf9f7',
          theme_color: '#4f46e5',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Cache the whole app, fonts included, so tests work offline.
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: '/index.html',
        },
      }),
  ],
  build: preview ? { rolldownOptions: { output: { inlineDynamicImports: true } } } : {},
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
});
