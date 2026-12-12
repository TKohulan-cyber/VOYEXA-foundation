import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildFlightPriceHistoryCsv,
  calculateFlightSavingsSummary,
  createDefaultFlightWatchesForTrip,
  createFlightPriceWatch,
  ensureThirtyDayHistory,
  evaluateFlightPriceAlerts,
  FLIGHT_PRICE_WATCHER_DISCLAIMER,
  getAlternateAirlineComparison,
  getThirtyDayTrendMetrics,
  getWatchSavingsMetrics,
  HISTORICAL_TREND_DAYS,
  simulateMarketPriceRefresh,
} from '../src/lib/flightPriceWatcher';
import { Trip } from '../src/types/voyexa';

const SAMPLE_TRIP: Trip = {
  id: 'trip-kyoto-fpw',
  name: 'Kyoto Autumn Cultural Escape',
  startingLocation: 'Colombo (CMB)',
  destinationId: 'kyoto',
  departureDate: '2026-12-18',
  returnDate: '2026-12-22',
  travellers: 2,
  purpose: 'Leisure',
  budgetTier: 'Moderate',
  budgetLimit: 1500,
  currency: 'USD',
  interests: ['History & Culture', 'Food'],
  notes: 'Sample trip for flight price watcher verification.',
  createdAt: '2026-12-01T00:00:00Z',
};

test('Flight Price Watcher seeds deterministic 30-day sandbox routes with extracted trip origin IATA', () => {
  const watches = createDefaultFlightWatchesForTrip(SAMPLE_TRIP, '2026-12-12T00:00:00Z');
  assert.equal(watches.length, 3);
  assert.equal(watches[0].originCode, 'CMB');
  assert.equal(watches[0].destinationCode, 'KIX');
  assert.equal(watches[0].travellers, 2);
  assert.equal(watches[0].priceHistory.length, HISTORICAL_TREND_DAYS);
  assert.equal(watches[0].priceHistory[0].label, '30d ago');
  assert.equal(watches[0].priceHistory[HISTORICAL_TREND_DAYS - 1].label, 'Today');
  assert.ok(watches[0].currentPriceUsd <= watches[0].thresholdPriceUsd);
});

test('ensureThirtyDayHistory upgrades legacy short histories and getThirtyDayTrendMetrics computes 30-day stats', () => {
  const watches = createDefaultFlightWatchesForTrip(SAMPLE_TRIP, '2026-12-12T00:00:00Z');
  const legacyShort = {
    ...watches[0],
    priceHistory: watches[0].priceHistory.slice(-7),
  };
  const expanded = ensureThirtyDayHistory(legacyShort);
  assert.equal(expanded.length, 30);
  assert.equal(expanded[expanded.length - 1].priceUsd, legacyShort.currentPriceUsd);

  const metrics = getThirtyDayTrendMetrics(expanded);
  assert.ok(metrics.low30dUsd <= metrics.average30dUsd);
  assert.ok(metrics.average30dUsd <= metrics.high30dUsd);
  assert.equal(metrics.change30dUsd, expanded[29].priceUsd - expanded[0].priceUsd);
});

test('getAlternateAirlineComparison returns aligned 30-day peer trend or synthesized alternate carrier', () => {
  const watches = createDefaultFlightWatchesForTrip(SAMPLE_TRIP, '2026-12-12T00:00:00Z');
  const multiPeer = getAlternateAirlineComparison(watches[0], watches);
  assert.equal(multiPeer.priceHistory.length, 30);
  assert.notEqual(multiPeer.alternateFlightNumber, watches[0].flightNumber);
  assert.equal(multiPeer.priceDeltaUsd, watches[0].currentPriceUsd - multiPeer.currentPriceUsd);

  const singleFallback = getAlternateAirlineComparison(watches[0], [watches[0]]);
  assert.equal(singleFallback.priceHistory.length, 30);
  assert.notEqual(singleFallback.alternateAirline, watches[0].airline);
  assert.equal(
    singleFallback.priceDeltaUsd,
    watches[0].currentPriceUsd - singleFallback.currentPriceUsd
  );
});

test('buildFlightPriceHistoryCsv generates 30 spreadsheet-safe rows with optional alternate comparison columns', () => {
  const watches = createDefaultFlightWatchesForTrip(SAMPLE_TRIP, '2026-12-12T00:00:00Z');
  const standard = buildFlightPriceHistoryCsv({
    tripName: '=HYPERLINK("http://evil.test","Kyoto")',
    watch: watches[0],
    allWatches: watches,
    includeAlternate: false,
    currency: 'EUR',
    convertUsd: (usd) => Math.round(usd * 0.92),
  });

  const standardLines = standard.csv.split('\n');
  assert.equal(standard.rowCount, 30);
  assert.equal(standardLines.length, 31);
  assert.ok(standard.filename.endsWith('-30d.csv'));
  assert.ok(standardLines[0].includes('Simulated_Fare,Target_Threshold'));
  assert.equal(standardLines[0].includes('Alternate_Airline'), false);
  // Formula injection neutralized with leading apostrophe
  assert.ok(standardLines[1].includes("'=HYPERLINK("));
  assert.ok(standardLines[1].includes('DEC-17 Simulated Sandbox Only'));

  const withAlternate = buildFlightPriceHistoryCsv({
    tripName: SAMPLE_TRIP.name,
    watch: watches[0],
    allWatches: watches,
    includeAlternate: true,
    currency: 'USD',
  });
  const altLines = withAlternate.csv.split('\n');
  assert.equal(altLines.length, 31);
  assert.ok(altLines[0].includes('Alternate_Airline,Alternate_Flight,Alternate_Simulated_Fare,Spread_Vs_Alternate'));
});

