import {
  CommunityPost,
  Destination,
  Expense,
  GlobalMission,
  Place,
  Trip,
  UserProfile,
  WeeklyIntelligenceReport,
} from '../types/voyexa';
import { computeTravelDnaProfile } from './travelDna';
import { loadVibeQuizAnswers } from './vibeQuiz';

export interface GenerateIntelligenceReportInput {
  profile: UserProfile;
  trips: Trip[];
  expenses: Expense[];
  destinations: Destination[];
  places: Place[];
  savedPlaceIds: string[];
  posts: CommunityPost[];
  missions: GlobalMission[];
  now?: Date;
}

export function getLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateUtc(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Selects the user's primary focus trip:
 * 1) Nearest ongoing or upcoming trip
 * 2) Otherwise the most recently completed trip
 */
export function selectFocusTripForIntelligence(trips: Trip[], todayDateKey: string): Trip | null {
  if (!Array.isArray(trips) || trips.length === 0) return null;

  const upcomingOrOngoing = trips
    .filter((t) => t.returnDate >= todayDateKey)
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate));

  if (upcomingOrOngoing.length > 0) {
    return upcomingOrOngoing[0];
  }

  return [...trips].sort((a, b) => b.departureDate.localeCompare(a.departureDate))[0];
}

/**
 * Returns true if the cached IndexedDB Weekly Intelligence Report needs a daily refresh.
 * Refreshes once per calendar day (not on every app open) or when no cached report exists.
 */
export function shouldRefreshWeeklyIntelligenceReport(
  cached: WeeklyIntelligenceReport | null | undefined,
  trips: Trip[],
  todayDateKey: string = getLocalDateKey()
): boolean {
  if (!Array.isArray(trips) || trips.length === 0) return false;
  if (!cached) return true;
  if (cached.generatedDateKey !== todayDateKey) return true;
  // Also refresh if the cached focus trip was deleted by the user
  if (!trips.some((t) => t.id === cached.focusTripId)) return true;
  return false;
}

/**
 * Computes a 100% client-side, deterministic Weekly Travel Intelligence Report
 * using strictly the user's own local trips, expenses, Travel DNA, catalog places, and community activity.
 * Zero external APIs. Zero fabricated metrics.
 */
