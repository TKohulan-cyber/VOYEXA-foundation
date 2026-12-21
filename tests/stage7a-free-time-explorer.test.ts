import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DESTINATIONS } from '../src/data/catalog.ts';
import {
  findLastVisitedStop,
  formatFreeTimeDistance,
  FREE_TIME_CATEGORIES,
  FREE_TIME_SPOTS,
  FREE_TIME_THEATRE_BOOKING_HINT,
  getFreeTimeSpotDistanceKm,
  getFreeTimeSpotsForDestination,
} from '../src/data/freeTimeSpots.ts';
import {
  filterFreeTimeSpots,
  FREE_TIME_FILTER_CHIPS,
  FreeTimeExplorerCard,
} from '../src/components/FreeTimeExplorerCard.tsx';
import { ItineraryItem, Trip } from '../src/types/voyexa.ts';

const ROOT = path.resolve(process.cwd());

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('VOYEXA Stage 7A — Free Time Explorer (100% Offline Editorial)', () => {
  it('provides 3-4 valid curated Editorial spots across all 12 destinations with unique IDs and all 6 categories represented', () => {
    assert.equal(DESTINATIONS.length, 12, 'Expected 12 catalog destinations');
    const seenIds = new Set<string>();
    const seenCategories = new Set<string>();

    for (const dest of DESTINATIONS) {
      const spots = getFreeTimeSpotsForDestination(dest.id);
      assert.ok(
        spots.length >= 3 && spots.length <= 4,
        `Destination ${dest.id} should have 3-4 free-time spots, found ${spots.length}`
      );
      for (const spot of spots) {
        assert.ok(!seenIds.has(spot.id), `Duplicate spot id: ${spot.id}`);
        seenIds.add(spot.id);
        assert.equal(spot.destinationId, dest.id);
        assert.ok(spot.name.trim().length > 2, `Missing name for ${spot.id}`);
        assert.ok(FREE_TIME_CATEGORIES.includes(spot.category), `Invalid category: ${spot.category}`);
        assert.ok(Number.isFinite(spot.latitude) && spot.latitude >= -90 && spot.latitude <= 90);
        assert.ok(Number.isFinite(spot.longitude) && spot.longitude >= -180 && spot.longitude <= 180);
        assert.ok(spot.editorialNote.trim().length > 20, `Short editorialNote for ${spot.id}`);
        assert.ok(spot.quietTip.trim().length > 10, `Short quietTip for ${spot.id}`);
        assert.equal(spot.infoSource, 'Editorial');
        seenCategories.add(spot.category);
      }
    }

    for (const category of FREE_TIME_CATEGORIES) {
      assert.ok(seenCategories.has(category), `Expected at least one spot for category: ${category}`);
    }
  });

  it('includes Theatre & Performance spots for destinations with real historic venues and requires honest bookingHint with zero fabricated prices or showtimes', () => {
    const theatreDestIds = [
      'kyoto',
      'santorini',
      'cusco',
      'maldives',
      'cape-town',
      'bali',
      'paris',
      'singapore',
      'lisbon',
      'reykjavik',
      'queenstown',
    ];

    for (const destId of theatreDestIds) {
      const theatres = getFreeTimeSpotsForDestination(destId).filter(
        (s) => s.category === 'Theatre & Performance'
      );
      assert.ok(
        theatres.length >= 1,
        `Expected at least 1 Theatre & Performance spot for ${destId}`
      );
    }

    // Ella has no historic playhouse — keep dataset truthful instead of fabricating one
    const ellaTheatres = getFreeTimeSpotsForDestination('ella').filter(
      (s) => s.category === 'Theatre & Performance'
    );
    assert.equal(ellaTheatres.length, 0, 'Ella should not fabricate a historic theatre');

    const allTheatres = FREE_TIME_SPOTS.filter((s) => s.category === 'Theatre & Performance');
    const fabricatedPriceOrTimeRegex = /\$\d+|€\d+|£\d+|¥\d+|USD\s*\d+|\b\d{1,2}:\d{2}\s*(AM|PM)\b/i;

    for (const spot of allTheatres) {
      assert.equal(
        spot.bookingHint,
        FREE_TIME_THEATRE_BOOKING_HINT,
        `Theatre spot ${spot.id} must carry the exact honest editorial bookingHint`
      );
      assert.ok(
        !fabricatedPriceOrTimeRegex.test(spot.editorialNote) &&
          !fabricatedPriceOrTimeRegex.test(spot.quietTip),
        `Theatre spot ${spot.id} must not fabricate ticket prices or showtimes`
      );
    }
  });

  it('computes offline Haversine distances accurately and identifies the last visited stop', () => {
    const kyotoSpots = getFreeTimeSpotsForDestination('kyoto');
    const minamiza = kyotoSpots.find((s) => s.id === 'ft-kyoto-minamiza-theatre');
    const maruyama = kyotoSpots.find((s) => s.id === 'ft-kyoto-maruyama-park');
    assert.ok(minamiza && maruyama);

    const km = getFreeTimeSpotDistanceKm(minamiza, {
      latitude: maruyama.latitude,
      longitude: maruyama.longitude,
    });
    assert.ok(km > 0.5 && km < 1.5, `Expected ~0.77 km between Maruyama Park and Minamiza, got ${km}`);
    assert.match(formatFreeTimeDistance(0.77), /^\d+ m$/);
    assert.match(formatFreeTimeDistance(2.34), /^2\.3 km$/);
    assert.equal(formatFreeTimeDistance(-1), '—');

    const items: ItineraryItem[] = [
      {
        id: 'i1',
        tripId: 't1',
        title: 'Kinkaku-ji',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 0,
        startTime: '09:00',
        notes: '',
        latitude: 35.0394,
        longitude: 135.7292,
        visited: true,
      },
      {
        id: 'i2',
        tripId: 't1',
        title: 'Gion Walk',
        itemType: 'Attraction',
        dayNumber: 2,
        sortOrder: 1,
        startTime: '14:00',
        notes: '',
        latitude: 35.0056,
        longitude: 135.7749,
        visited: true,
      },
      {
        id: 'i3',
        tripId: 't1',
        title: 'Future Stop',
        itemType: 'Attraction',
        dayNumber: 3,
        sortOrder: 0,
        startTime: '10:00',
        notes: '',
        latitude: 35.0116,
        longitude: 135.7681,
        visited: false,
      },
    ];
    const lastVisited = findLastVisitedStop(items, []);
    assert.ok(lastVisited);
    assert.equal(lastVisited.item.id, 'i2');
  });

  it('filters Free Time spots cleanly including the Slow Time (Parks + Theatres) quick chip', () => {
    const kyotoSpots = getFreeTimeSpotsForDestination('kyoto');
    const slowSpots = filterFreeTimeSpots(kyotoSpots, 'slow_time');
    assert.ok(slowSpots.length >= 2);
    assert.ok(
      slowSpots.every(
        (s) => s.category === 'Park & Garden' || s.category === 'Theatre & Performance'
      )
    );
    const ellaSlow = filterFreeTimeSpots(getFreeTimeSpotsForDestination('ella'), 'Theatre & Performance');
    assert.equal(ellaSlow.length, 0);
  });

  it('renders FreeTimeExplorerCard with header, all required filter chips, amber theatre bookingHint, Editorial badge, and no live GPS calls', () => {
    const kyotoDest = DESTINATIONS.find((d) => d.id === 'kyoto')!;
    const trip: Trip = {
      id: 'trip-kyoto-test',
      name: 'Kyoto Slow Days',
      startingLocation: 'Colombo',
      destinationId: 'kyoto',
      departureDate: '2026-11-01',
      returnDate: '2026-11-04',
      travellers: 2,
      purpose: 'Leisure',
      budgetTier: 'Moderate',
      budgetLimit: 1500,
      currency: 'USD',
      interests: ['History & Culture'],
      notes: '',
      createdAt: '2026-10-01T00:00:00.000Z',
    };

    const html = renderToStaticMarkup(
      React.createElement(FreeTimeExplorerCard, {
        trip,
        destination: kyotoDest,
        places: [],
        itineraryItems: [],
        activeDay: 2,
        tripDaysCount: 4,
        onAddSpotToDay: () => {},
        onShowSpotOnMap: () => {},
      })
    );

    assert.ok(html.includes('You have free time — explore nearby'));
    for (const chip of FREE_TIME_FILTER_CHIPS) {
      assert.ok(html.includes(chip.label.replace('&', '&amp;')), `Missing chip label: ${chip.label}`);
    }
    assert.ok(html.includes('Slow Time (Parks + Theatres)'));
    assert.ok(html.includes('Minamiza Theatre'));
    assert.ok(html.includes(FREE_TIME_THEATRE_BOOKING_HINT.replace('&', '&amp;')));
    assert.ok(html.includes('Editorial'));
    assert.ok(html.includes('Show on Map'));
    assert.ok(html.includes('Add to Day 2'));

    const cardSrc = readFile('src/components/FreeTimeExplorerCard.tsx');
    assert.ok(!cardSrc.includes('navigator.geolocation'), 'Must never use live GPS geolocation');
  });

  it('persists visited state via ItineraryItem, firestoreSync, firestore.rules, App, TripsView, and exposes Free Time Spots layer in GlobalMapView', () => {
    const typesSrc = readFile('src/types/voyexa.ts');
    const syncSrc = readFile('src/lib/firestoreSync.ts');
    const rulesSrc = readFile('firestore.rules');
    const appSrc = readFile('src/App.tsx');
    const tripsSrc = readFile('src/components/TripsView.tsx');
    const mapSrc = readFile('src/components/GlobalMapView.tsx');
    const homeSrc = readFile('src/components/HomeView.tsx');

    assert.ok(typesSrc.includes('visited?: boolean;'), 'ItineraryItem must declare visited?: boolean');
    assert.ok(
      syncSrc.includes("if (typeof item.visited === 'boolean') payload.visited = item.visited;"),
      'firestoreSync must persist visited flag'
    );
    assert.ok(
      syncSrc.includes("visited: typeof data.visited === 'boolean' ? data.visited : undefined,"),
      'firestoreSync must hydrate private visited flag'
    );
    assert.ok(
      syncSrc.includes("visited: typeof iData.visited === 'boolean' ? iData.visited : undefined,"),
      'firestoreSync must hydrate shared visited flag'
    );
    assert.ok(
      rulesSrc.includes("(!('visited' in data) || data.visited is bool)"),
      'firestore.rules must validate optional boolean visited field'
    );
    assert.ok(
      appSrc.includes('onToggleItineraryItemVisited='),
      'App must wire onToggleItineraryItemVisited to TripsView'
    );
    assert.ok(tripsSrc.includes('Mark Visited'), 'TripsView must render Mark Visited toggle');
    assert.ok(
      tripsSrc.includes('Open Free Time Explorer'),
      'TripsView must render dismissible Free Time Explorer banner'
    );
    assert.ok(
      mapSrc.includes("['freeTimeSpots', 'Free Time Spots', '#10B981']"),
      'GlobalMapView must expose Free Time Spots layer toggle'
    );
    assert.ok(
      homeSrc.includes('Free Time Explorer'),
      'HomeView should expose Free Time Explorer shortcut for the active trip'
    );
  });
});
