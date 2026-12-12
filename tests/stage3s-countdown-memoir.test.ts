import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeTripCountdown,
  padCountdownUnit,
  parseLocalDateMidnight,
  selectNextUpcomingTrip,
} from '../src/lib/tripCountdown';
import {
  buildOfflineTripMemoir,
  MEMOIR_CANVAS_HEIGHT,
  MEMOIR_CANVAS_WIDTH,
  requestOrFallbackTripMemoir,
} from '../src/lib/tripMemoir';
import { Destination, ItineraryItem, JournalEntry, Trip } from '../src/types/voyexa';

const SAMPLE_DEST: Destination = {
  id: 'dest-kyoto',
  name: 'Kyoto',
  country: 'Japan',
  region: 'Asia',
  summary: 'Historic temples, cedar forests, and serene tea houses.',
  visualPalette: ['#0B1F3B', '#00D4FF', '#F5F7FA'],
  categories: ['History & Culture', 'Food'],
  bestSeason: 'Spring & Autumn',
  latitude: 35.0116,
  longitude: 135.7681,
  trending: true,
  defaultCurrency: 'JPY',
  savedCount: 120,
};

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 'trip-kyoto-2026',
    name: 'Autumn Lanterns in Kyoto',
    startingLocation: 'Colombo',
    destinationId: 'dest-kyoto',
    departureDate: '2026-12-20',
    returnDate: '2026-12-27',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 2400,
    currency: 'USD',
    interests: ['History & Culture', 'Food'],
    notes: 'Quiet morning shrine walks.',
    createdAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

const SAMPLE_STOPS: ItineraryItem[] = [
  {
    id: 'stop-1',
    tripId: 'trip-kyoto-2026',
    title: 'Fushimi Inari Sunrise Walk',
    itemType: 'Attraction',
    dayNumber: 1,
    sortOrder: 0,
    startTime: '06:30',
    notes: 'Beat the crowds along the vermilion gates.',
  },
  {
    id: 'stop-2',
    tripId: 'trip-kyoto-2026',
    title: 'Nishiki Market Tasting',
    itemType: 'Meal',
    dayNumber: 2,
    sortOrder: 0,
    startTime: '12:00',
    notes: 'Try matcha sweets and roasted chestnuts.',
  },
];

const SAMPLE_ENTRIES: JournalEntry[] = [
  {
    id: 'entry-1',
    tripId: 'trip-kyoto-2026',
    title: 'Mist Over the Red Gates',
    body: 'We climbed past the lower shrines before sunrise while cedar mist drifted between the torii gates.',
    entryDate: '2026-12-21',
    locationNote: 'Fushimi Inari',
    mood: 'Inspired',
    photos: [],
    photoCount: 0,
    createdAt: '2026-12-21T08:30:00.000Z',
    updatedAt: '2026-12-21T08:30:00.000Z',
  },
  {
    id: 'entry-2',
    tripId: 'trip-kyoto-2026',
    title: 'Lanterns Along Pontocho Alley',
    body: 'Rain shimmered on the stone alleyways and warm tea smelled faintly of roasted barley.',
    entryDate: '2026-12-24',
    locationNote: 'Pontocho',
    mood: 'Grateful',
    photos: [],
    photoCount: 0,
    createdAt: '2026-12-24T20:15:00.000Z',
    updatedAt: '2026-12-24T20:15:00.000Z',
  },
];

test('Stage 3S: parseLocalDateMidnight parses YYYY-MM-DD in local calendar time without UTC shift', () => {
  const localMidnight = parseLocalDateMidnight('2026-12-20');
  assert.ok(localMidnight instanceof Date);
  assert.equal(localMidnight.getFullYear(), 2026);
  assert.equal(localMidnight.getMonth(), 11); // December (0-indexed)
  assert.equal(localMidnight.getDate(), 20);
  assert.equal(localMidnight.getHours(), 0);
  assert.equal(localMidnight.getMinutes(), 0);
  assert.equal(localMidnight.getSeconds(), 0);

  // Reject impossible calendar dates (e.g. Feb 31) and malformed inputs
  assert.equal(parseLocalDateMidnight('2026-02-31'), null);
  assert.equal(parseLocalDateMidnight('not-a-date'), null);
});

test('Stage 3S: computeTripCountdown returns exact days, hours, minutes and handles departed trips', () => {
  // Reference local time: Dec 17, 2026 19:25:00 -> Dec 20, 2026 00:00:00 is 2d 4h 35m away
  const now = new Date(2026, 11, 17, 19, 25, 0, 0);
  const result = computeTripCountdown('2026-12-20', now);

  assert.equal(result.isDeparted, false);
  assert.equal(result.days, 2);
  assert.equal(result.hours, 4);
  assert.equal(result.minutes, 35);
  assert.equal(padCountdownUnit(result.days), '02');
  assert.equal(padCountdownUnit(result.hours), '04');
  assert.equal(padCountdownUnit(result.minutes), '35');

  // Past departure clamps cleanly to 00:00:00 and marks departed
  const afterDeparture = new Date(2026, 11, 21, 9, 0, 0, 0);
  const departed = computeTripCountdown('2026-12-20', afterDeparture);
  assert.equal(departed.isDeparted, true);
  assert.equal(departed.days, 0);
  assert.equal(departed.hours, 0);
  assert.equal(departed.minutes, 0);
});

