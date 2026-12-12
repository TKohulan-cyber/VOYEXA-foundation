import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  createCurrencyRateAlert,
  evaluateCurrencyAlerts,
  formatAlertRate,
} from '../src/lib/currencyAlerts';
import {
  buildGreenerAlternativesPrompt,
  calculateTripCarbonFootprint,
  ECO_FOOTPRINT_DISCLAIMER,
  FLIGHT_CO2_KG_PER_KM,
  resolveStartingLocationCoordinates,
  TRAIN_CO2_KG_PER_KM,
} from '../src/lib/ecoFootprint';
import { haversineDistanceKm } from '../src/lib/routeOptimizer';
import { CurrencyRateAlert, FxRatesSnapshot } from '../src/types/voyexa';

const ROOT = process.cwd();
const readSource = (relPath: string): string =>
  fs.readFileSync(path.join(ROOT, relPath), 'utf8');

const MOCK_FX_SNAPSHOT: FxRatesSnapshot = {
  base: 'USD',
  date: '2026-11-28',
  rates: {
    USD: 1,
    JPY: 150.2,
    EUR: 0.92,
    GBP: 0.79,
    LKR: 298.5,
  },
  fetchedAt: '2026-11-28T12:00:00Z',
  source: 'Offline test snapshot',
  isLive: false,
};

test('Stage 4A — Currency rate alerts trigger cleanly on cached FX rates and respect paused/below-target states', () => {
  const validRes = createCurrencyRateAlert({
    fromCurrency: 'usd',
    toCurrency: 'jpy',
    targetRate: 150,
    ownerId: 'user-123',
  });
  assert.equal(validRes.ok, true);
  if (!validRes.ok) return;

  assert.equal(validRes.alert.fromCurrency, 'USD');
  assert.equal(validRes.alert.toCurrency, 'JPY');
  assert.equal(validRes.alert.active, true);

  const pausedAlert: CurrencyRateAlert = {
    ...validRes.alert,
    id: 'alert-paused',
    active: false,
  };
  const unmetAlert: CurrencyRateAlert = {
    ...validRes.alert,
    id: 'alert-unmet',
    targetRate: 160,
  };

  const triggered = evaluateCurrencyAlerts(
    [validRes.alert, pausedAlert, unmetAlert],
    MOCK_FX_SNAPSHOT
  );

  assert.equal(triggered.length, 1);
  assert.equal(triggered[0].alert.id, validRes.alert.id);
  assert.equal(triggered[0].message, 'FX Alert: 1 USD is now 150.2 JPY!');
  assert.equal(formatAlertRate(150.2), '150.2');

  // Reject identical currency pairs and non-positive targets
  const samePair = createCurrencyRateAlert({
    fromCurrency: 'USD',
    toCurrency: 'USD',
    targetRate: 1,
  });
  assert.equal(samePair.ok, false);

  const negativeRate = createCurrencyRateAlert({
    fromCurrency: 'USD',
    toCurrency: 'EUR',
    targetRate: -0.5,
  });
  assert.equal(negativeRate.ok, false);
});

test('Stage 4A — All 12 editorial destinations carry plausible 1-5 Eco-Scores and transit summaries', () => {
  assert.equal(DESTINATIONS.length, 12);
  for (const dest of DESTINATIONS) {
    assert.ok(
      typeof dest.ecoScore === 'number' &&
        Number.isInteger(dest.ecoScore) &&
        dest.ecoScore >= 1 &&
        dest.ecoScore <= 5,
      `Destination ${dest.name} must have an integer ecoScore between 1 and 5`
    );
    assert.ok(
      typeof dest.ecoTransitNote === 'string' && dest.ecoTransitNote.trim().length >= 10,
      `Destination ${dest.name} must have a concise ecoTransitNote`
    );
  }
});

