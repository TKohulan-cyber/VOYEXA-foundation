import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildTravelStoryModel,
  STORY_CANVAS_HEIGHT,
  STORY_CANVAS_WIDTH,
} from '../src/lib/travelStory';
import {
  findNearbySavedPlaces,
  formatNearMeToastMessage,
  haversineDistanceMeters,
  NEAR_ME_PRIVACY_NOTICE,
  NEAR_ME_RADIUS_METERS,
  NEAR_ME_THROTTLE_MS,
  selectNextNearMeAlert,
  shouldRunThrottledCheck,
} from '../src/lib/nearMeAlerts';
import { Destination, JournalEntry, Place, Trip } from '../src/types/voyexa';

const KYOTO_DEST: Destination = {
  id: 'dest-kyoto',
  name: 'Kyoto',
  country: 'Japan',
  region: 'Asia',
  summary: 'Historic temples, cedar forests, and lantern-lit alleys.',
  visualPalette: ['#0B1F3B', '#143A6B', '#00D4FF'],
  categories: ['History & Culture', 'Food'],
  bestSeason: 'Spring & Autumn',
  latitude: 35.0116,
  longitude: 135.7681,
  trending: true,
  defaultCurrency: 'JPY',
  savedCount: 140,
};

const SAMPLE_TRIP: Trip = {
  id: 'trip-kyoto-story',
  name: 'Kyoto Lantern Walk',
  startingLocation: 'Colombo',
  destinationId: 'dest-kyoto',
  departureDate: '2026-10-12',
  returnDate: '2026-10-19',
  travellers: 2,
  purpose: 'Leisure',
  budgetTier: 'Moderate',
  budgetLimit: 2500,
  currency: 'USD',
  interests: ['History & Culture', 'Food'],
  notes: 'Autumn shrines and tea houses.',
  createdAt: '2026-09-01T10:00:00.000Z',
};

const SANITIZED_PHOTO_DATA_URL =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==';

const SAMPLE_ENTRIES: JournalEntry[] = [
  {
    id: 'j-1',
    tripId: 'trip-kyoto-story',
    title: 'Dawn at Fushimi Inari',
    body: 'Quiet cedar slopes at sunrise.',
    entryDate: '2026-10-13',
    locationNote: 'Fushimi Inari',
    mood: 'Inspired',
    // Includes both an EXIF-stripped local data URL and an external URL that MUST be ignored
    photos: ['https://example.com/unstripped-exif.jpg', SANITIZED_PHOTO_DATA_URL],
    photoCount: 2,
    createdAt: '2026-10-13T07:00:00.000Z',
    updatedAt: '2026-10-13T07:00:00.000Z',
  },
];

const SAVED_PLACES: Place[] = [
  {
    id: 'place-fushimi',
    destinationId: 'dest-kyoto',
    name: 'Fushimi Inari Shrine',
    category: 'Attraction',
    description: 'Iconic mountain shrine with vermilion torii gates.',
    address: 'Fushimi Ward, Kyoto',
    latitude: 34.9671,
    longitude: 135.7727,
    website: 'https://inari.jp/en/',
    openingHours: 'Open 24 hours',
    infoSource: 'Verified',
    listingStatus: 'Published',
  },
  {
    id: 'place-nishiki',
    destinationId: 'dest-kyoto',
    name: 'Nishiki Market',
    category: 'Restaurant',
    description: 'Historic covered culinary street.',
    address: 'Nakagyo Ward, Kyoto',
    latitude: 35.005,
    longitude: 135.7649,
    website: 'https://www.kyoto-nishiki.or.jp/',
    openingHours: '09:30 - 18:00',
    infoSource: 'Verified',
    listingStatus: 'Published',
  },
];

test('Stage 3T: Travel Story uses 1080x1920 vertical dimensions and strictly EXIF-stripped photos only', () => {
  assert.equal(STORY_CANVAS_WIDTH, 1080);
  assert.equal(STORY_CANVAS_HEIGHT, 1920);

  const model = buildTravelStoryModel(
    SAMPLE_TRIP,
    KYOTO_DEST,
    'Kyoto',
    SAMPLE_ENTRIES,
    0
  );

  assert.equal(model.brand, 'VOYEXA');
  assert.equal(model.tagline, 'One World. One Platform.');
  assert.equal(model.exifStrippedVerified, true);
  assert.equal(model.availablePhotos.length, 1);
  assert.equal(model.heroPhoto, SANITIZED_PHOTO_DATA_URL);
  assert.equal(model.hasPhoto, true);
  assert.equal(model.destinationName, 'Kyoto');
  assert.equal(model.country, 'Japan');
  assert.ok(model.filename.endsWith('.png'));

  // Graceful 0-photo fallback uses Royal gradient backdrop with destination name
  const noPhotoModel = buildTravelStoryModel(
    SAMPLE_TRIP,
    KYOTO_DEST,
    'Kyoto',
    [],
    0
  );
  assert.equal(noPhotoModel.hasPhoto, false);
  assert.equal(noPhotoModel.heroPhoto, null);
  assert.equal(noPhotoModel.availablePhotos.length, 0);
  assert.equal(noPhotoModel.destinationName, 'Kyoto');
});

