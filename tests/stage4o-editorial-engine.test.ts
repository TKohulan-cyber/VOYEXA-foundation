import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DESTINATIONS } from '../src/data/catalog';
import {
  BESPOKE_ENQUIRY_EXAMPLE_PROMPTS,
  BESPOKE_ENQUIRY_NON_FABRICATION_NOTICE,
  buildBespokeEnquiryContext,
  buildCollectionTripPrompt,
  EDITORIAL_COLLECTIONS,
} from '../src/data/editorialCollections';
import { TravelAchievement } from '../src/lib/achievements';
import { parseActionableItinerary } from '../src/lib/aiItineraryParser';
import { computeMemberJourneyMap } from '../src/lib/memberJourneyMap';
import { Trip } from '../src/types/voyexa';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Stage 4O-1: 5 offline Editorial Collections exist with local assets, curated stops, and non-fabricating AI trip prompts', () => {
  assert.equal(EDITORIAL_COLLECTIONS.length, 5);

  const expectedTitles = [
    "The World's Most Beautiful Villages",
    '5 Wellness Retreats Worth the Journey',
    "Europe's Best Rail Journeys",
    "Africa's Greatest Safaris",
    'The 10 Most Romantic Islands',
  ];

  const actualTitles = EDITORIAL_COLLECTIONS.map((c) => c.title);
  for (const title of expectedTitles) {
    assert.ok(actualTitles.includes(title), `Missing editorial collection: ${title}`);
  }

  for (const collection of EDITORIAL_COLLECTIONS) {
    assert.ok(
      collection.heroImage.startsWith('/src/assets/images/'),
      `Collection ${collection.id} must use local bundled offline image`
    );
    assert.ok(collection.subtitle.length > 20, `Collection ${collection.id} needs editorial subtitle`);
    assert.ok(collection.stops.length >= 4, `Collection ${collection.id} needs >= 4 curated stops`);

    for (const stop of collection.stops) {
      assert.ok(stop.image.startsWith('/src/assets/images/'), `Stop ${stop.id} must use local offline image`);
      assert.ok(stop.editorialCaption.length > 25, `Stop ${stop.id} needs editorial caption`);
      assert.ok(stop.signatureMoment.length > 15, `Stop ${stop.id} needs signature moment`);
    }

    const prompt = buildCollectionTripPrompt(collection);
    assert.ok(prompt.includes(collection.title));
    assert.ok(prompt.includes('Day 1:'));
    assert.ok(prompt.includes('AI Suggestion'));
    assert.ok(/do not fabricate/i.test(prompt));
  }

  // Zero network calls inside offline editorial data module
  const dataSource = readSrc('src/data/editorialCollections.ts');
  assert.equal(/\bfetch\s*\(/.test(dataSource), false, 'editorialCollections.ts must stay 100% offline');
});

