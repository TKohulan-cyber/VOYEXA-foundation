import { decryptText, encryptText } from './crypto';
import { LegacyVaultEntry } from '../types/voyexa';

export const LEGACY_VAULT_SIGNATURE_NOTE =
  'This is your legacy. Encrypted and private forever.';

export interface LegacyEntryDecryptedPayload {
  body: string;
  photoDataUrl?: string;
}

export interface CreateLegacyEntryInput {
  title: string;
  entryDate: string; // YYYY-MM-DD
  body: string;
  photoDataUrl?: string;
  unlockDate?: string; // Optional YYYY-MM-DD future Legacy Lock
  passphrase: string;
  todayDateKey?: string;
}

export function getTodayIsoDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidIsoDate(value: string | undefined): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Returns true if the Legacy Entry has an active future Time Capsule unlock date.
 */
export function isLegacyEntryTimeLocked(
  entry: Pick<LegacyVaultEntry, 'unlockDate'>,
  todayDateKey: string = getTodayIsoDateKey()
): boolean {
  if (!isValidIsoDate(entry.unlockDate)) return false;
  return entry.unlockDate > todayDateKey;
}

/**
 * Human-readable countdown label for a future Legacy Lock Time Capsule.
 */
export function getLegacyLockCountdownLabel(
  unlockDate: string,
  todayDateKey: string = getTodayIsoDateKey()
): string {
  if (!isValidIsoDate(unlockDate)) return 'Unlocked';
  if (unlockDate <= todayDateKey) return `Unlocked (${unlockDate})`;

  const [ty, tm, td] = todayDateKey.split('-').map(Number);
  const [uy, um, ud] = unlockDate.split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const unlockUtc = Date.UTC(uy, um - 1, ud);
  const diffDays = Math.max(1, Math.round((unlockUtc - todayUtc) / (1000 * 60 * 60 * 24)));

  if (diffDays >= 365) {
    const years = Math.floor(diffDays / 365);
    return `Unlocks in ${years} year${years === 1 ? '' : 's'} (${unlockDate})`;
  }
  if (diffDays >= 30) {
    const months = Math.floor(diffDays / 30);
    return `Unlocks in ${months} month${months === 1 ? '' : 's'} (${unlockDate})`;
  }
  return `Unlocks in ${diffDays} day${diffDays === 1 ? '' : 's'} (${unlockDate})`;
}

/**
 * Encrypts a Legacy Vault entry using VOYEXA's existing Web Crypto PBKDF2 + AES-GCM-256 helper.
 * Strictly guarantees ZERO plaintext body or photo data is stored on the returned record.
 */
export async function createEncryptedLegacyEntry(
  input: CreateLegacyEntryInput
): Promise<LegacyVaultEntry> {
  const title = (input.title || '').trim();
  const body = (input.body || '').trim();
  const entryDate = (input.entryDate || '').trim();
  const unlockDate = (input.unlockDate || '').trim() || undefined;
  const passphrase = input.passphrase || '';
  const todayKey = input.todayDateKey || getTodayIsoDateKey();

  if (title.length < 2 || title.length > 140) {
    throw new Error('Legacy entry title must be between 2 and 140 characters.');
  }
  if (!isValidIsoDate(entryDate)) {
    throw new Error('Please choose a valid memory date (YYYY-MM-DD).');
  }
  if (body.length < 4 || body.length > 20000) {
    throw new Error('Legacy letter content must be between 4 and 20,000 characters.');
  }
  if (passphrase.length < 4) {
    throw new Error('Vault passphrase must be at least 4 characters to encrypt with AES-GCM-256.');
  }
  if (unlockDate) {
    if (!isValidIsoDate(unlockDate)) {
      throw new Error('Legacy Lock unlock date must use YYYY-MM-DD format.');
    }
    if (unlockDate <= todayKey) {
      throw new Error('Legacy Lock (Time Capsule) unlock date must be in the future.');
    }
  }

  const secretPayload: LegacyEntryDecryptedPayload = {
    body,
    ...(input.photoDataUrl ? { photoDataUrl: input.photoDataUrl } : {}),
  };

  const encrypted = await encryptText(JSON.stringify(secretPayload), passphrase);
  const nowIso = new Date().toISOString();

  return {
    id: `legacy-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    entryDate,
    ...(unlockDate ? { unlockDate } : {}),
    hasPhoto: Boolean(input.photoDataUrl),
    encrypted: true,
    saltBase64: encrypted.saltBase64,
    ivBase64: encrypted.ivBase64,
    ciphertextBase64: encrypted.ciphertextBase64,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Decrypts a Legacy Vault entry using AES-GCM-256, enforcing the Time Capsule lock first.
 */
export async function decryptLegacyEntry(
  entry: LegacyVaultEntry,
  passphrase: string,
  todayDateKey: string = getTodayIsoDateKey()
): Promise<LegacyEntryDecryptedPayload> {
  if (isLegacyEntryTimeLocked(entry, todayDateKey)) {
    throw new Error(
      `Legacy Lock active: this Time Capsule cannot be unlocked until ${entry.unlockDate}.`
    );
  }

  const rawJson = await decryptText(
    {
      saltBase64: entry.saltBase64,
      ivBase64: entry.ivBase64,
      ciphertextBase64: entry.ciphertextBase64,
    },
    passphrase
  );

  const parsed = JSON.parse(rawJson) as Partial<LegacyEntryDecryptedPayload>;
  return {
    body: typeof parsed.body === 'string' ? parsed.body : '',
    photoDataUrl:
      typeof parsed.photoDataUrl === 'string' && parsed.photoDataUrl.startsWith('data:image/')
        ? parsed.photoDataUrl
        : undefined,
  };
}

export function buildFutureYearDateKey(yearsAhead: number, now: Date = new Date()): string {
  const future = new Date(now.getFullYear() + yearsAhead, now.getMonth(), now.getDate());
  return getTodayIsoDateKey(future);
}
