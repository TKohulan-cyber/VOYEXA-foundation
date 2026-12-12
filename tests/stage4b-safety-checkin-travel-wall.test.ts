import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  buildSafetyCheckInMessage,
  createSafetyCheckInRecord,
  MAX_SAFETY_CHECKIN_HISTORY,
  pruneSafetyCheckInHistory,
  sanitizeCheckInDestinationLabel,
} from '../src/lib/safetyCheckIn';
import {
  computeTravelWallModel,
  projectGeoPoint,
  TRAVEL_WALL_HEIGHT,
  TRAVEL_WALL_WIDTH,
} from '../src/lib/travelWall';
import { SafetyCheckInRecord, Trip } from '../src/types/voyexa';

const ROOT = process.cwd();
const readSource = (relPath: string): string =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('Stage 4B — Safety Check-In formats exact arrival message and strictly enforces zero-GPS persistence with last-5 cap', () => {
  const msg = buildSafetyCheckInMessage({
    destination: 'Kyoto, Japan',
    timestampLabel: 'Nov 28, 2026, 2:45 PM',
    travellerName: 'Kavinda Jayasinghe',
  });
  assert.equal(
    msg,
    "Hi, I've safely arrived in Kyoto, Japan. Time: Nov 28, 2026, 2:45 PM. I'm using VOYEXA to stay connected. — Kavinda Jayasinghe"
  );

  // Ephemeral location appears ONLY in outbound text when explicitly requested
  const msgWithTempLoc = buildSafetyCheckInMessage({
    destination: 'Kyoto, Japan',
    timestampLabel: 'Nov 28, 2026, 2:45 PM',
    travellerName: 'Kavinda Jayasinghe',
    ephemeralLocationNote: '35.0116, 135.7681',
  });
  assert.ok(msgWithTempLoc.includes('35.0116, 135.7681'));
  assert.ok(msgWithTempLoc.includes('not stored by VOYEXA'));

  // Destination sanitizer strips accidental raw GPS coordinates before persisting
  assert.equal(
    sanitizeCheckInDestinationLabel('Kyoto Station 34.9858, 135.7588'),
    'Kyoto Station'
  );

  // Persisted record strictly contains zero GPS fields
  const rec = createSafetyCheckInRecord({
    destinationLabel: 'Kyoto, Japan 35.0116, 135.7681',
    ownerId: 'user-abc',
    nowIso: '2026-11-28T14:45:00Z',
  });
  const keys = Object.keys(rec);
  assert.equal(rec.destinationLabel, 'Kyoto, Japan');
  assert.ok(!keys.includes('latitude'));
  assert.ok(!keys.includes('longitude'));
  assert.ok(!keys.includes('coords'));
  assert.ok(!keys.includes('gps'));

  // History pruner retains strictly the 5 most recent entries
  const sevenRecords: SafetyCheckInRecord[] = Array.from({ length: 7 }).map((_, i) => ({
    id: `checkin-${i + 1}`,
    ownerId: 'user-abc',
    destinationLabel: `City ${i + 1}`,
    checkedInAt: `2026-11-2${i + 1}T10:00:00Z`,
    createdAt: `2026-11-2${i + 1}T10:00:00Z`,
  }));
  const pruned = pruneSafetyCheckInHistory(sevenRecords);
  assert.equal(pruned.length, MAX_SAFETY_CHECKIN_HISTORY);
  assert.equal(pruned[0].destinationLabel, 'City 7');
  assert.equal(pruned[4].destinationLabel, 'City 3');
});

test('Stage 4B — Travel Wall scopes strictly to user trips, scales pin glow by days spent, and handles empty trips gracefully', () => {
  assert.equal(TRAVEL_WALL_WIDTH, 1200);
  assert.equal(TRAVEL_WALL_HEIGHT, 900);

  const sampleTrips: Trip[] = [
    {
      id: 'trip-1',
      ownerId: 'user-self',
      name: 'Kyoto Extended Stay',
      startingLocation: 'Colombo',
      destinationId: 'kyoto',
      departureDate: '2026-10-01',
      returnDate: '2026-10-10', // 10 days
      travellers: 2,
      purpose: 'Leisure',
      budgetTier: 'Moderate',
      budgetLimit: 2000,
      currency: 'USD',
      interests: ['History & Culture'],
      notes: '',
      createdAt: '2026-09-01T00:00:00Z',
    },
    {
      id: 'trip-2',
      ownerId: 'user-self',
      name: 'Lisbon Weekend',
      startingLocation: 'London',
      destinationId: 'lisbon',
      departureDate: '2026-11-01',
      returnDate: '2026-11-02', // 2 days
      travellers: 1,
      purpose: 'Solo',
      budgetTier: 'Budget',
      budgetLimit: 600,
      currency: 'EUR',
      interests: ['Food'],
      notes: '',
      createdAt: '2026-10-15T00:00:00Z',
    },
    {
      id: 'trip-other-user',
      ownerId: 'user-stranger',
      name: 'Stranger Trip to Paris',
      startingLocation: 'New York',
      destinationId: 'paris',
      departureDate: '2026-12-01',
      returnDate: '2026-12-05',
      travellers: 1,
      purpose: 'Leisure',
      budgetTier: 'Luxury',
      budgetLimit: 5000,
      currency: 'USD',
      interests: ['Food'],
      notes: '',
      createdAt: '2026-11-01T00:00:00Z',
    },
  ];

  const wall = computeTravelWallModel({
    trips: sampleTrips,
    destinations: DESTINATIONS,
    travellerName: 'Kavinda Jayasinghe',
    travellerHandle: '@kavinda',
    currentUserId: 'user-self',
  });

  // Strictly excludes unrelated user's trip (Paris)
  assert.equal(wall.totalTrips, 2);
  assert.equal(wall.pins.length, 2);
  assert.equal(wall.totalCountries, 2);
  assert.equal(wall.totalDays, 12);
  assert.ok(!wall.pins.some((p) => p.destinationId === 'paris'));

  const kyotoPin = wall.pins.find((p) => p.destinationId === 'kyoto');
  const lisbonPin = wall.pins.find((p) => p.destinationId === 'lisbon');
  assert.ok(kyotoPin && lisbonPin);
  assert.equal(kyotoPin.totalDays, 10);
  assert.equal(lisbonPin.totalDays, 2);
  assert.ok(
    kyotoPin.glowRadius > lisbonPin.glowRadius && kyotoPin.coreRadius > lisbonPin.coreRadius,
    'Destinations with more days spent must render larger cyan pin glow'
  );

  // Coordinate projection stays strictly inside bounds
  const pt = projectGeoPoint(kyotoPin.latitude, kyotoPin.longitude, {
    x: 64,
    y: 192,
    width: 1072,
    height: 540,
  });
  assert.ok(pt.x >= 64 && pt.x <= 64 + 1072);
  assert.ok(pt.y >= 192 && pt.y <= 192 + 540);

  // Graceful empty state with zero trips
  const emptyWall = computeTravelWallModel({
    trips: [],
    destinations: DESTINATIONS,
    travellerName: 'New Traveller',
    travellerHandle: '@new',
    currentUserId: 'user-new',
  });
  assert.equal(emptyWall.pins.length, 0);
  assert.equal(emptyWall.totalDays, 0);
  assert.equal(emptyWall.totalCountries, 0);
});

