import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_PLACES } from '../src/data/catalog';
import {
  createSandboxReservation,
  getDefaultReservationTime,
  isReservableServiceProvider,
  RESERVABLE_PROVIDER_CATEGORIES,
  SANDBOX_RESERVATION_DISCLAIMER,
  SANDBOX_RESERVATION_STATUS_BADGE,
} from '../src/lib/sandboxReservations';
import { createDefaultState } from '../src/lib/storage';
import {
  buildTravelIdCardModel,
  TRAVEL_ID_CANVAS_HEIGHT,
  TRAVEL_ID_CANVAS_WIDTH,
  TRAVEL_ID_NON_EHR_FOOTER,
} from '../src/lib/travelIdCard';
import { EmergencyContact, Place, Trip, UserProfile } from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const SAMPLE_PROFILE: UserProfile = {
  id: 'traveller-3v',
  signedIn: true,
  displayName: 'Kavinda Perera',
  username: '@kavinda_private_handle',
  dob: '1994-08-17',
  homeCountry: 'Sri Lanka',
  baseCurrency: 'LKR',
  preferredLanguage: 'en',
  activeMode: 'audience_traveller',
  bio: 'Slow architecture and coastal rail traveller.',
  interests: ['History & Culture', 'Beaches & Islands'],
  profileVisibility: 'Public',
};

const SAMPLE_TRIPS: Trip[] = [
  {
    id: 'trip-kyoto-3v',
    name: 'Kyoto Autumn Sanctuary',
    destinationId: 'kyoto',
    startingLocation: 'Colombo (CMB)',
    departureDate: '2026-11-12',
    returnDate: '2026-11-18',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 1800,
    currency: 'USD',
    interests: ['History & Culture', 'Food'],
    notes: 'Autumn temple rail loop.',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
];

const SAMPLE_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'ec-1',
    name: 'Nimali Perera',
    relationship: 'Spouse',
    phone: '+94 77 555 0198',
    email: 'nimali.private@example.com',
  },
];

test('Stage 3V.1 — Concierge Reservation Simulator enforces DEC-17 0% commission and reservable provider filtering', () => {
  assert.deepEqual(RESERVABLE_PROVIDER_CATEGORIES, ['Hotel', 'Restaurant', 'Local Guide']);
  assert.equal(
    SANDBOX_RESERVATION_DISCLAIMER,
    'No payment or confirmed booking is made. Sandbox simulation only.'
  );
  assert.equal(SANDBOX_RESERVATION_STATUS_BADGE, 'Pending Review (Sandbox)');

  assert.equal(isReservableServiceProvider({ category: 'Hotel' }), true);
  assert.equal(isReservableServiceProvider({ category: 'Restaurant' }), true);
  assert.equal(isReservableServiceProvider({ category: 'Local Guide' }), true);
  assert.equal(isReservableServiceProvider({ category: 'Attraction' }), false);
  assert.equal(isReservableServiceProvider({ category: 'Hidden Gem' }), false);

  assert.equal(getDefaultReservationTime('Hotel'), '15:00');
  assert.equal(getDefaultReservationTime('Local Guide'), '09:30');
  assert.equal(getDefaultReservationTime('Restaurant'), '19:00');

  const hotelPlace: Place =
    SEED_PLACES.find((p) => p.category === 'Hotel') ?? {
      id: 'place-ryokan-demo',
      destinationId: 'kyoto',
      name: 'Higashiyama Heritage Ryokan',
      category: 'Hotel',
      description: 'Traditional wooden inn.',
      address: 'Higashiyama Ward, Kyoto',
      latitude: 35.0,
      longitude: 135.78,
      openingHours: 'Check-in 15:00',
      website: 'https://kyoto.travel/en/',
      infoSource: 'Verified',
      listingStatus: 'Published',
    };

  const reservation = createSandboxReservation({
    tripId: SAMPLE_TRIPS[0].id,
    place: hotelPlace,
    requestedDate: '2026-11-14',
    requestedTime: '15:00',
    partySize: 42, // Should clamp to max 20
    specialNotes: '  Quiet garden room if available  ',
  });

  assert.equal(reservation.tripId, SAMPLE_TRIPS[0].id);
  assert.equal(reservation.placeId, hotelPlace.id);
  assert.equal(reservation.placeName, hotelPlace.name);
  assert.equal(reservation.status, 'Pending Partner Review');
  assert.equal(reservation.commissionPercent, 0);
  assert.equal(reservation.isSandboxSimulation, true);
  assert.equal(reservation.partySize, 20);
  assert.equal(reservation.specialNotes, 'Quiet garden room if available');
  assert.match(reservation.referenceCode, /^VYX-SBX-[A-Z0-9]{4}$/);

  const minPartyReservation = createSandboxReservation({
    tripId: SAMPLE_TRIPS[0].id,
    place: hotelPlace,
    requestedDate: '2026-11-15',
    requestedTime: '',
    partySize: 0,
  });
  assert.equal(minPartyReservation.partySize, 1);
  assert.equal(minPartyReservation.requestedTime, '15:00');
});

