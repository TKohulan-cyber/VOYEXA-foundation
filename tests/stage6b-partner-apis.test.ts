import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACTIVE_BOOKING_PROVIDER,
  ACTIVE_PAYMENT_PROVIDER,
  BookingProvider,
  CONNECTED_SERVICES_DISCLAIMER,
  CONNECTED_SERVICES_REGISTRY,
  getPartnerBookingService,
  getTargetProductionProviderForCategory,
  PartnerBookingService,
  SandboxPartnerBookingService,
} from '../src/lib/partnerAPIs';
import { DEC_17_COMMERCIAL_DISCLAIMER } from '../src/lib/commercialHub';

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 6B.1 — Plug-and-play PartnerBookingService adapter runs offline in sandbox and fails closed for DEC-17 commercial providers', async () => {
  // Single-line switch defaults strictly to sandbox
  assert.equal(ACTIVE_BOOKING_PROVIDER, 'sandbox');
  assert.equal(ACTIVE_PAYMENT_PROVIDER, 'sandbox');

  const sandboxService: PartnerBookingService = getPartnerBookingService();
  assert.equal(sandboxService.provider, 'sandbox');
  assert.equal(sandboxService.isLive, false);

  // Offline search across curated commercial catalog
  const allOffers = await sandboxService.search({ maxResults: 30 });
  assert.ok(allOffers.length >= 6, 'Sandbox search should return curated commercial offers');
  assert.ok(
    allOffers.every((item) => item.provider === 'sandbox' && item.isSandboxSimulation === true)
  );

  // Category filter works for newly added Flight & Theatre verticals
  const flightOffers = await sandboxService.search({ category: 'Flight' });
  assert.ok(flightOffers.length >= 1, 'Sandbox search must return Flight offers');
  assert.ok(flightOffers.every((item) => item.category === 'Flight'));

  const theatreOffers = await sandboxService.search({ category: 'Theatre' });
  assert.ok(theatreOffers.length >= 1, 'Sandbox search must return Theatre offers');
  assert.ok(theatreOffers.every((item) => item.category === 'Theatre'));

  // Booking a valid commercial offer returns $0.00 sandbox confirmation
  const booked = await sandboxService.book(flightOffers[0].id, { partySize: 2 });
  assert.equal(booked.provider, 'sandbox');
  assert.equal(booked.chargedUsd, 0);
  assert.equal(booked.commissionPercent, 0);
  assert.equal(booked.isSandboxSimulation, true);
  assert.equal(booked.dec17Approved, false);
  assert.equal(booked.disclaimer, DEC_17_COMMERCIAL_DISCLAIMER);
  assert.match(booked.referenceCode, /^VYX-SBX-[A-Z0-9]{4}$/);

  // Custom Sandbox instance strictly rejects healthcare & emergency entries
  const customSandbox = new SandboxPartnerBookingService([
    {
      id: 'clinic-blocked-1',
      destinationId: 'kyoto',
      name: 'Kyoto International Hospital Clinic',
      category: 'Hotel',
      description: 'Medical healthcare facility',
      address: 'Kyoto',
      latitude: 35.0,
      longitude: 135.7,
      website: 'https://example.org',
      openingHours: '24/7',
      infoSource: 'Editorial',
      listingStatus: 'Published',
    },
  ]);
  const blockedSearch = await customSandbox.search({});
  assert.equal(blockedSearch.length, 0, 'Healthcare entries must never appear in partner search');
  await assert.rejects(
    () => customSandbox.book('clinic-blocked-1'),
    /Core Care Policy/i,
    'Healthcare entries must never be bookable via PartnerBookingService'
  );

  // Target production vertical mappings
  assert.equal(getTargetProductionProviderForCategory('Flight'), 'amadeus');
  assert.equal(getTargetProductionProviderForCategory('Hotel'), 'bookingcom');
  assert.equal(getTargetProductionProviderForCategory('Food Delivery'), 'ubereats');
  assert.equal(getTargetProductionProviderForCategory('Theatre'), 'viator');
  assert.equal(getTargetProductionProviderForCategory('Attraction'), null);

  // Every non-sandbox provider fails closed until DEC-17 approval
  const lockedProviders: Exclude<BookingProvider, 'sandbox'>[] = [
    'amadeus',
    'bookingcom',
    'viator',
    'ubereats',
  ];
  for (const provider of lockedProviders) {
    const adapter = getPartnerBookingService(provider);
    assert.equal(adapter.provider, provider);
    assert.equal(adapter.isLive, false);
    await assert.rejects(() => adapter.search({}), /DEC-17 Owner Approval/i);
    await assert.rejects(() => adapter.book('any-id'), /DEC-17 Owner Approval/i);
  }
});

