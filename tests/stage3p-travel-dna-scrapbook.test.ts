import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  computeTravelDnaProfile,
  TRAVEL_DNA_CANVAS_SIZE,
} from '../src/lib/travelDna';
import {
  buildTripScrapbookModel,
  SCRAPBOOK_CANVAS_HEIGHT,
  SCRAPBOOK_CANVAS_WIDTH,
} from '../src/lib/tripScrapbook';
import {
  loadVibeQuizAnswers,
  saveVibeQuizAnswers,
  VIBE_QUIZ_STORAGE_KEY,
} from '../src/lib/vibeQuiz';
import { JournalEntry, Trip, UserProfile } from '../src/types/voyexa';

const BASE_PROFILE: UserProfile = {
  id: 'traveller-3p',
  signedIn: true,
  displayName: 'Maya Lin',
  username: '@mayalin',
  dob: '1994-05-12',
  bio: 'Curious slow traveller.',
  homeCountry: 'Singapore',
  baseCurrency: 'USD',
  preferredLanguage: 'en',
  activeMode: 'audience_traveller',
  profileVisibility: 'Public',
  interests: ['History & Culture', 'Food'],
};

function makeTrip(id: string, destinationId: string, name: string): Trip {
  return {
    id,
    name,
    startingLocation: 'Singapore',
    destinationId,
    departureDate: '2026-10-10',
    returnDate: '2026-10-15',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 2500,
    currency: 'USD',
    interests: ['History & Culture'],
    notes: '',
    createdAt: '2026-09-01T00:00:00.000Z',
  };
}

function makeJournalEntry(
  id: string,
  tripId: string,
  title: string,
  entryDate: string,
  photos: string[]
): JournalEntry {
  return {
    id,
    tripId,
    title,
    body: 'Unforgettable local morning walk.',
    entryDate,
    mood: 'Inspired',
    photos,
    photoCount: photos.length,
    createdAt: `${entryDate}T08:30:00.000Z`,
    updatedAt: `${entryDate}T08:30:00.000Z`,
  };
}

const SAMPLE_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';

