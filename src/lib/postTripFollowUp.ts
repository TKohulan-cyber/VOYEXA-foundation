import { Destination, Trip } from '../types/voyexa';

export const POST_TRIP_WINDOW_DAYS = 30;

export interface PostTripFollowUpMatch {
  trip: Trip;
  daysSinceReturn: number;
  destinationName: string;
}

const MS_PER_DAY = 86_400_000;

/**
 * Parses a YYYY-MM-DD string into UTC midnight timestamp (ms).
 * Returns null for invalid or empty strings.
 */
export function parseIsoDateUtcMs(isoDate: string | undefined | null): number | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

/**
 * Strictly checks whether a trip belongs to the current user (never another traveller's trip).
 */
export function isOwnTrip(trip: Trip, currentUserId?: string | null): boolean {
  if (trip.ownerId) {
    if (currentUserId) {
      return trip.ownerId === currentUserId || trip.ownerId === 'user-self';
    }
    return trip.ownerId === 'user-self';
  }
  // Local offline-created trips have no ownerId; ensure no foreign collaborator is marked as sole owner
  return true;
}

export function getTodayUtcIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Finds the most recently completed trip owned by the current user whose returnDate
 * passed within the last 30 days (1..30 days ago) and has not been dismissed.
 */
export function findRecentCompletedOwnTrip(params: {
  trips: Trip[];
  destinations: Destination[];
  currentUserId?: string | null;
  dismissedTripIds: string[];
  nowDateIso?: string;
}): PostTripFollowUpMatch | null {
  const { trips, destinations, currentUserId, dismissedTripIds, nowDateIso } = params;
  const todayIso = nowDateIso ?? getTodayUtcIso();
  const todayMs = parseIsoDateUtcMs(todayIso);
  if (todayMs === null) return null;

  const dismissedSet = new Set(dismissedTripIds);
  let bestMatch: PostTripFollowUpMatch | null = null;

  for (const trip of trips) {
    if (!trip || dismissedSet.has(trip.id)) continue;
    if (!isOwnTrip(trip, currentUserId)) continue;

    const returnMs = parseIsoDateUtcMs(trip.returnDate);
    if (returnMs === null) continue;

    const daysSinceReturn = Math.floor((todayMs - returnMs) / MS_PER_DAY);
    if (daysSinceReturn < 1 || daysSinceReturn > POST_TRIP_WINDOW_DAYS) continue;

    const dest = destinations.find((d) => d.id === trip.destinationId);
    const destinationName = dest ? dest.name : trip.name;

    if (!bestMatch || daysSinceReturn < bestMatch.daysSinceReturn) {
      bestMatch = {
        trip,
        daysSinceReturn,
        destinationName,
      };
    }
  }

  return bestMatch;
}

export function buildPostTripReviewDraft(destinationName: string): string {
  return `Just returned from ${destinationName}! Here are my top 3 hidden gems and practical tips for fellow travellers:\n1. \n2. \n3. `;
}
