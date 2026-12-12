import { z } from 'zod';
import { MissionPersonaId } from '../types/voyexa';

export const WAITLIST_STORAGE_KEY = 'voyexa_waitlist';

export const WaitlistEmailSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your email address.')
  .max(254, 'Email address is too long.')
  .email('Please enter a valid email address.');

export interface WaitlistEntry {
  email: string;
  joinedAt: string;
  missionInterest?: MissionPersonaId;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type WaitlistValidationResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

export type WaitlistSaveResult =
  | {
      ok: true;
      entry: WaitlistEntry;
      alreadyRegistered: boolean;
      totalLocalCount: number;
    }
  | {
      ok: false;
      error: string;
    };

export function validateWaitlistEmail(rawEmail: string): WaitlistValidationResult {
  const parsed = WaitlistEmailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Please enter a valid email address.';
    return { ok: false, error: firstIssue };
  }
  return { ok: true, email: parsed.data.toLowerCase() };
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readWaitlistEntries(storage?: StorageLike | null): WaitlistEntry[] {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(WAITLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WaitlistEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as WaitlistEntry).email === 'string' &&
        typeof (item as WaitlistEntry).joinedAt === 'string'
    );
  } catch {
    return [];
  }
}

export function saveWaitlistEntry(
  rawEmail: string,
  missionInterest?: MissionPersonaId,
  storage?: StorageLike | null
): WaitlistSaveResult {
  const validation = validateWaitlistEmail(rawEmail);
  if (!validation.ok) {
    return validation;
  }

  const normalizedEmail = validation.email;
  const existing = readWaitlistEntries(storage);
  const match = existing.find((item) => item.email.toLowerCase() === normalizedEmail);

  if (match) {
    return {
      ok: true,
      entry: match,
      alreadyRegistered: true,
      totalLocalCount: existing.length,
    };
  }

  const entry: WaitlistEntry = {
    email: normalizedEmail,
    joinedAt: new Date().toISOString(),
    ...(missionInterest ? { missionInterest } : {}),
  };

  const nextEntries = [entry, ...existing];
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (store) {
    try {
      store.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(nextEntries));
    } catch {
      return {
        ok: false,
        error: 'Unable to save locally on this browser. Please check storage permissions.',
      };
    }
  }

  return {
    ok: true,
    entry,
    alreadyRegistered: false,
    totalLocalCount: nextEntries.length,
  };
}

export function isWaitlistPathname(pathname: string, hash = ''): boolean {
  const cleanPath = pathname.trim().toLowerCase().replace(/\/+$/, '');
  const cleanHash = hash.trim().toLowerCase().replace(/\/+$/, '');
  return cleanPath === '/waitlist' || cleanHash === '#/waitlist' || cleanHash === '#waitlist';
}
