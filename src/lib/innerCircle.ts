import { CommunityPost, Destination, Place } from '../types/voyexa';

export interface WeeklyDispatch {
  issueNumber: number;
  weekLabel: string;
  hiddenGemDestination: Destination;
  hiddenGemPlace: Place | null;
  spotlightPost: CommunityPost | null;
  offlineAiTip: string;
  aiTipDestinationName: string;
}

const OFFLINE_CURATED_AI_TIPS: Record<string, string> = {
  kyoto:
    'Walk Philosopher’s Path starting near Ginkaku-ji before 08:30, then slip into Honen-in’s mossy thatched gate for fifteen quiet minutes before neighborhood tea houses open.',
  ella:
    'Board the second-class Kandy-to-Ella hill train with an open window seat on the right side for sweeping valley vistas, and walk to Nine Arches Bridge via the shaded forest footpath after 16:00.',
  lisbon:
    'Skip the crowded mid-day Tram 28 queue by riding eastbound from Martim Moniz before 08:00, then pause at Miradouro da Graça with a warm pastel de nata and bica.',
  santorini:
    'Trade Oia’s sunset bottleneck for Pyrgos Kallistis—climb the quiet medieval kasteli alleys one hour before dusk for 360-degree caldera views without the crowds.',
  bali:
    'Visit Sidemen Valley’s terraced rice paths at sunrise before heading to Ubud’s back-lane warungs; carry small IDR notes for community temple sarong rentals.',
  marrakech:
    'Start your medina walk right after breakfast when spice souks are calm and artisans open their shutters, then rest inside a shaded courtyard riad during peak afternoon heat.',
  reykjavik:
    'Pack a windproof shell even on clear mornings and check official road-condition updates before heading toward the Snæfellsnes Peninsula or southern waterfalls.',
  'cape-town':
    'Check Table Mountain’s morning cableway weather status early; if the "tablecloth" cloud rolls in, pivot to Kirstenbosch’s elevated canopy walkway and Kalk Bay’s harbor cafes.',
  cusco:
    'Spend your first 48 hours walking gently around San Blas at altitude with coca or muña tea before attempting high-elevation Sacred Valley trails.',
  queenstown:
    'Drive the Glenorchy lakeside road in early morning light when Lake Wakatipu mirrors the Remarkables, and book lakeside picnic provisions in town the night before.',
  banff:
    'Use official Parks Canada Roam transit shuttles for Moraine Lake and Lake Louise to avoid dawn parking stress, and pack layers for rapid mountain temperature swings.',
  amalfi:
    'Travel between coastal villages by public ferry instead of cliffside buses to enjoy sea views and skip summer hairpin traffic—Ravello’s cliff gardens stay noticeably cooler at midday.',
};

function getIsoWeekNumber(date: Date): number {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function formatWeekOfLabel(date: Date): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return `Week of ${utc.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })}`;
}

/**
 * Deterministically builds the VOYEXA Inner Circle Weekly Curated Dispatch
 * 100% offline from existing editorial destinations, places, and community stories.
 */
export function buildWeeklyDispatch(
  destinations: Destination[],
  places: Place[],
  posts: CommunityPost[],
  referenceDate = new Date()
): WeeklyDispatch {
  const weekNumber = getIsoWeekNumber(referenceDate);
  const yearOffset = Math.max(0, referenceDate.getUTCFullYear() - 2026) * 52;
  const issueNumber = yearOffset + weekNumber;

  const safeDestinations = destinations.length > 0 ? destinations : [];
  const gemIndex = safeDestinations.length > 0 ? issueNumber % safeDestinations.length : 0;
  const hiddenGemDestination = safeDestinations[gemIndex];

  const publishedForDest = places.filter(
    (p) => p.destinationId === hiddenGemDestination?.id && p.listingStatus === 'Published'
  );
  const hiddenGemPlace =
    publishedForDest.find((p) => p.category === 'Hidden Gem') ??
    publishedForDest[0] ??
    null;

  // Pick a compelling Community Spotlight (prefer non-reported Hidden Gem posts with highest likes)
  const cleanPosts = posts.filter((p) => !p.reported);
  const sortedSpotlight = [...cleanPosts].sort((a, b) => {
    const gemWeight = Number(Boolean(b.isHiddenGem)) - Number(Boolean(a.isHiddenGem));
    if (gemWeight !== 0) return gemWeight;
    return b.likes - a.likes;
  });
  const spotlightPost = sortedSpotlight[0] ?? null;

  const destId = hiddenGemDestination?.id ?? '';
  const offlineAiTip =
    OFFLINE_CURATED_AI_TIPS[destId] ??
    `Explore ${hiddenGemDestination?.name ?? 'your next destination'} early in the morning before peak foot traffic, keep offline map sectors cached in VOYEXA, and verify local seasonal hours ahead of arrival.`;

  return {
    issueNumber,
    weekLabel: formatWeekOfLabel(referenceDate),
    hiddenGemDestination,
    hiddenGemPlace,
    spotlightPost,
    offlineAiTip,
    aiTipDestinationName: hiddenGemDestination?.name ?? 'Global',
  };
}
