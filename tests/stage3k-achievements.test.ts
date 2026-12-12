import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINATIONS, SEED_POSTS } from '../src/data/catalog';
import {
  computeTravelAchievements,
  getRecentEarnedBadges,
} from '../src/lib/achievements';
import { createDefaultState } from '../src/lib/storage';
import { CommunityPost, ItineraryItem, JournalEntry, Trip } from '../src/types/voyexa';

const ROOT = process.cwd();

function makeTrip(overrides: Partial<Trip> & { id: string; destinationId: string }): Trip {
  return {
    name: `Trip ${overrides.id}`,
    startingLocation: 'London, UK',
    departureDate: '2026-12-01',
    returnDate: '2026-12-04',
    travellers: 2,
    purpose: 'Leisure',
    budgetTier: 'Moderate',
    budgetLimit: 1500,
    currency: 'USD',
    interests: ['History & Culture'],
    notes: '',
    createdAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('Stage 3K — Travel Achievements (Client-Side Gamification)', () => {
  it('defines all 6 required badges and keeps all locked for a brand-new user with no activity', () => {
    const badges = computeTravelAchievements({
      profile: { id: 'user-new', username: 'new_traveller' },
      currentUserId: 'uid-new',
      trips: [],
      destinations: DESTINATIONS,
      itineraryItems: [],
      packingItems: [],
      packingMetaByTrip: {},
      journalEntries: [],
      posts: SEED_POSTS,
    });

    assert.equal(badges.length, 6);
    assert.deepEqual(
      badges.map((b) => b.title),
      [
        'First Steps',
        'Globetrotter',
        'Explorer',
        'Storyteller',
        'Social Butterfly',
        'Planner Pro',
      ]
    );
    assert.equal(
      badges.filter((b) => b.earned).length,
      0,
      'Seed posts from other travellers must not unlock Social Butterfly'
    );
    assert.equal(getRecentEarnedBadges(badges, 3).length, 0);
  });

  it('unlocks First Steps only for the default single Kyoto trip state', () => {
    const defaults = createDefaultState();
    const badges = computeTravelAchievements({
      profile: defaults.profile,
      currentUserId: null,
      trips: defaults.trips,
      destinations: DESTINATIONS,
      itineraryItems: defaults.itineraryItems,
      packingItems: defaults.packingItems,
      packingMetaByTrip: defaults.packingMetaByTrip,
      journalEntries: defaults.journalEntries,
      posts: defaults.posts,
    });

    const earnedIds = badges.filter((b) => b.earned).map((b) => b.id);
    assert.deepEqual(earnedIds, ['first-steps']);
  });

  it('unlocks Globetrotter (3+ trips) and Explorer (2+ distinct regions)', () => {
    const trips: Trip[] = [
      makeTrip({ id: 't1', destinationId: 'kyoto', createdAt: '2026-11-01T09:00:00.000Z' }), // Asia
      makeTrip({ id: 't2', destinationId: 'lisbon', createdAt: '2026-11-05T09:00:00.000Z' }), // Europe
      makeTrip({ id: 't3', destinationId: 'bali', createdAt: '2026-11-09T09:00:00.000Z' }), // Asia
    ];

    const badges = computeTravelAchievements({
      profile: { id: 'user-1', username: 'alex_travels' },
      trips,
      destinations: DESTINATIONS,
      itineraryItems: [],
      packingItems: [],
      packingMetaByTrip: {},
      journalEntries: [],
      posts: [],
    });

    const byId = new Map(badges.map((b) => [b.id, b]));
    assert.equal(byId.get('first-steps')?.earned, true);
    assert.equal(byId.get('globetrotter')?.earned, true);
    assert.equal(byId.get('explorer')?.earned, true);
    assert.equal(byId.get('storyteller')?.earned, false);
    assert.equal(byId.get('social-butterfly')?.earned, false);
    assert.equal(byId.get('planner-pro')?.earned, false);
  });

  it('unlocks Storyteller, Social Butterfly, and Planner Pro (via AI itinerary or packing list) and sorts top 3 most recent earned badges', () => {
    const trips: Trip[] = [
      makeTrip({ id: 't1', destinationId: 'kyoto', createdAt: '2026-11-01T09:00:00.000Z' }),
      makeTrip({ id: 't2', destinationId: 'lisbon', createdAt: '2026-11-02T09:00:00.000Z' }),
      makeTrip({ id: 't3', destinationId: 'cape-town', createdAt: '2026-11-03T09:00:00.000Z' }),
    ];

    const journalEntries: JournalEntry[] = [
      {
        id: 'j1',
        tripId: 't1',
        title: 'Sunrise over Arashiyama',
        body: 'Quiet bamboo path at dawn.',
        entryDate: '2026-11-10',
        photos: [],
        photoCount: 0,
        createdAt: '2026-11-10T08:00:00.000Z',
        updatedAt: '2026-11-10T08:00:00.000Z',
      },
    ];

    const userPost: CommunityPost = {
      id: 'p-user-1',
      authorId: 'uid-traveler-77',
      authorName: 'Alex Mercer',
      authorHandle: 'alex_travels',
      authorLocation: 'Kyoto, Japan',
      caption: 'Hidden matcha bar in Uji!',
      photos: [],
      destinationId: 'kyoto',
      likes: 4,
      reported: false,
      createdAt: '2026-11-12T15:30:00.000Z',
      comments: [],
    };

    const aiItem: ItineraryItem = {
      id: 'item-ai-1',
      tripId: 't1',
      title: 'Kiyomizu-dera Sunset Walk',
      itemType: 'Attraction',
      dayNumber: 1,
      sortOrder: 0,
      startTime: '17:00',
      notes: 'AI suggested stop',
      source: 'AI Suggestion',
    };

    const badges = computeTravelAchievements({
      profile: { id: 'local-1', username: 'alex_travels' },
      currentUserId: 'uid-traveler-77',
      trips,
      destinations: DESTINATIONS,
      itineraryItems: [aiItem],
      packingItems: [],
      packingMetaByTrip: {
        t1: {
          summary: 'Autumn layers for Kyoto',
          disclaimer: 'AI Suggestion',
          generatedAt: '2026-11-15T12:00:00.000Z',
          source: 'AI Suggestion',
        },
      },
      journalEntries,
      posts: [...SEED_POSTS, userPost],
    });

    assert.equal(badges.filter((b) => b.earned).length, 6);

    const recent3 = getRecentEarnedBadges(badges, 3);
    assert.equal(recent3.length, 3);
    assert.deepEqual(
      recent3.map((b) => b.id),
      ['planner-pro', 'social-butterfly', 'storyteller'],
      'Most recently earned 3 badges must be ordered newest-first'
    );
  });

  it('verifies 100% client-side offline calculation, Royal gold/cyan UI polish, Dark Mode, >=44px targets, and Home/Profile wiring', () => {
    const engineSrc = fs.readFileSync(path.join(ROOT, 'src/lib/achievements.ts'), 'utf8');
    assert.ok(!engineSrc.includes('fetch('), 'Achievement engine must run 100% offline with zero fetch calls');

    const sectionSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/TravelAchievementsSection.tsx'),
      'utf8'
    );
    assert.ok(sectionSrc.includes('Travel Achievements'));
    assert.ok(sectionSrc.includes('font-display'));
    assert.ok(sectionSrc.includes('font-mono'));
    assert.ok(sectionSrc.includes('Lock'));
    assert.ok(sectionSrc.includes('amber-'));
    assert.ok(sectionSrc.includes('#00D4FF'));
    assert.ok(sectionSrc.includes('dark:'));
    assert.ok(sectionSrc.includes('min-h-[44px]'));
    assert.ok(sectionSrc.includes('active:scale-95'));
    assert.ok(!sectionSrc.includes('animate-spin'), 'Must not use animate-spin');

    const statsSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/TravelStatsMemoriesSection.tsx'),
      'utf8'
    );
    assert.ok(statsSrc.includes('getRecentEarnedBadges(achievements, 3)'));
    assert.ok(statsSrc.includes('Recent Achievements'));
    assert.ok(!statsSrc.includes('animate-spin'));

    const profileSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ProfileBusinessView.tsx'),
      'utf8'
    );
    assert.ok(profileSrc.includes('<TravelAchievementsSection'));

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(appSrc.includes('computeTravelAchievements'));
    assert.ok(appSrc.includes('achievements={travelAchievements}'));
  });
});
