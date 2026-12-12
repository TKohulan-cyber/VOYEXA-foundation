import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACTIVE_BOOKING_PROVIDER,
  getPartnerBookingService,
  getSimulatedFlightsForDestination,
} from '../src/lib/partnerAPIs';

const ROOT = path.resolve(process.cwd());

function readWorkspaceFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Stage 6D — Flight Search, Spring Hover Physics, Simulated Flight Tracker & Quick Currency', () => {
  it('1. PartnerBookingService (sandbox) returns mock flights with Airline, Departure/Arrival, Duration, Price and charges $0.00', async () => {
    assert.equal(ACTIVE_BOOKING_PROVIDER, 'sandbox');
    const service = getPartnerBookingService(ACTIVE_BOOKING_PROVIDER);
    assert.equal(service.provider, 'sandbox');
    assert.equal(service.isLive, false);

    const flights = await service.search({
      category: 'Flight',
      destinationId: 'kyoto',
      partySize: 2,
    });

    assert.ok(flights.length >= 2, 'Expected multiple mock flights for destination');
    const first = flights[0];
    assert.equal(first.category, 'Flight');
    assert.equal(first.isSandboxSimulation, true);
    assert.ok(first.simulatedPriceUsd > 0, 'Simulated flight estimate should be positive');
    assert.ok(first.flightDetails, 'Mock flight must include flightDetails');
    assert.ok(first.flightDetails.airline.length > 0);
    assert.ok(first.flightDetails.flightNumber.length > 0);
    assert.ok(first.flightDetails.departureTime.length > 0);
    assert.ok(first.flightDetails.arrivalTime.length > 0);
    assert.ok(first.flightDetails.durationLabel.length > 0);
    assert.equal(first.flightDetails.destinationCode, 'KIX');

    const confirmation = await service.book(first.id, {
      partySize: 2,
      requestedDate: '2026-08-12',
    });
    assert.equal(confirmation.chargedUsd, 0);
    assert.equal(confirmation.commissionPercent, 0);
    assert.equal(confirmation.dec17Approved, false);
    assert.equal(confirmation.isSandboxSimulation, true);
    assert.equal(confirmation.category, 'Flight');
  });

  it('2. PartnerBookingModal includes Flight Search mode backed by PartnerBookingService and Book Flight opening MockStripeCheckoutModal', () => {
    const modalSource = readWorkspaceFile('src/components/PartnerBookingModal.tsx');
    assert.match(modalSource, /Flight Search/);
    assert.match(modalSource, /getPartnerBookingService\(ACTIVE_BOOKING_PROVIDER\)/);
    assert.match(modalSource, /category:\s*'Flight'/);
    assert.match(modalSource, /Book Flight/);
    assert.match(modalSource, /MockStripeCheckoutModal/);
    assert.doesNotMatch(modalSource, /animate-spin|border-l-4|window\.open\(/);
  });

  it('3. Touch-safe spring hover physics (.voyexa-spring-hover) uses cubic-bezier(0.175, 0.885, 0.32, 1.275) and is applied to Hero Cards', () => {
    const css = readWorkspaceFile('src/index.css');
    assert.match(css, /\.voyexa-spring-hover/);
    assert.match(css, /cubic-bezier\(0\.175,\s*0\.885,\s*0\.32,\s*1\.275\)/);
    assert.match(
      css,
      /@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)\s*and\s*\(prefers-reduced-motion:\s*no-preference\)/
    );
    assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);

    const homeSource = readWorkspaceFile('src/components/HomeView.tsx');
    const exploreSource = readWorkspaceFile('src/components/ExploreView.tsx');
    const dossierSource = readWorkspaceFile('src/components/BespokeDossierView.tsx');

    assert.match(homeSource, /voyexa-spring-hover/);
    assert.match(exploreSource, /voyexa-spring-hover/);
    assert.match(dossierSource, /voyexa-spring-hover/);
  });

  it('4. SimulatedFlightTrackerCard enforces mandatory DEC-17 non-fabrication label, zero live fetches, and is mounted in TripReservationsPanel', () => {
    const trackerSource = readWorkspaceFile('src/components/SimulatedFlightTrackerCard.tsx');
    const reservationsSource = readWorkspaceFile('src/components/TripReservationsPanel.tsx');

    assert.match(trackerSource, /Simulated Flight Data \(Sandbox Only - DEC-17\)/);
    assert.match(trackerSource, /On Time/);
    assert.match(trackerSource, /Boarding/);
    assert.match(trackerSource, /originCode/);
    assert.match(trackerSource, /destinationCode/);
    assert.match(trackerSource, /flightNumber/);
    assert.match(trackerSource, /min-h-\[44px\]/);
    assert.doesNotMatch(trackerSource, /\bfetch\s*\(|animate-spin|border-l-4|window\.open\(/);

    assert.match(reservationsSource, /SimulatedFlightTrackerCard/);
    assert.ok(getSimulatedFlightsForDestination('lisbon', 1).length >= 2);
  });

  it('5. TopNav has compact Currency button + floating glassmorphic QuickCurrencyWidget popover on mobile & desktop, and Trips Budget & FX mounts QuickCurrencyWidget', () => {
    const topNavSource = readWorkspaceFile('src/components/TopNav.tsx');
    const widgetSource = readWorkspaceFile('src/components/QuickCurrencyWidget.tsx');
    const tripsSource = readWorkspaceFile('src/components/TripsView.tsx');
    const appSource = readWorkspaceFile('src/App.tsx');

    // TopNav keeps h-12 mobile chrome, adds compact Currency button & glassmorphic dialog popover
    assert.match(topNavSource, /h-12 max-w-7xl/);
    assert.match(topNavSource, /aria-label="Quick Currency Converter"/);
    assert.match(topNavSource, /role="dialog"/);
    assert.match(topNavSource, /<QuickCurrencyWidget/);
    assert.match(topNavSource, /defaultFromCurrency=\{profile\.baseCurrency\}/);
    assert.match(topNavSource, /backdrop-blur-xl/);
    assert.doesNotMatch(topNavSource, /animate-spin|border-l-4|window\.open\(/);

    // QuickCurrencyWidget reacts to defaultFromCurrency updates and uses unique idPrefix
    assert.match(widgetSource, /idPrefix\s*=\s*'home-fx'/);
    assert.match(widgetSource, /useEffect\(\(\)\s*=>\s*\{[\s\S]*setFromCurrency\(resolvedFrom\)/);

    // App wires fxRates and currencyAlerts into TopNav and TripsView
    assert.match(appSource, /<TopNav[\s\S]*fxRates=\{state\.fxRates\}/);
    assert.match(appSource, /<TripsView[\s\S]*currencyAlerts=\{state\.currencyAlerts\}/);

    // TripsView mounts full QuickCurrencyWidget inside Budget & FX tab
    const budgetIdx = tripsSource.indexOf("{workspaceTab === 'budget' && (");
    assert.ok(budgetIdx > -1, 'TripsView must contain Budget & FX workspaceTab');
    const nextTabIdx = tripsSource.indexOf('{workspaceTab ===', budgetIdx + 30);
    const budgetSlice = tripsSource.slice(
      budgetIdx,
      nextTabIdx > -1 ? nextTabIdx : tripsSource.length
    );
    assert.match(budgetSlice, /<QuickCurrencyWidget/);
    assert.match(budgetSlice, /defaultFromCurrency=\{profile\.baseCurrency \|\| activeTrip\.currency\}/);
  });
});