test('createFlightPriceWatch validates IATA codes and fare bounds', () => {
  const invalidIata = createFlightPriceWatch({
    tripId: SAMPLE_TRIP.id,
    destinationId: SAMPLE_TRIP.destinationId,
    originCode: 'LON1',
    destinationCode: 'KIX',
    airline: 'SkyBridge',
    baselinePriceUsd: 500,
    thresholdPriceUsd: 420,
  });
  assert.equal(invalidIata.ok, false);

  const sameAirport = createFlightPriceWatch({
    tripId: SAMPLE_TRIP.id,
    destinationId: SAMPLE_TRIP.destinationId,
    originCode: 'LHR',
    destinationCode: 'LHR',
    airline: 'SkyBridge',
    baselinePriceUsd: 500,
    thresholdPriceUsd: 420,
  });
  assert.equal(sameAirport.ok, false);

  const valid = createFlightPriceWatch({
    tripId: SAMPLE_TRIP.id,
    destinationId: SAMPLE_TRIP.destinationId,
    originCode: 'lhr',
    destinationCode: 'kix',
    airline: 'Aurora Air',
    flightNumber: 'au-88',
    travellers: 2,
    baselinePriceUsd: 620,
    thresholdPriceUsd: 540,
    currentPriceUsd: 525,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.watch.originCode, 'LHR');
    assert.equal(valid.watch.destinationCode, 'KIX');
    assert.equal(valid.watch.flightNumber, 'AU-88');
    assert.equal(valid.watch.priceHistory.length, 30);
    assert.ok(valid.watch.airline.includes('(Simulated)'));
  }
});

test('evaluateFlightPriceAlerts triggers only on active routes at or below threshold and computes savings', () => {
  const seeded = createDefaultFlightWatchesForTrip(SAMPLE_TRIP, '2026-12-12T00:00:00Z');
  const customized = seeded.map((w, idx) =>
    idx === 0
      ? { ...w, baselinePriceUsd: 800, currentPriceUsd: 680, thresholdPriceUsd: 700, active: true }
      : idx === 1
        ? { ...w, baselinePriceUsd: 900, currentPriceUsd: 750, thresholdPriceUsd: 780, active: false }
        : { ...w, baselinePriceUsd: 700, currentPriceUsd: 720, thresholdPriceUsd: 650, active: true }
  );

  const alerts = evaluateFlightPriceAlerts(customized);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].watch.id, customized[0].id);
  assert.equal(alerts[0].estimatedSavingsUsd, 120);
  assert.equal(alerts[0].belowThresholdByUsd, 20);
  assert.equal(alerts[0].savingsPercent, 15);

  const summary = calculateFlightSavingsSummary(customized);
  assert.equal(summary.activeWatchCount, 2);
  assert.equal(summary.triggeredAlertCount, 1);
  assert.equal(summary.totalSavingsUsd, 120);
  assert.equal(summary.lowestCurrentFareUsd, 680);

  const aboveMetrics = getWatchSavingsMetrics(customized[2]);
  assert.equal(aboveMetrics.estimatedSavingsUsd, 0);
  assert.equal(aboveMetrics.isBelowThreshold, false);
  assert.equal(aboveMetrics.aboveThresholdByUsd, 70);
});

test('simulateMarketPriceRefresh drop mode pushes active routes below threshold and preserves 30-day series', () => {
  const seeded = createDefaultFlightWatchesForTrip(SAMPLE_TRIP, '2026-12-12T00:00:00Z').map((w) => ({
    ...w,
    currentPriceUsd: w.thresholdPriceUsd + 95,
    alertDismissed: true,
    active: true,
  }));

  assert.equal(evaluateFlightPriceAlerts(seeded).length, 0);

  const { updatedWatches, newlyTriggered } = simulateMarketPriceRefresh(
    seeded,
    'drop',
    '2026-12-12T04:00:00Z',
    2
  );

  assert.equal(newlyTriggered.length, updatedWatches.length);
  for (const w of updatedWatches) {
    assert.ok(w.currentPriceUsd < w.thresholdPriceUsd);
    assert.equal(w.alertDismissed, false);
    assert.equal(w.priceHistory.length, 30);
    assert.equal(w.priceHistory[29].label, 'Today');
  }
});

