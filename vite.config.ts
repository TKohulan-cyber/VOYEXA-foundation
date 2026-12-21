import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Dev-only safeguard: vite-plugin-pwa still resolves /@vite-plugin-pwa/pwa-entry-point-loaded
      // even when devOptions.enabled is false, and its registerDevSW() unconditionally calls
      // import.meta.hot.send('vite-pwa-plugin:dev-ready'), throwing SendBeforeConnectError when HMR
      // is disabled or disconnected. Serve a harmless no-op module in dev only; production builds are unaffected.
      {
        name: 'stub-pwa-dev-sw-entrypoint',
        apply: 'serve',
        enforce: 'pre',
        resolveId(id: string) {
          const cleanId = id.split('?')[0];
          if (cleanId === '/@vite-plugin-pwa/pwa-entry-point-loaded') {
            return '\0voyexa:noop-pwa-dev-sw';
          }
        },
        load(id: string) {
          if (id === '\0voyexa:noop-pwa-dev-sw') {
            return 'export default function registerDevSW() {}\n';
          }
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url ?? '').split('?')[0];
            if (urlPath === '/@vite-plugin-pwa/pwa-entry-point-loaded') {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end('export default function registerDevSW() {}\n');
              return;
            }
            next();
          });
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'sw-notifications.js'],
        manifest: {
          id: '/',
          name: 'VOYEXA — Global Travel & Lifestyle Platform',
          short_name: 'VOYEXA',
          description: 'One World. One Platform. Endless Possibilities. Offline-ready travel discovery, Global Map, itinerary planner, multi-currency budget, and free traveller community.',
          theme_color: '#0B1F3B',
          background_color: '#F5F7FA',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          importScripts: ['/sw-notifications.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          clientsClaim: true,
          skipWaiting: true,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/([a-c]\.)?tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'voyexa-osm-tiles',
                expiration: {
                  maxEntries: 2000,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          // Keep VitePWA dev SW disabled in dev middleware mode:
          // vite-plugin-pwa's registerDevSW calls import.meta.hot.send(), which throws
          // TypeError: Cannot read properties of undefined (reading 'send') when HMR is disabled/proxied.
          // Production builds (npm run build) still generate the full Workbox SW + sw-notifications.js.
          enabled: false,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