describe('Stage 3P: Travel DNA Profile Card & Trip Scrapbook Collage Generator', () => {
  it('assigns Royal Travel DNA personas from Vibe Quiz answers and renders 1080x1080 specs', () => {
    assert.equal(TRAVEL_DNA_CANVAS_SIZE, 1080);

    const alpine = computeTravelDnaProfile({
      profile: BASE_PROFILE,
      trips: [],
      destinations: DESTINATIONS,
      vibeAnswers: { landscape: 'mountains', style: 'adventure', budget: 'moderate' },
    });
    assert.equal(alpine.title, 'The Alpine Wanderer');
    assert.equal(alpine.archetypeCode, 'DNA · ALTITUDE');
    assert.equal(alpine.topRegions.length, 0);
    assert.equal(alpine.filename, 'voyexa-travel-dna-maya-lin.png');

    const ocean = computeTravelDnaProfile({
      profile: BASE_PROFILE,
      trips: [],
      destinations: DESTINATIONS,
      vibeAnswers: { landscape: 'beaches', style: 'relaxed', budget: 'luxury' },
    });
    assert.equal(ocean.title, 'The Ocean Nomad');

    const cultural = computeTravelDnaProfile({
      profile: BASE_PROFILE,
      trips: [],
      destinations: DESTINATIONS,
      vibeAnswers: { landscape: 'cities', style: 'culture', budget: 'moderate' },
    });
    assert.equal(cultural.title, 'The Cultural Explorer');

    const royal = computeTravelDnaProfile({
      profile: BASE_PROFILE,
      trips: [],
      destinations: DESTINATIONS,
      vibeAnswers: { landscape: 'cities', style: 'relaxed', budget: 'luxury' },
    });
    assert.equal(royal.title, 'The Royal Connoisseur');
  });

  it('computes Top 3 Visited Regions accurately and falls back cleanly without Vibe Quiz answers', () => {
    const trips: Trip[] = [
      makeTrip('t1', 'kyoto', 'Kyoto Autumn'),
      makeTrip('t2', 'paris', 'Paris Museums'),
      makeTrip('t3', 'lisbon', 'Lisbon Tramways'),
      makeTrip('t4', 'santorini', 'Santorini Sunset'),
      makeTrip('t5', 'ella', 'Ella Highlands'),
      makeTrip('t6', 'cusco', 'Andes Heritage'),
    ];

    const model = computeTravelDnaProfile({
      profile: BASE_PROFILE,
      trips,
      destinations: DESTINATIONS,
      vibeAnswers: null,
    });

    assert.equal(model.totalTrips, 6);
    assert.equal(model.uniqueCountriesCount, 6);
    assert.equal(model.topRegions.length, 3);
    // Europe has 3 trips (Paris + Lisbon + Santorini), Asia has 2 (Kyoto + Ella), Americas has 1 (Cusco)
    assert.equal(model.topRegions[0].region, 'Europe');
    assert.equal(model.topRegions[0].tripCount, 3);
    assert.equal(model.topRegions[1].region, 'Asia');
    assert.equal(model.topRegions[1].tripCount, 2);
    assert.equal(model.topRegions[2].region, 'Americas');
    assert.equal(model.topRegions[2].tripCount, 1);
    assert.ok(model.title.startsWith('The '));
  });

  it('persists and validates Vibe Quiz answers safely in localStorage', () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as unknown as { window?: unknown }).window;
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    };

    try {
      saveVibeQuizAnswers({ landscape: 'mountains', style: 'adventure', budget: 'budget' });
      const loaded = loadVibeQuizAnswers();
      assert.deepEqual(loaded, { landscape: 'mountains', style: 'adventure', budget: 'budget' });

      // Corrupted payload must return null safely
      store.set(VIBE_QUIZ_STORAGE_KEY, JSON.stringify({ landscape: 'mars', style: 'culture', budget: 'budget' }));
      assert.equal(loadVibeQuizAnswers(), null);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as unknown as { window?: unknown }).window;
      } else {
        (globalThis as unknown as { window?: unknown }).window = prevWindow;
      }
    }
  });

  it('builds adaptive Trip Scrapbook models across 0-4 EXIF-stripped photos and rejects external URLs', () => {
    assert.equal(SCRAPBOOK_CANVAS_WIDTH, 1200);
    assert.equal(SCRAPBOOK_CANVAS_HEIGHT, 1500);

    const kyotoDest = DESTINATIONS.find((d) => d.id === 'kyoto') ?? null;
    const trip = makeTrip('trip-kyoto', 'kyoto', 'Kyoto Autumn Escape');

    // 0 photos -> editorial-placeholder
    const emptyModel = buildTripScrapbookModel(trip, kyotoDest, 'Kyoto', []);
    assert.equal(emptyModel.layout, 'editorial-placeholder');
    assert.equal(emptyModel.photoCount, 0);
    assert.equal(emptyModel.watermark, 'VOYEXA · One World. One Platform.');
    assert.equal(emptyModel.exifStrippedVerified, true);

    // 1 sanitized photo + 1 disallowed external URL + 1 photo from a different trip
    const singleEntries: JournalEntry[] = [
      makeJournalEntry('j1', 'trip-kyoto', 'Fushimi Dawn', '2026-10-11', [
        'https://example.com/unstripped.jpg',
        SAMPLE_DATA_URL,
      ]),
      makeJournalEntry('j-other', 'trip-paris', 'Louvre', '2026-10-11', [SAMPLE_DATA_URL]),
    ];
    const onePhotoModel = buildTripScrapbookModel(trip, kyotoDest, 'Kyoto', singleEntries);
    assert.equal(onePhotoModel.layout, 'hero-single');
    assert.equal(onePhotoModel.photoCount, 1);

    // 2 photos -> duo-split
    const twoPhotoModel = buildTripScrapbookModel(trip, kyotoDest, 'Kyoto', [
      makeJournalEntry('j1', 'trip-kyoto', 'Day 1', '2026-10-11', [SAMPLE_DATA_URL, SAMPLE_DATA_URL]),
    ]);
    assert.equal(twoPhotoModel.layout, 'duo-split');
    assert.equal(twoPhotoModel.photoCount, 2);

    // 3 photos -> triptych-asymmetric
    const threePhotoModel = buildTripScrapbookModel(trip, kyotoDest, 'Kyoto', [
      makeJournalEntry('j1', 'trip-kyoto', 'Day 1', '2026-10-11', [SAMPLE_DATA_URL, SAMPLE_DATA_URL]),
      makeJournalEntry('j2', 'trip-kyoto', 'Day 2', '2026-10-12', [SAMPLE_DATA_URL]),
    ]);
    assert.equal(threePhotoModel.layout, 'triptych-asymmetric');
    assert.equal(threePhotoModel.photoCount, 3);

    // 5 photos across entries -> quad-scrapbook strictly capped at 4
    const quadModel = buildTripScrapbookModel(trip, kyotoDest, 'Kyoto', [
      makeJournalEntry('j1', 'trip-kyoto', 'Day 1', '2026-10-11', [
        SAMPLE_DATA_URL,
        SAMPLE_DATA_URL,
        SAMPLE_DATA_URL,
      ]),
      makeJournalEntry('j2', 'trip-kyoto', 'Day 2', '2026-10-12', [
        SAMPLE_DATA_URL,
        SAMPLE_DATA_URL,
      ]),
    ]);
    assert.equal(quadModel.layout, 'quad-scrapbook');
    assert.equal(quadModel.photoCount, 4);
    assert.equal(quadModel.filename, 'voyexa-scrapbook-kyoto-autumn-escape.png');
  });

  it('enforces Royal UI/UX standards and complete component wiring across Profile and Travel Journal', () => {
    const root = process.cwd();
    const travelDnaCardSrc = fs.readFileSync(path.join(root, 'src/components/TravelDnaCard.tsx'), 'utf8');
    const scrapbookModalSrc = fs.readFileSync(path.join(root, 'src/components/TripScrapbookModal.tsx'), 'utf8');
    const profileViewSrc = fs.readFileSync(path.join(root, 'src/components/ProfileBusinessView.tsx'), 'utf8');
    const journalPanelSrc = fs.readFileSync(path.join(root, 'src/components/TripJournalPanel.tsx'), 'utf8');
    const vibeModalSrc = fs.readFileSync(path.join(root, 'src/components/VibeQuizModal.tsx'), 'utf8');

    // Zero animate-spin spinners; use voyexa-shimmer skeletons and >=44px touch targets
    assert.equal(travelDnaCardSrc.includes('animate-spin'), false);
    assert.equal(scrapbookModalSrc.includes('animate-spin'), false);
    assert.equal(travelDnaCardSrc.includes('voyexa-shimmer'), true);
    assert.equal(scrapbookModalSrc.includes('voyexa-shimmer'), true);
    assert.equal(travelDnaCardSrc.includes('min-h-[44px]'), true);
    assert.equal(scrapbookModalSrc.includes('min-h-[44px]'), true);

    // Key user-facing CTAs & sections
    assert.equal(travelDnaCardSrc.includes('Your Travel DNA'), true);
    assert.equal(travelDnaCardSrc.includes('Download Travel DNA'), true);
    assert.equal(scrapbookModalSrc.includes('Download Scrapbook'), true);
    assert.equal(journalPanelSrc.includes('Generate Scrapbook'), true);

    // Complete integration wiring
    assert.equal(profileViewSrc.includes('<TravelDnaCard'), true);
    assert.equal(journalPanelSrc.includes('<TripScrapbookModal'), true);
    assert.equal(vibeModalSrc.includes('saveVibeQuizAnswers'), true);
  });
});