test('Stage 6B.2 — Admin-only Connected Services dashboard displays exact 9 API statuses & disclaimer with Royal UI/UX', () => {
  assert.equal(
    CONNECTED_SERVICES_DISCLAIMER,
    'This dashboard is for governance transparency. No external commercial APIs are connected in the sandbox.'
  );

  const expectedStatusPairs: Array<[string, string]> = [
    ['Weather (Open-Meteo)', 'LIVE (FREE)'],
    ['FX (Frankfurter)', 'LIVE (FREE)'],
    ['Maps (CARTO/Nominatim/OSRM)', 'LIVE (FREE)'],
    ['AI (Gemini 3.1)', 'LIVE (PAID, server-side)'],
    ['Flights (Amadeus)', 'SANDBOX ONLY (NOT CONNECTED - DEC-17)'],
    ['Hotels (Booking.com)', 'SANDBOX ONLY (NOT CONNECTED - DEC-17)'],
    ['Food Delivery (Uber Eats)', 'SANDBOX ONLY (NOT CONNECTED - DEC-17)'],
    ['Theatre (Viator)', 'SANDBOX ONLY (NOT CONNECTED - DEC-17)'],
    ['Payments (Stripe)', 'NOT CONNECTED - DEC-17'],
  ];

  assert.equal(CONNECTED_SERVICES_REGISTRY.length, expectedStatusPairs.length);
  for (const [label, statusLabel] of expectedStatusPairs) {
    const match = CONNECTED_SERVICES_REGISTRY.find((entry) => entry.label === label);
    assert.ok(match, `Connected Services registry must include "${label}"`);
    assert.equal(match.statusLabel, statusLabel, `"${label}" must show exact status "${statusLabel}"`);
  }

  const dashboardSrc = readFile('src/components/ConnectedServicesDashboard.tsx');
  const governanceSrc = readFile('src/components/GovernanceModerationPanel.tsx');

  // Royal UI/UX + admin gate checks
  assert.match(dashboardSrc, /Connected Services/);
  assert.match(dashboardSrc, /CONNECTED_SERVICES_DISCLAIMER/);
  assert.match(dashboardSrc, /if \(!canModerate\)/);
  assert.match(dashboardSrc, /min-h-\[44px\]/);
  assert.match(dashboardSrc, /active:scale-95/);
  assert.match(dashboardSrc, /dark:/);
  assert.doesNotMatch(dashboardSrc, /animate-spin/);
  assert.doesNotMatch(dashboardSrc, /border-l-4/);
  assert.doesNotMatch(dashboardSrc, /window\.open\(/);

  // Wired into GovernanceModerationPanel with admin permission flag
  assert.match(governanceSrc, /<ConnectedServicesDashboard\s+canModerate=\{canModerate\}/);
});

test('Stage 6B.3 — Full Transparency Blueprint Section 6 documents Connected APIs & zero commercial SDKs are installed', () => {
  const blueprintSrc = readFile('VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md');
  const pkgSrc = readFile('package.json');

  assert.match(blueprintSrc, /### 6\.4 Connected APIs/i);
  assert.match(blueprintSrc, /Weather \(Open-Meteo\)/);
  assert.match(blueprintSrc, /FX \(Frankfurter\)/);
  assert.match(blueprintSrc, /Maps \(CARTO\/Nominatim\/OSRM\)/);
  assert.match(blueprintSrc, /AI \(Gemini 3\.1\)/);
  assert.match(blueprintSrc, /Flights \(Amadeus\)/);
  assert.match(blueprintSrc, /Hotels \(Booking\.com\)/);
  assert.match(blueprintSrc, /Food Delivery \(Uber Eats\)/);
  assert.match(blueprintSrc, /Theatre \(Viator\)/);
  assert.match(blueprintSrc, /Payments \(Stripe\)/);
  assert.match(blueprintSrc, /src\/lib\/partnerAPIs\.ts/);

  // Confirm no external commercial booking/payment SDKs were added
  assert.doesNotMatch(pkgSrc, /"@stripe\/|"stripe"|"amadeus"/);
});
