import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  buildSafeHavenPool,
  buildSosBroadcastMessage,
  calculateOnDeviceSafeCorridor,
  CURATED_SAFE_HAVENS,
  findNearestSafeHaven,
  haversineDistanceKm,
  SAFE_CORRIDOR_PRIVACY_NOTE,
} from '../src/lib/safeCorridor';
import {
  buildTravelMemoryTimeline,
  formatTimelineSummaryLine,
  TIMELINE_POSTER_HEIGHT,
  TIMELINE_POSTER_WIDTH,
} from '../src/lib/memoryTimeline';
import { HealthcareProvider, JournalEntry, Trip } from '../src/types/voyexa';

const ROOT = process.cwd();

test('Stage 4J: Safe Corridor Navigator locates nearest verified safe haven on-device and formats SOS Broadcast', () => {
  assert.equal(
    SAFE_CORRIDOR_PRIVACY_NOTE,
    'Safe Corridor routes only appear on your device. Location is never stored.'
  );

  // Every destination has curated safe haven coverage
  for (const dest of DESTINATIONS) {
    const matches = CURATED_SAFE_HAVENS.filter((h) => h.destinationId === dest.id);
    assert.ok(matches.length >= 2, `Expected >=2 safe havens for ${dest.id}`);
  }

  const providers: HealthcareProvider[] = [
    {
      id: 'verified-kyoto-hospital',
      name: 'Kyoto Verified Emergency Clinic',
      providerType: 'Hospital',
      destinationId: 'kyoto',
      address: 'Karasuma Street, Kyoto',
      phone: '000-000',
      website: 'https://example.org',
      specialties: ['Emergency'],
      latitude: 35.0118,
      longitude: 135.7683,
      verificationStatus: 'Verified',
      acceptsRequests: true,
    },
    {
      id: 'unverified-kyoto-clinic',
      name: 'Unverified Clinic Must Be Excluded',
      providerType: 'Clinic',
      destinationId: 'kyoto',
      address: 'Right Next Door',
      phone: '000-000',
      website: 'https://example.org',
      specialties: ['General'],
      latitude: 35.0116,
      longitude: 135.7681,
      verificationStatus: 'Unverified',
      acceptsRequests: false,
    },
  ];

  const pool = buildSafeHavenPool(providers);
  assert.ok(pool.some((h) => h.id === 'provider-verified-kyoto-hospital'));
  assert.ok(!pool.some((h) => h.name.includes('Unverified Clinic')));

  const nearest = findNearestSafeHaven({ latitude: 35.0116, longitude: 135.7681 }, pool, 'Hospital');
  assert.ok(nearest);
  assert.equal(nearest.haven.name, 'Kyoto Verified Emergency Clinic');
  assert.equal(nearest.haven.isVerifiedProvider, true);

  const policeNearest = findNearestSafeHaven(
    { latitude: 35.0116, longitude: 135.7681 },
    pool,
    'Police Station'
  );
  assert.ok(policeNearest);
  assert.equal(policeNearest.haven.kind, 'Police Station');

  const route = calculateOnDeviceSafeCorridor({
    origin: { latitude: 35.0116, longitude: 135.7681 },
    originLabel: 'Your Live Device Location',
    haven: policeNearest.haven,
    mode: 'walking',
  });
  assert.ok(route.polyline.length >= 10);
  assert.ok(route.distanceKm > 0);
  assert.ok(route.estimatedMinutes >= 1);
  assert.match(route.sourceLabel, /On-Device/i);
  assert.ok(haversineDistanceKm(route.origin, route.haven) <= route.distanceKm + 0.05);

  const sos = buildSosBroadcastMessage(policeNearest.haven.name);
  assert.equal(
    sos,
    `I'm heading to ${policeNearest.haven.name}. I'm safe. Please track my location if needed.`
  );
});

test('Stage 4J: Safe Corridor strictly computes routes on-device with zero server transmission and zero storage', () => {
  const safeCorridorSrc = fs.readFileSync(path.join(ROOT, 'src/lib/safeCorridor.ts'), 'utf8');
  assert.ok(!safeCorridorSrc.includes('fetch('), 'safeCorridor.ts must never call fetch()');
  assert.ok(!safeCorridorSrc.includes('/api/map/route'), 'safeCorridor.ts must never call /api/map/route');
  assert.ok(!safeCorridorSrc.includes('localStorage'), 'safeCorridor.ts must never touch localStorage');
  assert.ok(!safeCorridorSrc.includes('indexedDB'), 'safeCorridor.ts must never touch indexedDB');

  const mapSrc = fs.readFileSync(path.join(ROOT, 'src/components/GlobalMapView.tsx'), 'utf8');
  assert.match(mapSrc, /SAFE_CORRIDOR_PRIVACY_NOTE/);
  assert.match(mapSrc, /calculateOnDeviceSafeCorridor/);
  assert.match(mapSrc, /SOS Broadcast/);

  const healthSrc = fs.readFileSync(path.join(ROOT, 'src/components/HealthSafetyView.tsx'), 'utf8');
  assert.match(healthSrc, /Safe Corridor/);
  assert.match(healthSrc, /SAFE_CORRIDOR_PRIVACY_NOTE/);
});

