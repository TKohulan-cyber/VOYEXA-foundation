import { Place } from '../types/voyexa';
import { haversineDistanceKm } from './routeOptimizer';

export const NEAR_ME_RADIUS_METERS = 500;
export const NEAR_ME_THROTTLE_MS = 60_000;
export const NEAR_ME_PLACE_COOLDOWN_MS = 10 * 60_000;
export const NEAR_ME_PREF_KEY = 'voyexa_near_me_alerts_enabled_v1';
export const NEAR_ME_PRIVACY_NOTICE =
  'Your location stays on your device and is never uploaded.';

export type GeolocationPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface NearbySavedPlaceMatch {
  place: Place;
  distanceMeters: number;
  message: string;
}

export function isGeolocationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'geolocation' in navigator &&
    typeof navigator.geolocation?.watchPosition === 'function'
  );
}

export function readNearMeAlertsEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(NEAR_ME_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistNearMeAlertsEnabled(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(NEAR_ME_PREF_KEY, enabled ? 'true' : 'false');
    }
  } catch {
    // Ignore restricted storage environments
  }
}

export async function queryGeolocationPermissionState(): Promise<GeolocationPermissionState> {
  if (!isGeolocationSupported()) return 'unsupported';
  try {
    if (
      typeof navigator !== 'undefined' &&
      'permissions' in navigator &&
      typeof navigator.permissions?.query === 'function'
    ) {
      const status = await navigator.permissions.query({
        name: 'geolocation' as PermissionName,
      });
      if (
        status.state === 'granted' ||
        status.state === 'denied' ||
        status.state === 'prompt'
      ) {
        return status.state;
      }
    }
  } catch {
    // Safari / restricted iframes may not support permissions.query('geolocation')
  }
  return 'prompt';
}

/**
 * Computes great-circle Haversine distance in rounded meters between two WGS84 points.
 * Runs 100% locally on-device ($0.00 cost).
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  return Math.round(haversineDistanceKm(lat1, lon1, lat2, lon2) * 1000);
}

/**
 * Formats a gentle, privacy-preserving proximity message.
 * NEVER includes raw user coordinates.
 */
export function formatNearMeToastMessage(placeName: string, distanceMeters: number): string {
  const safeMeters = Math.max(1, Math.round(distanceMeters));
  return `You're ${safeMeters}m away from ${placeName}, which is on your saved places!`;
}

/**
 * Finds all saved places within `radiusMeters` (default: 500m) of the device position,
 * sorted closest-first.
 */
export function findNearbySavedPlaces(
  userLat: number,
  userLon: number,
  savedPlaces: Place[],
  radiusMeters: number = NEAR_ME_RADIUS_METERS
): NearbySavedPlaceMatch[] {
  if (!Number.isFinite(userLat) || !Number.isFinite(userLon)) return [];

  const matches: NearbySavedPlaceMatch[] = [];
  for (const place of savedPlaces) {
    if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) continue;
    if (place.latitude === 0 && place.longitude === 0) continue;

    const distanceMeters = haversineDistanceMeters(
      userLat,
      userLon,
      place.latitude,
      place.longitude
    );

    if (distanceMeters <= radiusMeters) {
      matches.push({
        place,
        distanceMeters,
        message: formatNearMeToastMessage(place.name, distanceMeters),
      });
    }
  }

  matches.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return matches;
}

/**
 * Battery-saving 60-second check throttle.
 */
export function shouldRunThrottledCheck(
  lastCheckAtMs: number | null,
  nowMs: number,
  throttleMs: number = NEAR_ME_THROTTLE_MS
): boolean {
  if (lastCheckAtMs === null) return true;
  return nowMs - lastCheckAtMs >= throttleMs;
}

/**
 * Selects the closest nearby saved place that hasn't already triggered a toast
 * within `cooldownMs`, preventing repeated alert fatigue.
 */
export function selectNextNearMeAlert(
  matches: NearbySavedPlaceMatch[],
  alertedTimestamps: Record<string, number>,
  nowMs: number,
  cooldownMs: number = NEAR_ME_PLACE_COOLDOWN_MS
): NearbySavedPlaceMatch | null {
  for (const match of matches) {
    const lastAlerted = alertedTimestamps[match.place.id];
    if (lastAlerted === undefined || nowMs - lastAlerted >= cooldownMs) {
      return match;
    }
  }
  return null;
}