export function generateWeeklyIntelligenceReport(
  input: GenerateIntelligenceReportInput
): WeeklyIntelligenceReport | null {
  const now = input.now ?? new Date();
  const todayDateKey = getLocalDateKey(now);
  const focusTrip = selectFocusTripForIntelligence(input.trips, todayDateKey);
  if (!focusTrip) return null;

  const dest = input.destinations.find((d) => d.id === focusTrip.destinationId);
  const destName = dest?.name ?? focusTrip.name;

  // 1. Trip Countdown
  const todayUtc = parseIsoDateUtc(todayDateKey) ?? Date.now();
  const depUtc = parseIsoDateUtc(focusTrip.departureDate) ?? todayUtc;
  const retUtc = parseIsoDateUtc(focusTrip.returnDate) ?? depUtc;
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysUntil = Math.round((depUtc - todayUtc) / msPerDay);

  let countdownStatus: 'upcoming' | 'ongoing' | 'past' = 'upcoming';
  let countdownHeadline = '';
  let countdownDetail = '';

  if (todayUtc < depUtc) {
    countdownStatus = 'upcoming';
    countdownHeadline =
      daysUntil === 1
        ? `Your ${destName} trip is tomorrow!`
        : `Your ${destName} trip is ${daysUntil} days away!`;
    countdownDetail = `Departing ${focusTrip.departureDate} · Returning ${focusTrip.returnDate}`;
  } else if (todayUtc >= depUtc && todayUtc <= retUtc) {
    countdownStatus = 'ongoing';
    const currentDay = Math.max(1, Math.round((todayUtc - depUtc) / msPerDay) + 1);
    countdownHeadline = `You're on Day ${currentDay} of your ${destName} trip!`;
    countdownDetail = `Active trip window: ${focusTrip.departureDate} to ${focusTrip.returnDate}`;
  } else {
    countdownStatus = 'past';
    const daysAgo = Math.max(1, Math.round((todayUtc - retUtc) / msPerDay));
    countdownHeadline = `Your ${destName} trip wrapped ${daysAgo} day${daysAgo === 1 ? '' : 's'} ago.`;
    countdownDetail = `Completed ${focusTrip.returnDate} · Ready to plan your next itinerary.`;
  }

  // 2. Budget Insight (strictly from the user's logged expenses for this trip)
  const tripExpenses = (Array.isArray(input.expenses) ? input.expenses : []).filter(
    (e) => e.tripId === focusTrip.id
  );
  const spentAmount = Number(
    tripExpenses.reduce((sum, exp) => sum + (Number(exp.amountConverted) || 0), 0).toFixed(2)
  );
  const budgetLimit = Math.max(0, Number(focusTrip.budgetLimit) || 0);
  const remainingAmount = Number(Math.max(0, budgetLimit - spentAmount).toFixed(2));
  const spentPercent =
    budgetLimit > 0 ? Math.min(999, Math.round((spentAmount / budgetLimit) * 100)) : 0;

  let budgetHeadline = '';
  let budgetDetail = '';
  if (budgetLimit <= 0) {
    budgetHeadline = `Logged ${focusTrip.currency} ${spentAmount.toLocaleString()} for ${destName}.`;
    budgetDetail = 'Set a trip budget limit in My Trips to track spending percentage.';
  } else if (spentAmount === 0) {
    budgetHeadline = `You've spent 0% of your ${destName} budget. ${focusTrip.currency} ${remainingAmount.toLocaleString()} left.`;
    budgetDetail = `0 expenses logged against your ${focusTrip.currency} ${budgetLimit.toLocaleString()} budget.`;
  } else if (spentAmount > budgetLimit) {
    const overBy = Number((spentAmount - budgetLimit).toFixed(2));
    budgetHeadline = `You've spent ${spentPercent}% of your ${destName} budget (${focusTrip.currency} ${overBy.toLocaleString()} over limit).`;
    budgetDetail = `${focusTrip.currency} ${spentAmount.toLocaleString()} logged across ${tripExpenses.length} expense${tripExpenses.length === 1 ? '' : 's'}.`;
  } else {
    budgetHeadline = `You've spent ${spentPercent}% of your ${destName} budget. Here's what's left.`;
    budgetDetail = `${focusTrip.currency} ${remainingAmount.toLocaleString()} remaining of ${focusTrip.currency} ${budgetLimit.toLocaleString()} (${tripExpenses.length} logged expense${tripExpenses.length === 1 ? '' : 's'}).`;
  }

  // 3. DNA Insight (reuses deterministic offline Travel DNA + unsaved curated catalog places)
  const dna = computeTravelDnaProfile({
    profile: input.profile,
    trips: input.trips,
    destinations: input.destinations,
    vibeAnswers: loadVibeQuizAnswers(),
  });

  const savedSet = new Set(input.savedPlaceIds);
  const publishedPlaces = (Array.isArray(input.places) ? input.places : []).filter(
    (p) => p.listingStatus === 'Published' && !savedSet.has(p.id)
  );

  // Prioritize unsaved places in the focus destination first, then fallback to other published places
  const destMatches = publishedPlaces.filter((p) => p.destinationId === focusTrip.destinationId);
  const otherMatches = publishedPlaces.filter((p) => p.destinationId !== focusTrip.destinationId);
  const recommendedPlaces = [...destMatches, ...otherMatches].slice(0, 2);

  const recommendedPlaceIds = recommendedPlaces.map((p) => p.id);
  const recommendedPlaceNames = recommendedPlaces.map((p) => p.name);
  const dnaHeadline =
    recommendedPlaces.length > 0
      ? `Based on your Travel DNA (${dna.title}), here ${recommendedPlaces.length === 1 ? 'is 1 new place' : `are ${recommendedPlaces.length} new places`} you might love.`
      : `Your Travel DNA is ${dna.title} — you've already bookmarked our top curated picks for ${destName}.`;

  // 4. Community Insight (counts real unique authors/mission creators in local community data)
  const uniqueTravellerIds = new Set<string>();
  for (const post of Array.isArray(input.posts) ? input.posts : []) {
    if (post.destinationId === focusTrip.destinationId && post.authorId !== input.profile.id) {
      uniqueTravellerIds.add(post.authorId);
    }
  }
  for (const mission of Array.isArray(input.missions) ? input.missions : []) {
    if (
      mission.destinationId === focusTrip.destinationId &&
      mission.creatorId !== input.profile.id
    ) {
      uniqueTravellerIds.add(mission.creatorId);
    }
  }
  const travellerCount = uniqueTravellerIds.size;
  const communityHeadline =
    travellerCount === 0
      ? `Be the first traveller to post a mission or story for ${destName} this month.`
      : `${travellerCount} traveller${travellerCount === 1 ? ' is' : 's are'} heading to or sharing tips for ${destName} this month.`;
  const communityDetail =
    travellerCount === 0
      ? 'Open the Global Missions Board to find a coffee chat, hike, or local guide.'
      : 'Based on active local community stories and Missions Board posts.';

  const aiRecommendationPrompt = `My Travel DNA is "${dna.title}" and my focus trip is ${destName} (${focusTrip.departureDate} to ${focusTrip.returnDate}, budget ${focusTrip.currency} ${budgetLimit}, ${spentPercent}% spent so far). Suggest 3 tailored, practical itinerary tips and hidden gems for ${destName} without fabricating live prices or confirmed bookings.`;

  return {
    generatedDateKey: todayDateKey,
    generatedAt: now.toISOString(),
    focusTripId: focusTrip.id,
    focusDestinationId: focusTrip.destinationId,
    focusDestinationName: destName,
    tripCountdown: {
      daysUntil,
      status: countdownStatus,
      headline: countdownHeadline,
      detail: countdownDetail,
    },
    budgetInsight: {
      spentPercent,
      spentAmount,
      remainingAmount,
      budgetLimit,
      currency: focusTrip.currency,
      headline: budgetHeadline,
      detail: budgetDetail,
    },
    dnaInsight: {
      archetypeTitle: dna.title,
      recommendedPlaceIds,
      recommendedPlaceNames,
      headline: dnaHeadline,
    },
    communityInsight: {
      travellerCount,
      destinationName: destName,
      headline: communityHeadline,
      detail: communityDetail,
    },
    aiRecommendationPrompt,
  };
}
