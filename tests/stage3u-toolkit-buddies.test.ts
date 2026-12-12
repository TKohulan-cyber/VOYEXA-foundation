import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_TRAVELLERS } from '../src/data/catalog';
import {
  celsiusToFahrenheit,
  extractCompassHeading,
  fahrenheitToCelsius,
  formatToolkitNumber,
  headingToCardinal,
  kgToLbs,
  kmToMiles,
  lbsToKg,
  milesToKm,
  normalizeHeadingDegrees,
  TOOLKIT_PRIVACY_NOTICE,
} from '../src/lib/travelToolkit';
import {
  findTravelBuddyMatches,
  isChildSafetyCompatibleForMatching,
} from '../src/lib/travelBuddyMatcher';
import { Trip, UserProfile } from '../src/types/voyexa';

const ADULT_PROFILE: UserProfile = {
  id: 'user-adult-test',
  signedIn: true,
  displayName: 'Samira Fernando',
  username: '@samira',
  bio: 'Architecture and historic city walker.',
  homeCountry: 'Sri Lanka',
  dob: '1993-08-14',
  interests: ['History & Culture', 'Food'],
  profileVisibility: 'Public',
  activeMode: 'audience_traveller',
  baseCurrency: 'USD',
  preferredLanguage: 'en',
};

const MINOR_PROFILE: UserProfile = {
  ...ADULT_PROFILE,
  id: 'user-minor-test',
  displayName: 'Alex Junior',
  username: '@alex_jr',
  dob: '2012-03-10',
  profileVisibility: 'Private',
};

const KYOTO_DEC_TRIP: Trip = {
  id: 'trip-kyoto-dec',
  name: 'Winter Temples in Kyoto',
  startingLocation: 'Colombo',
  destinationId: 'kyoto',
  departureDate: '2026-12-14',
  returnDate: '2026-12-21',
  travellers: 1,
  purpose: 'Solo',
  budgetTier: 'Moderate',
  budgetLimit: 2000,
  currency: 'USD',
  interests: ['History & Culture'],
  notes: 'Quiet morning shrine walks.',
  createdAt: '2026-11-01T10:00:00.000Z',
};

test('Stage 3U: Offline Unit Converter performs accurate bidirectional math for Temp, Distance, and Weight', () => {
  assert.equal(TOOLKIT_PRIVACY_NOTICE, 'These tools use your device sensors locally and never upload data.');

  // Temperature: 0C = 32F, 100C = 212F
  assert.equal(formatToolkitNumber(celsiusToFahrenheit(0), 1), '32');
  assert.equal(formatToolkitNumber(celsiusToFahrenheit(100), 1), '212');
  assert.equal(formatToolkitNumber(fahrenheitToCelsius(68), 1), '20');

  // Distance: 10 km ~ 6.21 mi, round-trip
  const mi = kmToMiles(10);
  assert.ok(Math.abs(mi - 6.2137) < 0.001);
  assert.ok(Math.abs(milesToKm(mi) - 10) < 0.001);

  // Weight: 20 kg ~ 44.09 lbs, round-trip
  const lbs = kgToLbs(20);
  assert.ok(Math.abs(lbs - 44.0924) < 0.01);
  assert.ok(Math.abs(lbsToKg(lbs) - 20) < 0.001);
});

test('Stage 3U: Digital Compass extracts iOS/standard headings and maps to cardinal directions', () => {
  assert.equal(normalizeHeadingDegrees(-10), 350);
  assert.equal(normalizeHeadingDegrees(375), 15);

  // iOS Safari webkitCompassHeading preferred directly
  assert.equal(extractCompassHeading({ webkitCompassHeading: 92.4, alpha: 180 }), 92);
  // Standard DeviceOrientationEvent alpha fallback (360 - alpha)
  assert.equal(extractCompassHeading({ alpha: 90 }), 270);
  assert.equal(extractCompassHeading({ alpha: null }), null);

  assert.equal(headingToCardinal(0), 'N');
  assert.equal(headingToCardinal(45), 'NE');
  assert.equal(headingToCardinal(90), 'E');
  assert.equal(headingToCardinal(180), 'S');
  assert.equal(headingToCardinal(270), 'W');
  assert.equal(headingToCardinal(315), 'NW');
});

