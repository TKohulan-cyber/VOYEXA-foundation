import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DESTINATIONS, SEED_PLACES } from '../src/data/catalog';
import {
  getTransitHubsByKind,
  getTransitHubsForDestination,
  TRANSIT_HUBS,
} from '../src/data/transitHubs';
import {
  getPartnerOptionForCategory,
  PARTNER_BOOKABLE_CATEGORIES,
} from '../src/lib/commercialHub';
import {
  getSimulatedTrainsForDestination,
  getTargetProductionProviderForCategory,
  SandboxPartnerBookingService,
} from '../src/lib/partnerAPIs';
import { SIMULATED_TRAIN_TRACKER_LABEL } from '../src/components/SimulatedTrainTrackerCard';

test('Train category is registered in commercial hub, catalog, and provider mapping', () => {
  assert.ok(
    PARTNER_BOOKABLE_CATEGORIES.includes('Train'),
    'PARTNER_BOOKABLE_CATEGORIES must include Train'
  );
  const partner = getPartnerOptionForCategory('Train');
  assert.ok(partner, 'Train category must resolve to a partner option');
  assert.equal(partner.name, 'Expedia');
  assert.equal(getTargetProductionProviderForCategory('Train'), 'amadeus');

  const trainPlaces = SEED_PLACES.filter((p) => p.category === 'Train');
  assert.ok(
    trainPlaces.length >= 4,
    `Expected at least 4 curated Train places in SEED_PLACES, got ${trainPlaces.length}`
  );
});

test('SandboxPartnerBookingService searches and books simulated train tickets at $0.00 (DEC-17)', async () => {
  const service = new SandboxPartnerBookingService();
  const results = await service.search({
    category: 'Train',
    destinationId: 'kyoto',
    partySize: 2,
  });

  assert.ok(results.length >= 2, 'Expected simulated train search results for Kyoto');
  const first = results[0];
  assert.equal(first.category, 'Train');
  assert.equal(first.isSandboxSimulation, true);
  assert.ok(first.trainDetails, 'Train search result must include trainDetails');
  assert.ok(first.trainDetails.trainNumber.length > 0);
  assert.ok(first.trainDetails.operator.length > 0);
  assert.ok(first.trainDetails.originStation.length > 0);
  assert.ok(first.trainDetails.destinationStation.length > 0);
  assert.ok(first.trainDetails.platform.length > 0);
  assert.ok(first.trainDetails.coachClass.length > 0);

  const confirmation = await service.book(first.id, {
    partySize: 2,
    requestedDate: '2026-08-15',
    tripId: 'trip-kyoto-1',
  });

  assert.equal(confirmation.category, 'Train');
  assert.equal(confirmation.chargedUsd, 0);
  assert.equal(confirmation.commissionPercent, 0);
  assert.equal(confirmation.isSandboxSimulation, true);
  assert.equal(confirmation.dec17Approved, false);
  assert.ok(confirmation.referenceCode.startsWith('VYX-'));
});

test('Island and non-rail destinations honestly disclose connecting corridors without fabricating railways', () => {
  for (const islandDestId of ['reykjavik', 'santorini', 'maldives', 'bali', 'queenstown']) {
    const trains = getSimulatedTrainsForDestination(islandDestId, 1);
    assert.ok(trains.length >= 1, `Expected corridor fallback results for ${islandDestId}`);
    assert.equal(
      trains[0].trainDetails?.isConnectingCorridor,
      true,
      `${islandDestId} must be marked as a connecting corridor`
    );
    assert.ok(
      trains[0].trainDetails?.corridorNote && trains[0].trainDetails.corridorNote.length > 20,
      `${islandDestId} must include a clear corridor explanation`
    );
  }
});

test('TRANSIT_HUBS provides valid Airport, Railway Station, and Bus Station coordinates across all destinations', () => {
  const airports = getTransitHubsByKind('Airport');
  const railwayStations = getTransitHubsByKind('Railway Station');
  const busStations = getTransitHubsByKind('Bus Station');

  assert.ok(airports.length >= DESTINATIONS.length, 'Every destination should have at least one Airport hub');
  assert.ok(railwayStations.length >= 7, 'Rail-served destinations must have Railway Station hubs');
  assert.ok(busStations.length >= DESTINATIONS.length, 'Every destination should have at least one Bus Station hub');

  for (const dest of DESTINATIONS) {
    const hubs = getTransitHubsForDestination(dest.id);
    assert.ok(
      hubs.some((h) => h.hubType === 'Airport'),
      `Destination ${dest.id} is missing an Airport marker`
    );
    assert.ok(
      hubs.some((h) => h.hubType === 'Bus Station'),
      `Destination ${dest.id} is missing a Bus Station marker`
    );
  }

  for (const hub of TRANSIT_HUBS) {
    assert.ok(hub.latitude >= -90 && hub.latitude <= 90, `Invalid latitude on ${hub.id}`);
    assert.ok(hub.longitude >= -180 && hub.longitude <= 180, `Invalid longitude on ${hub.id}`);
    assert.ok(hub.code.length >= 2, `Missing station/airport code on ${hub.id}`);
    assert.ok(hub.website.startsWith('https://'), `Invalid website URL on ${hub.id}`);
  }
});

test('UI components, map layers, and Firestore rules follow VOYEXA governance and accessibility standards', () => {
  const root = process.cwd();
  const trainTrackerSrc = fs.readFileSync(
    path.join(root, 'src/components/SimulatedTrainTrackerCard.tsx'),
    'utf8'
  );
  const partnerModalSrc = fs.readFileSync(
    path.join(root, 'src/components/PartnerBookingModal.tsx'),
    'utf8'
  );
  const tripReservationsSrc = fs.readFileSync(
    path.join(root, 'src/components/TripReservationsPanel.tsx'),
    'utf8'
  );
  const mapSrc = fs.readFileSync(
    path.join(root, 'src/components/GlobalMapView.tsx'),
    'utf8'
  );
  const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const blueprintSrc = fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8');

  assert.equal(
    SIMULATED_TRAIN_TRACKER_LABEL,
    'Simulated Train Data (Sandbox Only - DEC-17)'
  );
  assert.ok(trainTrackerSrc.includes('min-h-[44px]'));
  assert.ok(trainTrackerSrc.includes('tabular-nums'));
  assert.ok(!trainTrackerSrc.includes('animate-spin'));
  assert.ok(!trainTrackerSrc.includes('border-l-4'));
  assert.ok(!trainTrackerSrc.includes('window.open('));
  assert.ok(!trainTrackerSrc.includes('fetch('));

  assert.ok(partnerModalSrc.includes('Train Search'));
  assert.ok(partnerModalSrc.includes('Book Train'));
  assert.ok(!partnerModalSrc.includes('animate-spin'));
  assert.ok(!partnerModalSrc.includes('border-l-4'));
  assert.ok(!partnerModalSrc.includes('window.open('));

  assert.ok(tripReservationsSrc.includes('SimulatedTrainTrackerCard'));

  assert.ok(mapSrc.includes('TRANSIT_HUBS'));
  assert.ok(mapSrc.includes('Railway Stations'));
  assert.ok(mapSrc.includes('Bus Stations'));
  assert.ok(mapSrc.includes('Airports'));
  assert.ok(mapSrc.includes('Search Train Tickets'));
  assert.ok(mapSrc.includes('Search Flight Tickets'));

  assert.ok(rulesSrc.includes("'Train'"));
  assert.ok(blueprintSrc.includes('"Train"'));
});
