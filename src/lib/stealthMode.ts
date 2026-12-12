export const STEALTH_MODE_STORAGE_KEY = 'voyexa_stealth_mode_v1';

export const STEALTH_MODE_DISCLAIMER =
  'Stealth Mode hides your social presence, but does not encrypt device-level data. Use the Vault for sensitive documents.';

export const STEALTH_LOCATION_BLOCKED_NOTICE =
  'Location features (Near Me alerts & Safety Check-In GPS) are disabled while Stealth Mode is active.';

export function readSavedStealthMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(STEALTH_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistStealthMode(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STEALTH_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function applyStealthModeToDocument(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (enabled) {
    root.classList.add('stealth-mode');
    root.setAttribute('data-stealth-mode', 'on');
  } else {
    root.classList.remove('stealth-mode');
    root.removeAttribute('data-stealth-mode');
  }
}
