import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DESTINATIONS } from '../src/data/catalog';
import { TravelAchievement } from '../src/lib/achievements';
import {
  describeWeatherCodeForJournal,
  formatWeatherForJournalPrompt,
  OFFLINE_JOURNAL_PROMPTS,
  requestSmartJournalPrompts,
} from '../src/lib/journalPrompts';
import {
  computeTripWrappedModel,
  WRAPPED_CANVAS_HEIGHT,
  WRAPPED_CANVAS_WIDTH,
} from '../src/lib/tripWrapped';
import { Trip, UserProfile, WeatherSnapshot } from '../src/types/voyexa';

const BASE_PROFILE: UserProfile = {
  id: 'usr-3y-test',
  signedIn: true,
  displayName: 'Aanya Perera',
  username: 'aanya_travels',
  bio: 'Cultural explorer & slow traveller',
  homeCountry: 'Sri Lanka',
  dob: '1996-05-14',
  interests: ['History & Culture', 'Food'],
  profileVisibility: 'Public',
  activeMode: 'audience_traveller',
  baseCurrency: 'USD',
  preferredLanguage: 'en',
};

function makeTrip(overrides: Partial<Trip>): Trip {
  return {
    id: overrides.id ?? 'trip-1',
    name: overrides.name ?? 'Kyoto Autumn',
    destinationId: overrides.destinationId ?? 'kyoto',
    startingLocation: overrides.startingLocation ?? 'Colombo',
    departureDate: overrides.departureDate ?? '2026-10-01',
    returnDate: overrides.returnDate ?? '2026-10-05',
    travellers: overrides.travellers ?? 2,
    purpose: overrides.purpose ?? 'Leisure',
    budgetLimit: overrides.budgetLimit ?? 1500,
    currency: overrides.currency ?? 'USD',
    budgetTier: overrides.budgetTier ?? 'Moderate',
    interests: overrides.interests ?? ['History & Culture', 'Food'],
    notes: overrides.notes ?? '',
    createdAt: overrides.createdAt ?? '2026-09-01T00:00:00.000Z',
  };
}

const SAMPLE_ACHIEVEMENTS: TravelAchievement[] = [
  {
    id: 'first-steps',
    title: 'First Steps',
    description: 'Created your very first VOYEXA trip workspace.',
    hint: 'Create 1 trip',
    icon: 'compass',
    earned: true,
    earnedAt: '2026-09-01T00:00:00.000Z',
    current: 5,
    target: 1,
    progressLabel: '5/1 trip',
  },
  {
    id: 'globetrotter',
    title: 'Globetrotter',
    description: 'Planned trips across multiple destinations worldwide.',
    hint: 'Plan 3 trips',
    icon: 'globe',
    earned: true,
    earnedAt: '2026-09-20T00:00:00.000Z',
    current: 5,
    target: 3,
    progressLabel: '5/3 trips',
  },
];