test('Stage 4J: Travel Memory Timeline aggregates strictly user-owned data, newest first, with 1080x4000 rAF poster', () => {
  assert.equal(TIMELINE_POSTER_WIDTH, 1080);
  assert.equal(TIMELINE_POSTER_HEIGHT, 4000);

  const summary = formatTimelineSummaryLine({
    monthYearLabel: 'December 2026',
    destinationName: 'Kyoto',
    country: 'Japan',
    durationDays: 4,
    memoryCount: 12,
  });
  assert.equal(summary, 'December 2026: Kyoto, Japan — 4 days — 12 memories');

  const trips: Trip[] = [
    {
      id: 'trip-older',
      ownerId: 'user-a',
      name: 'Lisbon Autumn Walk',
      startingLocation: 'London',
      destinationId: 'lisbon',
      departureDate: '2026-09-10',
      returnDate: '2026-09-14',
      travellers: 1,
      purpose: 'Leisure',
      budgetTier: 'Moderate',
      budgetLimit: 900,
      currency: 'EUR',
      interests: ['History & Culture'],
      notes: 'Alfama tram hills',
      createdAt: '2026-08-01T00:00:00Z',
    },
    {
      id: 'trip-newer',
      ownerId: 'user-a',
      name: 'Kyoto Winter Calm',
      startingLocation: 'Tokyo',
      destinationId: 'kyoto',
      departureDate: '2026-11-01',
      returnDate: '2026-11-04',
      travellers: 2,
      purpose: 'Leisure',
      budgetTier: 'Moderate',
      budgetLimit: 1200,
      currency: 'JPY',
      interests: ['History & Culture', 'Food'],
      notes: '',
      createdAt: '2026-10-01T00:00:00Z',
    },
    {
      id: 'trip-other-user',
      ownerId: 'user-b',
      name: 'Should Not Leak',
      startingLocation: 'Paris',
      destinationId: 'bali',
      departureDate: '2026-10-01',
      returnDate: '2026-10-05',
      travellers: 1,
      purpose: 'Leisure',
      budgetTier: 'Budget',
      budgetLimit: 500,
      currency: 'USD',
      interests: ['Food'],
      notes: 'Private other user trip',
      createdAt: '2026-09-01T00:00:00Z',
    },
  ];

  const entries: JournalEntry[] = [
    {
      id: 'j-1',
      tripId: 'trip-newer',
      ownerId: 'user-a',
      title: 'Dawn at Arashiyama',
      body: 'Walked beneath the bamboo stalks at sunrise before the crowds arrived.',
      entryDate: '2026-11-03',
      photos: ['data:image/jpeg;base64,/9j/4AAQSkZJRg=='],
      photoCount: 1,
      createdAt: '2026-11-03T07:30:00Z',
      updatedAt: '2026-11-03T07:30:00Z',
    },
    {
      id: 'j-locked',
      tripId: 'trip-older',
      ownerId: 'user-a',
      title: '[Encrypted Research Note]',
      body: '[Locked]',
      entryDate: '2026-09-12',
      photos: [],
      photoCount: 0,
      isResearchNote: true,
      researchEncrypted: true,
      isLockedResearchNote: true,
      createdAt: '2026-09-12T10:00:00Z',
      updatedAt: '2026-09-12T10:00:00Z',
    },
    {
      id: 'j-other-user',
      tripId: 'trip-newer',
      ownerId: 'user-b',
      title: 'Leaked Entry',
      body: 'Must be filtered out',
      entryDate: '2026-11-04',
      photos: [],
      photoCount: 0,
      createdAt: '2026-11-04T09:00:00Z',
      updatedAt: '2026-11-04T09:00:00Z',
    },
  ];

  const model = buildTravelMemoryTimeline({
    trips,
    journalEntries: entries,
    destinations: DESTINATIONS,
    travellerName: 'Amina',
    travellerHandle: '@amina',
    currentUserId: 'user-a',
    referenceDateIso: '2026-11-29',
  });

  // Only user-a's 2 trips included; user-b's trip and journal entry strictly excluded
  assert.equal(model.totalTrips, 2);
  assert.equal(model.totalCompletedTrips, 2);
  assert.equal(model.completedItems[0].tripId, 'trip-newer');
  assert.equal(model.completedItems[1].tripId, 'trip-older');
  assert.equal(model.completedItems[0].durationDays, 4);
  assert.equal(model.completedItems[0].memoryCount, 2); // 1 journal entry + 1 photo
  assert.equal(model.completedItems[0].thumbnailPhoto, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  assert.match(model.completedItems[0].latestSnippet, /bamboo stalks/);
  // Locked AES-GCM research note shows safe notice instead of leaking ciphertext
  assert.match(model.completedItems[1].latestSnippet, /AES-GCM-256 encrypted field note/i);

  const timelineLibSrc = fs.readFileSync(path.join(ROOT, 'src/lib/memoryTimeline.ts'), 'utf8');
  assert.match(timelineLibSrc, /requestAnimationFrame/);
  assert.match(timelineLibSrc, /cancelAnimationFrame/);
});

test('Stage 4J: Royal UI/UX hygiene and component wiring checks across Map, Emergency Hub, Profile, and App', () => {
  const files = [
    'src/lib/safeCorridor.ts',
    'src/lib/memoryTimeline.ts',
    'src/components/TravelMemoryTimelineCard.tsx',
    'src/components/GlobalMapView.tsx',
    'src/components/HealthSafetyView.tsx',
    'src/components/ProfileBusinessView.tsx',
    'src/App.tsx',
  ];

  for (const rel of files) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes('animate-spin'), `${rel} must not contain animate-spin`);
    assert.ok(!content.includes('border-l-4'), `${rel} must not contain border-l-4`);
    assert.ok(!content.includes('window.open('), `${rel} must not contain window.open`);
  }

  const timelineCardSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/TravelMemoryTimelineCard.tsx'),
    'utf8'
  );
  assert.match(timelineCardSrc, /Download Timeline Poster/);
  assert.match(timelineCardSrc, /min-h-\[44px\]/);
  assert.match(timelineCardSrc, /active:scale-95/);

  const profileSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
    'utf8'
  );
  assert.match(profileSrc, /TravelMemoryTimelineCard/);
});