test('Stage 4A — Carbon footprint calculator uses exact 0.255 flight / 0.035 train factors and handles missing coordinates gracefully', () => {
  assert.equal(FLIGHT_CO2_KG_PER_KM, 0.255);
  assert.equal(TRAIN_CO2_KG_PER_KM, 0.035);
  assert.equal(
    ECO_FOOTPRINT_DISCLAIMER,
    'Estimates only. Based on average emission factors. Not a verified carbon offset calculator.'
  );

  const kyoto = DESTINATIONS.find((d) => d.id === 'kyoto');
  assert.ok(kyoto, 'Kyoto destination must exist');

  const estimate = calculateTripCarbonFootprint({
    startingLocation: 'Colombo (CMB)',
    destination: kyoto,
    travellers: 2,
    destinations: DESTINATIONS,
  });

  assert.equal(estimate.available, true);
  assert.ok(estimate.distanceKm !== null && estimate.distanceKm > 5000);
  const expectedDist = haversineDistanceKm(6.9271, 79.8612, kyoto.latitude, kyoto.longitude);
  assert.equal(estimate.distanceKm, Math.round(expectedDist));
  assert.equal(estimate.flightCo2Kg, Number((expectedDist * 0.255).toFixed(1)));
  assert.equal(estimate.trainCo2Kg, Number((expectedDist * 0.035).toFixed(1)));
  assert.equal(estimate.roundTripFlightCo2Kg, Number((estimate.flightCo2Kg! * 2).toFixed(1)));
  assert.equal(estimate.roundTripTrainCo2Kg, Number((estimate.trainCo2Kg! * 2).toFixed(1)));
  assert.equal(estimate.savingsPercent, 86);
  assert.equal(estimate.disclaimer, ECO_FOOTPRINT_DISCLAIMER);

  // Raw lat, lon coordinate string resolution
  const directCoords = resolveStartingLocationCoordinates('35.6762, 139.6503', DESTINATIONS);
  assert.ok(directCoords);
  assert.equal(directCoords?.latitude, 35.6762);

  // Missing / unrecognized starting location handled gracefully without fabrication
  const unknownOrigin = calculateTripCarbonFootprint({
    startingLocation: 'Atlantis Secret Harbor',
    destination: kyoto,
    travellers: 1,
    destinations: DESTINATIONS,
  });
  assert.equal(unknownOrigin.available, false);
  assert.equal(unknownOrigin.distanceKm, null);
  assert.equal(unknownOrigin.flightCo2Kg, null);
  assert.equal(unknownOrigin.trainCo2Kg, null);
  assert.ok(unknownOrigin.missingReason && unknownOrigin.missingReason.includes('Atlantis Secret Harbor'));
  assert.equal(unknownOrigin.disclaimer, ECO_FOOTPRINT_DISCLAIMER);

  // Missing destination coordinates handled gracefully
  const missingDest = calculateTripCarbonFootprint({
    startingLocation: 'London',
    destination: null,
    travellers: 1,
    destinations: DESTINATIONS,
  });
  assert.equal(missingDest.available, false);
  assert.equal(missingDest.flightCo2Kg, null);

  // AI Greener Alternatives prompt preserves non-fabrication guardrails
  const prompt = buildGreenerAlternativesPrompt({
    tripName: 'Kyoto Autumn Escape',
    originLabel: 'Colombo (CMB)',
    destinationName: 'Kyoto, Japan',
    distanceKm: estimate.distanceKm,
  });
  assert.ok(prompt.includes('Kyoto, Japan'));
  assert.ok(prompt.toLowerCase().includes('do not fabricate'));
});

test('Stage 4A — Firestore blueprint, rules, IndexedDB storage, and Royal UI/UX wiring stay synchronized', () => {
  const blueprint = JSON.parse(readSource('firebase-blueprint.json'));
  assert.ok(blueprint.entities.CurrencyRateAlertRecord, 'CurrencyRateAlertRecord missing in blueprint');
  assert.ok(
    blueprint.firestore['/users/{userId}/currencyAlerts/{alertId}'],
    'currencyAlerts path missing in blueprint'
  );

  const rules = readSource('firestore.rules');
  assert.ok(rules.includes('function isValidCurrencyAlert(data)'), 'isValidCurrencyAlert missing in firestore.rules');
  assert.ok(rules.includes('match /currencyAlerts/{alertId}'), 'currencyAlerts match block missing in firestore.rules');

  const storageSrc = readSource('src/lib/storage.ts');
  assert.ok(storageSrc.includes('currencyAlerts: CurrencyRateAlert[]'));

  const syncSrc = readSource('src/lib/firestoreSync.ts');
  assert.ok(syncSrc.includes('saveCurrencyAlertToCloud'));
  assert.ok(syncSrc.includes('deleteCurrencyAlertFromCloud'));
  assert.ok(syncSrc.includes('onCurrencyAlerts'));

  const quickFxSrc = readSource('src/components/QuickCurrencyWidget.tsx');
  assert.ok(quickFxSrc.includes('Set Rate Alert'));
  assert.ok(quickFxSrc.includes('CurrencyRateAlertModal'));

  const modalSrc = readSource('src/components/CurrencyRateAlertModal.tsx');
  const manageSrc = readSource('src/components/ManageCurrencyAlertsCard.tsx');
  const footprintSrc = readSource('src/components/TravelFootprintCard.tsx');
  const exploreSrc = readSource('src/components/ExploreView.tsx');
  const tripsSrc = readSource('src/components/TripsView.tsx');
  const profileSrc = readSource('src/components/ProfileBusinessView.tsx');
  const appSrc = readSource('src/App.tsx');

  assert.ok(manageSrc.includes('Manage Alerts'));
  assert.ok(profileSrc.includes('ManageCurrencyAlertsCard'));
  assert.ok(exploreSrc.includes('Eco-Score'));
  assert.ok(tripsSrc.includes('TravelFootprintCard'));
  assert.ok(footprintSrc.includes('Greener Alternatives'));
  assert.ok(appSrc.includes('evaluateCurrencyAlerts'));

  // Royal UI/UX discipline on all new Stage 4A components
  for (const [label, src] of [
    ['CurrencyRateAlertModal.tsx', modalSrc],
    ['ManageCurrencyAlertsCard.tsx', manageSrc],
    ['TravelFootprintCard.tsx', footprintSrc],
  ]) {
    assert.ok(!src.includes('animate-spin'), `${label} must not use animate-spin`);
    assert.ok(!src.includes('border-l-4'), `${label} must not use border-l-4`);
    assert.ok(src.includes('min-h-[44px]'), `${label} must enforce >=44px touch targets`);
    assert.ok(src.includes('active:scale-95'), `${label} must use tactile active:scale-95 feedback`);
  }
});
