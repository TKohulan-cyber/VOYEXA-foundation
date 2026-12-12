import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_PLACES } from '../src/data/catalog';
import {
  filterAndSortPlacesForTravelStyle,
  getPremiumPlacesForDestination,
  isPremiumPlace,
  LUXURY_MODE_TOAST,
  normalizeTravelStyleMode,
  rankDestinationsForTravelStyle,
} from '../src/lib/luxuryMode';
import {
  buildPostTripReviewDraft,
  findRecentCompletedOwnTrip,
  isOwnTrip,
  POST_TRIP_WINDOW_DAYS,
} from '../src/lib/postTripFollowUp';
import { buildSignedOutCleanState, createDefaultState } from '../src/lib/storage';
import { Place, Trip } from '../src/types/voyexa';

function makeTrip(overrides: Partial<Trip>): Trip {
  return {
    id: 'trip-test-1',
    name: 'Autumn in Kyoto',
    destinationId: 'kyoto',
    startingLocation: 'Colombo',
    departureDate: '2026-11-01',
    returnDate: '2026-11-20',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 2400,
    currency: 'USD',
    interests: ['History & Culture'],
    notes: '',
    createdAt: '2026-10-01T00:00:00Z',
    ownerId: 'user-self',
    ...overrides,
  };
}

test('Stage 4D: Luxury Mode filters and promotes premium catalog stays, fine dining, and guides offline (DEC-17 compliant)', () => {
  assert.equal(
    LUXURY_MODE_TOAST,
    'Luxury Mode filters for premium experiences, not sponsored placements.'
  );
  assert.equal(normalizeTravelStyleMode('luxury'), 'luxury');
  assert.equal(normalizeTravelStyleMode('standard'), 'standard');
  assert.equal(normalizeTravelStyleMode('unknown'), 'standard');

  // Verify catalog has curated premium stays, fine dining, and local guides
  const premiumPlaces = SEED_PLACES.filter(isPremiumPlace);
  assert.ok(premiumPlaces.length >= 12, 'Catalog should include curated premium places');
  assert.ok(
    premiumPlaces.some((p) => p.category === 'Hotel'),
    'Premium catalog should include stays'
  );
  assert.ok(
    premiumPlaces.some((p) => p.category === 'Restaurant'),
    'Premium catalog should include fine dining'
  );
  assert.ok(
    premiumPlaces.some((p) => p.category === 'Local Guide'),
    'Premium catalog should include exclusive guides'
  );

  // Every destination in the catalog should have at least 1 curated premium option
  for (const dest of DESTINATIONS) {
    const destPremium = getPremiumPlacesForDestination(dest.id, SEED_PLACES);
    assert.ok(
      destPremium.length >= 1,
      `Destination ${dest.name} should have at least one curated premium place`
    );
  }

  // Destination ranking promotes higher premium count in luxury mode while keeping order in standard mode
  const syntheticPlaces: Place[] = [
    {
      ...SEED_PLACES[0],
      id: 'std-ella-1',
      destinationId: 'ella',
      category: 'Attraction',
      luxuryTier: 'standard',
    },
    {
      ...SEED_PLACES[0],
      id: 'prem-kyoto-1',
      destinationId: 'kyoto',
      category: 'Hotel',
      luxuryTier: 'premium',
    },
    {
      ...SEED_PLACES[0],
      id: 'prem-kyoto-2',
      destinationId: 'kyoto',
      category: 'Restaurant',
      luxuryTier: 'premium',
    },
  ];
  const sampleDests = [
    DESTINATIONS.find((d) => d.id === 'ella')!,
    DESTINATIONS.find((d) => d.id === 'kyoto')!,
  ];

  const standardRanked = rankDestinationsForTravelStyle(sampleDests, syntheticPlaces, 'standard');
  assert.equal(standardRanked[0].destination.id, 'ella');

  const luxuryRanked = rankDestinationsForTravelStyle(sampleDests, syntheticPlaces, 'luxury');
  assert.equal(luxuryRanked[0].destination.id, 'kyoto');
  assert.equal(luxuryRanked[0].premiumCount, 2);

  // Place sorting & premium-only filtering
  const promoted = filterAndSortPlacesForTravelStyle(syntheticPlaces, 'luxury', false);
  assert.equal(promoted[0].luxuryTier, 'premium');
  assert.equal(promoted.length, 3);

  const premiumOnly = filterAndSortPlacesForTravelStyle(syntheticPlaces, 'luxury', true);
  assert.equal(premiumOnly.length, 2);
  assert.ok(premiumOnly.every(isPremiumPlace));

  // IndexedDB default state & sign-out cleanup behavior
  const defaults = createDefaultState();
  assert.equal(defaults.travelStyleMode, 'standard');
  assert.deepEqual(defaults.dismissedPostTripIds, []);

  const cleaned = buildSignedOutCleanState({
    travelStyleMode: 'luxury',
    dismissedPostTripIds: ['trip-private-1'],
  });
  assert.equal(cleaned.travelStyleMode, 'luxury');
  assert.deepEqual(cleaned.dismissedPostTripIds, []);
});

