import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeEstimatedProviderPerformance,
  getProviderCommunityMentions,
  getProviderPendingReservations,
  getUpcomingHealthcareAppointments,
  PROVIDER_DASHBOARD_DISCLAIMER,
  validateListingEditInput,
} from '../src/lib/providerDashboard';
import {
  buildOfflineCultureFallback,
  CULTURE_COACH_AI_LABEL,
  CULTURE_COACH_NON_MEDICAL_NOTE,
  createSavedCultureCheatSheet,
  formatCultureCheatSheetText,
} from '../src/lib/cultureCoach';
import {
  AppointmentRequest,
  CommunityPost,
  HealthcareProvider,
  Place,
  SandboxReservation,
} from '../src/types/voyexa';

const ROOT = process.cwd();

test('Stage 4K — Provider Dashboard pure logic, $0.00 healthcare, and DEC-17 = 0% governance', () => {
  assert.equal(
    PROVIDER_DASHBOARD_DISCLAIMER,
    'This is a sandbox B2B dashboard. Commercial bookings and payment processing remain locked (DEC-17 = 0%).'
  );

  const ownedListing: Place = {
    id: 'biz-kyoto-tea',
    destinationId: 'kyoto',
    name: 'Kamo River Tea Studio',
    category: 'Local Guide',
    description: 'Traditional Uji matcha tastings along the Kamo river.',
    address: 'Nakagyo Ward, Kyoto',
    latitude: 35.01,
    longitude: 135.77,
    website: 'https://example.com/kamo-tea',
    openingHours: '09:00 - 18:00',
    infoSource: 'Partner-provided',
    listingStatus: 'Pending review',
    ownerId: 'uid-owner-1',
  };

  const reservations: SandboxReservation[] = [
    {
      id: 'res-other',
      tripId: 'trip-1',
      placeId: 'other-place',
      placeName: 'Other Hotel',
      placeCategory: 'Hotel',
      destinationId: 'kyoto',
      address: 'Gion, Kyoto',
      requestedDate: '2026-12-20',
      requestedTime: '14:00',
      partySize: 2,
      specialNotes: 'Late check-in',
      status: 'Pending Partner Review',
      commissionPercent: 0,
      isSandboxSimulation: true,
      referenceCode: 'VYX-OTHER-01',
      createdAt: '2026-11-29T10:00:00.000Z',
    },
    {
      id: 'res-owned',
      tripId: 'trip-1',
      placeId: 'biz-kyoto-tea',
      placeName: 'Kamo River Tea Studio',
      placeCategory: 'Local Guide',
      destinationId: 'kyoto',
      address: 'Nakagyo Ward, Kyoto',
      requestedDate: '2026-12-19',
      requestedTime: '11:00',
      partySize: 3,
      specialNotes: 'Vegetarian sweets',
      status: 'Pending Partner Review',
      commissionPercent: 0,
      isSandboxSimulation: true,
      referenceCode: 'VYX-KAMO-02',
      createdAt: '2026-11-28T10:00:00.000Z',
    },
  ];

  const pending = getProviderPendingReservations(reservations, [ownedListing]);
  assert.equal(pending.length, 2);
  assert.equal(pending[0].id, 'res-owned');
  assert.equal(pending[0].matchesOwnedListing, true);
  assert.equal(pending[0].commissionPercent, 0);

  const providers: HealthcareProvider[] = [
    {
      id: 'hc-kyoto-1',
      destinationId: 'kyoto',
      name: 'Kyoto International Care Clinic',
      providerType: 'Clinic',
      specialties: ['General Practice', 'Travel Medicine'],
      address: 'Shimogyo Ward',
      latitude: 35.0,
      longitude: 135.76,
      phone: '+81-75-000-0000',
      website: 'https://example.com/kyoto-care',
      verificationStatus: 'Verified',
      acceptsRequests: true,
    },
  ];

  const appointments: AppointmentRequest[] = [
    {
      id: 'appt-upcoming',
      providerId: 'hc-kyoto-1',
      providerName: 'Kyoto International Care Clinic',
      requesterName: 'Maya',
      contactPhone: '+1-555-0100',
      preferredDate: '2026-12-22',
      preferredTime: 'Morning',
      visitType: 'General Consultation',
      status: 'Requested',
      requestedAt: '2026-11-29T08:00:00.000Z',
      feeUsd: 0,
    },
    {
      id: 'appt-past',
      providerId: 'hc-kyoto-1',
      providerName: 'Kyoto International Care Clinic',
      requesterName: 'Liam',
      contactPhone: '+1-555-0101',
      preferredDate: '2026-10-01',
      preferredTime: 'Morning',
      visitType: 'Follow-up',
      status: 'Confirmed by provider',
      requestedAt: '2026-09-20T08:00:00.000Z',
      feeUsd: 0,
    },
    {
      id: 'appt-cancelled',
      providerId: 'hc-kyoto-1',
      providerName: 'Kyoto International Care Clinic',
      requesterName: 'Noah',
      contactPhone: '+1-555-0102',
      preferredDate: '2026-12-25',
      preferredTime: 'Afternoon',
      visitType: 'Administrative Inquiry',
      status: 'Cancelled',
      requestedAt: '2026-11-29T09:00:00.000Z',
      feeUsd: 0,
    },
  ];

  const upcomingAppts = getUpcomingHealthcareAppointments(appointments, providers, '2026-11-29');
  assert.equal(upcomingAppts.length, 1);
  assert.equal(upcomingAppts[0].id, 'appt-upcoming');
  assert.equal(upcomingAppts[0].feeUsd, 0);
  assert.equal(upcomingAppts[0].isProviderVerified, true);

  const posts: CommunityPost[] = [
    {
      id: 'post-tag',
      authorId: 'u1',
      authorName: 'Amina',
      authorHandle: '@amina',
      authorLocation: 'Kyoto, Japan',
      destinationId: 'kyoto',
      placeId: 'biz-kyoto-tea',
      caption: 'Loved the morning ceremony!',
      photos: [],
      likes: 5,
      likedByMe: false,
      reported: false,
      comments: [],
      createdAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'post-handle',
      authorId: 'u2',
      authorName: 'Kenji',
      authorHandle: '@kenji',
      authorLocation: 'Kyoto, Japan',
      destinationId: 'kyoto',
      caption: 'Shoutout to @kamotea for the peaceful walk!',
      photos: [],
      likes: 2,
      likedByMe: false,
      reported: false,
      comments: [],
      createdAt: '2026-11-28T12:00:00.000Z',
    },
  ];

  const mentions = getProviderCommunityMentions(
    posts,
    [ownedListing],
    'Kamo Host',
    '@kamotea'
  );
  assert.equal(mentions.length, 2);
  assert.equal(mentions[0].post.id, 'post-tag');

  const perf = computeEstimatedProviderPerformance([ownedListing], pending.length, mentions.length);
  assert.equal(perf.label, 'Estimated');
  assert.equal(perf.isEstimated, true);
  assert.equal(perf.commissionPercent, 0);
  assert.ok(perf.responseRatePercent >= 90 && perf.responseRatePercent <= 99);
  assert.ok(perf.averageRating >= 4.5 && perf.averageRating <= 5.0);

  const badValidation = validateListingEditInput({
    name: 'A',
    openingHours: '09:00',
    description: 'Too short',
  });
  assert.equal(badValidation.valid, false);

  const goodValidation = validateListingEditInput({
    name: '  Kamo River Tea Studio  ',
    openingHours: ' 09:30 - 17:30 ',
    description: '  Small-batch Uji matcha tastings along the river.  ',
  });
  assert.equal(goodValidation.valid, true);
  assert.equal(goodValidation.cleaned?.name, 'Kamo River Tea Studio');
});

