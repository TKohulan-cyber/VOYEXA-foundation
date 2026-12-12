import { decryptText, encryptText } from './crypto';
import { TimeCapsule } from '../types/voyexa';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's calendar date as YYYY-MM-DD in the user's local timezone.
 */
export function getLocalTodayIso(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a UTC midnight timestamp (ms) safely.
 */
function parseIsoDateUtcMs(isoDate: string): number | null {
  if (!ISO_DATE_RE.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

/**
 * Adds a given number of calendar days to a YYYY-MM-DD date string.
 */
export function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const baseMs = parseIsoDateUtcMs(isoDate) ?? parseIsoDateUtcMs(getLocalTodayIso())!;
  const shifted = new Date(baseMs + daysToAdd * 86_400_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the earliest valid Unlock Date for a trip Time Capsule:
 * strictly 1 day after the trip's returnDate.
 */
export function getMinUnlockDate(returnDate: string): string {
  return addDaysToIsoDate(returnDate, 1);
}

/**
 * Validates that unlockDate is a real YYYY-MM-DD date strictly after tripReturnDate.
 */
export function isValidUnlockDate(unlockDate: string, tripReturnDate: string): boolean {
  const unlockMs = parseIsoDateUtcMs(unlockDate);
  const returnMs = parseIsoDateUtcMs(tripReturnDate);
  if (unlockMs === null || returnMs === null) return false;
  return unlockMs > returnMs;
}

/**
 * Returns true if the current date is on or after the Time Capsule's unlockDate.
 */
export function isTimeCapsuleUnlocked(
  unlockDate: string,
  nowDateIso: string = getLocalTodayIso()
): boolean {
  const unlockMs = parseIsoDateUtcMs(unlockDate);
  const nowMs = parseIsoDateUtcMs(nowDateIso);
  if (unlockMs === null || nowMs === null) return false;
  return nowMs >= unlockMs;
}

/**
 * Returns the number of calendar days remaining until unlockDate (0 if already unlocked).
 */
export function getDaysUntilUnlock(
  unlockDate: string,
  nowDateIso: string = getLocalTodayIso()
): number {
  const unlockMs = parseIsoDateUtcMs(unlockDate);
  const nowMs = parseIsoDateUtcMs(nowDateIso);
  if (unlockMs === null || nowMs === null) return 0;
  if (nowMs >= unlockMs) return 0;
  return Math.ceil((unlockMs - nowMs) / 86_400_000);
}

/**
 * Formats an ISO YYYY-MM-DD date into a crisp, human-readable label (e.g., "December 20, 2026").
 */
export function formatCapsuleDate(isoDate: string): string {
  const ms = parseIsoDateUtcMs(isoDate);
  if (ms === null) return isoDate;
  return new Date(ms).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export interface CreateSealedTimeCapsuleInput {
  tripId: string;
  tripReturnDate: string;
  title: string;
  message: string;
  unlockDate: string;
  passphrase: string;
  ownerId?: string;
  pendingCloudSync?: boolean;
}

/**
 * Encrypts a Travel Time Capsule message locally using VOYEXA's Web Crypto AES-GCM-256 vault logic.
 * Plaintext is NEVER stored in the returned TimeCapsule object.
 */
export async function createSealedTimeCapsule(
  input: CreateSealedTimeCapsuleInput
): Promise<TimeCapsule> {
  const cleanMessage = input.message.trim();
  if (!cleanMessage) {
    throw new Error('Write a message to your future self before sealing the time capsule.');
  }
  if (!isValidUnlockDate(input.unlockDate, input.tripReturnDate)) {
    throw new Error(
      `Unlock date must be strictly after your trip's return date (${input.tripReturnDate}).`
    );
  }
  if (!input.passphrase || input.passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters to seal your time capsule.');
  }

  const encrypted = await encryptText(cleanMessage.slice(0, 5000), input.passphrase);
  const nowIso = new Date().toISOString();
  const cleanTitle = (input.title.trim() || 'Letter to My Future Self').slice(0, 120);

  return {
    id: `capsule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tripId: input.tripId,
    ownerId: input.ownerId,
    title: cleanTitle,
    unlockDate: input.unlockDate,
    saltBase64: encrypted.saltBase64,
    ivBase64: encrypted.ivBase64,
    ciphertextBase64: encrypted.ciphertextBase64,
    encrypted: true,
    createdAt: nowIso,
    updatedAt: nowIso,
    pendingCloudSync: input.pendingCloudSync,
  };
}

/**
 * Decrypts a Travel Time Capsule ONLY if the current date is on or after its unlockDate.
 */
export async function unsealTimeCapsule(
  capsule: TimeCapsule,
  passphrase: string,
  nowDateIso: string = getLocalTodayIso()
): Promise<string> {
  if (!isTimeCapsuleUnlocked(capsule.unlockDate, nowDateIso)) {
    throw new Error(
      `Your time capsule is sealed until ${formatCapsuleDate(capsule.unlockDate)}.`
    );
  }
  return decryptText(
    {
      saltBase64: capsule.saltBase64,
      ivBase64: capsule.ivBase64,
      ciphertextBase64: capsule.ciphertextBase64,
    },
    passphrase
  );
}