test('FlightPriceWatcherCard and TripsView enforce DEC-17 sandbox governance, 30-day Recharts LineChart/sparklines, and Royal UI/UX standards', () => {
  const cardPath = path.resolve('src/components/FlightPriceWatcherCard.tsx');
  const panelPath = path.resolve('src/components/TripReservationsPanel.tsx');
  const tripsPath = path.resolve('src/components/TripsView.tsx');
  const modalPath = path.resolve('src/components/PartnerBookingModal.tsx');
  const cssPath = path.resolve('src/index.css');

  const cardSrc = fs.readFileSync(cardPath, 'utf8');
  const panelSrc = fs.readFileSync(panelPath, 'utf8');
  const tripsSrc = fs.readFileSync(tripsPath, 'utf8');
  const modalSrc = fs.readFileSync(modalPath, 'utf8');
  const cssSrc = fs.readFileSync(cssPath, 'utf8');

  assert.ok(FLIGHT_PRICE_WATCHER_DISCLAIMER.includes('DEC-17'));
  assert.ok(cardSrc.includes('FLIGHT_PRICE_WATCHER_DISCLAIMER'));
  assert.ok(cardSrc.includes('LineChart'));
  assert.ok(cardSrc.includes('Historical Price Trend'));
  assert.ok(cardSrc.includes('flight-30day-trend-chart'));
  assert.ok(cardSrc.includes('route-30day-sparkline'));
  assert.ok(cardSrc.includes('FlightTrendTooltip'));
  assert.ok(cardSrc.includes('sparkline-hover-tooltip'));
  assert.ok(cardSrc.includes('trend-hover-tooltip'));
  assert.ok(cardSrc.includes('isAnimationActive={!prefersReducedMotion}'));
  assert.ok(cardSrc.includes('voyexa-sparkline-enter'));
  assert.ok(cardSrc.includes('voyexa-chart-tooltip'));
  assert.ok(cardSrc.includes('voyexa-exec-enter'));
  assert.ok(cardSrc.includes('voyexa-exec-card-hover'));
  assert.ok(cardSrc.includes('voyexa-exec-kpi-hover'));
  assert.ok(cardSrc.includes('voyexa-exec-row-hover'));
  assert.ok(cardSrc.includes('voyexa-stagger-1'));
  assert.ok(cardSrc.includes('voyexa-stagger-3'));
  assert.ok(cardSrc.includes('toggle-compare-airlines'));
  assert.ok(cardSrc.includes('alternate-airline-legend'));
  assert.ok(cardSrc.includes('alternatePrice'));
  assert.ok(cardSrc.includes('getAlternateAirlineComparison'));
  assert.ok(cardSrc.includes('export-flight-trend-csv'));
  assert.ok(cardSrc.includes('downloadFlightPriceHistoryCsv'));
  assert.ok(cardSrc.includes('30d Low'));
  assert.ok(cardSrc.includes('30d Avg'));
  assert.ok(cardSrc.includes('30d High'));
  assert.ok(cardSrc.includes('flight-price-drop-quick-book'));
  assert.ok(cardSrc.includes('chart-target-quick-book'));
  assert.ok(cardSrc.includes('route-target-quick-book'));
  assert.ok(cardSrc.includes('onBookWatchedFlight && isTriggered'));
  assert.ok(cardSrc.includes('min-h-[44px]'));
  assert.ok(cardSrc.includes('tabular-nums'));
  assert.ok(cardSrc.includes('motion-reduce:transition-none'));
  assert.ok(cardSrc.includes('ReferenceLine'));
  assert.equal(cardSrc.includes('animate-spin'), false);
  assert.equal(cardSrc.includes('border-l-4'), false);
  assert.equal(cardSrc.includes('window.open'), false);
  assert.equal(cardSrc.includes('fetch('), false);
  assert.equal(cardSrc.includes('style={{'), false);

  assert.ok(cssSrc.includes('@keyframes voyexaExecutiveEnter'));
  assert.ok(cssSrc.includes('.voyexa-exec-card-hover'));
  assert.ok(cssSrc.includes('.voyexa-exec-kpi-hover'));
  assert.ok(cssSrc.includes('.voyexa-exec-row-hover'));
  assert.ok(cssSrc.includes('@keyframes voyexaSparklineEnter'));
  assert.ok(cssSrc.includes('@keyframes voyexaTooltipPop'));

  assert.ok(panelSrc.includes('FlightPriceWatcherCard'));
  assert.ok(tripsSrc.includes('activeTripFlightWatches'));
  assert.ok(tripsSrc.includes('activeTripFlightSavings'));
  assert.ok(tripsSrc.includes('Flight Price Drop Alert'));
  assert.ok(tripsSrc.includes('workspace-flight-drop-quick-book'));
  assert.ok(modalSrc.includes('buildWatchedFlightOfferFromPlace'));
  assert.ok(modalSrc.includes('Price Drop Target Reached'));
});