test('Stage 3U: Travel Buddy Matcher ranks overlapping Kyoto trips & shared Travel DNA while excluding minors', () => {
  const result = findTravelBuddyMatches({
    profile: ADULT_PROFILE,
    userTrips: [KYOTO_DEC_TRIP],
    destinations: DESTINATIONS,
    vibeAnswers: null,
    candidates: SEED_TRAVELLERS,
  });

  assert.equal(result.userIsMinor, false);
  // trav-minor-demo (Nadia K.) MUST be excluded for adult user
  assert.ok(result.blockedCrossAgeCount >= 1);
  assert.equal(
    result.matches.some((m) => m.persona.id === 'trav-minor-demo' || m.persona.isMinor),
    false
  );

  // All 4 adult community seed travellers (Amaya, Kenji, Lucía, Tom) should be present
  const matchedIds = result.matches.map((m) => m.persona.id);
  assert.ok(matchedIds.includes('trav-kenji'));
  assert.ok(matchedIds.includes('trav-amaya'));
  assert.ok(matchedIds.includes('trav-lucia'));
  assert.ok(matchedIds.includes('trav-tom'));

  // Kenji shares Cultural Explorer DNA + overlapping Kyoto Dec 2026 trip -> top ranked
  const kenjiMatch = result.matches.find((m) => m.persona.id === 'trav-kenji');
  assert.ok(kenjiMatch);
  assert.ok(kenjiMatch.overlappingTrips.some((t) => t.destinationId === 'kyoto'));
  assert.equal(result.matches[0].persona.id, 'trav-kenji');
});

test('Stage 3U: Travel Buddy Matcher enforces Permanent Rule #7 (zero adult-to-minor matching, fail-closed)', () => {
  const adultSeed = SEED_TRAVELLERS.find((p) => p.id === 'trav-kenji')!;
  const minorSeed = SEED_TRAVELLERS.find((p) => p.id === 'trav-minor-demo')!;

  // Cross-age pairs strictly forbidden
  assert.equal(isChildSafetyCompatibleForMatching(ADULT_PROFILE.dob, minorSeed), false);
  assert.equal(isChildSafetyCompatibleForMatching(MINOR_PROFILE.dob, adultSeed), false);
  // Missing/invalid DOB fails closed as minor -> cannot match adult
  assert.equal(isChildSafetyCompatibleForMatching('', adultSeed), false);

  // Minor account receives 0 matches against adult seed pool
  const minorResult = findTravelBuddyMatches({
    profile: MINOR_PROFILE,
    userTrips: [KYOTO_DEC_TRIP],
    destinations: DESTINATIONS,
    vibeAnswers: null,
    candidates: SEED_TRAVELLERS,
  });
  assert.equal(minorResult.userIsMinor, true);
  assert.equal(minorResult.matches.length, 0);
  assert.ok(minorResult.blockedCrossAgeCount >= 4);
});

test('Stage 3U: Royal UI/UX, sensor fallbacks, privacy notices, and wiring checks', () => {
  const root = process.cwd();
  const toolkitSrc = fs.readFileSync(
    path.join(root, 'src/components/OfflineTravelToolkit.tsx'),
    'utf8'
  );
  const healthSrc = fs.readFileSync(
    path.join(root, 'src/components/HealthSafetyView.tsx'),
    'utf8'
  );
  const matcherModalSrc = fs.readFileSync(
    path.join(root, 'src/components/TravelBuddyMatcherModal.tsx'),
    'utf8'
  );
  const communitySrc = fs.readFileSync(
    path.join(root, 'src/components/CommunityView.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

  // OfflineTravelToolkit: camera torch + white screen fallback + DeviceOrientationEvent + iOS requestPermission + privacy notice + zero animate-spin
  assert.ok(toolkitSrc.includes("facingMode: 'environment'"));
  assert.ok(toolkitSrc.includes('track.stop()'));
  assert.ok(toolkitSrc.includes('deviceorientation'));
  assert.ok(toolkitSrc.includes('requestPermission'));
  assert.ok(toolkitSrc.includes('TOOLKIT_PRIVACY_NOTICE'));
  assert.ok(toolkitSrc.includes('min-h-[44px]'));
  assert.ok(!toolkitSrc.includes('animate-spin'));

  // HealthSafetyView: Toolkit tab wired to OfflineTravelToolkit
  assert.ok(healthSrc.includes("setSubTab('toolkit')"));
  assert.ok(healthSrc.includes('OfflineTravelToolkit'));

  // TravelBuddyMatcherModal + CommunityView + App: Find Travel Buddies, Send Message -> E2EE room, child-safety check, zero animate-spin
  assert.ok(matcherModalSrc.includes('Send Message'));
  assert.ok(matcherModalSrc.includes('Child-Safety'));
  assert.ok(matcherModalSrc.includes('min-h-[44px]'));
  assert.ok(!matcherModalSrc.includes('animate-spin'));
  assert.ok(communitySrc.includes('Find Travel Buddies'));
  assert.ok(communitySrc.includes('TravelBuddyMatcherModal'));
  assert.ok(appSrc.includes('handleOpenOrCreateBuddyRoom'));
});