test('Stage 4O-2: Member Journey Map computes accurate offline stats, continent breakdown, and Next Challenge progression', () => {
  // 1. Empty state (first-time user)
  const emptySummary = computeMemberJourneyMap({
    trips: [],
    destinations: DESTINATIONS,
    achievements: [],
  });
  assert.equal(emptySummary.totalTrips, 0);
  assert.equal(emptySummary.totalCountriesExplored, 0);
  assert.equal(emptySummary.totalContinents, 0);
  assert.equal(emptySummary.totalDaysTraveled, 0);
  assert.equal(emptySummary.continentBreakdown.length, 6);
  assert.ok(emptySummary.nextChallenge.headline.includes('next challenge'));

  // 2. Multi-continent traveller (Asia x2 countries, Europe x2 countries incl. bespoke Italy trip)
  const sampleTrips: Trip[] = [
    {
      id: 'trip-kyoto-1',
      name: 'Kyoto Autumn Escape',
      destinationId: 'kyoto',
      startingLocation: 'London',
      departureDate: '2026-04-01',
      returnDate: '2026-04-05', // 5 days inclusive
      travellers: 2,
      purpose: 'Leisure',
      interests: ['History & Culture', 'Food'],
      budgetTier: 'Luxury',
      currency: 'USD',
      budgetLimit: 4000,
      notes: '',
      createdAt: '2026-01-10T00:00:00.000Z',
    },
    {
      id: 'trip-bali-2',
      name: 'Ubud Wellness Retreat',
      destinationId: 'bali',
      startingLocation: 'London',
      departureDate: '2026-05-10',
      returnDate: '2026-05-15', // 6 days inclusive
      travellers: 2,
      purpose: 'Leisure',
      interests: ['Mountains & Nature'],
      budgetTier: 'Moderate',
      currency: 'USD',
      budgetLimit: 2500,
      notes: '',
      createdAt: '2026-02-10T00:00:00.000Z',
    },
    {
      id: 'trip-santorini-3',
      name: 'Santorini Caldera Week',
      destinationId: 'santorini',
      startingLocation: 'London',
      departureDate: '2026-06-01',
      returnDate: '2026-06-04', // 4 days inclusive
      travellers: 2,
      purpose: 'Leisure',
      interests: ['Beaches & Islands'],
      budgetTier: 'Luxury',
      currency: 'EUR',
      budgetLimit: 3200,
      notes: '',
      createdAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'trip-italy-bespoke-4',
      name: '10-Day Honeymoon in Italy',
      destinationId: 'custom-italy',
      startingLocation: 'London',
      departureDate: '2026-09-01',
      returnDate: '2026-09-10', // 10 days inclusive
      travellers: 2,
      purpose: 'Leisure',
      interests: ['Food', 'History & Culture'],
      budgetTier: 'Luxury',
      currency: 'USD',
      budgetLimit: 5000,
      notes: 'Rome, Florence, and Amalfi Coast',
      createdAt: '2026-04-01T00:00:00.000Z',
    },
  ];

  const sampleAchievements: TravelAchievement[] = [
    {
      id: 'globetrotter',
      title: 'Global Explorer',
      description: 'Logged multiple countries',
      hint: 'Visit 3+ destinations',
      icon: 'globe',
      earned: true,
      earnedAt: '2026-04-02T00:00:00.000Z',
      current: 4,
      target: 3,
      progressLabel: '4 / 3',
    },
  ];

  const populated = computeMemberJourneyMap({
    trips: sampleTrips,
    destinations: DESTINATIONS,
    achievements: sampleAchievements,
  });

  assert.equal(populated.totalTrips, 4);
  assert.equal(populated.totalCountriesExplored, 4); // Japan, Indonesia, Greece, Italy
  assert.equal(populated.totalContinents, 2); // Asia, Europe
  assert.equal(populated.totalDaysTraveled, 25); // 5 + 6 + 4 + 10

  const asia = populated.continentBreakdown.find((c) => c.continent === 'Asia');
  const europe = populated.continentBreakdown.find((c) => c.continent === 'Europe');
  const southAmerica = populated.continentBreakdown.find((c) => c.continent === 'South America');

  assert.equal(asia?.countriesCount, 2);
  assert.equal(europe?.countriesCount, 2);
  assert.equal(southAmerica?.countriesCount, 0);
  assert.ok((asia?.progressPercent ?? 0) > 0);
  assert.equal(populated.nextChallenge.suggestedContinent, 'South America');
  assert.ok(populated.nextChallenge.headline.includes('Global Explorer'));
  assert.ok(populated.nextChallenge.headline.includes('South America'));
});