test('Stage 3V.2 — Digital Travel ID Card model is 1080x600, Non-EHR, and strictly excludes DOB/email/private data', () => {
  assert.equal(TRAVEL_ID_CANVAS_WIDTH, 1080);
  assert.equal(TRAVEL_ID_CANVAS_HEIGHT, 600);
  assert.equal(TRAVEL_ID_NON_EHR_FOOTER, 'Emergency Information - Non-EHR');

  const model = buildTravelIdCardModel({
    profile: SAMPLE_PROFILE,
    authPhotoUrl: null,
    trips: SAMPLE_TRIPS,
    destinations: DESTINATIONS,
    vibeAnswers: { landscape: 'cities', style: 'culture', budget: 'moderate' },
    emergencyContacts: SAMPLE_EMERGENCY_CONTACTS,
  });

  assert.equal(model.brand, 'VOYEXA');
  assert.equal(model.displayName, 'Kavinda Perera');
  assert.equal(model.initials, 'KP');
  assert.ok(model.travelDnaTitle.length > 0);
  assert.equal(model.hasEmergencyContact, true);
  assert.equal(model.emergencyContactName, 'Nimali Perera');
  assert.equal(model.emergencyContactPhone, '+94 77 555 0198');
  assert.equal(model.emergencyContactRelation, 'Spouse');
  assert.equal(model.footerNotice, 'Emergency Information - Non-EHR');
  assert.equal(model.filename, 'voyexa-travel-id-kavinda-perera.png');

  // Strict privacy & Non-EHR verification: DOB, handle, email, and clinical keys must NEVER exist in output
  const serialized = JSON.stringify(model);
  assert.ok(!serialized.includes('1994-08-17'), 'Travel ID must never expose DOB');
  assert.ok(!serialized.includes('@kavinda_private_handle'), 'Travel ID must never expose handle/email');
  assert.ok(!serialized.includes('nimali.private@example.com'), 'Travel ID must never expose email');
  assert.ok(!('dob' in model), 'Travel ID model must not contain dob field');
  assert.ok(!('email' in model), 'Travel ID model must not contain email field');

  // Graceful empty emergency contact fallback
  const fallbackModel = buildTravelIdCardModel({
    profile: SAMPLE_PROFILE,
    trips: [],
    destinations: DESTINATIONS,
    vibeAnswers: null,
    emergencyContacts: [],
  });
  assert.equal(fallbackModel.hasEmergencyContact, false);
  assert.equal(fallbackModel.emergencyContactName, 'Not configured yet');
});

test('Stage 3V.3 — Storage default state initializes sandboxReservations cleanly', () => {
  const defaults = createDefaultState();
  assert.ok(Array.isArray(defaults.sandboxReservations));
  assert.equal(defaults.sandboxReservations.length, 0);
});

test('Stage 3V.4 — Royal UI/UX standards and complete wiring across Explore, Map, Trips, Profile, and App', () => {
  const modalSrc = readSrc('src/components/SandboxReservationModal.tsx');
  const panelSrc = readSrc('src/components/TripReservationsPanel.tsx');
  const travelIdModalSrc = readSrc('src/components/TravelIdCardModal.tsx');
  const exploreSrc = readSrc('src/components/ExploreView.tsx');
  const mapSrc = readSrc('src/components/GlobalMapView.tsx');
  const tripsSrc = readSrc('src/components/TripsView.tsx');
  const profileSrc = readSrc('src/components/ProfileBusinessView.tsx');
  const appSrc = readSrc('src/App.tsx');

  // Zero animate-spin or border-l-4 in new Stage 3V UI components
  for (const [name, src] of [
    ['SandboxReservationModal', modalSrc],
    ['TripReservationsPanel', panelSrc],
    ['TravelIdCardModal', travelIdModalSrc],
  ]) {
    assert.ok(!src.includes('animate-spin'), `${name} must not use animate-spin`);
    assert.ok(!src.includes('border-l-4'), `${name} must not use border-l-4`);
    assert.ok(src.includes('min-h-[44px]'), `${name} must enforce >=44px touch targets`);
    assert.ok(src.includes('active:scale-95'), `${name} must include tactile press feedback`);
  }

  // Sandbox Reservation Modal & Panel governance labels
  assert.ok(modalSrc.includes('Sandbox Reservation Request'));
  assert.ok(modalSrc.includes('SANDBOX_RESERVATION_DISCLAIMER'));
  assert.ok(panelSrc.includes('SANDBOX_RESERVATION_STATUS_BADGE'));
  assert.ok(panelSrc.includes('SANDBOX_RESERVATION_DISCLAIMER'));
  assert.ok(panelSrc.includes('border-dashed'), 'Boarding pass divider should use perforated dashed styling');

  // Travel ID Card Modal non-blocking rAF rendering + shimmer + Non-EHR notice
  assert.ok(travelIdModalSrc.includes('requestAnimationFrame'));
  assert.ok(travelIdModalSrc.includes('voyexa-shimmer'));
  assert.ok(travelIdModalSrc.includes('Download Travel ID'));

  // Host views wiring
  assert.ok(exploreSrc.includes('Request Reservation'));
  assert.ok(exploreSrc.includes('isReservableServiceProvider'));
  assert.ok(mapSrc.includes('Request Reservation'));
  assert.ok(mapSrc.includes('isReservableServiceProvider'));
  assert.ok(tripsSrc.includes("setWorkspaceTab('reservations')"));
  assert.ok(tripsSrc.includes('<TripReservationsPanel'));
  assert.ok(profileSrc.includes('Download Travel ID'));
  assert.ok(profileSrc.includes('<TravelIdCardModal'));
  assert.ok(appSrc.includes('<SandboxReservationModal'));
  assert.ok(appSrc.includes('sandboxReservations={state.sandboxReservations}'));
  assert.ok(appSrc.includes('emergencyContacts={state.emergencyContacts}'));
});