test('Stage 3S: selectNextUpcomingTrip picks the nearest future trip and ignores past trips', () => {
  const now = new Date(2026, 11, 10, 12, 0, 0, 0);
  const pastTrip = makeTrip({ id: 'trip-past', departureDate: '2026-11-01', returnDate: '2026-11-05' });
  const farFutureTrip = makeTrip({ id: 'trip-far', departureDate: '2027-03-15', returnDate: '2027-03-22' });
  const nearFutureTrip = makeTrip({ id: 'trip-near', departureDate: '2026-12-20', returnDate: '2026-12-27' });

  const picked = selectNextUpcomingTrip([pastTrip, farFutureTrip, nearFutureTrip], now);
  assert.ok(picked);
  assert.equal(picked.id, 'trip-near');

  // Only past trips -> null (renders empty state on Home dashboard)
  assert.equal(selectNextUpcomingTrip([pastTrip], now), null);
});

test('Stage 3S: buildOfflineTripMemoir composes a grounded 3-paragraph keepsake with 1080x1350 Canvas dimensions', () => {
  const trip = makeTrip();
  const memoir = buildOfflineTripMemoir({
    trip,
    destination: SAMPLE_DEST,
    destinationName: 'Kyoto',
    itineraryItems: SAMPLE_STOPS,
    journalEntries: SAMPLE_ENTRIES,
  });

  assert.equal(MEMOIR_CANVAS_WIDTH, 1080);
  assert.equal(MEMOIR_CANVAS_HEIGHT, 1350);
  assert.equal(memoir.paragraphs.length, 3);
  assert.equal(memoir.source, 'Offline Keepsake');
  assert.equal(memoir.usedOfflineFallback, true);
  assert.equal(memoir.entryCount, 2);
  assert.equal(memoir.stopCount, 2);
  assert.ok(memoir.paragraphs[0].includes('Kyoto, Japan'));
  assert.ok(memoir.paragraphs[1].includes('Fushimi Inari Sunrise Walk'));
  assert.ok(memoir.paragraphs[2].includes('Lanterns Along Pontocho Alley'));
  assert.ok(memoir.filename.endsWith('.png'));
});

test('Stage 3S: requestOrFallbackTripMemoir gracefully falls back offline and when /api/ai/memoir fails', async () => {
  const trip = makeTrip();

  // 1. Offline mode ($0.00, zero network call)
  const offlineResult = await requestOrFallbackTripMemoir({
    trip,
    destination: SAMPLE_DEST,
    destinationName: 'Kyoto',
    itineraryItems: SAMPLE_STOPS,
    journalEntries: SAMPLE_ENTRIES,
    isOnline: false,
  });
  assert.equal(offlineResult.usedOfflineFallback, true);
  assert.equal(offlineResult.source, 'Offline Keepsake');
  assert.equal(offlineResult.paragraphs.length, 3);

  // 2. Online mode when server returns 503 -> clean fallback without throwing
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: 'Unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    const degradedResult = await requestOrFallbackTripMemoir({
      trip,
      destination: SAMPLE_DEST,
      destinationName: 'Kyoto',
      itineraryItems: SAMPLE_STOPS,
      journalEntries: SAMPLE_ENTRIES,
      isOnline: true,
    });
    assert.equal(degradedResult.usedOfflineFallback, true);
    assert.equal(degradedResult.source, 'Offline Keepsake');
    assert.equal(degradedResult.paragraphs.length, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Stage 3S: Royal UI/UX, cleanup guards, and server /api/ai/memoir governance checks', () => {
  const root = process.cwd();
  const boardSrc = fs.readFileSync(path.join(root, 'src/components/NextDepartureBoard.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.join(root, 'src/components/HomeView.tsx'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(root, 'src/components/TripMemoirModal.tsx'), 'utf8');
  const journalSrc = fs.readFileSync(path.join(root, 'src/components/TripJournalPanel.tsx'), 'utf8');
  const tripsSrc = fs.readFileSync(path.join(root, 'src/components/TripsView.tsx'), 'utf8');
  const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');

  // NextDepartureBoard: 60s setInterval + clearInterval cleanup, JetBrains Mono tabular-nums, Cyan accent, motion-reduce, >=44px, zero animate-spin
  assert.ok(boardSrc.includes('setInterval'));
  assert.ok(boardSrc.includes('clearInterval'));
  assert.ok(boardSrc.includes('tabular-nums'));
  assert.ok(boardSrc.includes('#00D4FF'));
  assert.ok(boardSrc.includes('motion-reduce:animate-none'));
  assert.ok(boardSrc.includes('min-h-[44px]'));
  assert.ok(!boardSrc.includes('animate-spin'));

  // HomeView mounts NextDepartureBoard
  assert.ok(homeSrc.includes('NextDepartureBoard'));

  // TripMemoirModal: requestAnimationFrame non-blocking Canvas, shimmer skeleton, Download Memoir, zero animate-spin
  assert.ok(modalSrc.includes('requestAnimationFrame'));
  assert.ok(modalSrc.includes('voyexa-shimmer'));
  assert.ok(modalSrc.includes('Download Memoir'));
  assert.ok(modalSrc.includes('min-h-[44px]'));
  assert.ok(!modalSrc.includes('animate-spin'));

  // TripJournalPanel: Generate Trip Memoir disabled when 0 entries + mounts TripMemoirModal
  assert.ok(journalSrc.includes('Generate Trip Memoir'));
  assert.ok(journalSrc.includes('disabled={tripEntries.length === 0}'));
  assert.ok(journalSrc.includes('TripMemoirModal'));

  // TripsView passes itineraryItems to TripJournalPanel
  assert.ok(tripsSrc.includes('itineraryItems={activeTripItems}'));

  // Server route: POST /api/ai/memoir with Zod validation & strict non-fabrication guardrail
  assert.ok(serverSrc.includes("app.post('/api/ai/memoir'"));
  assert.ok(serverSrc.includes('MemoirReqSchema.safeParse'));
  assert.ok(serverSrc.includes('STRICT NON-FABRICATION RULES'));
});
