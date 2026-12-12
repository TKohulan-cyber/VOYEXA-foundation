import { Destination, Trip } from '../types/voyexa';
import { addDaysToIsoDate, getLocalTodayIso } from './timeCapsule';

export const TRIP_REMINDER_LEAD_DAYS = 3;
export const TRIP_REMINDERS_PREF_KEY = 'voyexa_trip_reminders_enabled_v1';
export const TRIP_REMINDERS_CACHE_NAME = 'voyexa-trip-reminders-v1';
export const TRIP_REMINDERS_CACHE_KEY = '/__voyexa_trip_reminders__.json';

async function ensureNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  if (!('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    return await navigator.serviceWorker.register('/sw-notifications.js', { scope: '/' });
  } catch {
    return null;
  }
}

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface ScheduledTripReminder {
  tripId: string;
  tripName: string;
  destinationName: string;
  departureDate: string;
  daysUntilDeparture: number;
  reminderDate: string;
  isDueNow: boolean;
  title: string;
  body: string;
  url: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseUtcDayMs(isoDate: string): number | null {
  if (!ISO_DATE_RE.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Safely reads the browser's native Notification permission status.
 */
export function getNotificationPermissionState(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  const perm = Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') {
    return perm;
  }
  return 'unsupported';
}

export function readTripRemindersEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(TRIP_REMINDERS_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistTripRemindersEnabled(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TRIP_REMINDERS_PREF_KEY, enabled ? 'true' : 'false');
    }
  } catch {
    // Ignore storage quota or restricted iframe storage errors
  }
}

/**
 * Pure, $0.00 offline scheduler that computes local trip reminders for all upcoming trips.
 * Marks trips departing within `leadDays` (default: 3 days) as due now.
 */
export function computeTripReminders(
  trips: Trip[],
  destinations: Destination[],
  nowDateIso: string = getLocalTodayIso(),
  leadDays: number = TRIP_REMINDER_LEAD_DAYS
): ScheduledTripReminder[] {
  const nowMs = parseUtcDayMs(nowDateIso);
  if (nowMs === null) return [];

  const destById = new Map(destinations.map((d) => [d.id, d]));
  const reminders: ScheduledTripReminder[] = [];

  for (const trip of trips) {
    const depMs = parseUtcDayMs(trip.departureDate);
    if (depMs === null) continue;
    const daysUntilDeparture = Math.round((depMs - nowMs) / 86_400_000);
    if (daysUntilDeparture < 0) continue; // Past departure

    const dest = destById.get(trip.destinationId);
    const destinationName = dest ? `${dest.name}, ${dest.country}` : trip.destinationId;
    const reminderDate = addDaysToIsoDate(trip.departureDate, -Math.max(1, leadDays));
    const isDueNow = daysUntilDeparture >= 0 && daysUntilDeparture <= leadDays;

    const countdownLabel =
      daysUntilDeparture === 0
        ? 'departs today'
        : daysUntilDeparture === 1
        ? 'departs tomorrow'
        : `starts in ${daysUntilDeparture} days`;

    reminders.push({
      tripId: trip.id,
      tripName: trip.name,
      destinationName,
      departureDate: trip.departureDate,
      daysUntilDeparture,
      reminderDate,
      isDueNow,
      title: `VOYEXA Trip Reminder · ${trip.name}`,
      body: `Your journey to ${destinationName} ${countdownLabel} (${trip.departureDate}). Tap to open your offline itinerary & packing list.`,
      url: `/?openTrip=${encodeURIComponent(trip.id)}`,
    });
  }

  return reminders.sort((a, b) => a.daysUntilDeparture - b.daysUntilDeparture);
}

export interface PermissionRequestOutcome {
  permission: NotificationPermissionState;
  granted: boolean;
  denied: boolean;
  unsupported: boolean;
}

/**
 * Respectfully requests native browser notification permission and handles
 * unsupported or denied states cleanly without throwing.
 */
export async function requestTripReminderPermission(): Promise<PermissionRequestOutcome> {
  const current = getNotificationPermissionState();
  if (current === 'unsupported') {
    return { permission: 'unsupported', granted: false, denied: false, unsupported: true };
  }
  if (current === 'denied') {
    persistTripRemindersEnabled(false);
    return { permission: 'denied', granted: false, denied: true, unsupported: false };
  }
  if (current === 'granted') {
    persistTripRemindersEnabled(true);
    return { permission: 'granted', granted: true, denied: false, unsupported: false };
  }

  try {
    const result = await Notification.requestPermission();
    const granted = result === 'granted';
    persistTripRemindersEnabled(granted);
    return {
      permission: result as NotificationPermissionState,
      granted,
      denied: result === 'denied',
      unsupported: false,
    };
  } catch {
    return { permission: 'denied', granted: false, denied: true, unsupported: false };
  }
}

