import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DESTINATIONS } from '../src/data/catalog';
import {
  computeLocalPulse,
  findActiveTrip,
  LOCAL_PULSE_OFFLINE_LABEL,
} from '../src/lib/localPulse';
import {
  STEALTH_LOCATION_BLOCKED_NOTICE,
  STEALTH_MODE_DISCLAIMER,
  STEALTH_MODE_STORAGE_KEY,
} from '../src/lib/stealthMode';
import { Trip, WeatherSnapshot } from '../src/types/voyexa';

const rootDir = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8');
}

const KYOTO_DESTINATION = DESTINATIONS.find((d) => d.id === 'kyoto') ?? DESTINATIONS[0];

function makeTrip(overrides: Partial<Trip>): Trip {
  return {
    id: 'trip-1',
    name: 'Kyoto Autumn',
    startingLocation: 'Tokyo',
    destinationId: 'kyoto',
    departureDate: '2026-10-10',
    returnDate: '2026-10-20',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 2500,
    currency: 'USD',
    interests: ['History & Culture', 'Food'],
    notes: '',
    createdAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

test('Stage 4H Local Pulse: findActiveTrip detects an active trip and ignores past/future trips', () => {
  const now = new Date(2026, 9, 15, 19, 30, 0); // 2026-10-15 19:30 local
  const pastTrip = makeTrip({
    id: 'past',
    departureDate: '2026-09-01',
    returnDate: '2026-09-08',
  });
  const futureTrip = makeTrip({
    id: 'future',
    departureDate: '2026-11-10',
    returnDate: '2026-11-18',
  });
  const activeTrip = makeTrip({
    id: 'active',
    departureDate: '2026-10-10',
    returnDate: '2026-10-20',
  });

  assert.equal(findActiveTrip([pastTrip, futureTrip], now), null);
  const found = findActiveTrip([pastTrip, activeTrip, futureTrip], now);
  assert.ok(found, 'Expected active trip to be found');
  assert.equal(found?.id, 'active');
});

test('Stage 4H Local Pulse: Sunny + Evening yields high vibrant Vibe Score; Rainy + Early Morning yields low calm score with Estimated Vibe (Offline) label', () => {
  const trip = makeTrip({});
  const sunnyWeather: WeatherSnapshot = {
    destinationId: 'kyoto',
    temperatureC: 22,
    windKmh: 8,
    weatherCode: 0,
    source: 'Open-Meteo (cached)',
    fetchedAt: '2026-10-15T10:00:00.000Z',
  };
  const rainyWeather: WeatherSnapshot = {
    destinationId: 'kyoto',
    temperatureC: 11,
    windKmh: 18,
    weatherCode: 63,
    source: 'Open-Meteo (cached)',
    fetchedAt: '2026-10-15T04:00:00.000Z',
  };

  const eveningPulse = computeLocalPulse({
    trip,
    destination: KYOTO_DESTINATION,
    weather: sunnyWeather,
    now: new Date(2026, 9, 15, 19, 30, 0),
  });
  assert.equal(eveningPulse.disclaimer, LOCAL_PULSE_OFFLINE_LABEL);
  assert.equal(eveningPulse.disclaimer, 'Estimated Vibe (Offline)');
  assert.ok(eveningPulse.vibeScore >= 85 && eveningPulse.vibeScore <= 100);
  assert.equal(eveningPulse.level, 'vibrant');
  assert.ok(eveningPulse.headline.includes('Kyoto'));
  assert.ok(eveningPulse.headline.includes(`${eveningPulse.vibeScore}%`));

  const rainyMorningPulse = computeLocalPulse({
    trip,
    destination: KYOTO_DESTINATION,
    weather: rainyWeather,
    now: new Date(2026, 9, 15, 4, 15, 0),
  });
  assert.equal(rainyMorningPulse.disclaimer, 'Estimated Vibe (Offline)');
  assert.ok(rainyMorningPulse.vibeScore >= 0 && rainyMorningPulse.vibeScore <= 30);
  assert.equal(rainyMorningPulse.level, 'calm');
  assert.ok(
    eveningPulse.vibeScore > rainyMorningPulse.vibeScore,
    'Sunny evening should score significantly higher than rainy early morning'
  );
});

test('Stage 4H Local Pulse UI: LocalPulseCard renders Estimated Vibe (Offline), pulsing cyan meter, Community CTA, and Royal UI hygiene', () => {
  const cardSrc = readSrc('src/components/LocalPulseCard.tsx');
  const homeSrc = readSrc('src/components/HomeView.tsx');
  const communitySrc = readSrc('src/components/CommunityView.tsx');

  assert.ok(cardSrc.includes('pulse.disclaimer'));
  assert.ok(cardSrc.includes('See What Travelers Are Doing'));
  assert.ok(cardSrc.includes('animate-pulse'));
  assert.ok(cardSrc.includes('#00D4FF'));
  assert.ok(cardSrc.includes('min-h-[44px]'));
  assert.ok(cardSrc.includes('active:scale-95'));
  assert.ok(cardSrc.includes('tabular-nums'));
  assert.ok(!cardSrc.includes('animate-spin'), 'Zero animate-spin allowed');
  assert.ok(!cardSrc.includes('border-l-4'), 'Zero border-l-4 allowed');
  assert.ok(!cardSrc.includes('window.open'), 'Zero window.open allowed');

  assert.ok(homeSrc.includes('LocalPulseCard'));
  assert.ok(homeSrc.includes('findActiveTrip'));
  assert.ok(homeSrc.includes('computeLocalPulse'));
  assert.ok(homeSrc.includes('onOpenCommunityForDestination'));

  assert.ok(communitySrc.includes('destinationFilterId'));
  assert.ok(communitySrc.includes('onClearDestinationFilter'));
});

test('Stage 4H Stealth Mode: Strict disclaimer, reversible Profile toggle, Community tab hiding, GPS/Near Me disabling, and Dark Navy palette', () => {
  assert.equal(
    STEALTH_MODE_DISCLAIMER,
    'Stealth Mode hides your social presence, but does not encrypt device-level data. Use the Vault for sensitive documents.'
  );
  assert.ok(STEALTH_LOCATION_BLOCKED_NOTICE.includes('Stealth Mode'));
  assert.equal(STEALTH_MODE_STORAGE_KEY, 'voyexa_stealth_mode_v1');

  const profileSrc = readSrc('src/components/ProfileBusinessView.tsx');
  const mobileNavSrc = readSrc('src/components/MobileBottomNav.tsx');
  const topNavSrc = readSrc('src/components/TopNav.tsx');
  const nearMeSrc = readSrc('src/hooks/useNearMeAlerts.ts');
  const safetyModalSrc = readSrc('src/components/SafetyCheckInModal.tsx');
  const healthSrc = readSrc('src/components/HealthSafetyView.tsx');
  const cssSrc = readSrc('src/index.css');
  const storageSrc = readSrc('src/lib/storage.ts');
  const appSrc = readSrc('src/App.tsx');

  // Profile toggle + exact disclaimer + disabled Near Me switch
  assert.ok(profileSrc.includes('STEALTH_MODE_DISCLAIMER'));
  assert.ok(profileSrc.includes('STEALTH_LOCATION_BLOCKED_NOTICE'));
  assert.ok(profileSrc.includes('onToggleStealthMode'));
  assert.ok(profileSrc.includes('Stealth Mode Privacy Control'));
  assert.ok(profileSrc.includes('Disabled (Stealth)'));

  // Navigation hides Community when Stealth Mode is active (reversible)
  assert.ok(mobileNavSrc.includes('stealthMode'));
  assert.ok(mobileNavSrc.includes("item.id !== 'community'"));
  assert.ok(mobileNavSrc.includes('grid-cols-5'));
  assert.ok(topNavSrc.includes('stealthMode'));
  assert.ok(topNavSrc.includes("link.id !== 'community'"));

  // Location features disabled in Stealth Mode
  assert.ok(nearMeSrc.includes('forceDisabled'));
  assert.ok(nearMeSrc.includes('STEALTH_LOCATION_BLOCKED_NOTICE'));
  assert.ok(safetyModalSrc.includes('stealthMode'));
  assert.ok(safetyModalSrc.includes('GPS Disabled (Stealth)'));
  assert.ok(healthSrc.includes('stealthMode'));

  // Minimalist Dark Navy palette & offline persistence
  assert.ok(cssSrc.includes('html.stealth-mode'));
  assert.ok(storageSrc.includes('stealthMode'));
  assert.ok(appSrc.includes('handleToggleStealthMode'));
  assert.ok(appSrc.includes('applyStealthModeToDocument'));
  assert.ok(appSrc.includes('forceDisabled: state.stealthMode'));
});
