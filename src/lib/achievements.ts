import {
  CommunityPost,
  Destination,
  ItineraryItem,
  JournalEntry,
  PackingItem,
  PackingListMeta,
  Trip,
  UserProfile,
} from '../types/voyexa';

export type AchievementId =
  | 'first-steps'
  | 'globetrotter'
  | 'explorer'
  | 'storyteller'
  | 'social-butterfly'
  | 'planner-pro';

export type AchievementIconKey =
  | 'footprints'
  | 'globe'
  | 'compass'
  | 'book'
  | 'users'
  | 'sparkles';

export interface TravelAchievement {
  id: AchievementId;
  title: string;
  description: string;
  hint: string;
  icon: AchievementIconKey;
  earned: boolean;
  earnedAt: string | null;
  current: number;
  target: number;
  progressLabel: string;
}

export interface AchievementInput {
  profile: Pick<UserProfile, 'id' | 'username'>;
  currentUserId?: string | null;
  trips: Trip[];
  destinations: Destination[];
  itineraryItems: ItineraryItem[];
  packingItems: PackingItem[];
  packingMetaByTrip: Record<string, PackingListMeta>;
  journalEntries: JournalEntry[];
  posts: CommunityPost[];
}

function toTimestamp(iso?: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeHandle(handle?: string): string {
  return (handle ?? '').trim().replace(/^@+/, '').toLowerCase();
}

function resolveTripCreatedAt(trip: Trip): string {
  if (trip.createdAt && Number.isFinite(Date.parse(trip.createdAt))) {
    return trip.createdAt;
  }
  if (trip.departureDate && Number.isFinite(Date.parse(`${trip.departureDate}T00:00:00.000Z`))) {
    return `${trip.departureDate}T00:00:00.000Z`;
  }
  return '1970-01-01T00:00:00.000Z';
}

function isUserAuthoredPost(
  post: CommunityPost,
  profile: Pick<UserProfile, 'id' | 'username'>,
  currentUserId?: string | null
): boolean {
  if (currentUserId && post.authorId === currentUserId) {
    return true;
  }
  if (profile.id && post.authorId === profile.id) {
    return true;
  }
  const userHandle = normalizeHandle(profile.username);
  const postHandle = normalizeHandle(post.authorHandle);
  return Boolean(userHandle && postHandle && userHandle === postHandle);
}

/**
 * Computes all 6 VOYEXA Travel Achievements 100% client-side from offline IndexedDB / Firestore state.
 * Zero network calls, $0.00 cost.
 */
export function computeTravelAchievements(input: AchievementInput): TravelAchievement[] {
  const {
    profile,
    currentUserId,
    trips,
    destinations,
    itineraryItems,
    packingItems,
    packingMetaByTrip,
    journalEntries,
    posts,
  } = input;

  const destinationMap = new Map<string, Destination>();
  destinations.forEach((d) => destinationMap.set(d.id, d));

  const tripMap = new Map<string, Trip>();
  trips.forEach((t) => tripMap.set(t.id, t));

  // Sort trips chronologically (oldest first) so milestone unlock dates are deterministic.
  const tripsChrono = [...trips].sort(
    (a, b) => toTimestamp(resolveTripCreatedAt(a)) - toTimestamp(resolveTripCreatedAt(b))
  );

  // 1. First Steps — Created 1 trip
  const firstStepsEarned = tripsChrono.length >= 1;
  const firstStepsEarnedAt = firstStepsEarned ? resolveTripCreatedAt(tripsChrono[0]) : null;

  // 2. Globetrotter — Created 3+ trips
  const globetrotterEarned = tripsChrono.length >= 3;
  const globetrotterEarnedAt = globetrotterEarned ? resolveTripCreatedAt(tripsChrono[2]) : null;

  // 3. Explorer — Trips across 2+ different regions
  const seenRegions = new Set<string>();
  let explorerEarnedAt: string | null = null;
  for (const trip of tripsChrono) {
    const dest = destinationMap.get(trip.destinationId);
    if (dest?.region) {
      seenRegions.add(dest.region);
      if (seenRegions.size === 2 && !explorerEarnedAt) {
        explorerEarnedAt = resolveTripCreatedAt(trip);
      }
    }
  }
  const uniqueRegionCount = seenRegions.size;
  const explorerEarned = uniqueRegionCount >= 2;

  // 4. Storyteller — Wrote at least 1 Travel Journal entry
  const journalsChrono = [...journalEntries].sort(
    (a, b) =>
      toTimestamp(a.createdAt || `${a.entryDate}T00:00:00.000Z`) -
      toTimestamp(b.createdAt || `${b.entryDate}T00:00:00.000Z`)
  );
  const storytellerEarned = journalsChrono.length >= 1;
  const latestJournal = journalsChrono[journalsChrono.length - 1];
  const storytellerEarnedAt = storytellerEarned
    ? latestJournal.createdAt || `${latestJournal.entryDate}T00:00:00.000Z`
    : null;

  // 5. Social Butterfly — Shared at least 1 Community post authored by the current user
  const userPosts = posts
    .filter((post) => isUserAuthoredPost(post, profile, currentUserId))
    .sort((a, b) => toTimestamp(a.createdAt) - toTimestamp(b.createdAt));
  const socialButterflyEarned = userPosts.length >= 1;
  const socialButterflyEarnedAt = socialButterflyEarned
    ? userPosts[userPosts.length - 1].createdAt
    : null;

  // 6. Planner Pro — Used the AI Itinerary or Packing List generator
  const aiItineraryItems = itineraryItems.filter((item) => item.source === 'AI Suggestion');
  const aiPackingItems = packingItems.filter((item) => item.source === 'AI Suggestion');
  const packingMetaEntries = Object.values(packingMetaByTrip ?? {});
  const aiUsageCount =
    aiItineraryItems.length + aiPackingItems.length + packingMetaEntries.length;
  const plannerProEarned = aiUsageCount >= 1;

  let plannerProEarnedAt: string | null = null;
  if (plannerProEarned) {
    const candidateTimestamps: string[] = [];
    packingMetaEntries.forEach((meta) => {
      if (meta?.generatedAt) candidateTimestamps.push(meta.generatedAt);
    });
    aiItineraryItems.forEach((item) => {
      const parentTrip = tripMap.get(item.tripId);
      if (parentTrip) candidateTimestamps.push(resolveTripCreatedAt(parentTrip));
    });
    aiPackingItems.forEach((item) => {
      const parentTrip = tripMap.get(item.tripId);
      if (parentTrip) candidateTimestamps.push(resolveTripCreatedAt(parentTrip));
    });
    candidateTimestamps.sort((a, b) => toTimestamp(b) - toTimestamp(a));
    plannerProEarnedAt = candidateTimestamps[0] ?? '1970-01-01T00:00:00.000Z';
  }

  return [
    {
      id: 'first-steps',
      title: 'First Steps',
      description: 'Created 1 trip',
      hint: 'Create your first trip in My Trips to unlock this milestone.',
      icon: 'footprints',
      earned: firstStepsEarned,
      earnedAt: firstStepsEarnedAt,
      current: Math.min(tripsChrono.length, 1),
      target: 1,
      progressLabel: `${Math.min(tripsChrono.length, 1)} / 1 trip`,
    },
    {
      id: 'globetrotter',
      title: 'Globetrotter',
      description: 'Created 3+ trips',
      hint: 'Plan 3 or more journeys in My Trips to earn Globetrotter status.',
      icon: 'globe',
      earned: globetrotterEarned,
      earnedAt: globetrotterEarnedAt,
      current: Math.min(tripsChrono.length, 3),
      target: 3,
      progressLabel: `${Math.min(tripsChrono.length, 3)} / 3 trips`,
    },
    {
      id: 'explorer',
      title: 'Explorer',
      description: 'Trips across 2+ different regions',
      hint: 'Create trips in at least two distinct world regions (e.g., Asia and Europe).',
      icon: 'compass',
      earned: explorerEarned,
      earnedAt: explorerEarnedAt,
      current: Math.min(uniqueRegionCount, 2),
      target: 2,
      progressLabel: `${Math.min(uniqueRegionCount, 2)} / 2 regions`,
    },
    {
      id: 'storyteller',
      title: 'Storyteller',
      description: 'Wrote at least 1 Travel Journal entry',
      hint: 'Open any trip workspace and capture your first offline Travel Journal memory.',
      icon: 'book',
      earned: storytellerEarned,
      earnedAt: storytellerEarnedAt,
      current: Math.min(journalsChrono.length, 1),
      target: 1,
      progressLabel: `${Math.min(journalsChrono.length, 1)} / 1 entry`,
    },
    {
      id: 'social-butterfly',
      title: 'Social Butterfly',
      description: 'Shared at least 1 Community post',
      hint: 'Share a story or hidden gem in the free VOYEXA Community feed.',
      icon: 'users',
      earned: socialButterflyEarned,
      earnedAt: socialButterflyEarnedAt,
      current: Math.min(userPosts.length, 1),
      target: 1,
      progressLabel: `${Math.min(userPosts.length, 1)} / 1 post`,
    },
    {
      id: 'planner-pro',
      title: 'Planner Pro',
      description: 'Used the AI Itinerary or Packing List generator',
      hint: 'Generate an AI Itinerary or AI Packing List inside any trip workspace.',
      icon: 'sparkles',
      earned: plannerProEarned,
      earnedAt: plannerProEarnedAt,
      current: plannerProEarned ? 1 : 0,
      target: 1,
      progressLabel: `${plannerProEarned ? 1 : 0} / 1 AI plan`,
    },
  ];
}

/**
 * Returns the most recently earned achievements sorted newest-first.
 */
export function getRecentEarnedBadges(
  achievements: TravelAchievement[],
  limit = 3
): TravelAchievement[] {
  return achievements
    .filter((badge) => badge.earned)
    .sort((a, b) => toTimestamp(b.earnedAt) - toTimestamp(a.earnedAt))
    .slice(0, Math.max(0, limit));
}