test('Stage 4B — Firestore zero-GPS rules, blueprint, offline storage, requestAnimationFrame Canvas, and Royal UI/UX wiring stay synchronized', () => {
  const blueprint = JSON.parse(readSource('firebase-blueprint.json'));
  const checkInEntity = blueprint.entities.SafetyCheckInRecord;
  assert.ok(checkInEntity, 'SafetyCheckInRecord missing from firebase-blueprint.json');
  assert.ok(
    blueprint.firestore['/users/{userId}/safetyCheckIns/{checkInId}'],
    'safetyCheckIns path missing from firebase-blueprint.json'
  );
  // Zero GPS fields in Firestore blueprint schema
  assert.equal(checkInEntity.properties.latitude, undefined);
  assert.equal(checkInEntity.properties.longitude, undefined);
  assert.equal(checkInEntity.properties.gps, undefined);

  const rules = readSource('firestore.rules');
  assert.ok(rules.includes('function isValidSafetyCheckIn(data)'));
  assert.ok(rules.includes('match /safetyCheckIns/{checkInId}'));
  const fnStart = rules.indexOf('function isValidSafetyCheckIn(data)');
  const fnEnd = rules.indexOf('function isValidAppointmentRequest(data)', fnStart);
  const fnBody = rules.slice(fnStart, fnEnd);
  assert.ok(!fnBody.includes('latitude') && !fnBody.includes('longitude') && !fnBody.includes('gps'));

  const storageSrc = readSource('src/lib/storage.ts');
  assert.ok(storageSrc.includes('safetyCheckIns: SafetyCheckInRecord[]'));

  const syncSrc = readSource('src/lib/firestoreSync.ts');
  assert.ok(syncSrc.includes('saveSafetyCheckInToCloud'));
  assert.ok(syncSrc.includes('deleteSafetyCheckInFromCloud'));
  assert.ok(syncSrc.includes('onSafetyCheckIns'));

  const checkInModalSrc = readSource('src/components/SafetyCheckInModal.tsx');
  const travelWallLibSrc = readSource('src/lib/travelWall.ts');
  const travelWallCardSrc = readSource('src/components/TravelWallCard.tsx');
  const healthSrc = readSource('src/components/HealthSafetyView.tsx');
  const profileSrc = readSource('src/components/ProfileBusinessView.tsx');
  const appSrc = readSource('src/App.tsx');

  assert.ok(healthSrc.includes("I&apos;m Safe - Send Check-In"));
  assert.ok(healthSrc.includes('Check-in History'));
  assert.ok(healthSrc.includes('SafetyCheckInModal'));
  assert.ok(checkInModalSrc.includes('Copy Message'));
  assert.ok(checkInModalSrc.includes('Share via WhatsApp/SMS'));
  assert.ok(checkInModalSrc.includes('navigator.share'));
  assert.ok(!checkInModalSrc.includes('window.open'));

  assert.ok(profileSrc.includes('TravelWallCard'));
  assert.ok(travelWallCardSrc.includes('Your Travel Wall'));
  assert.ok(travelWallCardSrc.includes('Download Travel Wall'));
  assert.ok(travelWallLibSrc.includes('requestAnimationFrame'));
  assert.ok(appSrc.includes('handleLogSafetyCheckIn'));

  // Royal UI/UX discipline on all new Stage 4B components
  for (const [label, src] of [
    ['SafetyCheckInModal.tsx', checkInModalSrc],
    ['TravelWallCard.tsx', travelWallCardSrc],
  ]) {
    assert.ok(!src.includes('animate-spin'), `${label} must not use animate-spin`);
    assert.ok(!src.includes('border-l-4'), `${label} must not use border-l-4`);
    assert.ok(src.includes('min-h-[44px]') || src.includes('min-h-[48px]'), `${label} must enforce >=44px touch targets`);
    assert.ok(src.includes('active:scale-95'), `${label} must use tactile active:scale-95 feedback`);
  }
});