test('Stage 4D: Smart Post-Trip Follow-Up strictly scopes to own trips returned within 30 days and supports dismiss + review draft', () => {
  assert.equal(POST_TRIP_WINDOW_DAYS, 30);
  const nowDateIso = '2026-11-28';

  const recentOwnTrip = makeTrip({
    id: 'trip-recent-own',
    destinationId: 'kyoto',
    returnDate: '2026-11-20', // 8 days ago
    ownerId: 'uid-alice',
  });
  const fresherOwnTrip = makeTrip({
    id: 'trip-fresher-own',
    name: 'Santorini Sunsets',
    destinationId: 'santorini',
    returnDate: '2026-11-25', // 3 days ago
    ownerId: 'uid-alice',
  });
  const tooOldOwnTrip = makeTrip({
    id: 'trip-old-own',
    destinationId: 'paris',
    returnDate: '2026-10-15', // 44 days ago (> 30)
    ownerId: 'uid-alice',
  });
  const futureOwnTrip = makeTrip({
    id: 'trip-future-own',
    destinationId: 'bali',
    returnDate: '2026-12-10', // future
    ownerId: 'uid-alice',
  });
  const todayReturningTrip = makeTrip({
    id: 'trip-today-own',
    destinationId: 'lisbon',
    returnDate: '2026-11-28', // 0 days ago (not yet passed)
    ownerId: 'uid-alice',
  });
  const strangerRecentTrip = makeTrip({
    id: 'trip-stranger',
    destinationId: 'maldives',
    returnDate: '2026-11-27', // 1 day ago, but owned by another user!
    ownerId: 'uid-bob',
  });

  // Strict own-trip boundary check
  assert.equal(isOwnTrip(recentOwnTrip, 'uid-alice'), true);
  assert.equal(isOwnTrip(strangerRecentTrip, 'uid-alice'), false);
  assert.equal(isOwnTrip(strangerRecentTrip, null), false);

  // Picks the most recently completed own trip (ignores stranger, future, today, >30 days)
  const match = findRecentCompletedOwnTrip({
    trips: [
      tooOldOwnTrip,
      futureOwnTrip,
      todayReturningTrip,
      strangerRecentTrip,
      recentOwnTrip,
      fresherOwnTrip,
    ],
    destinations: DESTINATIONS,
    currentUserId: 'uid-alice',
    dismissedTripIds: [],
    nowDateIso,
  });
  assert.ok(match);
  assert.equal(match.trip.id, 'trip-fresher-own');
  assert.equal(match.daysSinceReturn, 3);
  assert.equal(match.destinationName, 'Santorini');

  // Dismissing the freshest trip falls back to next qualifying own trip
  const afterDismissOne = findRecentCompletedOwnTrip({
    trips: [strangerRecentTrip, recentOwnTrip, fresherOwnTrip],
    destinations: DESTINATIONS,
    currentUserId: 'uid-alice',
    dismissedTripIds: ['trip-fresher-own'],
    nowDateIso,
  });
  assert.ok(afterDismissOne);
  assert.equal(afterDismissOne.trip.id, 'trip-recent-own');
  assert.equal(afterDismissOne.daysSinceReturn, 8);
  assert.equal(afterDismissOne.destinationName, 'Kyoto');

  // Dismissing all own qualifying trips returns null (never falls back to stranger trip)
  const afterDismissAll = findRecentCompletedOwnTrip({
    trips: [strangerRecentTrip, recentOwnTrip, fresherOwnTrip, tooOldOwnTrip, futureOwnTrip],
    destinations: DESTINATIONS,
    currentUserId: 'uid-alice',
    dismissedTripIds: ['trip-fresher-own', 'trip-recent-own'],
    nowDateIso,
  });
  assert.equal(afterDismissAll, null);

  // Review draft includes destination name
  const draft = buildPostTripReviewDraft('Kyoto');
  assert.ok(draft.includes('Just returned from Kyoto!'));
  assert.ok(draft.includes('hidden gems'));
});

