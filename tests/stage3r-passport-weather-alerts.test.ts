import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  computeVirtualPassport,
  isTripInPast,
  PASSPORT_CANVAS_HEIGHT,
  PASSPORT_CANVAS_WIDTH,
} from '../src/lib/virtualPassport';
import {
  evaluateDayWeatherAlert,
  isRainWeatherCode,
} from '../src/lib/weatherAlerts';
import { ItineraryItem, Trip, UserProfile, WeatherSnapshot } from '../src/types/voyexa';

const BASE_PROFILE: UserProfile = {
  id: 'traveller-3r',
  signedIn: true,
  displayName: 'Kenji Sato',
  username: '@kenjisato',
  dob: '1991-08-20',
  bio: 'Collecting global architecture and quiet tea houses.',
  homeCountry: 'Japan',
  baseCurrency: 'USD',
  preferredLanguage: 'en',
  activeMode: 'audience_traveller',
  profileVisibility: 'Public',
  interests: ['History & Culture', 'Food'],
};

function makeTrip(
  id: string,
  destinationId: string,
  name: string,
  departureDate: string,
  returnDate: string
): Trip {
  return {
    id,
    name,
    startingLocation: 'Tokyo',
    destinationId,
    departureDate,
    returnDate,
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 2400,
    currency: 'USD',
    interests: ['History & Culture'],
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

const SAMPLE_DAY_ITEMS: ItineraryItem[] = [
  {
    id: 'item-1',
    tripId: 'trip-kyoto',
    title: 'Fushimi Inari Shrine',
    itemType: 'Attraction',
    dayNumber: 2,
    sortOrder: 1,
    startTime: '08:30',
    notes: 'Outdoor torii gate trail',
  },
  {
    id: 'item-2',
    tripId: 'trip-kyoto',
    title: 'Nishiki Market',
    itemType: 'Meal',
    dayNumber: 2,
    sortOrder: 2,
    startTime: '12:30',
    notes: 'Covered food arcade',
  },
];

describe('Stage 3R: Virtual Passport & Stamps + Smart Weather Itinerary Alerts', () => {
  it('mints Virtual Passport stamps strictly for past trips and never fabricates upcoming stamps', () => {
    assert.equal(PASSPORT_CANVAS_WIDTH, 1200);
    assert.equal(PASSPORT_CANVAS_HEIGHT, 1500);

    const refDate = '2026-11-26';
    const pastKyoto = makeTrip('t-past-1', 'kyoto', 'Kyoto Cherry Blossoms', '2026-04-02', '2026-04-07');
    const pastLisbon = makeTrip('t-past-2', 'lisbon', 'Lisbon Tramways', '2025-09-10', '2025-09-15');
    const upcomingParis = makeTrip('t-future-1', 'paris', 'Paris New Year', '2026-12-28', '2027-01-03');

    assert.equal(isTripInPast(pastKyoto, refDate), true);
    assert.equal(isTripInPast(upcomingParis, refDate), false);

    const model = computeVirtualPassport({
      profile: BASE_PROFILE,
      trips: [pastKyoto, pastLisbon, upcomingParis],
      destinations: DESTINATIONS,
      referenceDateIso: refDate,
    });

    assert.equal(model.totalStamps, 2);
    assert.equal(model.uniqueCountriesCount, 2);
    assert.equal(model.stamps[0].stampLabel, 'Kyoto, Japan - 2026');
    assert.equal(model.stamps[0].countryCode, 'JPN');
    assert.equal(model.stamps[1].stampLabel, 'Lisbon, Portugal - 2025');
    assert.equal(model.stamps[1].countryCode, 'PRT');
    assert.equal(model.filename, 'voyexa-passport-kenji-sato.png');
    assert.ok(model.passportNumber.startsWith('VYX-'));
  });

  it('returns an honest 0-stamp Virtual Passport when no past trips exist', () => {
    const upcomingOnly = makeTrip('t-future', 'santorini', 'Summer Escape', '2027-06-10', '2027-06-16');
    const model = computeVirtualPassport({
      profile: BASE_PROFILE,
      trips: [upcomingOnly],
      destinations: DESTINATIONS,
      referenceDateIso: '2026-11-26',
    });

    assert.equal(model.totalStamps, 0);
    assert.equal(model.uniqueCountriesCount, 0);
    assert.deepEqual(model.stamps, []);
  });

  it('triggers Smart Weather Alerts for rain, heavy wind, and extreme temperatures with pre-filled AI swap prompts', () => {
    assert.equal(isRainWeatherCode(61), true);
    assert.equal(isRainWeatherCode(95), true);
    assert.equal(isRainWeatherCode(1), false);

    const rainWeather: WeatherSnapshot = {
      destinationId: 'kyoto',
      temperatureC: 18,
      weatherCode: 63,
      windKmh: 14,
      source: 'Open-Meteo Cached',
      fetchedAt: '2026-11-26T09:00:00.000Z',
    };

    const rainAlert = evaluateDayWeatherAlert({
      weather: rainWeather,
      dayNumber: 2,
      destinationName: 'Kyoto',
      dayItems: SAMPLE_DAY_ITEMS,
    });

    assert.ok(rainAlert !== null);
    assert.equal(rainAlert.severity, 'rain');
    assert.equal(rainAlert.headline, 'Rain expected on Day 2. Consider indoor alternatives.');
    assert.equal(
      rainAlert.indoorSwapPrompt,
      "It's raining on Day 2 in Kyoto. Suggest 2 indoor alternatives for Fushimi Inari Shrine."
    );

    const windAlert = evaluateDayWeatherAlert({
      weather: { ...rainWeather, weatherCode: 2, windKmh: 44 },
      dayNumber: 3,
      destinationName: 'Reykjavik',
      dayItems: SAMPLE_DAY_ITEMS,
    });
    assert.ok(windAlert !== null);
    assert.equal(windAlert.severity, 'wind');
    assert.ok(windAlert.headline.includes('Heavy wind (44 km/h) expected on Day 3'));

    const heatAlert = evaluateDayWeatherAlert({
      weather: { ...rainWeather, weatherCode: 0, windKmh: 8, temperatureC: 38 },
      dayNumber: 1,
      destinationName: 'Santorini',
      dayItems: SAMPLE_DAY_ITEMS,
    });
    assert.ok(heatAlert !== null);
    assert.equal(heatAlert.severity, 'extreme_heat');
    assert.ok(heatAlert.headline.includes('Extreme heat (38°C) expected on Day 1'));

    const coldAlert = evaluateDayWeatherAlert({
      weather: { ...rainWeather, weatherCode: 1, windKmh: 10, temperatureC: -3 },
      dayNumber: 4,
      destinationName: 'Reykjavik',
      dayItems: SAMPLE_DAY_ITEMS,
    });
    assert.ok(coldAlert !== null);
    assert.equal(coldAlert.severity, 'extreme_cold');
  });

  it('gracefully returns null when cached weather is missing or conditions are mild/clear', () => {
    assert.equal(
      evaluateDayWeatherAlert({
        weather: undefined,
        dayNumber: 1,
        destinationName: 'Kyoto',
        dayItems: SAMPLE_DAY_ITEMS,
      }),
      null
    );

    const clearWeather: WeatherSnapshot = {
      destinationId: 'kyoto',
      temperatureC: 22,
      weatherCode: 1,
      windKmh: 12,
      source: 'Open-Meteo Cached',
      fetchedAt: '2026-11-26T09:00:00.000Z',
    };

    assert.equal(
      evaluateDayWeatherAlert({
        weather: clearWeather,
        dayNumber: 1,
        destinationName: 'Kyoto',
        dayItems: SAMPLE_DAY_ITEMS,
      }),
      null
    );
  });

  it('enforces Royal UI/UX rules, requestAnimationFrame Canvas draw, and complete Stage 3R wiring', () => {
    const root = process.cwd();
    const passportSectionSrc = fs.readFileSync(
      path.join(root, 'src/components/VirtualPassportSection.tsx'),
      'utf8'
    );
    const profileViewSrc = fs.readFileSync(
      path.join(root, 'src/components/ProfileBusinessView.tsx'),
      'utf8'
    );
    const tripsViewSrc = fs.readFileSync(
      path.join(root, 'src/components/TripsView.tsx'),
      'utf8'
    );
    const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

    // Non-blocking Canvas via requestAnimationFrame, zero animate-spin, >=44px touch targets
    assert.equal(passportSectionSrc.includes('requestAnimationFrame'), true);
    assert.equal(passportSectionSrc.includes('animate-spin'), false);
    assert.equal(passportSectionSrc.includes('voyexa-shimmer'), true);
    assert.equal(passportSectionSrc.includes('min-h-[44px]'), true);
    assert.equal(passportSectionSrc.includes('Your Passport'), true);
    assert.equal(passportSectionSrc.includes('Download Passport Page'), true);

    // Complete integration wiring across Profile, Trips, and App
    assert.equal(profileViewSrc.includes('<VirtualPassportSection'), true);
    assert.equal(tripsViewSrc.includes('evaluateDayWeatherAlert'), true);
    assert.equal(tripsViewSrc.includes('Suggest Indoor Swaps'), true);
    assert.equal(appSrc.includes('onOpenAiConcierge'), true);
  });
});
