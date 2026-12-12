import { useEffect, useSyncExternalStore } from 'react';
import {
  detectIOSDevice,
  getPwaSnapshot,
  initPwaLifecycle,
  subscribePwaSnapshot,
  triggerPwaInstallPrompt,
} from '../lib/pwa';

export function usePWAInstall() {
  useEffect(() => {
    initPwaLifecycle();
  }, []);

  const state = useSyncExternalStore(subscribePwaSnapshot, getPwaSnapshot, getPwaSnapshot);
  const isIOSDevice = detectIOSDevice();

  return {
    isInstallable: Boolean(state.deferredPrompt) && !state.isInstalled,
    isInstalled: state.isInstalled,
    isIOS: isIOSDevice && !state.isInstalled,
    swActive: state.swActive,
    offlineReady: state.offlineReady,
    installApp: triggerPwaInstallPrompt,
  };
}
