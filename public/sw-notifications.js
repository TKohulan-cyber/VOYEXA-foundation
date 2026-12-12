/* VOYEXA Stage 3O — 100% Offline Local PWA Trip Reminder Service Worker Module ($0.00 cost)
 * Imported by Workbox in production (`workbox.importScripts`) and registered directly as a
 * lightweight fallback in dev preview when HMR/VitePWA devSW is disabled.
 */

const VOYEXA_REMINDER_CACHE = 'voyexa-trip-reminders-v1';
const VOYEXA_REMINDER_DATA_KEY = '/__voyexa_trip_reminders__.json';
const VOYEXA_SENT_LOG_KEY = '/__voyexa_trip_reminders_sent__.json';

async function readJsonFromCache(key, fallback) {
  try {
    const cache = await caches.open(VOYEXA_REMINDER_CACHE);
    const res = await cache.match(key);
    if (!res) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

async function writeJsonToCache(key, data) {
  try {
    const cache = await caches.open(VOYEXA_REMINDER_CACHE);
    await cache.put(
      key,
      new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // Non-blocking in restricted storage contexts
  }
}

function getTodayIsoLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetweenIso(fromIso, toIso) {
  const parse = (iso) => {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const a = parse(fromIso);
  const b = parse(toIso);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 86400000);
}

async function checkAndShowDueTripReminders(options) {
  const forceCheck = Boolean(options && options.forceCheck);
  const stored = await readJsonFromCache(VOYEXA_REMINDER_DATA_KEY, null);
  if (!stored || !stored.enabled || !Array.isArray(stored.reminders)) {
    return;
  }
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
    return;
  }

  const todayIso = getTodayIsoLocal();
  const sentLog = await readJsonFromCache(VOYEXA_SENT_LOG_KEY, {});
  let sentLogChanged = false;

  for (const reminder of stored.reminders) {
    if (!reminder || !reminder.tripId || !reminder.departureDate) continue;
    const daysLeft = daysBetweenIso(todayIso, reminder.departureDate);
    if (daysLeft === null || daysLeft < 0 || daysLeft > 3) continue;

    const dedupeKey = `${reminder.tripId}::${reminder.departureDate}::${daysLeft}`;
    if (!forceCheck && sentLog[dedupeKey]) {
      continue;
    }

    const countdownCopy =
      daysLeft === 0
        ? 'departs today'
        : daysLeft === 1
        ? 'departs tomorrow'
        : `starts in ${daysLeft} days`;

    const title = reminder.title || `VOYEXA Trip Reminder · ${reminder.tripName || 'Upcoming Trip'}`;
    const body =
      reminder.body ||
      `Your journey to ${reminder.destinationName || 'your destination'} ${countdownCopy} (${reminder.departureDate}). Tap to open your itinerary.`;

    try {
      await self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `voyexa-trip-${reminder.tripId}`,
        renotify: forceCheck,
        data: {
          tripId: reminder.tripId,
          url: reminder.url || `/?openTrip=${encodeURIComponent(reminder.tripId)}`,
        },
      });
      sentLog[dedupeKey] = new Date().toISOString();
      sentLogChanged = true;
    } catch {
      // Ignore notification delivery errors in sandboxed contexts
    }
  }

  if (sentLogChanged) {
    await writeJsonToCache(VOYEXA_SENT_LOG_KEY, sentLog);
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (self.clients && typeof self.clients.claim === 'function') {
        await self.clients.claim();
      }
      await checkAndShowDueTripReminders({ forceCheck: false });
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'VOYEXA_SYNC_TRIP_REMINDERS' && data.payload) {
    event.waitUntil(
      (async () => {
        await writeJsonToCache(VOYEXA_REMINDER_DATA_KEY, {
          updatedAt: new Date().toISOString(),
          enabled: Boolean(data.payload.enabled),
          reminders: Array.isArray(data.payload.reminders) ? data.payload.reminders : [],
        });
        await checkAndShowDueTripReminders({ forceCheck: Boolean(data.payload.forceCheck) });
      })()
    );
  } else if (data.type === 'VOYEXA_CHECK_TRIP_REMINDERS') {
    event.waitUntil(
      checkAndShowDueTripReminders({ forceCheck: Boolean(data.payload && data.payload.forceCheck) })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const payload = event.notification.data || {};
  const tripId = typeof payload.tripId === 'string' ? payload.tripId : null;
  const targetUrl =
    typeof payload.url === 'string' && payload.url.startsWith('/')
      ? payload.url
      : tripId
      ? `/?openTrip=${encodeURIComponent(tripId)}`
      : '/';

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        if ('focus' in client) {
          await client.focus();
          if (tripId && typeof client.postMessage === 'function') {
            client.postMessage({
              type: 'VOYEXA_OPEN_TRIP',
              tripId,
            });
          }
          return;
        }
      }

      if (self.clients && typeof self.clients.openWindow === 'function') {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});
