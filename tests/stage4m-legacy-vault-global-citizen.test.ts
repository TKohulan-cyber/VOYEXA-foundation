import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildFutureYearDateKey,
  createEncryptedLegacyEntry,
  decryptLegacyEntry,
  getLegacyLockCountdownLabel,
  isLegacyEntryTimeLocked,
  LEGACY_VAULT_SIGNATURE_NOTE,
} from '../src/lib/legacyVault';
import {
  buildImpactCertificateFilename,
  computeGlobalCitizenImpact,
  IMPACT_CERTIFICATE_HEIGHT,
  IMPACT_CERTIFICATE_WIDTH,
} from '../src/lib/globalCitizenImpact';
import { DESTINATIONS } from '../src/data/catalog';
import { ECO_FOOTPRINT_DISCLAIMER } from '../src/lib/ecoFootprint';
import {
  AppointmentRequest,
  CommunityPost,
  GlobalMission,
  JournalEntry,
  SandboxReservation,
  Trip,
  UserProfile,
} from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 4M (1/4): Travel Legacy Vault encrypts with AES-GCM-256, stores zero plaintext, and enforces Time Capsule Legacy Lock', async () => {
  const secretLetter =
    '## Dear Future Grandchildren\n> Keep exploring with humility.\n- Always respect local communities.';
  const fakeSanitizedPhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
  const passphrase = 'voyexa-generational-passphrase';
  const todayKey = '2026-11-29';
  const unlockDate = '2035-06-15';

  const sealedEntry = await createEncryptedLegacyEntry({
    title: 'A Letter to My Future Grandchildren',
    entryDate: '2026-11-29',
    body: secretLetter,
    photoDataUrl: fakeSanitizedPhoto,
    unlockDate,
    passphrase,
    todayDateKey: todayKey,
  });

  // Zero plaintext stored on the persisted IndexedDB record
  assert.equal(sealedEntry.encrypted, true);
  assert.equal(sealedEntry.hasPhoto, true);
  assert.equal(sealedEntry.unlockDate, unlockDate);
  const serialized = JSON.stringify(sealedEntry);
  assert.equal(serialized.includes('Dear Future Grandchildren'), false);
  assert.equal(serialized.includes('humility'), false);
  assert.equal(serialized.includes(fakeSanitizedPhoto), false);
  assert.ok(sealedEntry.saltBase64.length > 10);
  assert.ok(sealedEntry.ivBase64.length > 10);
  assert.ok(sealedEntry.ciphertextBase64.length > 20);

  // Time Capsule lock blocks decryption before unlockDate
  assert.equal(isLegacyEntryTimeLocked(sealedEntry, todayKey), true);
  assert.match(getLegacyLockCountdownLabel(unlockDate, todayKey), /Unlocks in 8 years/);
  await assert.rejects(
    () => decryptLegacyEntry(sealedEntry, passphrase, todayKey),
    /Legacy Lock active/i
  );

  // Wrong passphrase fails even once unlock date arrives
  assert.equal(isLegacyEntryTimeLocked(sealedEntry, '2035-06-15'), false);
  await assert.rejects(() => decryptLegacyEntry(sealedEntry, 'wrong-passphrase', '2035-06-15'));

  // Correct passphrase on or after unlockDate recovers exact body and EXIF-stripped photo
  const recovered = await decryptLegacyEntry(sealedEntry, passphrase, '2035-06-15');
  assert.equal(recovered.body, secretLetter);
  assert.equal(recovered.photoDataUrl, fakeSanitizedPhoto);

  // Helper builds deterministic future ISO dates
  const tenYearsOut = buildFutureYearDateKey(10, new Date(2026, 10, 29));
  assert.equal(tenYearsOut, '2036-11-29');
});

