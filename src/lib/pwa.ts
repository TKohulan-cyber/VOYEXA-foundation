import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

export interface PwaSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  swActive: boolean;
  offlineReady: boolean;
}

export const OSM_TILE_CACHE_NAME = 'voyexa-osm-tiles';

type Listener = () => void;

const listeners = new Set<Listener>();
let initialized = false;

let snapshot: PwaSnapshot = {
  deferredPrompt: null,
  isInstalled: false,
  swActive: false,
  offlineReady: false,
};

function emitChange() {
  listeners.forEach((listener) => listener());
}

function updateSnapshot(patch: Partial<PwaSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  emitChange();
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function detectIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isClassicIOS =
    /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
  const isIPadOSDesktopUA =
    navigator.platform === 'MacIntel' && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOSDesktopUA;
}

export function initPwaLifecycle(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  updateSnapshot({
    isInstalled: detectStandaloneMode(),
    swActive: Boolean(navigator.serviceWorker?.controller),
  });

  // Capture beforeinstallprompt immediately at startup so it is never missed before Profile mounts
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    updateSnapshot({
      deferredPrompt: event as BeforeInstallPromptEvent,
      isInstalled: false,
    });
  });

  window.addEventListener('appinstalled', () => {
    updateSnapshot({
      deferredPrompt: null,
      isInstalled: true,
    });
  });

  // Keep standalone detection in sync if display-mode media query changes
  const standaloneMedia = window.matchMedia('(display-mode: standalone)');
  if (typeof standaloneMedia.addEventListener === 'function') {
    standaloneMedia.addEventListener('change', (e) => {
      if (e.matches) {
        updateSnapshot({ isInstalled: true, deferredPrompt: null });
      }
    });
  }

  // Register Workbox Service Worker for app-shell precaching & OSM tile offline caching
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      updateSnapshot({ swActive: Boolean(navigator.serviceWorker.controller) });
    });

    if (!import.meta.env.DEV) {
      try {
        registerSW({
          immediate: true,
          onOfflineReady() {
            updateSnapshot({ offlineReady: true, swActive: true });
          },
          onRegisteredSW(_swUrl, registration) {
            if (registration) {
              updateSnapshot({
                swActive: Boolean(registration.active || navigator.serviceWorker.controller),
              });
            }
          },
          onRegisterError(err) {
            console.warn('VOYEXA Service Worker registration skipped:', err);
          },
        });
      } catch {
        // Non-blocking in restricted iframe/sandbox contexts
      }
    }
  }
}

export function subscribePwaSnapshot(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPwaSnapshot(): PwaSnapshot {
  return snapshot;
}

export async function triggerPwaInstallPrompt(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const promptEvent = snapshot.deferredPrompt;
  if (!promptEvent) return 'unavailable';
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  if (outcome === 'accepted') {
    updateSnapshot({ deferredPrompt: null, isInstalled: true });
  }
  return outcome;
}

export async function getCachedOsmTileCount(): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const cache = await window.caches.open(OSM_TILE_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}

export async function ensureNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) {
      updateSnapshot({ swActive: Boolean(existing.active || navigator.serviceWorker.controller) });
      return existing;
    }
    const registered = await navigator.serviceWorker.register('/sw-notifications.js', {
      scope: '/',
    });
    updateSnapshot({ swActive: Boolean(registered.active || registered.installing || registered.waiting) });
    return registered;
  } catch {
    return null;
  }
}
