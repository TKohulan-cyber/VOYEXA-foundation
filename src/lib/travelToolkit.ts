export const TOOLKIT_PRIVACY_NOTICE =
  'These tools use your device sensors locally and never upload data.';

export type CardinalDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export function celsiusToFahrenheit(c: number): number {
  return (c * 9) / 5 + 32;
}

export function fahrenheitToCelsius(f: number): number {
  return ((f - 32) * 5) / 9;
}

export function kmToMiles(km: number): number {
  return km * 0.6213711922;
}

export function milesToKm(miles: number): number {
  return miles / 0.6213711922;
}

export function kgToLbs(kg: number): number {
  return kg * 2.2046226218;
}

export function lbsToKg(lbs: number): number {
  return lbs / 2.2046226218;
}

export function formatToolkitNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Number(value.toFixed(decimals));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Normalizes any raw compass angle cleanly into [0, 360).
 */
export function normalizeHeadingDegrees(rawDegrees: number): number {
  if (!Number.isFinite(rawDegrees)) return 0;
  const mod = ((rawDegrees % 360) + 360) % 360;
  return Math.round(mod) % 360;
}

export interface CompassOrientationSample {
  webkitCompassHeading?: number;
  alpha?: number | null;
  absolute?: boolean;
}

/**
 * Extracts clockwise magnetic/compass heading in degrees [0, 360)
 * from iOS (`webkitCompassHeading`) or standard `DeviceOrientationEvent` (`alpha`).
 */
export function extractCompassHeading(sample: CompassOrientationSample): number | null {
  if (
    typeof sample.webkitCompassHeading === 'number' &&
    Number.isFinite(sample.webkitCompassHeading)
  ) {
    return normalizeHeadingDegrees(sample.webkitCompassHeading);
  }
  if (typeof sample.alpha === 'number' && Number.isFinite(sample.alpha)) {
    return normalizeHeadingDegrees(360 - sample.alpha);
  }
  return null;
}

const CARDINAL_SECTORS: CardinalDirection[] = [
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
];

export function headingToCardinal(degrees: number): CardinalDirection {
  const normalized = normalizeHeadingDegrees(degrees);
  const index = Math.floor(((normalized + 22.5) % 360) / 45);
  return CARDINAL_SECTORS[index] ?? 'N';
}

export interface DeviceOrientationPermissionAPI {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function isDeviceOrientationSupported(): boolean {
  return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
}

export function requiresIosOrientationPermission(): boolean {
  if (!isDeviceOrientationSupported()) return false;
  const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationPermissionAPI;
  return typeof ctor?.requestPermission === 'function';
}