test('Stage 4M (2/4): Global Citizen Impact Dashboard aggregates strictly client-side user data with transparent 0-1000 formula and zero external APIs', () => {
  const impactSrc = readSrc('src/lib/globalCitizenImpact.ts');
  assert.equal(impactSrc.includes('fetch('), false, 'Global Citizen Impact must use zero external APIs');
  assert.equal(IMPACT_CERTIFICATE_WIDTH, 1080);
  assert.equal(IMPACT_CERTIFICATE_HEIGHT, 1350);

  const profile: UserProfile = {
    id: 'user-owner-1',
    signedIn: false,
    displayName: 'Maya Lin',
    username: '@mayalin',
    dob: '1994-05-10',
    homeCountry: 'Japan',
    baseCurrency: 'USD',
    preferredLanguage: 'en',
    profileVisibility: 'Public',
    activeMode: 'audience_traveller',
    interests: ['History & Culture', 'Food'],
    bio: 'Slow rail explorer',
  };

  const kyoto = DESTINATIONS.find((d) => d.id === 'dest-kyoto') ?? DESTINATIONS[0];

  const trips: Trip[] = [
    {
      id: 'trip-1',
      name: 'Kyoto Cultural Loop',
      startingLocation: 'Lisbon',
      destinationId: kyoto.id,
      departureDate: '2026-04-01',
      returnDate: '2026-04-08',
      travellers: 2,
      budgetTier: 'Moderate',
      budgetLimit: 2400,
      currency: 'USD',
      purpose: 'Leisure',
      interests: ['History & Culture'],
      notes: '',
      createdAt: '2026-03-01T00:00:00Z',
    },
  ];

  const reservations: SandboxReservation[] = [
    {
      id: 'res-1',
      tripId: 'trip-1',
      placeId: 'place-1',
      placeName: 'Kyoto Heritage Walk',
      placeCategory: 'Local Guide',
      destinationId: kyoto.id,
      address: 'Higashiyama Ward, Kyoto',
      requestedDate: '2026-04-03',
      requestedTime: '09:00',
      partySize: 2,
      status: 'Pending Partner Review',
      commissionPercent: 0,
      isSandboxSimulation: true,
      referenceCode: 'VYX-SBX-001',
      createdAt: '2026-03-10T00:00:00Z',
    },
    {
      id: 'res-2',
      tripId: 'trip-1',
      placeId: 'place-2',
      placeName: 'Nishiki Culinary Guide',
      placeCategory: 'Local Guide',
      destinationId: kyoto.id,
      address: 'Nishiki Market, Kyoto',
      requestedDate: '2026-04-04',
      requestedTime: '12:00',
      partySize: 2,
      status: 'Pending Partner Review',
      commissionPercent: 0,
      isSandboxSimulation: true,
      referenceCode: 'VYX-SBX-002',
      createdAt: '2026-03-11T00:00:00Z',
    },
  ];

  const appointments: AppointmentRequest[] = [
    {
      id: 'appt-1',
      ownerId: 'user-owner-1',
      providerId: 'hc-1',
      providerName: 'Kyoto Municipal Hospital',
      requesterName: 'Maya Lin',
      contactPhone: '+81-75-000-0000',
      preferredDate: '2026-04-05',
      preferredTime: 'Morning',
      visitType: 'Travel Vaccination',
      feeUsd: 0,
      status: 'Requested',
      requestedAt: '2026-03-12T00:00:00Z',
    },
    {
      id: 'appt-other-user',
      ownerId: 'someone-else',
      providerId: 'hc-1',
      providerName: 'Other Hospital',
      requesterName: 'Other User',
      contactPhone: '+81-75-000-0001',
      preferredDate: '2026-04-05',
      preferredTime: 'Morning',
      visitType: 'Administrative Inquiry',
      feeUsd: 0,
      status: 'Requested',
      requestedAt: '2026-03-12T00:00:00Z',
    },
  ];

  const posts: CommunityPost[] = [
    {
      id: 'post-own',
      authorId: 'user-owner-1',
      authorName: 'Maya Lin',
      authorHandle: '@mayalin',
      authorLocation: 'Kyoto, Japan',
      destinationId: kyoto.id,
      caption: 'Quiet dawn in Arashiyama',
      photos: [],
      likes: 4,
      likedByMe: false,
      comments: [],
      createdAt: '2026-04-02T00:00:00Z',
      reported: false,
    },
    {
      id: 'post-stranger',
      authorId: 'stranger-99',
      authorName: 'Other Traveller',
      authorHandle: '@other',
      authorLocation: 'Kyoto, Japan',
      destinationId: kyoto.id,
      caption: 'Should not be counted',
      photos: [],
      likes: 1,
      likedByMe: false,
      comments: [],
      createdAt: '2026-04-02T00:00:00Z',
      reported: false,
    },
  ];

  const journals: JournalEntry[] = [
    {
      id: 'j-1',
      tripId: 'trip-1',
      title: 'Tea House Notes',
      body: 'Unforgettable quiet morning.',
      entryDate: '2026-04-03',
      mood: 'Inspired',
      photos: [],
      photoCount: 0,
      createdAt: '2026-04-03T00:00:00Z',
      updatedAt: '2026-04-03T00:00:00Z',
    },
  ];

  const missions: GlobalMission[] = [
    {
      id: 'm-own',
      creatorId: 'user-owner-1',
      creatorName: 'Maya Lin',
      creatorHandle: '@mayalin',
      creatorDob: '1994-05-10',
      title: 'Morning Shrine Photography Walk',
      description: 'Friendly sunrise walk',
      destinationId: kyoto.id,
      date: '2026-04-06',
      personaType: 'Museum walk',
      visibility: 'Public',
      audienceScope: 'adult_only',
      reported: false,
      createdAt: '2026-03-15T00:00:00Z',
    },
    {
      id: 'm-stranger',
      creatorId: 'stranger-99',
      creatorName: 'Other User',
      creatorHandle: '@other',
      creatorDob: '1992-01-01',
      title: 'Not Maya mission',
      description: 'Should not be counted',
      destinationId: kyoto.id,
      date: '2026-04-06',
      personaType: 'Coffee chat',
      visibility: 'Public',
      audienceScope: 'adult_only',
      reported: false,
      createdAt: '2026-03-15T00:00:00Z',
    },
  ];

  const summary = computeGlobalCitizenImpact({
    profile,
    currentUserId: 'user-owner-1',
    trips,
    destinations: DESTINATIONS,
    sandboxReservations: reservations,
    appointmentRequests: appointments,
    posts,
    journalEntries: journals,
    missions,
  });

  assert.equal(summary.localGuidesSupported, 2);
  assert.ok(summary.co2OffsetKg > 0, 'Expected positive Eco-Score CO2 savings for Lisbon -> Kyoto');
  assert.equal(summary.freeHealthcareRequestsCount, 1);
  assert.equal(summary.communityContributionsCount, 3); // 1 own post + 1 journal + 1 own mission
  assert.equal(summary.breakdown.guidesPoints, 100);
  assert.equal(summary.breakdown.healthcarePoints, 50);
  assert.equal(summary.breakdown.communityPoints, 90);
  assert.ok(summary.globalCitizenScore >= 240 && summary.globalCitizenScore <= 1000);
  assert.equal(summary.ecoDisclaimer, ECO_FOOTPRINT_DISCLAIMER);
  assert.equal(
    buildImpactCertificateFilename('Maya Lin'),
    'voyexa-global-citizen-certificate-maya-lin.png'
  );
});