test('Stage 4O-3: Bespoke Enquiry AI Concierge, server rule #10, and view wiring integrate seamlessly with Save as New Trip', () => {
  // Verify example prompt and itinerary parser compatibility for Italy honeymoon
  assert.ok(
    BESPOKE_ENQUIRY_EXAMPLE_PROMPTS.some((p) => /10-day honeymoon in Italy/i.test(p)),
    'Must include the 10-day Italy honeymoon example prompt'
  );
  assert.ok(/AI Suggestion/i.test(BESPOKE_ENQUIRY_NON_FABRICATION_NOTICE));

  const context = buildBespokeEnquiryContext({
    displayName: 'Alex',
    baseCurrency: 'USD',
    preferredLanguage: 'en',
    missionPersona: 'vacationer',
  });
  assert.ok(context.includes('BESPOKE ENQUIRY MODE'));
  assert.ok(context.includes('Day 1:'));

  const mockAiReply = [
    'AI Suggestion — 10-Day Italy Honeymoon Draft:',
    'Day 1: Rome Historic Arrival',
    '- Morning: Walk through Piazza Navona and the Pantheon',
    '- Evening: Sunset stroll across Trastevere cobblestone lanes',
    'Day 2: Florence Renaissance Art & Gardens',
    '- Morning: High-speed train to Florence and Boboli Gardens walk',
    '- Evening: Panoramic golden hour from Piazzale Michelangelo',
  ].join('\n');

  const parsed = parseActionableItinerary(
    mockAiReply,
    'I want a 10-day honeymoon in Italy with a $5,000 budget.',
    DESTINATIONS,
    []
  );
  assert.ok(parsed, 'parseActionableItinerary must parse Bespoke Enquiry multi-day reply');
  assert.ok((parsed?.stops.length ?? 0) >= 4);

  // Verify component & server & view wiring
  const bespokeSrc = readSrc('src/components/BespokeEnquiryCard.tsx');
  assert.ok(bespokeSrc.includes('/api/ai/chat'));
  assert.ok(bespokeSrc.includes('Tell Us Where to Begin'));
  assert.ok(bespokeSrc.includes('Tell us about your dream trip...'));
  assert.ok(bespokeSrc.includes('Save as New Trip'));
  assert.ok(bespokeSrc.includes('parseActionableItinerary'));

  const serverSrc = readSrc('server.ts');
  assert.ok(serverSrc.includes('10. BESPOKE ENQUIRY & EDITORIAL COLLECTION ITINERARIES'));

  const homeSrc = readSrc('src/components/HomeView.tsx');
  assert.ok(homeSrc.includes('BespokeEnquiryCard'));
  assert.ok(homeSrc.includes('trips.length === 0'));

  const exploreSrc = readSrc('src/components/ExploreView.tsx');
  assert.ok(exploreSrc.includes('EditorialCollectionsSection'));
  assert.ok(exploreSrc.includes('onGenerateCollectionTrip'));

  const profileSrc = readSrc('src/components/ProfileBusinessView.tsx');
  assert.ok(profileSrc.includes('MemberJourneyMapCard'));

  const appSrc = readSrc('src/App.tsx');
  assert.ok(appSrc.includes('onAddAiTripToMyTrips={handleAddAiTripToMyTrips}'));
  assert.ok(appSrc.includes('onGenerateCollectionTrip='));
});

test('Stage 4O-4: Royal UI/UX and security hygiene across all Stage 4O components', () => {
  const files = [
    'src/components/EditorialCollectionsSection.tsx',
    'src/components/MemberJourneyMapCard.tsx',
    'src/components/BespokeEnquiryCard.tsx',
  ];

  for (const file of files) {
    const src = readSrc(file);
    assert.equal(src.includes('animate-spin'), false, `${file} must not use animate-spin`);
    assert.equal(src.includes('border-l-4'), false, `${file} must not use border-l-4`);
    assert.equal(src.includes('window.open'), false, `${file} must not call window.open`);
    assert.equal(src.includes('dangerouslySetInnerHTML'), false, `${file} must not inject raw HTML`);
    assert.ok(src.includes('tabular-nums'), `${file} must use tabular-nums for numeric stats`);
  }

  // Interactive button touch targets & dark mode parity
  const collectionsSrc = readSrc('src/components/EditorialCollectionsSection.tsx');
  assert.ok(collectionsSrc.includes('min-h-[44px]'));
  assert.ok(collectionsSrc.includes('active:scale-95'));
  assert.ok(collectionsSrc.includes('dark:'));
  assert.ok(collectionsSrc.includes('Generate This Trip'));

  const journeySrc = readSrc('src/components/MemberJourneyMapCard.tsx');
  assert.ok(journeySrc.includes('Your Journey Map'));
  assert.ok(journeySrc.includes('Where You&apos;ve Traveled'));
  assert.ok(journeySrc.includes('Next Challenge'));
  assert.ok(journeySrc.includes('dark:'));

  const bespokeSrc = readSrc('src/components/BespokeEnquiryCard.tsx');
  assert.ok(bespokeSrc.includes('min-h-[44px]') || bespokeSrc.includes('min-h-[48px]'));
  assert.ok(bespokeSrc.includes('active:scale-95'));
});
