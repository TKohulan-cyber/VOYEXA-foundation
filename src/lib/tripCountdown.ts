import { Trip } from '../types/voyexa';

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  totalMinutes: number;
  isDeparted: boolean;
  isToday: boolean;
  formattedTargetDate: string;
  localTimezoneLabel: string;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a YYYY-MM-DD calendar date at 00:00:00.000 in the user's LOCAL timezone.
 * Using local calendar components avoids JS `Date.parse('YYYY-MM-DD')` UTC midnight
 * shifting the departure day/hour across negative or positive UTC offsets.
 */
export function parseLocalDateMidnight(isoDate: string): Date | null {
  if (typeof isoDate !== 'string') return null;
  const match = ISO_DATE_PATTERN.exec(isoDate.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const parsed = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

export function getLocalTimezoneLabel(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz.trim().length > 0) return tz;
  } catch {
    // Fallback below when Intl timezone metadata is unavailable
  }
  return 'Local Time';
}

export function formatLocalCalendarDate(isoDate: string): string {
  const dt = parseLocalDateMidnight(isoDate);
  if (!dt) return isoDate || 'Flexible';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Computes exact days, hours, and minutes remaining until a trip's local
 * departure date midnight (`YYYY-MM-DD 00:00` local time).
 */
export function computeTripCountdown(
  departureDate: string,
  now: Date = new Date()
): CountdownBreakdown {
  const target = parseLocalDateMidnight(departureDate);
  const localTimezoneLabel = getLocalTimezoneLabel();

  if (!target) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      totalMinutes: 0,
      isDeparted: true,
      isToday: false,
      formattedTargetDate: departureDate || 'TBD',
      localTimezoneLabel,
    };
  }

  const isToday =
    now.getFullYear() === target.getFullYear() &&
    now.getMonth() === target.getMonth() &&
    now.getDate() === target.getDate();

  const formattedTargetDate = formatLocalCalendarDate(departureDate);
  const diffMs = target.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      totalMinutes: 0,
      isDeparted: true,
      isToday,
      formattedTargetDate,
      localTimezoneLabel,
    };
  }

  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return {
    days,
    hours,
    minutes,
    totalMinutes,
    isDeparted: false,
    isToday,
    formattedTargetDate,
    localTimezoneLabel,
  };
}

/**
 * Selects the nearest upcoming trip whose local departure date midnight is
 * strictly ahead of `now`. Ignores past or already-departed trips.
 */
export function selectNextUpcomingTrip(
  trips: Trip[],
  now: Date = new Date()
): Trip | null {
  const nowMs = now.getTime();
  const candidates: Array<{ trip: Trip; departureMs: number }> = [];

  for (const trip of trips) {
    const depDate = parseLocalDateMidnight(trip.departureDate);
    if (!depDate) continue;
    const departureMs = depDate.getTime();
    if (departureMs > nowMs) {
      candidates.push({ trip, departureMs });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (a.departureMs !== b.departureMs) return a.departureMs - b.departureMs;
    return a.trip.createdAt.localeCompare(b.trip.createdAt);
  });

  return candidates[0].trip;
}

export function padCountdownUnit(value: number, minDigits = 2): string {
  const safe = Math.max(0, Math.floor(value));
  return String(safe).padStart(minDigits, '0');
}