test('Stage 4K — AI Culture Coach offline fallback, Trip Vault formatter & server-side security', () => {
  assert.equal(CULTURE_COACH_AI_LABEL, 'AI Suggestion');
  assert.match(CULTURE_COACH_NON_MEDICAL_NOTE, /not.*medical advice/i);

  const fallback = buildOfflineCultureFallback({
    id: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
  });
  assert.equal(fallback.source, 'Offline Reference');
  assert.ok(fallback.greetingsAndEtiquette.length >= 2);
  assert.ok(fallback.tippingRules.length >= 1);
  assert.ok(fallback.dos.length >= 2);
  assert.ok(fallback.donts.length >= 2);
  assert.ok(fallback.localPhrases.length >= 1);

  const saved = createSavedCultureCheatSheet(fallback, 'trip-kyoto-1');
  assert.equal(saved.tripId, 'trip-kyoto-1');
  assert.ok(saved.id.startsWith('culture-kyoto-'));
  assert.ok(saved.savedAt.length > 0);

  const plainText = formatCultureCheatSheetText(fallback);
  assert.match(plainText, /Greetings & Etiquette:/);
  assert.match(plainText, /Tipping Rules:/);
  assert.match(plainText, /Do's:/);
  assert.match(plainText, /Don'ts:/);
  assert.match(plainText, /Local Phrases:/);

  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert.match(serverSrc, /app\.post\('\/api\/ai\/culture-coach'/);
  assert.match(serverSrc, /CultureCoachReqSchema/);
  assert.match(serverSrc, /isCultureCoachRateLimited/);
  assert.match(serverSrc, /status\(429\)/);
  assert.match(serverSrc, /generateGeminiWithFallback/);
  assert.match(serverSrc, /Type\.OBJECT/);

  const cultureCoachSrc = fs.readFileSync(path.join(ROOT, 'src/lib/cultureCoach.ts'), 'utf8');
  assert.doesNotMatch(cultureCoachSrc, /GEMINI_API_KEY|@google\/genai/);
});

test('Stage 4K — Offline Trip Vault wiring & zero real payment processing in Provider Dashboard', () => {
  const storageSrc = fs.readFileSync(path.join(ROOT, 'src/lib/storage.ts'), 'utf8');
  assert.match(storageSrc, /cultureCheatSheets:\s*SavedCultureCheatSheet\[\]/);

  const exploreSrc = fs.readFileSync(path.join(ROOT, 'src/components/ExploreView.tsx'), 'utf8');
  assert.match(exploreSrc, /CultureCoachModal/);
  assert.match(exploreSrc, /Culture Coach/);

  const tripsSrc = fs.readFileSync(path.join(ROOT, 'src/components/TripsView.tsx'), 'utf8');
  assert.match(tripsSrc, /Offline Culture Coach Cheat Sheets/);
  assert.match(tripsSrc, /cultureCheatSheets/);

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
  assert.match(appSrc, /handleSaveCultureCheatSheet/);
  assert.match(appSrc, /handleDeleteCultureCheatSheet/);
  assert.match(appSrc, /handleUpdateBusinessListing/);
  assert.match(appSrc, /updateBusinessListingDetailsInCloud/);

  const profileSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
    'utf8'
  );
  assert.match(profileSrc, /profile\.activeMode === 'business_provider'/);
  assert.match(profileSrc, /ProviderDashboardCard/);

  const dashboardSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ProviderDashboardCard.tsx'),
    'utf8'
  );
  assert.match(dashboardSrc, /PROVIDER_DASHBOARD_DISCLAIMER/);
  assert.match(dashboardSrc, /Estimated/);
  assert.doesNotMatch(dashboardSrc, /stripe|checkout\.sessions|paymentIntent|cardNumber/i);
});

test('Stage 4K — Royal UI/UX hygiene across ProviderDashboardCard and CultureCoachModal', () => {
  const files = [
    'src/components/ProviderDashboardCard.tsx',
    'src/components/CultureCoachModal.tsx',
  ];

  for (const relPath of files) {
    const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    assert.match(src, /min-h-\[44px\]/, `${relPath} must enforce >=44px touch targets`);
    assert.match(src, /active:scale-95/, `${relPath} must include active:scale-95 tactile feedback`);
    assert.match(src, /dark:/, `${relPath} must include dark mode parity`);
    assert.doesNotMatch(src, /animate-spin/, `${relPath} must not use animate-spin`);
    assert.doesNotMatch(src, /border-l-4/, `${relPath} must not use border-l-4`);
    assert.doesNotMatch(src, /window\.open\(/, `${relPath} must not use window.open`);
  }

  const dashboardSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ProviderDashboardCard.tsx'),
    'utf8'
  );
  assert.match(dashboardSrc, /tabular-nums/, 'ProviderDashboardCard must use tabular-nums for metrics');
});