test('Stage 3T: Haversine Near Me geofence detects saved places within 500m without leaking coordinates', () => {
  assert.equal(NEAR_ME_RADIUS_METERS, 500);
  assert.equal(
    NEAR_ME_PRIVACY_NOTICE,
    'Your location stays on your device and is never uploaded.'
  );

  // Position ~278m north of Fushimi Inari Shrine (34.9696, 135.7727)
  const userLat = 34.9696;
  const userLon = 135.7727;
  const distToFushimi = haversineDistanceMeters(
    userLat,
    userLon,
    SAVED_PLACES[0].latitude,
    SAVED_PLACES[0].longitude
  );
  assert.ok(distToFushimi > 200 && distToFushimi < 350);

  const matches = findNearbySavedPlaces(userLat, userLon, SAVED_PLACES, 500);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].place.id, 'place-fushimi');
  assert.equal(
    matches[0].message,
    formatNearMeToastMessage('Fushimi Inari Shrine', distToFushimi)
  );
  assert.ok(
    matches[0].message.includes(
      'away from Fushimi Inari Shrine, which is on your saved places!'
    )
  );
  // Strictly ensure raw device coordinates never appear in the user-facing alert message
  assert.ok(!matches[0].message.includes('34.9696'));
  assert.ok(!matches[0].message.includes('135.7727'));

  // Position far away (> 5km) returns zero matches
  const farMatches = findNearbySavedPlaces(35.1, 135.9, SAVED_PLACES, 500);
  assert.equal(farMatches.length, 0);
});

test('Stage 3T: 60-second battery throttle and per-place cooldown prevent alert fatigue', () => {
  assert.equal(NEAR_ME_THROTTLE_MS, 60_000);

  // First check always runs
  assert.equal(shouldRunThrottledCheck(null, 1_000_000), true);
  // 30s later -> throttled (skipped)
  assert.equal(shouldRunThrottledCheck(1_000_000, 1_030_000), false);
  // 60s later -> permitted
  assert.equal(shouldRunThrottledCheck(1_000_000, 1_060_000), true);

  const matches = findNearbySavedPlaces(34.9696, 135.7727, SAVED_PLACES, 500);
  const firstAlert = selectNextNearMeAlert(matches, {}, 1_000_000);
  assert.ok(firstAlert);
  assert.equal(firstAlert.place.id, 'place-fushimi');

  // Within cooldown -> suppressed
  const suppressed = selectNextNearMeAlert(
    matches,
    { 'place-fushimi': 1_000_000 },
    1_060_000
  );
  assert.equal(suppressed, null);

  // After 10-minute cooldown -> allowed again
  const allowedAgain = selectNextNearMeAlert(
    matches,
    { 'place-fushimi': 1_000_000 },
    1_700_000
  );
  assert.ok(allowedAgain);
});

test('Stage 3T: Royal UI/UX, privacy notice, watchPosition cleanup, and component wiring verification', () => {
  const root = process.cwd();
  const storyModalSrc = fs.readFileSync(
    path.join(root, 'src/components/TravelStoryModal.tsx'),
    'utf8'
  );
  const storyLibSrc = fs.readFileSync(
    path.join(root, 'src/lib/travelStory.ts'),
    'utf8'
  );
  const journalSrc = fs.readFileSync(
    path.join(root, 'src/components/TripJournalPanel.tsx'),
    'utf8'
  );
  const profileSrc = fs.readFileSync(
    path.join(root, 'src/components/ProfileBusinessView.tsx'),
    'utf8'
  );
  const hookSrc = fs.readFileSync(
    path.join(root, 'src/hooks/useNearMeAlerts.ts'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

  // Travel Story Generator: Plus Jakarta Sans, 1080x1920, Download Story, requestAnimationFrame, zero animate-spin
  assert.ok(storyLibSrc.includes('Plus Jakarta Sans'));
  assert.ok(storyLibSrc.includes('One World. One Platform.'));
  assert.ok(storyModalSrc.includes('requestAnimationFrame'));
  assert.ok(storyModalSrc.includes('Download Story'));
  assert.ok(storyModalSrc.includes('min-h-[44px]'));
  assert.ok(!storyModalSrc.includes('animate-spin'));

  // TripJournalPanel: Create Story button next to Generate Trip Memoir + mounts TravelStoryModal
  assert.ok(journalSrc.includes('Create Story'));
  assert.ok(journalSrc.includes('TravelStoryModal'));

  // ProfileBusinessView: Enable Location Alerts toggle + verbatim privacy notice + denied/unsupported handling
  assert.ok(profileSrc.includes('Enable Location Alerts'));
  assert.ok(profileSrc.includes('NEAR_ME_PRIVACY_NOTICE'));
  assert.ok(profileSrc.includes("nearMePermission === 'denied'"));
  assert.ok(profileSrc.includes("nearMePermission === 'unsupported'"));
  assert.ok(!profileSrc.includes('animate-spin'));

  // useNearMeAlerts hook: watchPosition + clearWatch + denied error.code === 1 + 60s throttle
  assert.ok(hookSrc.includes('navigator.geolocation.watchPosition'));
  assert.ok(hookSrc.includes('navigator.geolocation.clearWatch'));
  assert.ok(hookSrc.includes('error.code === 1'));
  assert.ok(hookSrc.includes('shouldRunThrottledCheck'));

  // App.tsx mounts useNearMeAlerts globally against savedPlacesList
  assert.ok(appSrc.includes('useNearMeAlerts'));
  assert.ok(appSrc.includes('savedPlacesList'));
});