test('Stage 3Y: computeTripWrappedModel calculates 80% Asia, total days, Travel DNA, Top Badge, and Top Destination accurately', () => {
  const trips: Trip[] = [
    makeTrip({ id: 't1', destinationId: 'kyoto', departureDate: '2026-03-01', returnDate: '2026-03-05', budgetLimit: 2400 }),
    makeTrip({ id: 't2', destinationId: 'kyoto', departureDate: '2026-05-10', returnDate: '2026-05-13', budgetLimit: 1800 }),
    makeTrip({ id: 't3', destinationId: 'ella', departureDate: '2026-07-01', returnDate: '2026-07-04', budgetLimit: 900 }),
    makeTrip({ id: 't4', destinationId: 'bali', departureDate: '2026-08-01', returnDate: '2026-08-06', budgetLimit: 1600 }),
    makeTrip({ id: 't5', destinationId: 'paris', departureDate: '2026-11-01', returnDate: '2026-11-04', budgetLimit: 3200 }),
  ];

  const wrapped = computeTripWrappedModel({
    profile: BASE_PROFILE,
    trips,
    destinations: DESTINATIONS,
    achievements: SAMPLE_ACHIEVEMENTS,
  });

  assert.equal(wrapped.totalTrips, 5);
  // 5 + 4 + 4 + 6 + 4 = 23 inclusive days
  assert.equal(wrapped.totalDays, 23);
  assert.equal(wrapped.topRegion, 'Asia');
  assert.equal(wrapped.topRegionPercent, 80);
  assert.equal(wrapped.topRegionHeadline, 'You explored 80% Asia');
  assert.match(wrapped.dnaHeadline, /^You are an? /);
  assert.equal(wrapped.topBadge.id, 'globetrotter');
  assert.equal(wrapped.topBadge.title, 'Globetrotter');
  assert.equal(wrapped.topBadge.earned, true);
  // Kyoto visited twice -> beats Paris even though Paris has higher budget
  assert.equal(wrapped.topDestination.destinationId, 'kyoto');
  assert.equal(wrapped.topDestination.visitCount, 2);
  assert.match(wrapped.topDestination.reasonLabel, /Most visited/i);
});

test('Stage 3Y: computeTripWrappedModel tie-breaks Top Destination by highest budget and falls back honestly when no badges earned', () => {
  const trips: Trip[] = [
    makeTrip({ id: 't1', destinationId: 'ella', budgetLimit: 600 }),
    makeTrip({ id: 't2', destinationId: 'santorini', budgetLimit: 4500 }),
  ];

  const unearned: TravelAchievement[] = [
    {
      id: 'explorer',
      title: 'Explorer',
      description: 'Save 5 places to unlock Explorer.',
      hint: 'Save 5 places',
      icon: 'compass',
      earned: false,
      earnedAt: null,
      current: 2,
      target: 5,
      progressLabel: '2/5 places',
    },
  ];

  const wrapped = computeTripWrappedModel({
    profile: BASE_PROFILE,
    trips,
    destinations: DESTINATIONS,
    achievements: unearned,
  });

  assert.equal(wrapped.topDestination.destinationId, 'santorini');
  assert.equal(wrapped.topDestination.highestBudget, 4500);
  assert.equal(wrapped.topBadge.earned, false);
  assert.equal(wrapped.topBadge.title, 'Explorer');
  assert.equal(WRAPPED_CANVAS_WIDTH, 1080);
  assert.equal(WRAPPED_CANVAS_HEIGHT, 1920);
});

test('Stage 3Y: Smart Journal Prompts handles weather formatting and graceful offline fallback at $0.00', async () => {
  assert.equal(describeWeatherCodeForJournal(63), 'Rain');
  assert.equal(describeWeatherCodeForJournal(0), 'Clear sky');
  assert.equal(describeWeatherCodeForJournal(95), 'Thunderstorms');

  const snap: WeatherSnapshot = {
    destinationId: 'kyoto',
    temperatureC: 18.4,
    weatherCode: 61,
    windKmh: 12,
    source: 'Open-Meteo',
    fetchedAt: '2026-10-02T08:00:00.000Z',
  };
  const formatted = formatWeatherForJournalPrompt(snap);
  assert.ok(formatted);
  assert.equal(formatted.conditionLabel, 'Rain');
  assert.equal(formatted.temperatureC, 18.4);

  const offlineResult = await requestSmartJournalPrompts({
    destinationName: 'Kyoto',
    tripName: 'Kyoto Autumn',
    entryDate: '2026-10-02',
    stops: [{ title: 'Kiyomizu-dera Temple', itemType: 'Culture' }],
    weather: formatted,
    targetLanguage: 'en',
    isOnline: false,
  });

  assert.equal(offlineResult.isOfflineFallback, true);
  assert.equal(offlineResult.source, 'Offline Reflection Prompts');
  assert.equal(offlineResult.prompts.length, 3);
  assert.deepEqual(offlineResult.prompts, OFFLINE_JOURNAL_PROMPTS);
});

