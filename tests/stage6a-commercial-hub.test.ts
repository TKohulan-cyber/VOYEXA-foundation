import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AFFILIATE_COMMISSION_DISCLOSURE,
  BOOKING_SIMULATED_TOAST,
  computePartnerMonetizationMetrics,
  createPartnerBookingConfirmation,
  DEC_17_COMMERCIAL_DISCLAIMER,
  getPartnerOptionForCategory,
  isPartnerBookablePlace,
  MOCK_PARTNER_CATALOG,
  PARTNER_BOOKABLE_CATEGORIES,
  PRO_SUBSCRIPTION_DISCLAIMER,
  VOYEXA_PRO_FEATURES,
} from '../src/lib/commercialHub';
import { SEED_PLACES } from '../src/data/catalog';
import { Place } from '../src/types/voyexa';

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 6A.1 — Revenue Simulation Engine enforces 7 commercial verticals, non-healthcare guards & $0.00 sandbox tickets', () => {
  assert.equal(
    DEC_17_COMMERCIAL_DISCLAIMER,
    'Simulated Revenue. Production Payment Integration requires DEC-17 Owner Approval.'
  );
  assert.equal(
    AFFILIATE_COMMISSION_DISCLOSURE,
    'VOYEXA earns a small affiliate commission from our partners at no extra cost to you. DEC-17: Simulated only.'
  );
  assert.equal(
    BOOKING_SIMULATED_TOAST,
    'Booking simulated! $0.00 charged to you. (Revenue simulation only.)'
  );
  assert.equal(
    PRO_SUBSCRIPTION_DISCLAIMER,
    'Subscription simulation only. No real payment will be processed until DEC-17 is approved.'
  );

  // All 7 commercial non-healthcare verticals must be bookable
  for (const cat of [
    'Hotel',
    'Restaurant',
    'Local Guide',
    'Transport',
    'Flight',
    'Theatre',
    'Food Delivery',
  ] as const) {
    assert.ok(PARTNER_BOOKABLE_CATEGORIES.includes(cat), `${cat} must be bookable`);
    assert.equal(
      isPartnerBookablePlace({ category: cat, name: `Sample ${cat}`, description: 'Curated local venue.' }),
      true
    );
  }

  // Offline catalog includes curated Flight & Theatre items for immediate booking demos
  assert.ok(SEED_PLACES.some((p) => p.category === 'Flight'), 'Catalog must include offline Flight items');
  assert.ok(SEED_PLACES.some((p) => p.category === 'Theatre'), 'Catalog must include offline Theatre items');

  // Healthcare/clinic/hospital/emergency entries must NEVER be bookable even if misclassified
  assert.equal(
    isPartnerBookablePlace({
      category: 'Hotel',
      name: 'Kyoto International Hospital Clinic',
      description: 'Medical clinic',
    }),
    false
  );
  assert.equal(
    isPartnerBookablePlace({
      category: 'Transport',
      name: 'Emergency Ambulance Dispatch',
      description: 'Public emergency transport',
    }),
    false
  );
  assert.equal(
    isPartnerBookablePlace({
      category: 'Attraction',
      name: 'Fushimi Inari Shrine',
      description: 'Historic shrine',
    }),
    false
  );

  // Partner branding mapping across Booking.com, Viator, Uber Eats, Expedia
  assert.equal(getPartnerOptionForCategory('Hotel').poweredByLabel, 'Powered by Booking.com');
  assert.equal(getPartnerOptionForCategory('Local Guide').poweredByLabel, 'Powered by Viator');
  assert.equal(getPartnerOptionForCategory('Theatre').poweredByLabel, 'Powered by Viator');
  assert.equal(getPartnerOptionForCategory('Restaurant').poweredByLabel, 'Powered by Uber Eats');
  assert.equal(getPartnerOptionForCategory('Food Delivery').poweredByLabel, 'Powered by Uber Eats');
  assert.equal(getPartnerOptionForCategory('Flight').poweredByLabel, 'Powered by Expedia');
  assert.equal(getPartnerOptionForCategory('Transport').poweredByLabel, 'Powered by Expedia');
  assert.equal(MOCK_PARTNER_CATALOG.booking_com.poweredByLabel, 'Powered by Booking.com');
  assert.equal(MOCK_PARTNER_CATALOG.viator.poweredByLabel, 'Powered by Viator');
  assert.equal(MOCK_PARTNER_CATALOG.uber_eats.poweredByLabel, 'Powered by Uber Eats');
  assert.equal(MOCK_PARTNER_CATALOG.expedia.poweredByLabel, 'Powered by Expedia');

  // Sandbox Booking Confirmation ticket generation
  const hotelPlace: Place = {
    id: 'place-hotel-6a',
    destinationId: 'kyoto',
    name: 'Higashiyama Heritage Ryokan',
    category: 'Hotel',
    description: 'Traditional sanctuary stay.',
    address: 'Higashiyama Ward, Kyoto',
    latitude: 35.0,
    longitude: 135.78,
    website: 'https://kyoto.travel/en/',
    openingHours: 'Check-in 15:00',
    infoSource: 'Editorial',
    listingStatus: 'Published',
  };

  const confirmation = createPartnerBookingConfirmation({
    tripId: 'trip-kyoto-sample',
    place: hotelPlace,
    requestedDate: '2026-12-20',
    requestedTime: '15:00',
    partySize: 2,
    partnerId: 'booking_com',
    specialNotes: 'Garden view',
  });

  assert.equal(confirmation.ticketType, 'Sandbox Booking Confirmation');
  assert.equal(confirmation.partnerName, 'Booking.com');
  assert.equal(confirmation.poweredByLabel, 'Powered by Booking.com');
  assert.equal(confirmation.commissionPercent, 0);
  assert.equal(confirmation.isSandboxSimulation, true);
  assert.match(confirmation.referenceCode, /^VYX-SBX-[A-Z0-9]{4}$/);
  assert.equal(confirmation.simulatedTotalUsd, 330);

  // Partner Monetization baseline metrics
  const baseline = computePartnerMonetizationMetrics([], []);
  assert.equal(baseline.listingsCount, 2);
  assert.equal(baseline.monthlySaasFeeUsd, 19);
  assert.equal(baseline.bookingRequestsCount, 5);
  assert.equal(baseline.estimatedEarningsUsd, 95);
  assert.equal(baseline.isSimulationOnly, true);

  // VOYEXA Pro features parity
  assert.deepEqual(VOYEXA_PRO_FEATURES, [
    'Unlimited AI Itineraries',
    'Encrypted Legacy Vault',
    'Advanced Receipt Scanning',
    'Priority Support',
  ]);
});