/**
 * Stores upcoming trip reminders in Cache Storage and notifies the Service Worker
 * to check for any trips within the 3-day departure window and trigger native
 * `self.registration.showNotification()`.
 */
export async function syncTripRemindersWithServiceWorker(
  trips: Trip[],
  destinations: Destination[],
  options?: {
    enabled?: boolean;
    forceCheck?: boolean;
    nowDateIso?: string;
  }
): Promise<{
  reminders: ScheduledTripReminder[];
  dueCount: number;
  dispatchedToSw: boolean;
}> {
  const nowDateIso = options?.nowDateIso ?? getLocalTodayIso();
  const reminders = computeTripReminders(trips, destinations, nowDateIso, TRIP_REMINDER_LEAD_DAYS);
  const dueCount = reminders.filter((r) => r.isDueNow).length;
  const enabled = options?.enabled ?? readTripRemindersEnabled();
  const permission = getNotificationPermissionState();

  // Persist schedule in Cache Storage so the Service Worker can inspect it offline/backgrounded
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(TRIP_REMINDERS_CACHE_NAME);
      const payload = JSON.stringify({
        updatedAt: new Date().toISOString(),
        enabled: enabled && permission === 'granted',
        reminders,
      });
      await cache.put(
        TRIP_REMINDERS_CACHE_KEY,
        new Response(payload, {
          headers: { 'Content-Type': 'application/json' },
        })
      );
    } catch {
      // Non-blocking in restricted storage contexts
    }
  }

  if (!enabled || permission !== 'granted') {
    return { reminders, dueCount, dispatchedToSw: false };
  }

  const registration = await ensureNotificationServiceWorker();
  const worker = registration?.active ?? navigator.serviceWorker?.controller ?? null;
  if (worker) {
    try {
      worker.postMessage({
        type: 'VOYEXA_SYNC_TRIP_REMINDERS',
        payload: {
          enabled: true,
          forceCheck: Boolean(options?.forceCheck),
          reminders,
        },
      });
      return { reminders, dueCount, dispatchedToSw: true };
    } catch {
      // Fallback below
    }
  }

  // Direct registration fallback if active controller hasn't claimed yet
  if (registration && typeof registration.showNotification === 'function' && options?.forceCheck) {
    const due = reminders.filter((r) => r.isDueNow);
    for (const item of due) {
      try {
        await registration.showNotification(item.title, {
          body: item.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: `voyexa-trip-${item.tripId}`,
          data: { tripId: item.tripId, url: item.url },
        });
      } catch {
        // Non-blocking
      }
    }
    return { reminders, dueCount, dispatchedToSw: true };
  }

  return { reminders, dueCount, dispatchedToSw: false };
}

/**
 * Triggers a single immediate local preview notification via the Service Worker
 * for the nearest upcoming trip (so travellers can verify native notifications work).
 */
export async function sendTestTripReminderNotification(
  trips: Trip[],
  destinations: Destination[]
): Promise<boolean> {
  if (getNotificationPermissionState() !== 'granted') return false;
  const reminders = computeTripReminders(trips, destinations);
  const nextTrip = reminders[0];
  const title = nextTrip
    ? `VOYEXA Reminder · ${nextTrip.tripName}`
    : 'VOYEXA Trip Reminders Active';
  const body = nextTrip
    ? `Your trip to ${nextTrip.destinationName} starts in ${nextTrip.daysUntilDeparture} ${
        nextTrip.daysUntilDeparture === 1 ? 'day' : 'days'
      } (${nextTrip.departureDate}). Tap to open it now.`
    : 'Local offline trip reminders are enabled. VOYEXA will notify you 3 days before upcoming departures.';
  const data = nextTrip
    ? { tripId: nextTrip.tripId, url: nextTrip.url }
    : { tripId: null, url: '/' };

  const registration = await ensureNotificationServiceWorker();
  if (registration && typeof registration.showNotification === 'function') {
    try {
      await registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: nextTrip ? `voyexa-preview-${nextTrip.tripId}` : 'voyexa-reminders-active',
        data,
      });
      return true;
    } catch {
      // Fallback to Window Notification if registration fails in restricted frame
    }
  }

  if (typeof Notification !== 'undefined') {
    try {
      new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
        tag: 'voyexa-reminders-active',
      });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
