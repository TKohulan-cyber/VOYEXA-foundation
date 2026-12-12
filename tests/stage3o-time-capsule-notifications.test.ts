import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createSealedTimeCapsule,
  formatCapsuleDate,
  getDaysUntilUnlock,
  getMinUnlockDate,
  isTimeCapsuleUnlocked,
  isValidUnlockDate,
  unsealTimeCapsule,
} from '../src/lib/timeCapsule';
import {
  computeTripReminders,
  getNotificationPermissionState,
  requestTripReminderPermission,
  TRIP_REMINDER_LEAD_DAYS,
} from '../src/lib/tripReminders';
import { DESTINATIONS } from '../src/data/catalog';
import { Trip } from '../src/types/voyexa';

const ROOT = process.cwd();

function makeTrip(overrides: Partial<Trip>): Trip {
  return {
    id: 'trip-kyoto-1',
    name: 'Autumn Walk in Kyoto',
    startingLocation: 'London',
    destinationId: 'kyoto',
    departureDate: '2026-12-01',
    returnDate: '2026-12-07',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 2500,
    currency: 'USD',
    interests: ['History & Culture', 'Food'],
    notes: '',
    createdAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Stage 3O: Travel Time Capsule (AES-GCM-256) & Local PWA Push Notifications', () => {
  it('enforces unlockDate strictly after trip returnDate', () => {
    assert.equal(getMinUnlockDate('2026-12-07'), '2026-12-08');
    assert.equal(isValidUnlockDate('2026-12-06', '2026-12-07'), false);
    assert.equal(isValidUnlockDate('2026-12-07', '2026-12-07'), false);
    assert.equal(isValidUnlockDate('2026-12-08', '2026-12-07'), true);
    assert.equal(isValidUnlockDate('2027-06-07', '2026-12-07'), true);
    assert.equal(isValidUnlockDate('not-a-date', '2026-12-07'), false);
  });

  it('encrypts Time Capsule locally with Web Crypto AES-GCM-256, stores zero plaintext, and enforces unlock date gate', async () => {
    const secretMessage = 'Remember the quiet bamboo breeze in Arashiyama at dawn.';
    const passphrase = 'kyoto-royal-passphrase';

    // Reject unlock date on or before trip returnDate
    await assert.rejects(
      () =>
        createSealedTimeCapsule({
          tripId: 'trip-kyoto-1',
          tripReturnDate: '2026-12-07',
          title: 'Kyoto Sunset Note',
          message: secretMessage,
          unlockDate: '2026-12-07',
          passphrase,
        }),
      /strictly after/
    );

    const sealed = await createSealedTimeCapsule({
      tripId: 'trip-kyoto-1',
      tripReturnDate: '2026-12-07',
      title: 'Kyoto Sunset Note',
      message: secretMessage,
      unlockDate: '2027-01-15',
      passphrase,
    });

    assert.equal(sealed.encrypted, true);
    assert.ok(sealed.saltBase64.length > 8);
    assert.ok(sealed.ivBase64.length > 8);
    assert.ok(sealed.ciphertextBase64.length > 16);

    // Zero plaintext anywhere in persisted capsule object
    const serialized = JSON.stringify(sealed);
    assert.ok(!serialized.includes('Arashiyama'), 'Serialized capsule must contain zero plaintext');
    assert.ok(!serialized.includes(passphrase), 'Serialized capsule must never contain passphrase');

    // Locked before unlockDate
    assert.equal(isTimeCapsuleUnlocked('2027-01-15', '2027-01-10'), false);
    assert.equal(getDaysUntilUnlock('2027-01-15', '2027-01-10'), 5);
    await assert.rejects(
      () => unsealTimeCapsule(sealed, passphrase, '2027-01-14'),
      new RegExp(`sealed until ${formatCapsuleDate('2027-01-15')}`)
    );

    // Unlocked on or after unlockDate
    assert.equal(isTimeCapsuleUnlocked('2027-01-15', '2027-01-15'), true);
    assert.equal(getDaysUntilUnlock('2027-01-15', '2027-01-15'), 0);

    const decrypted = await unsealTimeCapsule(sealed, passphrase, '2027-01-15');
    assert.equal(decrypted, secretMessage);

    // Wrong passphrase must fail AES-GCM authentication tag verification
    await assert.rejects(() => unsealTimeCapsule(sealed, 'wrong-passphrase', '2027-01-15'));
  });

  it('computes 3-day local trip reminders with deep-link URLs and filters past trips', async () => {
    const trips: Trip[] = [
      makeTrip({ id: 'past-trip', name: 'Past Lisbon', destinationId: 'lisbon', departureDate: '2026-11-20', returnDate: '2026-11-24' }),
      makeTrip({ id: 'due-soon-trip', name: 'Kyoto Escape', destinationId: 'kyoto', departureDate: '2026-11-28', returnDate: '2026-12-04' }),
      makeTrip({ id: 'today-trip', name: 'Ella Tea Trail', destinationId: 'ella', departureDate: '2026-11-25', returnDate: '2026-11-29' }),
      makeTrip({ id: 'future-trip', name: 'Reykjavik Winter', destinationId: 'reykjavik', departureDate: '2026-12-20', returnDate: '2026-12-26' }),
    ];

    const reminders = computeTripReminders(trips, DESTINATIONS, '2026-11-25', TRIP_REMINDER_LEAD_DAYS);
    assert.equal(reminders.length, 3);
    assert.equal(reminders[0].tripId, 'today-trip');
    assert.equal(reminders[0].isDueNow, true);
    assert.equal(reminders[0].url, '/?openTrip=today-trip');

    assert.equal(reminders[1].tripId, 'due-soon-trip');
    assert.equal(reminders[1].daysUntilDeparture, 3);
    assert.equal(reminders[1].isDueNow, true);
    assert.equal(reminders[1].url, '/?openTrip=due-soon-trip');

    assert.equal(reminders[2].tripId, 'future-trip');
    assert.equal(reminders[2].isDueNow, false);

    // Graceful unsupported browser handling in Node runtime
    assert.equal(getNotificationPermissionState(), 'unsupported');
    const permResult = await requestTripReminderPermission();
    assert.equal(permResult.unsupported, true);
    assert.equal(permResult.granted, false);
  });

  it('wires Service Worker local notifications with VOYEXA icon and notificationclick deep-linking', () => {
    const swSrc = fs.readFileSync(path.join(ROOT, 'public/sw-notifications.js'), 'utf8');
    const viteSrc = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');

    assert.ok(swSrc.includes('self.registration.showNotification'));
    assert.ok(swSrc.includes('/pwa-192x192.png'));
    assert.ok(swSrc.includes("addEventListener('notificationclick'"));
    assert.ok(swSrc.includes('VOYEXA_OPEN_TRIP'));
    assert.ok(swSrc.includes('openWindow'));

    assert.ok(viteSrc.includes("'/sw-notifications.js'"));
    assert.ok(appSrc.includes('VOYEXA_OPEN_TRIP'));
    assert.ok(appSrc.includes("params.get('openTrip')"));
    assert.ok(appSrc.includes('visibilitychange'));
  });

  it('maintains Royal UI/UX, reduced-motion guard, >=44px touch targets, and respectful notification controls', () => {
    const capsuleUi = fs.readFileSync(
      path.join(ROOT, 'src/components/TravelTimeCapsuleSection.tsx'),
      'utf8'
    );
    const profileUi = fs.readFileSync(
      path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
      'utf8'
    );
    const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');

    assert.ok(capsuleUi.includes('Your time capsule is sealed until'));
    assert.ok(capsuleUi.includes('Memory Unlocked'));
    assert.ok(capsuleUi.includes('voyexa-memory-unlocked'));
    assert.ok(capsuleUi.includes('backdrop-blur-md'));
    assert.ok(capsuleUi.includes('min-h-[44px]'));
    assert.ok(!capsuleUi.includes('animate-spin'));

    assert.ok(profileUi.includes('Enable Trip Reminders'));
    assert.ok(profileUi.includes("notificationPermission === 'denied'"));
    assert.ok(profileUi.includes("notificationPermission === 'unsupported'"));
    assert.ok(!profileUi.includes('animate-spin'));

    assert.ok(css.includes('@keyframes voyexaMemoryUnlocked'));
    assert.ok(css.includes('.voyexa-memory-unlocked'));
    assert.ok(css.includes('prefers-reduced-motion: reduce'));
  });
});