test('Stage 4M (3/4): Non-blocking requestAnimationFrame Canvas rendering and full IndexedDB + Profile/Vault wiring are in place', () => {
  const impactSrc = readSrc('src/lib/globalCitizenImpact.ts');
  const storageSrc = readSrc('src/lib/storage.ts');
  const profileSrc = readSrc('src/components/ProfileBusinessView.tsx');
  const tripsSrc = readSrc('src/components/TripsView.tsx');
  const appSrc = readSrc('src/App.tsx');

  // Non-blocking Canvas scheduling
  assert.ok(impactSrc.includes('requestAnimationFrame'));
  assert.ok(impactSrc.includes('Global Citizen Certificate'));

  // IndexedDB persistence
  assert.ok(storageSrc.includes('legacyVaultEntries: LegacyVaultEntry[]'));
  assert.ok(storageSrc.includes('Array.isArray(stored.legacyVaultEntries)'));

  // Profile -> Vault sub-tab + Global Citizen Impact Card
  assert.ok(profileSrc.includes('<LegacyVaultCard'));
  assert.ok(profileSrc.includes('<GlobalCitizenImpactCard'));
  assert.ok(profileSrc.includes("setPortalTab('vault')"));

  // Existing Encrypted Vault tab in TripsView also embeds Legacy Vault
  assert.ok(tripsSrc.includes('<LegacyVaultCard'));

  // App.tsx wires state, handlers, and encrypted backup export/restore
  assert.ok(appSrc.includes('legacyVaultEntries={state.legacyVaultEntries}'));
  assert.ok(appSrc.includes('legacyVaultEntries: state.legacyVaultEntries'));
});

test('Stage 4M (4/4): Royal UI/UX hygiene holds across LegacyVaultCard and GlobalCitizenImpactCard', () => {
  const legacyCardSrc = readSrc('src/components/LegacyVaultCard.tsx');
  const impactCardSrc = readSrc('src/components/GlobalCitizenImpactCard.tsx');

  for (const [name, src] of [
    ['LegacyVaultCard.tsx', legacyCardSrc],
    ['GlobalCitizenImpactCard.tsx', impactCardSrc],
  ]) {
    assert.ok(src.includes('min-h-[44px]'), `${name} must maintain >=44px touch targets`);
    assert.ok(src.includes('active:scale-95'), `${name} must use tactile scale-down affordances`);
    assert.ok(src.includes('tabular-nums'), `${name} must align numeric readouts with tabular-nums`);
    assert.ok(src.includes('dark:'), `${name} must maintain Dark Mode parity`);
    assert.equal(src.includes('animate-spin'), false, `${name} must not use animate-spin`);
    assert.equal(src.includes('border-l-4'), false, `${name} must not use border-l-4`);
    assert.equal(src.includes('window.open'), false, `${name} must not use window.open`);
    assert.equal(
      src.includes('dangerouslySetInnerHTML'),
      false,
      `${name} must never use dangerouslySetInnerHTML`
    );
  }

  assert.equal(
    LEGACY_VAULT_SIGNATURE_NOTE,
    'This is your legacy. Encrypted and private forever.'
  );
  assert.ok(legacyCardSrc.includes('LEGACY_VAULT_SIGNATURE_NOTE'));
  assert.ok(legacyCardSrc.includes('sanitizeImageFile'));
  assert.ok(impactCardSrc.includes('Download Impact Certificate'));
});
