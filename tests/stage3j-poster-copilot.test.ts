import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import { createDefaultState } from '../src/lib/storage';
import { buildTripPosterModel } from '../src/lib/tripPoster';
import {
  buildActiveTripContext,
  buildContextualQuickPrompts,
  buildTripContextPromptString,
  buildTripCoPilotWelcome,
  GLOBAL_AI_WELCOME_MESSAGE,
} from '../src/lib/aiTripContext';

const ROOT = process.cwd();

describe('Stage 3J — Premium Trip Poster Export & Contextual AI Co-Pilot', () => {
  it('builds a structured offline travel poster model with VOYEXA branding, dates, Day 1 stops, and tagline', () => {
    const defaults = createDefaultState();
    const kyotoTrip = defaults.trips[0];
    const kyotoDest = DESTINATIONS.find((d) => d.id === kyotoTrip.destinationId) ?? null;

    const model = buildTripPosterModel(kyotoTrip, kyotoDest, defaults.itineraryItems);

    assert.equal(model.brand, 'VOYEXA');
    assert.equal(model.tagline, 'One World. One Platform.');
    assert.equal(model.destinationName, 'Kyoto');
    assert.equal(model.country, 'Japan');
    assert.ok(model.dateRange.includes('Dec 8, 2026'));
    assert.ok(model.dateRange.includes('Dec 11, 2026'));
    assert.equal(model.durationLabel, '4 Days');
    assert.equal(model.dayHeading, 'DAY 01 ITINERARY');
    assert.equal(model.day1Stops.length, 3);
    assert.equal(model.day1Stops[0].title, 'Fushimi Inari Taisha');
    assert.equal(model.day1Stops[0].startTime, '07:30');
    assert.match(model.filename, /^voyexa-[a-z0-9-]+-poster\.png$/);
  });

  it('handles empty Day 1 itineraries gracefully in poster generation', () => {
    const defaults = createDefaultState();
    const trip = defaults.trips[0];
    const dest = DESTINATIONS.find((d) => d.id === trip.destinationId) ?? null;

    const emptyModel = buildTripPosterModel(trip, dest, []);
    assert.equal(emptyModel.day1Stops.length, 0);
    assert.equal(emptyModel.totalStopsCount, 0);
    assert.equal(emptyModel.tagline, 'One World. One Platform.');
  });

  it('renders 1080x1350 offline Canvas PNG posters and wires Share Trip next to Export .ics Calendar', () => {
    const posterLibSrc = fs.readFileSync(path.join(ROOT, 'src/lib/tripPoster.ts'), 'utf8');
    assert.ok(posterLibSrc.includes("document.createElement('canvas')"));
    assert.ok(posterLibSrc.includes("canvas.toDataURL('image/png')"));
    assert.ok(posterLibSrc.includes('#0B1F3B'));
    assert.ok(posterLibSrc.includes('#00D4FF'));
    assert.ok(posterLibSrc.includes('One World. One Platform.'));
    assert.ok(!posterLibSrc.includes('fetch('), 'Poster rendering must run 100% offline with zero fetch calls');

    const modalSrc = fs.readFileSync(path.join(ROOT, 'src/components/TripPosterModal.tsx'), 'utf8');
    assert.ok(modalSrc.includes('backdrop-blur-md'));
    assert.ok(modalSrc.includes('voyexa-shimmer'));
    assert.ok(!modalSrc.includes('animate-spin'));
    assert.ok(modalSrc.includes('Download Image'));
    assert.ok(modalSrc.includes('min-h-[44px]'));
    assert.ok(modalSrc.includes('active:scale-95'));

    const tripsSrc = fs.readFileSync(path.join(ROOT, 'src/components/TripsView.tsx'), 'utf8');
    assert.ok(tripsSrc.includes('Share Trip'));
    assert.ok(tripsSrc.includes('Export .ics Calendar'));
    assert.ok(tripsSrc.includes('<TripPosterModal'));
  });

  it('generates exact Contextual AI Co-Pilot welcome message, quick prompts, and bounded server context string', () => {
    const defaults = createDefaultState();
    const kyotoTrip = defaults.trips[0];
    const kyotoDest = DESTINATIONS.find((d) => d.id === kyotoTrip.destinationId) ?? null;

    const tripCtx = buildActiveTripContext(kyotoTrip, kyotoDest, defaults.itineraryItems);
    assert.ok(tripCtx);
    assert.equal(tripCtx.destinationName, 'Kyoto');
    assert.equal(tripCtx.stops.length, 5);

    const welcomeInTrip = buildTripCoPilotWelcome(tripCtx);
    assert.equal(
      welcomeInTrip,
      'Hello! I see you are planning your trip to Kyoto. How can I help you refine your itinerary or budget today?'
    );
    assert.equal(buildTripCoPilotWelcome(null), GLOBAL_AI_WELCOME_MESSAGE);

    const promptContext = buildTripContextPromptString(
      'Active VOYEXA screen: trips',
      'en',
      tripCtx
    );
    assert.ok(promptContext.includes('Kyoto, Japan'));
    assert.ok(promptContext.includes('2026-12-08 to 2026-12-11'));
    assert.ok(promptContext.includes('Fushimi Inari Taisha'));
    assert.ok(promptContext.includes('1200 USD'));
    assert.ok(
      promptContext.length <= 1800,
      `Prompt context (${promptContext.length} chars) must stay safely under server 2000-char Zod limit`
    );

    const contextualPrompts = buildContextualQuickPrompts(tripCtx);
    assert.equal(contextualPrompts.length, 4);
    assert.ok(contextualPrompts[0].includes('Kyoto'));
    assert.ok(contextualPrompts[0].includes('2026-12-08'));
  });

  it('wires Contextual AI Co-Pilot into App.tsx, AiConciergeDrawer.tsx, and server.ts while preserving AI Suggestion labels', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(appSrc.includes('buildActiveTripContext'));
    assert.ok(appSrc.includes('activeTripContext={activeTripAiContext}'));

    const drawerSrc = fs.readFileSync(path.join(ROOT, 'src/components/AiConciergeDrawer.tsx'), 'utf8');
    assert.ok(drawerSrc.includes('buildTripCoPilotWelcome'));
    assert.ok(drawerSrc.includes('buildTripContextPromptString'));
    assert.ok(drawerSrc.includes('buildContextualQuickPrompts'));
    assert.ok(drawerSrc.includes('AI Suggestion'));
    assert.ok(drawerSrc.includes('min-h-[44px]'));

    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
    assert.ok(serverSrc.includes('Active Trip Co-Pilot Context'));
  });
});