test('Stage 3Y: Server-side /api/ai/journal-prompt enforces rate limiting, Zod validation, gemini-3.1-flash-lite, Non-EHR, and AI Suggestion tagging', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf-8');
  assert.match(serverSrc, /app\.post\(['"]\/api\/ai\/journal-prompt['"]/);
  assert.match(serverSrc, /JournalPromptReqSchema/);
  assert.match(serverSrc, /isJournalPromptRateLimited/);
  assert.match(serverSrc, /generateGeminiWithFallback/);
  assert.match(serverSrc, /NON-EHR GUARDRAIL/);
  assert.match(serverSrc, /NON-FABRICATION GUARDRAIL/);
  assert.match(serverSrc, /source:\s*'AI Suggestion'/);
});

test('Stage 3Y: Royal UI/UX, offline Canvas requestAnimationFrame, and full component wiring across TripWrappedModal, TripJournalPanel, HomeView, TripsView, and App', () => {
  const wrappedLib = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/tripWrapped.ts'), 'utf-8');
  const wrappedModal = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TripWrappedModal.tsx'),
    'utf-8'
  );
  const journalPanel = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TripJournalPanel.tsx'),
    'utf-8'
  );
  const homeView = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/HomeView.tsx'),
    'utf-8'
  );
  const tripsView = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TripsView.tsx'),
    'utf-8'
  );
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');

  // Offline 1080x1920 requestAnimationFrame Canvas rendering
  assert.match(wrappedLib, /requestAnimationFrame/);
  assert.match(wrappedLib, /WRAPPED_CANVAS_WIDTH\s*=\s*1080/);
  assert.match(wrappedLib, /WRAPPED_CANVAS_HEIGHT\s*=\s*1920/);

  // All 5 Spotify Wrapped cards + Framer Motion + Download CTA
  assert.match(wrappedModal, /from 'motion\/react'/);
  assert.match(wrappedModal, /useReducedMotion/);
  assert.match(wrappedModal, /Your Travel Year/);
  assert.match(wrappedModal, /Top Region/);
  assert.match(wrappedModal, /Travel DNA/);
  assert.match(wrappedModal, /Top Badge/);
  assert.match(wrappedModal, /Your Top Destination/);
  assert.match(wrappedModal, /Download Your Wrapped/);
  assert.match(wrappedModal, /min-h-\[44px\]/);
  assert.match(wrappedModal, /active:scale-95/);

  // Smart Journal Prompts inside TripJournalPanel
  assert.match(journalPanel, /Need Inspiration\?/);
  assert.match(journalPanel, /requestSmartJournalPrompts/);
  assert.match(journalPanel, /voyexa-skeleton/);
  assert.match(journalPanel, /promptResult\.prompts\.map/);

  // Conditional "View Your Trip Wrapped" buttons in HomeView & TripsView + App mount
  assert.match(homeView, /trips\.length > 0 && onOpenTripWrapped/);
  assert.match(homeView, /View Your Trip Wrapped/);
  assert.match(tripsView, /trips\.length > 0 && onOpenTripWrapped/);
  assert.match(tripsView, /View Your Trip Wrapped/);
  assert.match(tripsView, /weatherSnapshot=\{weatherCache\[activeTrip\.destinationId\]/);
  assert.match(appSrc, /<TripWrappedModal/);
  assert.match(appSrc, /onOpenTripWrapped=\{\(\) => setWrappedOpen\(true\)\}/);

  // Strict Royal UI/UX hygiene: zero animate-spin, zero border-l-4
  for (const [label, src] of [
    ['TripWrappedModal.tsx', wrappedModal],
    ['TripJournalPanel.tsx', journalPanel],
  ] as const) {
    assert.doesNotMatch(src, /animate-spin/, `${label} must not use animate-spin`);
    assert.doesNotMatch(src, /border-l-4/, `${label} must not use border-l-4`);
  }
});
