import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS } from '../src/data/catalog';
import {
  computeTravelFootprint,
  getLatestJournalMemory,
  isSanitizedDataImageUrl,
} from '../src/lib/travelStats';
import { JournalEntry, Trip } from '../src/types/voyexa';

const ROOT = process.cwd();

function makeTrip(overrides: Partial<Trip>): Trip {
  return {
    id: overrides.id ?? 'trip-1',
    name: overrides.name ?? 'Sample Journey',
    startingLocation: overrides.startingLocation ?? 'Colombo (CMB)',
    destinationId: overrides.destinationId ?? 'kyoto',
    departureDate: overrides.departureDate ?? '2026-12-01',
    returnDate: overrides.returnDate ?? '2026-12-04',
    travellers: overrides.travellers ?? 2,
    purpose: overrides.purpose ?? 'Leisure',
    budgetTier: overrides.budgetTier ?? 'Moderate',
    budgetLimit: overrides.budgetLimit ?? 1000,
    currency: overrides.currency ?? 'USD',
    interests: overrides.interests ?? ['History & Culture'],
    notes: overrides.notes ?? '',
    createdAt: overrides.createdAt ?? '2026-11-20T10:00:00Z',
  };
}

describe('Stage 3F — Travel Stats & Memories Dashboard Verification', () => {
  it('computes zeroed footprint cleanly when a traveller has 0 trips', () => {
    const stats = computeTravelFootprint([], DESTINATIONS);
    assert.equal(stats.totalTrips, 0);
    assert.equal(stats.totalDaysTraveled, 0);
    assert.equal(stats.uniqueDestinationsCount, 0);
    assert.deepEqual(stats.regionBreakdown, []);
  });

  it('aggregates Total Trips, Total Days Traveled, Unique Destinations, and Region Breakdown offline', () => {
    const trips: Trip[] = [
      // Kyoto (Asia) — 4 days
      makeTrip({
        id: 't1',
        destinationId: 'kyoto',
        departureDate: '2026-12-08',
        returnDate: '2026-12-11',
      }),
      // Repeat Kyoto (Asia) — 3 days (same destination should not double-count unique destinations)
      makeTrip({
        id: 't2',
        destinationId: 'kyoto',
        departureDate: '2027-04-01',
        returnDate: '2027-04-03',
      }),
      // Santorini (Europe) — 5 days
      makeTrip({
        id: 't3',
        destinationId: 'santorini',
        departureDate: '2027-06-10',
        returnDate: '2027-06-14',
      }),
      // Cusco (Americas) — 6 days
      makeTrip({
        id: 't4',
        destinationId: 'cusco',
        departureDate: '2027-08-01',
        returnDate: '2027-08-06',
      }),
    ];

    const stats = computeTravelFootprint(trips, DESTINATIONS);
    assert.equal(stats.totalTrips, 4);
    assert.equal(stats.totalDaysTraveled, 4 + 3 + 5 + 6);
    assert.equal(stats.uniqueDestinationsCount, 3);

    assert.equal(stats.regionBreakdown.length, 3);
    assert.equal(stats.regionBreakdown[0].region, 'Asia');
    assert.equal(stats.regionBreakdown[0].tripCount, 2);
    assert.equal(stats.regionBreakdown[0].days, 7);
    assert.equal(stats.regionBreakdown[0].percentage, 50);

    // Americas (6 days) sorts ahead of Europe (5 days) on tripCount tie
    assert.equal(stats.regionBreakdown[1].region, 'Americas');
    assert.equal(stats.regionBreakdown[1].percentage, 25);
    assert.equal(stats.regionBreakdown[2].region, 'Europe');
    assert.equal(stats.regionBreakdown[2].percentage, 25);
  });

  it('selects the most recent journal memory with owning trip, destination, and sanitized thumbnail only', () => {
    const trips: Trip[] = [
      makeTrip({ id: 'trip-kyoto', name: 'Kyoto Autumn', destinationId: 'kyoto' }),
      makeTrip({ id: 'trip-ella', name: 'Ella Highlands', destinationId: 'ella' }),
    ];

    assert.equal(getLatestJournalMemory([], trips, DESTINATIONS), null);

    const sanitizedSample = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD=';
    const entries: JournalEntry[] = [
      {
        id: 'j-older',
        tripId: 'trip-kyoto',
        title: 'Early shrine walk',
        body: 'Quiet cedar trails.',
        entryDate: '2026-12-08',
        photos: [sanitizedSample],
        photoCount: 1,
        createdAt: '2026-12-08T08:00:00Z',
        updatedAt: '2026-12-08T08:00:00Z',
      },
      {
        id: 'j-latest',
        tripId: 'trip-ella',
        title: 'Sunrise over Nine Arches Bridge',
        body: 'Mist drifting through the tea estates as the blue train crossed.',
        entryDate: '2026-12-12',
        photos: [sanitizedSample],
        photoCount: 1,
        createdAt: '2026-12-12T06:45:00Z',
        updatedAt: '2026-12-12T06:45:00Z',
      },
    ];

    const latest = getLatestJournalMemory(entries, trips, DESTINATIONS);
    assert.ok(latest);
    assert.equal(latest.entry.id, 'j-latest');
    assert.equal(latest.trip?.id, 'trip-ella');
    assert.equal(latest.destination?.name, 'Ella');
    assert.equal(latest.sanitizedThumbnail, sanitizedSample);
  });

  it('strictly validates sanitized data-URL thumbnails and rejects untrusted/non-image sources', () => {
    assert.equal(
      isSanitizedDataImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
      true
    );
    assert.equal(
      isSanitizedDataImageUrl('data:image/webp;base64,UklGRh4AAABXRUJQVlA4'),
      true
    );
    assert.equal(
      isSanitizedDataImageUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
      false
    );
    assert.equal(
      isSanitizedDataImageUrl('https://example.com/raw-with-exif.jpg'),
      false
    );
    assert.equal(isSanitizedDataImageUrl('javascript:alert(1)'), false);
    assert.equal(isSanitizedDataImageUrl(''), false);
  });

  it('enforces client-side zero-API execution, VOYEXA typography, Dark Mode, and Home->Journal deep-linking', () => {
    const statsLibSource = fs.readFileSync(
      path.join(ROOT, 'src/lib/travelStats.ts'),
      'utf8'
    );
    assert.ok(
      !statsLibSource.includes('fetch('),
      'travelStats.ts must remain 100% client-side offline with zero API calls'
    );

    const sectionSource = fs.readFileSync(
      path.join(ROOT, 'src/components/TravelStatsMemoriesSection.tsx'),
      'utf8'
    );
    assert.ok(sectionSource.includes('const showFootprint = signedIn && trips.length >= 1;'));
    assert.ok(sectionSource.includes('Your Travel Footprint'));
    assert.ok(sectionSource.includes('Latest Memory'));
    assert.ok(sectionSource.includes('Write your first travel journal entry'));
    assert.ok(sectionSource.includes('font-mono'));
    assert.ok(sectionSource.includes('font-sans'));
    assert.ok(sectionSource.includes('dark:bg-[#112A4D]'));
    assert.ok(sectionSource.includes('dark:text-[#F5F7FA]'));
    assert.ok(sectionSource.includes('dark:text-[#00D4FF]'));
    assert.ok(sectionSource.includes('referrerPolicy="no-referrer"'));
    assert.ok(sectionSource.includes('min-h-[44px]'));
    assert.ok(sectionSource.includes('onOpenTripJournal(latestMemory.entry.tripId)'));

    const homeSource = fs.readFileSync(
      path.join(ROOT, 'src/components/HomeView.tsx'),
      'utf8'
    );
    assert.ok(homeSource.includes('<TravelStatsMemoriesSection'));

    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(appSource.includes("setTripInitialTab('journal')"));
    assert.ok(appSource.includes('initialWorkspaceTab={tripInitialTab}'));
  });
});
