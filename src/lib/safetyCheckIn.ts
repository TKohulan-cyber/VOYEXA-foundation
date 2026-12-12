import { SafetyCheckInRecord } from '../types/voyexa';

export const MAX_SAFETY_CHECKIN_HISTORY = 5;

export const SAFETY_CHECKIN_PRIVACY_NOTICE =
  'Optional live location is used one-time to format your message only and is NEVER stored in IndexedDB or Firestore.';

export function formatSafetyCheckInTimestamp(date: Date = new Date()): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return new Date().toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Formats the exact VOYEXA Safety Check-In message.
 * Any optional ephemeralLocationNote is included ONLY in the outbound text
 * and is never persisted to IndexedDB or Firestore.
 */
export function buildSafetyCheckInMessage(params: {
  destination: string;
  timestampLabel: string;
  travellerName: string;
  ephemeralLocationNote?: string | null;
}): string {
  const cleanDest = (params.destination || '').trim().slice(0, 120) || 'my current destination';
  const cleanName = (params.travellerName || '').trim().slice(0, 80) || 'VOYEXA Traveller';
  const cleanTime = (params.timestampLabel || '').trim() || formatSafetyCheckInTimestamp(new Date());

  const coreMessage = `Hi, I've safely arrived in ${cleanDest}. Time: ${cleanTime}. I'm using VOYEXA to stay connected. — ${cleanName}`;
  const locNote = (params.ephemeralLocationNote || '').trim();
  if (locNote) {
    return `${coreMessage}\nLocation reference (not stored by VOYEXA): ${locNote}`;
  }
  return coreMessage;
}

/**
 * Sanitizes a destination label before saving so raw GPS coordinate strings
 * are never accidentally persisted in check-in history.
 */
export function sanitizeCheckInDestinationLabel(raw: string): string {
  const strippedCoords = String(raw || '')
    .replace(/-?\d{1,2}\.\d{2,}\s*,\s*-?\d{1,3}\.\d{2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return (strippedCoords || 'Safe Check-In').slice(0, 120);
}

/**
 * Creates a strictly GPS-free SafetyCheckInRecord containing ONLY timestamp + destination label.
 */
export function createSafetyCheckInRecord(params: {
  destinationLabel: string;
  ownerId?: string;
  nowIso?: string;
}): SafetyCheckInRecord {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const safeDest = sanitizeCheckInDestinationLabel(params.destinationLabel);
  const id = `checkin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    ownerId: params.ownerId,
    destinationLabel: safeDest,
    checkedInAt: nowIso,
    createdAt: nowIso,
    pendingCloudSync: Boolean(params.ownerId),
  };
}

/**
 * Keeps only the 5 most recent check-ins (newest first) and strips any extraneous fields
 * to enforce the zero-GPS persistence invariant.
 */
export function pruneSafetyCheckInHistory(
  records: SafetyCheckInRecord[]
): SafetyCheckInRecord[] {
  if (!Array.isArray(records)) return [];
  return [...records]
    .filter((r) => r && typeof r.id === 'string' && r.id.length > 0)
    .map((r) => ({
      id: r.id,
      ownerId: r.ownerId,
      destinationLabel: sanitizeCheckInDestinationLabel(r.destinationLabel),
      checkedInAt: String(r.checkedInAt || r.createdAt || new Date().toISOString()),
      createdAt: String(r.createdAt || r.checkedInAt || new Date().toISOString()),
      pendingCloudSync: Boolean(r.pendingCloudSync),
    }))
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
    .slice(0, MAX_SAFETY_CHECKIN_HISTORY);
}
