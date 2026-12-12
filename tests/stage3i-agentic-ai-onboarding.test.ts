import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_PLACES } from '../src/data/catalog';
import {
  buildTripAndItemsFromAi,
  parseActionableItinerary,
} from '../src/lib/aiItineraryParser';
import { buildSignedOutCleanState, createDefaultState } from '../src/lib/storage';

const ROOT = process.cwd();

describe('Stage 3I — Agentic AI (Actionable Itineraries) & Onboarding Flow', () => {
  it('parses a multi-day Kyoto AI Companion itinerary into structured days, stops, and catalog coordinates', () => {
    const prompt = 'Suggest a 3-day budget cultural walk in Kyoto';
    const aiReply = `Here is a 3-day budget cultural walk in Kyoto (AI Suggestion):

### Day 1: Southern Shrines & Market Walk
- Morning: **Fushimi Inari Taisha** — Climb the vermilion torii trail early before crowds arrive.
- Lunch: **Nishiki Market** — Sample seasonal pickles, roasted chestnuts, and affordable street food.
- Afternoon: **Gion Hanamikoji** — Stroll preserved wooden machiya lanes.

### Day 2: Arashiyama & Northern Temples
- 08:00: **Arashiyama Bamboo Grove** — Quiet morning walk through the cedar and bamboo paths.
- 11:30: **Kinkaku-ji (Golden Pavilion)** — Iconic golden zen pavilion reflected in the mirror pond.

### Day 3: Canal Gardens & Tea Culture
- Morning: **Philosopher's Path** — Walk the tranquil canal footpath past local artisan studios.
- Evening: **Pontocho Alley Dinner** — Casual budget ramen along the Kamogawa River.

Note: Verify opening hours and train passes locally.`;

    const parsed = parseActionableItinerary(
      aiReply,
      prompt,
      DESTINATIONS,
      SEED_PLACES,
      'Active VOYEXA screen: explore'
    );

    assert.equal(parsed.isActionable, true);
    assert.equal(parsed.destinationId, 'kyoto');
    assert.equal(parsed.destinationLabel, 'Kyoto');
    assert.equal(parsed.daysCount, 3);
    assert.equal(parsed.budgetTier, 'Budget');
    assert.equal(parsed.stops.length, 7);
    assert.equal(parsed.stops[0].dayNumber, 1);
    assert.equal(parsed.stops[0].placeId, 'fushimi-inari');
    assert.equal(parsed.stops[1].itemType, 'Meal');
    assert.equal(parsed.stops[3].dayNumber, 2);
    assert.equal(parsed.stops[3].startTime, '08:00');
    assert.equal(parsed.stops[5].dayNumber, 3);
    assert.ok(parsed.tripName.includes('Kyoto'));
    assert.ok(parsed.tripName.includes('(AI)'));
  });

  it('parses a curated list of hidden gems in Ella into an actionable trip plan', () => {
    const prompt = 'What hidden local gems should I visit around Ella, Sri Lanka?';
    const aiReply = `Here are hidden local gems around Ella, Sri Lanka:
1. **Nine Arches Bridge** — Walk down from the ridge at sunrise for misty highland views.
2. **Little Adam's Peak Trail** — Easy ridge hike overlooking emerald tea estates.
3. **Diyaluma Upper Pools** — Natural infinity rock pools above the waterfall.`;

    const parsed = parseActionableItinerary(aiReply, prompt, DESTINATIONS, SEED_PLACES);
    assert.equal(parsed.isActionable, true);
    assert.equal(parsed.destinationId, 'ella');
    assert.equal(parsed.stops.length, 3);
    assert.equal(parsed.stops[0].placeId, 'nine-arches-bridge');
  });

  it('parses prose-paragraph multi-day itineraries without bullet lists', () => {
    const proseReply = `Here is a relaxing 2-day itinerary in Santorini:

### Day 1: Caldera Cliff Walk
Start your morning along the cliffside footpath between Fira and Oia with panoramic sea views.

### Day 2: Pyrgos Village & Vineyards
Spend the afternoon exploring the whitewashed hilltop lanes of Pyrgos and tasting local Assyrtiko wines.`;

    const parsed = parseActionableItinerary(
      proseReply,
      'Plan 2 days in Santorini',
      DESTINATIONS,
      SEED_PLACES
    );
    assert.equal(parsed.isActionable, true);
    assert.equal(parsed.destinationId, 'santorini');
    assert.equal(parsed.daysCount, 2);
    assert.equal(parsed.stops.length, 2);
    assert.equal(parsed.stops[0].title, 'Caldera Cliff Walk');
    assert.ok(parsed.stops[0].notes.includes('Fira'));
    assert.equal(parsed.stops[1].dayNumber, 2);
  });

  it('does NOT mark non-itinerary general packing or currency answers as actionable trips', () => {
    const packingReply = `Here are high-altitude packing reminders:
- Layered merino wool base layer for chilly nights.
- Reusable insulated water bottle to stay hydrated.
- High-SPF sunscreen and lip balm for strong mountain UV.`;

    const parsedPacking = parseActionableItinerary(
      packingReply,
      'How should I pack for high altitude?',
      DESTINATIONS,
      SEED_PLACES
    );
    assert.equal(parsedPacking.isActionable, false);

    const shortWelcome =
      'Welcome to VOYEXA AI. Ask me in any language for itinerary ideas or budgeting guidance.';
    const parsedWelcome = parseActionableItinerary(shortWelcome, undefined, DESTINATIONS, SEED_PLACES);
    assert.equal(parsedWelcome.isActionable, false);
  });

  it('builds a valid Trip and AI-Suggestion-tagged ItineraryItems ready for My Trips and Firestore sync', () => {
    const parsed = parseActionableItinerary(
      `Day 1:
- Morning: Fushimi Inari Taisha — Early hike through the torii gates.
- Lunch: Nishiki Market — Local tasting lunch.
Day 2:
- Morning: Arashiyama Bamboo Grove — Early forest walk.`,
      'Plan a 2-day Kyoto trip',
      DESTINATIONS,
      SEED_PLACES
    );

    const defaults = createDefaultState();
    const { trip, items } = buildTripAndItemsFromAi(parsed, defaults.profile, DESTINATIONS);

    assert.ok(trip.id.startsWith('trip-ai-'));
    assert.equal(trip.destinationId, 'kyoto');
    assert.match(trip.departureDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(trip.returnDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(trip.notes.includes('AI Suggestion'));
    assert.equal(items.length, 3);

    for (const item of items) {
      assert.equal(item.tripId, trip.id);
      assert.equal(item.source, 'AI Suggestion', 'Every AI-generated stop must keep source: AI Suggestion');
      assert.ok(typeof item.latitude === 'number' && Number.isFinite(item.latitude));
      assert.ok(typeof item.longitude === 'number' && Number.isFinite(item.longitude));
      assert.ok(item.title.length > 0 && item.title.length <= 130);
    }
  });

  it('wires "Add to My Trips" CTA in AiConciergeDrawer and real trip creation in App.tsx', () => {
    const drawerSrc = fs.readFileSync(path.join(ROOT, 'src/components/AiConciergeDrawer.tsx'), 'utf8');
    assert.ok(drawerSrc.includes('parseActionableItinerary'));
    assert.ok(drawerSrc.includes('Add to My Trips'));
    assert.ok(drawerSrc.includes('Added to My Trips'));
    assert.ok(drawerSrc.includes('AI Suggestion'));
    assert.ok(drawerSrc.includes('onAddAiTripToMyTrips'));
    assert.ok(drawerSrc.includes('min-h-[44px]'));
    assert.ok(drawerSrc.includes('active:scale-95'));

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(appSrc.includes('handleAddAiTripToMyTrips'));
    assert.ok(appSrc.includes('buildTripAndItemsFromAi'));
    assert.ok(appSrc.includes('saveTripToCloud'));
    assert.ok(appSrc.includes('saveItineraryItemToCloud'));
    assert.ok(appSrc.includes("setActiveSection('trips')"));
    assert.ok(appSrc.includes('<OnboardingModal'));
  });

  it('implements the Royal Premium OnboardingModal with Traveler Speak slides, Mission Selection, and first-visit persistence across sign-out', () => {
    const onboardingSrc = fs.readFileSync(path.join(ROOT, 'src/components/OnboardingModal.tsx'), 'utf8');
    assert.ok(onboardingSrc.includes('One World. One Platform. Endless Possibilities.'));
    assert.ok(onboardingSrc.includes('Your mission is unique. Our AI adapts to you.'));
    assert.ok(onboardingSrc.includes('A community safe for you and your family.'));
    assert.ok(onboardingSrc.includes('$0.00 core care. Always.'));
    assert.ok(onboardingSrc.includes('What brings you to VOYEXA today?'));
    assert.ok(onboardingSrc.includes('Skip'));
    assert.ok(onboardingSrc.includes('Next'));
    assert.ok(onboardingSrc.includes('Get Started'));
    assert.ok(onboardingSrc.includes('backdrop-blur-md'));
    assert.ok(onboardingSrc.includes('voyexa-royal-hero-card'));
    assert.ok(onboardingSrc.includes('font-display'));
    assert.ok(onboardingSrc.includes('min-h-[44px]'));
    assert.ok(onboardingSrc.includes('active:scale-95'));
    assert.ok(!onboardingSrc.includes('animate-spin'));

    // Verify first-visit persistence flag survives sign-out cleanup
    const cleanAfterSignOut = buildSignedOutCleanState({
      hasCompletedOnboarding: true,
    });
    assert.equal(cleanAfterSignOut.hasCompletedOnboarding, true);
  });
});
