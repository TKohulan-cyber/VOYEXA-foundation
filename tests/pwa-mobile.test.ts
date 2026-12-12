import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSignedOutCleanState, createDefaultState } from '../src/lib/storage.ts';

const ROOT = path.resolve(process.cwd());

describe('VOYEXA Stage 3D — Mobile UX, Offline PWA & Debug Error Hygiene', () => {
  it('keeps combined mobile sticky TopNav + MobileBottomNav height strictly below 15% of standard 375x667 viewport with >=44px touch targets', () => {
    const topNavSrc = fs.readFileSync(path.join(ROOT, 'src/components/TopNav.tsx'), 'utf8');
    const bottomNavSrc = fs.readFileSync(path.join(ROOT, 'src/components/MobileBottomNav.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');

    // Mobile TopNav = h-12 (48px), MobileBottomNav = h-[50px] (50px) -> 98px total
    assert.ok(topNavSrc.includes('h-12'), 'TopNav must use compact 48px (h-12) height on mobile');
    assert.ok(bottomNavSrc.includes('h-[50px]'), 'MobileBottomNav must use 50px height on mobile');
    const combinedPx = 48 + 50;
    const minStandardMobileHeight = 667; // iPhone SE / standard 375px mobile viewport
    assert.ok(
      combinedPx / minStandardMobileHeight < 0.15,
      `Combined sticky height (${combinedPx}px) must be < 15% of ${minStandardMobileHeight}px`
    );

    // Every mobile tab button must guarantee >= 44x44px touch target
    assert.ok(
      bottomNavSrc.includes('min-h-[44px] min-w-[44px]'),
      'MobileBottomNav tabs must enforce min-h-[44px] min-w-[44px]'
    );
    assert.ok(
      topNavSrc.includes('min-h-[44px] min-w-[44px]'),
      'TopNav mobile controls must enforce min-h-[44px] min-w-[44px]'
    );

    // Floating VOYEXA AI button stays compact 48x48px circle on mobile and hides when drawer is open
    assert.ok(appSrc.includes('{!aiOpen && ('), 'AI floating trigger should hide when drawer is open');
    assert.ok(appSrc.includes('h-12 w-12'), 'AI floating trigger should use compact 48x48px circle on mobile');
  });

  it('configures Workbox Service Worker caching for app shell + OpenStreetMap tiles while protecting /api/* routes', () => {
    const viteCfg = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf8');
    const pwaSrc = fs.readFileSync(path.join(ROOT, 'src/lib/pwa.ts'), 'utf8');
    const mapSrc = fs.readFileSync(path.join(ROOT, 'src/components/GlobalMapView.tsx'), 'utf8');

    assert.ok(viteCfg.includes("cacheName: 'voyexa-osm-tiles'"), 'Workbox must cache OpenStreetMap tiles');
    assert.ok(viteCfg.includes('tile\\.openstreetmap\\.org'), 'Workbox regex must match OpenStreetMap tile URLs');
    assert.ok(viteCfg.includes('navigateFallbackDenylist: [/^\\/api\\//]'), 'Workbox must never hijack /api/*');
    assert.ok(viteCfg.includes('clientsClaim: true'), 'Workbox must claim clients immediately');
    assert.ok(viteCfg.includes('skipWaiting: true'), 'Workbox must skip waiting for immediate updates');

    assert.ok(mainSrc.includes('initPwaLifecycle()'), 'main.tsx must initialize PWA lifecycle on startup');
    assert.ok(pwaSrc.includes('beforeinstallprompt'), 'pwa.ts must capture beforeinstallprompt at startup');
    assert.ok(pwaSrc.includes('registerSW'), 'pwa.ts must register the Workbox service worker');
    assert.ok(
      mapSrc.includes('L.tileLayer(OSM_STANDARD_TILE_TEMPLATE') ||
        mapSrc.includes("L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png'"),
      'GlobalMapView should use standard free OpenStreetMap tile URL matching offline tile cache'
    );
  });

  it('provides compliant PWA manifest icons on disk, iOS Safari metadata, high-contrast Offline Banner, and Profile iOS instructions', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const topNavSrc = fs.readFileSync(path.join(ROOT, 'src/components/TopNav.tsx'), 'utf8');
    const profileSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProfileBusinessView.tsx'), 'utf8');

    for (const iconFile of [
      'public/pwa-192x192.png',
      'public/pwa-512x512.png',
      'public/pwa-maskable-512x512.png',
      'public/apple-touch-icon.png',
      'public/icon.svg',
    ]) {
      assert.ok(fs.existsSync(path.join(ROOT, iconFile)), `Missing required PWA icon asset: ${iconFile}`);
    }

    assert.ok(indexHtml.includes('apple-touch-icon.png'), 'index.html must include PNG apple-touch-icon');
    assert.ok(indexHtml.includes('apple-mobile-web-app-capable'), 'index.html must include iOS web-app meta');
    assert.ok(topNavSrc.includes('Offline Mode:'), 'TopNav must display a high-visibility Offline Mode banner');
    assert.ok(
      profileSrc.includes('Add to Home Screen'),
      'ProfileBusinessView must provide accessible iOS Safari Add to Home Screen instructions'
    );
  });

  it('returns strictly user-friendly AI error messages without leaking raw Gemini SDK details to clients', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');

    assert.ok(
      serverSrc.includes("error: 'VOYEXA AI is temporarily unavailable. Please try again.'"),
      'server.ts must return user-friendly AI chat fallback error'
    );
    assert.ok(
      !serverSrc.includes("error: 'Gemini failed'"),
      'server.ts must not send raw debug "Gemini failed" responses to the browser'
    );
    assert.ok(
      serverSrc.includes("console.error('Gemini API Error (/api/ai/chat):', error);"),
      'server.ts must preserve detailed server-side console.error diagnostics'
    );
  });

  it('wipes personal user data cleanly on Sign Out while preserving non-personal offline caches', () => {
    const signedInState = createDefaultState();
    signedInState.profile.signedIn = true;
    signedInState.profile.id = 'uid-real-user';
    signedInState.profile.displayName = 'Private User';
    signedInState.vaultDocs = [
      {
        id: 'vault-secret',
        title: 'Passport Copy',
        category: 'Identity Note',
        ciphertextBase64: 'abc',
        ivBase64: 'def',
        saltBase64: 'ghi',
        mimeType: 'text/plain',
        createdAt: '2026-11-22T00:00:00Z',
      },
    ];
    signedInState.offlineAreas = [
      {
        id: 'offline-kyoto',
        destinationId: 'kyoto',
        destinationName: 'Kyoto, Japan',
        savedAt: '2026-11-22T00:00:00Z',
        placeCount: 5,
        zoomBoundsLabel: 'Zoom 12–13',
      },
    ];

    const cleaned = buildSignedOutCleanState(signedInState);
    assert.equal(cleaned.profile.signedIn, false);
    assert.notEqual(cleaned.profile.id, 'uid-real-user');
    assert.equal(cleaned.vaultDocs.length, 0);
    assert.equal(cleaned.appointmentRequests.length, 0);
    assert.equal(cleaned.offlineAreas.length, 1);
  });

  it('provides polished empty states, long-text truncation safety, and accurate Blueprint v2.6.7 governance docs', () => {
    const communitySrc = fs.readFileSync(path.join(ROOT, 'src/components/CommunityView.tsx'), 'utf8');
    const tripsSrc = fs.readFileSync(path.join(ROOT, 'src/components/TripsView.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    const blueprintDoc = fs.readFileSync(path.join(ROOT, 'docs/voyexa-blueprint-v2.6.7.md'), 'utf8');
    const readmeDoc = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');

    assert.ok(communitySrc.includes('You are not following any travellers yet'));
    assert.ok(communitySrc.includes('line-clamp-4') && communitySrc.includes('break-words'));
    assert.ok(tripsSrc.includes('Ready to plan your next journey?'));
    assert.ok(tripsSrc.includes('line-clamp-2 break-words'));
    assert.ok(appSrc.includes('clearUserLocalData'));

    for (const doc of [blueprintDoc, readmeDoc]) {
      assert.ok(doc.includes('FOUNDATION PROTOTYPE ACTIVE'));
      assert.ok(doc.includes('gemini-3.1-flash-lite'));
      assert.ok(doc.includes('Known Sandbox Limitations'));
      assert.ok(doc.includes('DEC-11') && doc.includes('DEC-17') && doc.includes('DEC-18'));
    }
  });
});
