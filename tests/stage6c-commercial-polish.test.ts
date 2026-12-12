import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildSimulatedCommissionsCsv,
  buildSimulatedRevenueSeries,
  computePartnerMonetizationMetrics,
} from '../src/lib/commercialHub';

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 6C.1 — Business Monetization Dashboard includes Recharts breakdown, safe CSV export, and Inline Checkout Preview', () => {
  const metrics = computePartnerMonetizationMetrics([], []);
  const series = buildSimulatedRevenueSeries(metrics);
  assert.equal(series.length, 6, 'Revenue series should contain 6 simulated months');
  assert.ok(series.every((pt) => pt.monthlySaasFeesUsd === 19));
  assert.ok(series.every((pt) => pt.estimatedAffiliateCommissionsUsd > 0));
  assert.ok(
    series.every(
      (pt) => pt.projectedTotalUsd === pt.monthlySaasFeesUsd + pt.estimatedAffiliateCommissionsUsd
    )
  );

  // CSV export format & spreadsheet formula injection neutralization
  const csv = buildSimulatedCommissionsCsv(series, {
    ...metrics,
    activePlanName: '=CMD|calc',
  });
  const lines = csv.split('\n');
  assert.equal(lines.length, 7, 'CSV should have 1 header + 6 monthly rows');
  assert.match(lines[0], /Monthly SaaS Fees USD \(Simulated\)/);
  assert.match(lines[0], /Estimated Affiliate Commissions USD \(Simulated\)/);
  assert.match(lines[1], /'=CMD\|calc/, 'Formula-like prefixes must be neutralized in CSV');
  assert.match(lines[1], /0\.00,SIMULATED ONLY - DEC-17 PENDING/);

  const monetizationSrc = readFile('src/components/PartnerMonetizationPanel.tsx');
  const pkgSrc = readFile('package.json');

  assert.match(pkgSrc, /"recharts":/);
  assert.match(monetizationSrc, /from 'recharts'/);
  assert.match(monetizationSrc, /AreaChart/);
  assert.match(monetizationSrc, /BarChart/);
  assert.match(monetizationSrc, /Monthly SaaS Fees/);
  assert.match(monetizationSrc, /Estimated Affiliate Commissions/);
  assert.match(monetizationSrc, /Export CSV/);
  assert.match(monetizationSrc, /Inline Checkout Preview/);
  assert.match(monetizationSrc, /Pay \$0\.00 \(Simulated\)/);
});

test('Stage 6C.2 — Dedicated Mock Stripe Checkout Modal & PartnerHotelSearchPanel via PartnerBookingService', () => {
  const stripeModalSrc = readFile('src/components/MockStripeCheckoutModal.tsx');
  const hotelSearchSrc = readFile('src/components/PartnerHotelSearchPanel.tsx');
  const partnerModalSrc = readFile('src/components/PartnerBookingModal.tsx');
  const exploreSrc = readFile('src/components/ExploreView.tsx');

  // Dedicated Mock Stripe Checkout Modal checks
  assert.match(stripeModalSrc, /role="dialog"/);
  assert.match(stripeModalSrc, /4242 •••• •••• 4242/);
  assert.match(stripeModalSrc, /Pay \$0\.00 \(Simulated\)/);
  assert.match(stripeModalSrc, /DEC_17_COMMERCIAL_DISCLAIMER/);
  assert.match(stripeModalSrc, /min-h-\[44px\]/);
  assert.match(stripeModalSrc, /active:scale-95/);
  assert.match(stripeModalSrc, /dark:/);
  assert.doesNotMatch(stripeModalSrc, /animate-spin|border-l-4|window\.open\(/);

  // Interactive Mock Hotel Search uses PartnerBookingService adapter
  assert.match(hotelSearchSrc, /getPartnerBookingService/);
  assert.match(hotelSearchSrc, /category:\s*'Hotel'/);
  assert.match(hotelSearchSrc, /MockStripeCheckoutModal/);
  assert.match(hotelSearchSrc, /Book Now/);
  assert.match(hotelSearchSrc, /min-h-\[44px\]/);
  assert.match(hotelSearchSrc, /active:scale-95/);
  assert.doesNotMatch(hotelSearchSrc, /animate-spin|border-l-4|window\.open\(/);

  // Wired cleanly into ExploreView & PartnerBookingModal
  assert.match(exploreSrc, /<PartnerHotelSearchPanel/);
  assert.match(partnerModalSrc, /<MockStripeCheckoutModal/);
});

test('Stage 6C.3 — Royal UI Polish (Pro glow, pulsing indicators, DEC-17 tooltips) & client-side Live Latency Ping Simulator', () => {
  const proSrc = readFile('src/components/VoyexaProCard.tsx');
  const cssSrc = readFile('src/index.css');
  const servicesSrc = readFile('src/components/ConnectedServicesDashboard.tsx');
  const rulesSrc = readFile('firestore.rules');

  // VOYEXA Pro card glowing cyan border & hover micro-interaction
  assert.match(proSrc, /voyexa-pro-glow/);
  assert.match(cssSrc, /@keyframes voyexaCyanBorderGlow/);
  assert.match(cssSrc, /\.voyexa-pro-glow:hover/);

  // Connected Services pulsing indicators, DEC-17 tooltip, and client-side latency ping simulator
  assert.match(servicesSrc, /voyexa-pulse-live/);
  assert.match(servicesSrc, /voyexa-pulse-sandbox/);
  assert.match(servicesSrc, /role="tooltip"/);
  assert.match(servicesSrc, /DEC-17 Governance Gate/);
  assert.match(servicesSrc, /Test Connection/);
  assert.match(servicesSrc, /voyexa-ping-spinner/);
  assert.match(servicesSrc, /Success:/);
  // Strictly client-side simulation — zero real external fetch() calls and zero API key inputs
  assert.doesNotMatch(servicesSrc, /\bfetch\(/);
  assert.doesNotMatch(servicesSrc, /api[_-]?key/i);
  assert.doesNotMatch(servicesSrc, /animate-spin/);

  // Firestore DEC-17 revenue rules remain intact
  assert.match(rulesSrc, /match \/bookingRequests\/\{requestId\}/);
  assert.match(rulesSrc, /match \/subscriptions\/\{subscriptionId\}/);
});
