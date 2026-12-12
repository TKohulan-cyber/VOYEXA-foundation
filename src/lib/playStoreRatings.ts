import {
  CommunityPost,
  PlayStoreRating,
  PlayStoreRatingsSummary,
  PlayStoreVerificationSource,
} from '../types/voyexa';

export const PLAY_STORE_APP_ID = 'com.voyexa.app';
export const PLAY_STORE_LISTING_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_APP_ID}`;
export const PLAY_STORE_CURRENT_APP_VERSION = '2.6.1';

export const PLAY_STORE_SYNC_NOTICE =
  'Ratings shared here or received via the Play Store webhook bridge reflect directly in the VOYEXA Community. Live Google Play Developer API sync activates once Play Console credentials are configured on the server.';

const STORAGE_KEY = 'voyexa_play_store_ratings_v1';

/**
 * Schema limits mirrored verbatim from firebase-blueprint.json (PlayStoreRatingRecord)
 * and firestore.rules (isValidPlayStoreRating).
 */
export const PLAY_STORE_RATING_LIMITS = {
  authorNameMax: 80,
  authorHandleMax: 40,
  titleMax: 100,
  commentMin: 5,
  commentMax: 800,
  appVersionMax: 24,
  deviceLabelMax: 60,
  playStoreReviewIdMax: 120,
} as const;

export const SEED_PLAY_STORE_RATINGS: readonly PlayStoreRating[] = [
  {
    id: 'play-rating-seed-1',
    authorId: 'seed-traveller-1',
    authorName: 'Aiko Tanaka',
    authorHandle: '@aiko_roams',
    starRating: 5,
    title: 'Offline maps + rail timetables saved my Kyoto transfer',
    comment:
      'Having the Shinkansen platform preview, station markers on the Global Map, and .ics calendar export in one place meant I barely opened another travel app all week.',
    appVersion: '2.6.1',
    deviceLabel: 'Android · Pixel 9 Pro',
    playStoreReviewId: 'gp-sandbox-rev-kyoto-001',
    verificationSource: 'Play Store Community Share',
    helpfulCount: 14,
    sharedToFeed: true,
    reported: false,
    createdAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: 'play-rating-seed-2',
    authorId: 'seed-traveller-2',
    authorName: 'Mateo Silva',
    authorHandle: '@mateo_trails',
    starRating: 5,
    title: 'Love that healthcare & emergency info stay $0.00 free',
    comment:
      'Checked verified emergency contacts and nearby clinics in Cusco before hiking. Clear source labels and zero hidden fees make VOYEXA feel genuinely trustworthy.',
    appVersion: '2.6.1',
    deviceLabel: 'Android · Galaxy S25 Ultra',
    playStoreReviewId: 'gp-sandbox-rev-cusco-002',
    verificationSource: 'Play Store Community Share',
    helpfulCount: 11,
    sharedToFeed: false,
    reported: false,
    createdAt: '2026-11-24T16:40:00.000Z',
  },
  {
    id: 'play-rating-seed-3',
    authorId: 'seed-traveller-3',
    authorName: 'Nadia Benali',
    authorHandle: '@nadia_nomad',
    starRating: 4,
    title: 'Super clean itinerary planner and currency tools',
    comment:
      'The flight price watcher chart and multi-currency expense tracker work smoothly even on slow hotel Wi-Fi. Looking forward to even more regional rail corridors.',
    appVersion: '2.6.0',
    deviceLabel: 'Android · OnePlus 13',
    playStoreReviewId: 'gp-sandbox-rev-lisbon-003',
    verificationSource: 'Sandbox Play Webhook',
    helpfulCount: 7,
    sharedToFeed: false,
    reported: false,
    createdAt: '2026-11-19T11:20:00.000Z',
  },
  {
    id: 'play-rating-seed-4',
    authorId: 'seed-traveller-4',
    authorName: 'Devon Brooks',
    authorHandle: '@devon_flights',
    starRating: 5,
    title: 'Airport, railway & bus pins right on one interactive map',
    comment:
      'Seeing Kansai Airport, Kyoto Station, and the Karasuma bus bays color-coded together made planning my arrival route effortless.',
    appVersion: '2.6.1',
    deviceLabel: 'Android · Pixel 8a',
    playStoreReviewId: 'gp-sandbox-rev-map-004',
    verificationSource: 'Sandbox Play Webhook',
    helpfulCount: 9,
    sharedToFeed: true,
    reported: false,
    createdAt: '2026-11-15T18:05:00.000Z',
  },
];

export function clampStarRating(value: number): 1 | 2 | 3 | 4 | 5 {
  const rounded = Math.round(Number(value) || 5);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

export function formatStarGlyphs(starRating: number): string {
  const count = clampStarRating(starRating);
  return '★'.repeat(count) + '☆'.repeat(5 - count);
}

export interface CreatePlayStoreRatingInput {
  authorId: string;
  authorName: string;
  authorHandle: string;
  starRating: number;
  title: string;
  comment: string;
  appVersion?: string;
  deviceLabel?: string;
  playStoreReviewId?: string;
  verificationSource?: PlayStoreVerificationSource;
  sharedToFeed?: boolean;
}

export function buildPlayStoreRating(input: CreatePlayStoreRatingInput): PlayStoreRating {
  const nowIso = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 8);
  const cleanTitle = input.title.trim().slice(0, PLAY_STORE_RATING_LIMITS.titleMax);
  const cleanComment = input.comment.trim().slice(0, PLAY_STORE_RATING_LIMITS.commentMax);
  const cleanAuthor =
    input.authorName.trim().slice(0, PLAY_STORE_RATING_LIMITS.authorNameMax) || 'VOYEXA Traveller';
  const rawHandle = input.authorHandle.trim();
  const cleanHandle = (rawHandle.startsWith('@') ? rawHandle : `@${rawHandle || 'traveller'}`)
    .replace(/\s+/g, '')
    .slice(0, PLAY_STORE_RATING_LIMITS.authorHandleMax);
  const cleanVersion =
    (input.appVersion?.trim() || PLAY_STORE_CURRENT_APP_VERSION).slice(
      0,
      PLAY_STORE_RATING_LIMITS.appVersionMax
    );
  const cleanDevice = (input.deviceLabel?.trim() || 'Android Device').slice(
    0,
    PLAY_STORE_RATING_LIMITS.deviceLabelMax
  );
  const cleanReviewId = (
    input.playStoreReviewId?.trim() || `gp-community-${Date.now()}-${suffix}`
  ).slice(0, PLAY_STORE_RATING_LIMITS.playStoreReviewIdMax);

  return {
    id: `play-rating-${Date.now()}-${suffix}`,
    authorId: input.authorId.trim().slice(0, 128) || 'local-traveller',
    authorName: cleanAuthor,
    authorHandle: cleanHandle,
    starRating: clampStarRating(input.starRating),
    title: cleanTitle || `${clampStarRating(input.starRating)}-Star Play Store Review`,
    comment: cleanComment,
    appVersion: cleanVersion,
    deviceLabel: cleanDevice,
    playStoreReviewId: cleanReviewId,
    verificationSource: input.verificationSource ?? 'Play Store Community Share',
    helpfulCount: 0,
    helpfulByMe: false,
    sharedToFeed: Boolean(input.sharedToFeed),
    reported: false,
    createdAt: nowIso,
  };
}

export function calculatePlayStoreRatingsSummary(
  ratings: readonly PlayStoreRating[]
): PlayStoreRatingsSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (ratings.length === 0) {
    return { averageRating: 0, totalRatings: 0, distribution };
  }

  let totalScore = 0;
  for (const r of ratings) {
    const stars = clampStarRating(r.starRating);
    distribution[stars] += 1;
    totalScore += stars;
  }

  return {
    averageRating: Number((totalScore / ratings.length).toFixed(1)),
    totalRatings: ratings.length,
    distribution,
  };
}

export function mergePlayStoreRatings(
  primary: readonly PlayStoreRating[],
  secondary: readonly PlayStoreRating[]
): PlayStoreRating[] {
  const seenIds = new Set<string>();
  const seenReviewIds = new Set<string>();
  const merged: PlayStoreRating[] = [];

  for (const item of [...primary, ...secondary]) {
    if (seenIds.has(item.id) || seenReviewIds.has(item.playStoreReviewId)) {
      continue;
    }
    seenIds.add(item.id);
    seenReviewIds.add(item.playStoreReviewId);
    merged.push(item);
  }

  return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function buildCommunityPostFromPlayStoreRating(
  rating: PlayStoreRating,
  destinationId = 'kyoto'
): CommunityPost {
  const stars = formatStarGlyphs(rating.starRating);
  const caption = [
    `[Play Store Rating · ${stars} ${rating.starRating}/5] ${rating.title}`,
    rating.comment,
    `App v${rating.appVersion} · ${rating.deviceLabel} · ${rating.verificationSource}`,
  ].join('\n\n');

  return {
    id: `post-play-${rating.id}`,
    authorId: rating.authorId,
    authorName: rating.authorName,
    authorHandle: rating.authorHandle,
    authorLocation: 'Google Play Store',
    destinationId,
    caption: caption.slice(0, 1200),
    isHiddenGem: false,
    photos: [],
    likes: 0,
    likedByMe: false,
    comments: [],
    createdAt: rating.createdAt,
    reported: false,
  };
}

export function loadStoredPlayStoreRatings(): PlayStoreRating[] {
  if (typeof window === 'undefined') return [...SEED_PLAY_STORE_RATINGS];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...SEED_PLAY_STORE_RATINGS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...SEED_PLAY_STORE_RATINGS];
    return mergePlayStoreRatings(parsed as PlayStoreRating[], SEED_PLAY_STORE_RATINGS);
  } catch {
    return [...SEED_PLAY_STORE_RATINGS];
  }
}

export function saveStoredPlayStoreRatings(ratings: readonly PlayStoreRating[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings.slice(0, 100)));
  } catch {
    // Ignore storage quota issues in sandbox browsers
  }
}