test('Stage 6A.2 — PartnerBookingModal, VoyexaProCard & PartnerMonetizationPanel match Royal UI/UX & exact copy', () => {
  const modalSrc = readFile('src/components/PartnerBookingModal.tsx');
  const proSrc = readFile('src/components/VoyexaProCard.tsx');
  const monetizationSrc = readFile('src/components/PartnerMonetizationPanel.tsx');
  const providerSrc = readFile('src/components/ProviderDashboardCard.tsx');
  const exploreSrc = readFile('src/components/ExploreView.tsx');
  const tripsSrc = readFile('src/components/TripsView.tsx');
  const reservationsPanelSrc = readFile('src/components/TripReservationsPanel.tsx');
  const profileSrc = readFile('src/components/ProfileBusinessView.tsx');
  const appSrc = readFile('src/App.tsx');

  // Royal UI/UX hygiene checks across all 3 Stage 6A components
  for (const [label, src] of [
    ['PartnerBookingModal', modalSrc],
    ['VoyexaProCard', proSrc],
    ['PartnerMonetizationPanel', monetizationSrc],
  ]) {
    assert.match(src, /min-h-\[44px\]/, `${label} must enforce >=44px touch targets`);
    assert.match(src, /active:scale-95/, `${label} must include active:scale-95 tactile feedback`);
    assert.match(src, /dark:/, `${label} must include dark mode parity`);
    assert.doesNotMatch(src, /animate-spin/, `${label} must not use animate-spin`);
    assert.doesNotMatch(src, /border-l-4/, `${label} must not use border-l-4`);
    assert.doesNotMatch(src, /window\.open\(/, `${label} must not use window.open`);
    assert.match(src, /DEC_17_COMMERCIAL_DISCLAIMER/, `${label} must show DEC-17 commercial disclaimer`);
  }

  // Exact Partner Booking Modal elements
  assert.match(modalSrc, /Book via VOYEXA Partner/);
  assert.match(modalSrc, /AFFILIATE_COMMISSION_DISCLOSURE/);
  assert.match(modalSrc, /Confirm Booking/);

  // Exact VOYEXA Pro Card elements
  assert.match(proSrc, /VOYEXA Pro/);
  assert.match(proSrc, /Free Tier/);
  assert.match(proSrc, /Pro Tier/);
  assert.match(proSrc, /Subscribe for \$9\/month/);
  assert.match(proSrc, /PRO_SUBSCRIPTION_DISCLAIMER/);

  // Exact Partner Monetization Panel elements & Placeholder Stripe Checkout modal
  assert.match(monetizationSrc, /Active Listings:\s*\{metrics\.listingsCount\}/);
  assert.match(monetizationSrc, /Monthly SaaS Fee:\s*\$\{metrics\.monthlySaasFeeUsd\}\s*\(Simulated\)/);
  assert.match(monetizationSrc, /Booking Requests:\s*\{metrics\.bookingRequestsCount\}/);
  assert.match(monetizationSrc, /Estimated Earnings:\s*\$\{metrics\.estimatedEarningsUsd\}\s*\(Simulated\)/);
  assert.match(monetizationSrc, /Upgrade Plan/);
  assert.match(monetizationSrc, /Mock Stripe Checkout/);
  assert.match(monetizationSrc, /role="dialog"/);
  assert.match(monetizationSrc, /tabular-nums/);

  // Host views wiring
  assert.match(providerSrc, /Monetization/);
  assert.match(providerSrc, /<PartnerMonetizationPanel/);
  assert.match(exploreSrc, /Book Now/);
  assert.match(exploreSrc, /isPartnerBookablePlace/);
  assert.match(tripsSrc, /Book Now/);
  assert.match(tripsSrc, /isPartnerBookablePlace/);
  assert.match(reservationsPanelSrc, /SANDBOX BOOKING CONFIRMATION/);
  assert.match(reservationsPanelSrc, /Book Now/);
  assert.match(profileSrc, /<VoyexaProCard/);
  assert.match(appSrc, /<PartnerBookingModal/);
  assert.match(appSrc, /BOOKING_SIMULATED_TOAST/);
});

test('Stage 6A.3 — Strict $0.00 Core Care Governance, Firestore DEC-17 Protection & Blueprint Sync', () => {
  const healthSrc = readFile('src/components/HealthSafetyView.tsx');
  const communitySrc = readFile('src/components/CommunityView.tsx');
  const pkgSrc = readFile('package.json');
  const rulesSrc = readFile('firestore.rules');
  const blueprintSrc = readFile('VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md');

  // Healthcare Hub must NEVER show Book Now, Subscribe, or commercial booking modals
  assert.doesNotMatch(healthSrc, /Book Now/);
  assert.doesNotMatch(healthSrc, /Subscribe for \$9/);
  assert.doesNotMatch(healthSrc, /PartnerBookingModal|VoyexaProCard|PartnerMonetizationPanel/);

  // Community Feed must NEVER show ads, sponsored placements, Book Now, or Subscribe
  assert.doesNotMatch(communitySrc, /Book Now/);
  assert.doesNotMatch(communitySrc, /Subscribe for \$9/);
  assert.doesNotMatch(communitySrc, /\b(Sponsored|Paid Placement|Advertisement)\b/i);
  assert.doesNotMatch(communitySrc, /PartnerBookingModal|VoyexaProCard/);

  // Zero real payment SDK packages installed
  assert.doesNotMatch(pkgSrc, /"@stripe\/|"stripe"/);

  // Firestore rules protect bookingRequests and subscriptions
  assert.match(rulesSrc, /match \/bookingRequests\/\{requestId\}/);
  assert.match(rulesSrc, /match \/subscriptions\/\{subscriptionId\}/);

  // Full Transparency Blueprint documents Stage 6A commercial simulation modules
  assert.match(blueprintSrc, /Stage 6A/i);
  assert.match(blueprintSrc, /bookingRequests/);
  assert.match(blueprintSrc, /subscriptions/);
  assert.match(blueprintSrc, /VOYEXA Commercial Hub/);
});