test('Stage 4D: Royal UI/UX standards and cross-view wiring verified across Explore, Home, Community, and App', () => {
  const exploreSrc = fs.readFileSync(
    path.resolve('src/components/ExploreView.tsx'),
    'utf8'
  );
  const postTripCardSrc = fs.readFileSync(
    path.resolve('src/components/PostTripFollowUpCard.tsx'),
    'utf8'
  );
  const homeSrc = fs.readFileSync(
    path.resolve('src/components/HomeView.tsx'),
    'utf8'
  );
  const communitySrc = fs.readFileSync(
    path.resolve('src/components/CommunityView.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  // Explore Luxury Mode UI & DEC-17 non-sponsored notice
  assert.ok(exploreSrc.includes('Travel Style'), 'ExploreView should render Travel Style toggle');
  assert.ok(exploreSrc.includes('LUXURY_MODE_TOAST'), 'ExploreView should fire DEC-17 Luxury Mode toast');
  assert.ok(exploreSrc.includes('from-amber-'), 'ExploreView should apply subtle gold gradient accent');
  assert.ok(exploreSrc.includes('Premium'), 'ExploreView should display Premium badge');

  // Post-Trip Follow-Up card UI & Home wiring
  assert.ok(postTripCardSrc.includes('Welcome back from {destinationName}!'));
  assert.ok(postTripCardSrc.includes('View Your Trip Wrapped'));
  assert.ok(postTripCardSrc.includes('Write a Review'));
  assert.ok(postTripCardSrc.includes('min-h-[44px]'));
  assert.ok(postTripCardSrc.includes('active:scale-95'));
  assert.ok(!postTripCardSrc.includes('animate-spin'));
  assert.ok(!postTripCardSrc.includes('border-l-4'));
  assert.ok(!postTripCardSrc.includes('window.open'));

  assert.ok(homeSrc.includes('PostTripFollowUpCard'));
  assert.ok(homeSrc.includes('findRecentCompletedOwnTrip'));

  // Community pre-filled review draft wiring
  assert.ok(communitySrc.includes('prefillPostDraft'));
  assert.ok(communitySrc.includes('composerTextareaRef'));

  // App state & IndexedDB persistence wiring
  assert.ok(appSrc.includes('handleChangeTravelStyleMode'));
  assert.ok(appSrc.includes('handleDismissPostTrip'));
  assert.ok(appSrc.includes('handleWritePostTripReview'));
  assert.ok(appSrc.includes('travelStyleMode={state.travelStyleMode}'));
  assert.ok(appSrc.includes('dismissedPostTripIds={state.dismissedPostTripIds}'));
});
