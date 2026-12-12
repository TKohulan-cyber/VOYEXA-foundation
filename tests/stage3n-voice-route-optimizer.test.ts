/**
 * Stage 3N Automated Verification Suite:
 * Voice-Activated AI (Speech-to-Text) & Offline Smart Route Optimizer (Haversine)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_PLACES } from '../src/data/catalog';
import {
  haversineDistanceKm,
  optimizeDayRoute,
  resolveItemCoordinates,
} from '../src/lib/routeOptimizer';
import {
  isSpeechRecognitionSupported,
  VOICE_UNSUPPORTED_MESSAGE,
} from '../src/hooks/useVoiceSearch';
import { ItineraryItem } from '../src/types/voyexa';

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Stage 3N — Voice-Activated AI & Offline Smart Route Optimizer', () => {
  it('computes accurate great-circle Haversine distances offline at $0 cost', () => {
    // Kyoto Station (~34.9858, 135.7588) to Fushimi Inari (~34.9671, 135.7727) is ~2.4 km
    const dist = haversineDistanceKm(34.9858, 135.7588, 34.9671, 135.7727);
    assert.ok(dist > 2.0 && dist < 3.0, `Expected ~2.4 km, got ${dist}`);
    assert.equal(haversineDistanceKm(35.0, 135.7, 35.0, 135.7), 0);
  });

  it('resolves missing itinerary lat/lng from the destination catalog and shortens a zigzag day route into an optimal loop', () => {
    // Deliberately zigzagged 4-stop Kyoto day (A -> Far South -> North -> Far South-East -> back to A)
    const items: ItineraryItem[] = [
      {
        id: 'stop-north-west',
        tripId: 'trip-kyoto',
        title: 'Arashiyama Bamboo Grove',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 0,
        startTime: '08:30',
        notes: '',
        latitude: 35.017,
        longitude: 135.6713,
      },
      {
        id: 'stop-far-south',
        tripId: 'trip-kyoto',
        title: 'Fushimi Inari Taisha',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 1,
        startTime: '11:00',
        notes: '',
        latitude: 34.9671,
        longitude: 135.7727,
      },
      {
        id: 'stop-north-east',
        tripId: 'trip-kyoto',
        title: 'Kinkaku-ji Golden Pavilion',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 2,
        startTime: '13:30',
        notes: '',
        latitude: 35.0394,
        longitude: 135.7292,
      },
      {
        id: 'stop-east',
        tripId: 'trip-kyoto',
        title: 'Kiyomizu-dera Temple',
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 3,
        startTime: '16:00',
        notes: '',
        latitude: 34.9949,
        longitude: 135.785,
      },
      {
        id: 'stop-no-coords',
        tripId: 'trip-kyoto',
        title: 'Custom Evening Journal Note',
        itemType: 'Note',
        dayNumber: 1,
        sortOrder: 4,
        startTime: '20:00',
        notes: 'No coordinates',
      },
    ];

    const result = optimizeDayRoute(items, SEED_PLACES);
    assert.equal(result.geocodedCount, 4);
    assert.equal(result.ungeocodedCount, 1);
    assert.ok(
      result.optimizedDistanceKm < result.originalDistanceKm,
      `Optimized loop (${result.optimizedDistanceKm} km) must be strictly shorter than zigzag (${result.originalDistanceKm} km)`
    );
    assert.ok(result.savedKm > 0, 'Should save measurable kilometers');
    assert.equal(result.improved, true);
    // Anchor stop remains first; ungeocoded note appended cleanly at end; sequential sortOrders 0..4
    assert.equal(result.orderedItems[0].id, 'stop-north-west');
    assert.equal(result.orderedItems[4].id, 'stop-no-coords');
    assert.deepEqual(
      result.orderedItems.map((i) => i.sortOrder),
      [0, 1, 2, 3, 4]
    );

    // Verify catalog lookup resolves coordinates for an item lacking lat/lng
    const catalogPlace = SEED_PLACES[0];
    const resolved = resolveItemCoordinates(
      {
        id: 'lookup-item',
        tripId: 't1',
        placeId: catalogPlace.id,
        title: catalogPlace.name,
        itemType: 'Attraction',
        dayNumber: 1,
        sortOrder: 0,
        startTime: '09:00',
        notes: '',
      },
      SEED_PLACES
    );
    assert.ok(resolved);
    assert.equal(resolved.latitude, catalogPlace.latitude);
    assert.equal(resolved.longitude, catalogPlace.longitude);
  });

  it('gracefully detects unsupported SpeechRecognition in Node and exposes the exact unsupported toast copy', () => {
    assert.equal(isSpeechRecognitionSupported(), false);
    assert.equal(VOICE_UNSUPPORTED_MESSAGE, 'Voice input not supported on this browser');
  });

  it('wires Voice-Activated AI (SpeechRecognition + pulsing cyan Listening state + unsupported toast) across AI Drawer, Co-Pilot, and Global Search', () => {
    const drawerSrc = readFile('src/components/AiConciergeDrawer.tsx');
    const homeSrc = readFile('src/components/HomeView.tsx');
    const hookSrc = readFile('src/hooks/useVoiceSearch.ts');
    const appSrc = readFile('src/App.tsx');

    assert.ok(
      hookSrc.includes('SpeechRecognition') && hookSrc.includes('webkitSpeechRecognition'),
      'useVoiceSearch must support SpeechRecognition and webkitSpeechRecognition'
    );
    assert.ok(
      drawerSrc.includes('useVoiceSearch') && drawerSrc.includes('Listening...'),
      'AiConciergeDrawer (including Contextual AI Co-Pilot) must include voice input and Listening... state'
    );
    assert.ok(
      drawerSrc.includes('animate-pulse') && drawerSrc.includes('#00D4FF'),
      'AiConciergeDrawer must show pulsing cyan visual state while listening'
    );
    assert.ok(
      drawerSrc.includes('AI Suggestion'),
      'AiConciergeDrawer must retain AI Suggestion governance labels'
    );
    assert.ok(
      homeSrc.includes('useVoiceSearch') &&
        homeSrc.includes('Listening...') &&
        homeSrc.includes('#00D4FF'),
      'HomeView Global Search bar must have Royal pulsing cyan voice listening state'
    );
    assert.ok(
      appSrc.includes('onToast={showToast}'),
      'App.tsx must wire showToast to HomeView and AiConciergeDrawer for unsupported voice feedback'
    );
  });

  it('wires Smart Route Optimizer in TripsView and App.tsx without mutating Group Trip Voting state and maintains Royal UI/UX rules', () => {
    const tripsSrc = readFile('src/components/TripsView.tsx');
    const appSrc = readFile('src/App.tsx');
    const drawerSrc = readFile('src/components/AiConciergeDrawer.tsx');
    const homeSrc = readFile('src/components/HomeView.tsx');

    assert.ok(
      tripsSrc.includes('Optimize Route') &&
        tripsSrc.includes('Calculating optimal route...') &&
        tripsSrc.includes('Route optimized to save travel time!'),
      'TripsView must render Optimize Route button, loading state, and success toast'
    );
    assert.ok(
      tripsSrc.includes('optimizeDayRoute') && tripsSrc.includes('onReorderDayItems'),
      'TripsView must call offline optimizeDayRoute and persist via onReorderDayItems'
    );
    assert.ok(
      tripsSrc.includes('GroupProposedStopsPanel'),
      'TripsView must preserve Stage 3M Group Trip Voting panel'
    );
    assert.ok(
      appSrc.includes('handleReorderDayItineraryItems') &&
        appSrc.includes('onReorderDayItems={handleReorderDayItineraryItems}'),
      'App.tsx must persist reordered day stops to IndexedDB and Firestore'
    );

    // Verify Royal UI/UX compliance: >=44px touch targets, Dark Mode, zero animate-spin
    assert.ok(tripsSrc.includes('min-h-[44px]') && tripsSrc.includes('active:scale-95'));
    for (const [label, src] of [
      ['TripsView.tsx', tripsSrc],
      ['AiConciergeDrawer.tsx', drawerSrc],
      ['HomeView.tsx', homeSrc],
    ]) {
      assert.ok(!src.includes('animate-spin'), `${label} must never use forbidden animate-spin`);
    }
  });
});
