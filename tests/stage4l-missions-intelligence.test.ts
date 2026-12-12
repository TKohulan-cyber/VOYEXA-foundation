import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  checkMissionCreateChildSafety,
  checkMissionJoinChildSafety,
  filterGlobalMissions,
  SEED_GLOBAL_MISSIONS,
  validateMissionFormInput,
} from '../src/lib/globalMissions';
import {
  generateWeeklyIntelligenceReport,
  getLocalDateKey,
  shouldRefreshWeeklyIntelligenceReport,
} from '../src/lib/travelIntelligence';
import { DESTINATIONS, SEED_PLACES, SEED_POSTS } from '../src/data/catalog';
import { Expense, GlobalMission, Trip, UserProfile } from '../src/types/voyexa';

const ROOT = process.cwd();

test('Stage 4L — Global Missions Board child-safety enforcement (adult/minor HTTP 403 rules) & filtering', () => {
  // Minor (<18) creating an adult_only mission must be blocked (HTTP 403)
  const minorCreateAdult = checkMissionCreateChildSafety('2011-05-10', 'adult_only');
  assert.equal(minorCreateAdult.allowed, false);
  assert.equal(minorCreateAdult.statusCode, 403);
  assert.equal(minorCreateAdult.code, 'CHILD_SAFETY_MINOR_ONLY_REQUIRED');

  // Minor (<18) creating a minor_only mission is allowed
  const minorCreateMinor = checkMissionCreateChildSafety('2011-05-10', 'minor_only');
  assert.equal(minorCreateMinor.allowed, true);
  assert.equal(minorCreateMinor.statusCode, 200);

  // Adult (18+) creating a minor_only mission must be blocked (HTTP 403)
  const adultCreateMinor = checkMissionCreateChildSafety('1992-03-14', 'minor_only');
  assert.equal(adultCreateMinor.allowed, false);
  assert.equal(adultCreateMinor.statusCode, 403);
  assert.equal(adultCreateMinor.code, 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED');

  // Adult-to-minor mission join must be blocked (HTTP 403)
  const adultJoinMinor = checkMissionJoinChildSafety('1990-01-01', {
    creatorDob: '2010-08-20',
    audienceScope: 'minor_only',
  });
  assert.equal(adultJoinMinor.allowed, false);
  assert.equal(adultJoinMinor.statusCode, 403);

  // Minor-to-adult mission join must be blocked (HTTP 403)
  const minorJoinAdult = checkMissionJoinChildSafety('2010-08-20', {
    creatorDob: '1990-01-01',
    audienceScope: 'adult_only',
  });
  assert.equal(minorJoinAdult.allowed, false);
  assert.equal(minorJoinAdult.statusCode, 403);

  // Adult-to-adult mission join is allowed
  const adultJoinAdult = checkMissionJoinChildSafety('1991-06-15', {
    creatorDob: '1990-01-01',
    audienceScope: 'adult_only',
  });
  assert.equal(adultJoinAdult.allowed, true);
  assert.equal(adultJoinAdult.statusCode, 200);

  // Minor-to-minor mission join is allowed when minor_only
  const minorJoinMinor = checkMissionJoinChildSafety('2010-04-01', {
    creatorDob: '2011-02-02',
    audienceScope: 'minor_only',
  });
  assert.equal(minorJoinMinor.allowed, true);
  assert.equal(minorJoinMinor.statusCode, 200);

  // Filtering respects cohort isolation, connection-only visibility, destination, date, and persona
  const extraConnectionMission: GlobalMission = {
    id: 'mission-conn-only',
    title: 'Private Kyoto Ramen Crawl',
    description: 'Only visible to followers and creator.',
    destinationId: 'kyoto',
    date: '2026-12-22',
    personaType: 'Food market tour',
    visibility: 'Connection-Only',
    audienceScope: 'adult_only',
    creatorId: 'trav-secret-friend',
    creatorName: 'Ren',
    creatorHandle: '@ren_eats',
    creatorDob: '1993-02-11',
    reported: false,
    createdAt: '2026-11-29T00:00:00.000Z',
  };

  const allMissions = [...SEED_GLOBAL_MISSIONS, extraConnectionMission];

  // Adult viewer not following creator does not see Connection-Only or minor_only missions
  const adultVisible = filterGlobalMissions(
    allMissions,
    { destinationId: 'kyoto', date: '', personaType: 'All' },
    { userId: 'me-adult', dob: '1990-01-01', followingIds: [] }
  );
  assert.ok(adultVisible.every((m) => m.audienceScope === 'adult_only'));
  assert.equal(
    adultVisible.some((m) => m.id === 'mission-conn-only'),
    false
  );

  // Adult viewer following creator DOES see Connection-Only mission
  const adultFollowerVisible = filterGlobalMissions(
    allMissions,
    { destinationId: 'kyoto', date: '', personaType: 'Food market tour' },
    { userId: 'me-adult', dob: '1990-01-01', followingIds: ['trav-secret-friend'] }
  );
  assert.equal(adultFollowerVisible.length, 1);
  assert.equal(adultFollowerVisible[0].id, 'mission-conn-only');

  // Minor viewer ONLY sees minor_only missions
  const minorVisible = filterGlobalMissions(
    allMissions,
    { destinationId: 'all', date: '', personaType: 'All' },
    { userId: 'me-minor', dob: '2011-01-01', followingIds: [] }
  );
  assert.ok(minorVisible.length >= 1);
  assert.ok(minorVisible.every((m) => m.audienceScope === 'minor_only'));

  // Form validation rejects short title/description
  assert.equal(
    validateMissionFormInput({
      title: 'Hi',
      description: 'Too short',
      destinationId: 'kyoto',
      date: '2026-12-20',
      personaType: 'Coffee chat',
      visibility: 'Public',
    }).valid,
    false
  );
});

test('Stage 4L — Server-side HTTP 403 child-safety endpoints in server.ts', () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert.match(serverSrc, /app\.post\('\/api\/missions\/validate-create'/);
  assert.match(serverSrc, /app\.post\('\/api\/missions\/validate-join'/);
  assert.match(serverSrc, /MissionCreateSafetySchema/);
  assert.match(serverSrc, /MissionJoinSafetySchema/);
  assert.match(serverSrc, /isMissionRateLimited/);
  assert.match(serverSrc, /CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED/);
  assert.match(serverSrc, /CHILD_SAFETY_MINOR_ONLY_REQUIRED/);
  assert.match(serverSrc, /status\(403\)/);
});

test('Stage 4L — Client-side Weekly Travel Intelligence Report calculation & daily IndexedDB caching', () => {
  const profile: UserProfile = {
    id: 'user-intel-1',
    signedIn: true,
    displayName: 'Elena Vance',
    username: '@elena',
    bio: 'Heritage traveller',
    homeCountry: 'Sri Lanka',
    dob: '1992-07-15',
    interests: ['History & Culture', 'Food'],
    profileVisibility: 'Public',
    activeMode: 'audience_traveller',
    baseCurrency: 'USD',
    preferredLanguage: 'en',
  };

  const trip: Trip = {
    id: 'trip-kyoto-intel',
    name: 'Kyoto Winter Escape',
    startingLocation: 'Colombo (CMB)',
    destinationId: 'kyoto',
    departureDate: '2026-12-11',
    returnDate: '2026-12-16',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 1000,
    currency: 'USD',
    interests: ['History & Culture', 'Food'],
    notes: 'Autumn temples & matcha',
    createdAt: '2026-11-01T00:00:00.000Z',
  };

  const expenses: Expense[] = [
    {
      id: 'exp-intel-1',
      tripId: 'trip-kyoto-intel',
      title: 'Ryokan Deposit',
      category: 'Accommodation',
      amountOriginal: 680,
      currencyOriginal: 'USD',
      amountConverted: 680,
      currencyBase: 'USD',
      fxRateUsed: 1,
      fxTimestamp: '2026-11-29',
      date: '2026-11-25',
    },
  ];

  const fixedNow = new Date('2026-11-29T12:00:00.000Z');
  const todayKey = getLocalDateKey(fixedNow);

  const report = generateWeeklyIntelligenceReport({
    profile,
    trips: [trip],
    expenses,
    destinations: DESTINATIONS,
    places: SEED_PLACES,
    savedPlaceIds: [],
    posts: SEED_POSTS,
    missions: SEED_GLOBAL_MISSIONS,
    now: fixedNow,
  });

  assert.ok(report, 'Report should be generated when user has at least 1 trip');
  assert.equal(report.generatedDateKey, todayKey);
  assert.equal(report.focusTripId, 'trip-kyoto-intel');
  assert.equal(report.tripCountdown.daysUntil, 12);
  assert.match(report.tripCountdown.headline, /Kyoto.*12 days away/);
  assert.equal(report.budgetInsight.spentPercent, 68);
  assert.equal(report.budgetInsight.remainingAmount, 320);
  assert.match(report.budgetInsight.headline, /68%.*Kyoto budget/);
  assert.ok(report.dnaInsight.archetypeTitle.length > 0);
  assert.ok(report.dnaInsight.recommendedPlaceIds.length <= 2);
  assert.ok(report.communityInsight.travellerCount >= 1);
  assert.match(report.aiRecommendationPrompt, /Kyoto/);

  // Daily refresh gate: same-day cached report must NOT regenerate on every app open
  assert.equal(shouldRefreshWeeklyIntelligenceReport(report, [trip], todayKey), false);
  // Next calendar day MUST trigger refresh
  assert.equal(shouldRefreshWeeklyIntelligenceReport(report, [trip], '2026-11-30'), true);
  // Missing report MUST trigger generation
  assert.equal(shouldRefreshWeeklyIntelligenceReport(null, [trip], todayKey), true);

  // Confirm 100% client-side (zero external API fetch calls in travelIntelligence.ts)
  const intelSrc = fs.readFileSync(path.join(ROOT, 'src/lib/travelIntelligence.ts'), 'utf8');
  assert.doesNotMatch(intelSrc, /fetch\(|axios|https?:\/\//);
});

test('Stage 4L — Wiring & Royal UI/UX hygiene across GlobalMissionsBoard and TravelIntelligenceReportCard', () => {
  const storageSrc = fs.readFileSync(path.join(ROOT, 'src/lib/storage.ts'), 'utf8');
  assert.match(storageSrc, /missions:\s*GlobalMission\[\]/);
  assert.match(storageSrc, /weeklyIntelligenceReport:\s*WeeklyIntelligenceReport \| null/);

  const communitySrc = fs.readFileSync(path.join(ROOT, 'src/components/CommunityView.tsx'), 'utf8');
  assert.match(communitySrc, /Missions Board/);
  assert.match(communitySrc, /GlobalMissionsBoard/);

  const homeSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomeView.tsx'), 'utf8');
  assert.match(homeSrc, /TravelIntelligenceReportCard/);
  assert.match(homeSrc, /profile\.signedIn && trips\.length >= 1/);

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
  assert.match(appSrc, /shouldRefreshWeeklyIntelligenceReport/);
  assert.match(appSrc, /handleOpenOrCreateMissionRoom/);
  assert.match(appSrc, /handleReportGlobalMission/);

  const uiFiles = [
    'src/components/GlobalMissionsBoard.tsx',
    'src/components/TravelIntelligenceReportCard.tsx',
  ];
  for (const relPath of uiFiles) {
    const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    assert.match(src, /min-h-\[44px\]/, `${relPath} must enforce >=44px touch targets`);
    assert.match(src, /active:scale-95/, `${relPath} must use active:scale-95 feedback`);
    assert.match(src, /tabular-nums/, `${relPath} must use tabular-nums for numeric figures`);
    assert.match(src, /dark:/, `${relPath} must include dark mode parity`);
    assert.doesNotMatch(src, /animate-spin/, `${relPath} must not use animate-spin`);
    assert.doesNotMatch(src, /border-l-4/, `${relPath} must not use border-l-4`);
    assert.doesNotMatch(src, /window\.open\(/, `${relPath} must not use window.open`);
  }
});
