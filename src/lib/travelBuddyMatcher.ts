import { SEED_TRAVELLERS } from '../data/catalog';
import { calculateAge } from './storage';
import { computeTravelDnaProfile, TravelDnaModel } from './travelDna';
import { VibeQuizAnswers } from './vibeQuiz';
import { Destination, TravellerPersona, Trip, UserProfile } from '../types/voyexa';

export interface BuddyUpcomingTrip {
  destinationId: string;
  destinationName: string;
  departureDate: string;
  returnDate: string;
  windowLabel: string;
}

export interface TravelBuddyMatch {
  persona: TravellerPersona;
  travelDnaTitle: string;
  travelDnaCode: string;
  sameTravelDna: boolean;
  overlappingTrips: Array<{
    destinationId: string;
    destinationName: string;
    windowLabel: string;
  }>;
  upcomingTrips: BuddyUpcomingTrip[];
  matchReasons: string[];
  matchScore: number;
}

export interface TravelBuddyMatcherResult {
  userDna: TravelDnaModel;
  userIsMinor: boolean;
  matches: TravelBuddyMatch[];
  blockedCrossAgeCount: number;
}

interface SeedBuddyProfile {
  travelDnaTitle: string;
  travelDnaCode: string;
  upcomingTrips: BuddyUpcomingTrip[];
}

/**
 * Deterministic prototype Travel DNA & upcoming trip schedule for the
 * VOYEXA community seed users (Amaya, Kenji, Lucía, Tom).
 * Runs 100% offline at $0.00 cost without requiring Cloud Functions.
 */
const SEED_BUDDY_PROFILES: Record<string, SeedBuddyProfile> = {
  'trav-amaya': {
    travelDnaTitle: 'The Culinary Connoisseur',
    travelDnaCode: 'DNA · GASTRONOME',
    upcomingTrips: [
      {
        destinationId: 'kyoto',
        destinationName: 'Kyoto',
        departureDate: '2026-12-10',
        returnDate: '2026-12-22',
        windowLabel: 'Dec 2026',
      },
      {
        destinationId: 'ella',
        destinationName: 'Ella',
        departureDate: '2027-02-05',
        returnDate: '2027-02-14',
        windowLabel: 'Feb 2027',
      },
    ],
  },
  'trav-kenji': {
    travelDnaTitle: 'The Cultural Explorer',
    travelDnaCode: 'DNA · CULTURA',
    upcomingTrips: [
      {
        destinationId: 'kyoto',
        destinationName: 'Kyoto',
        departureDate: '2026-12-01',
        returnDate: '2026-12-31',
        windowLabel: 'Dec 2026',
      },
      {
        destinationId: 'lisbon',
        destinationName: 'Lisbon',
        departureDate: '2027-03-10',
        returnDate: '2027-03-20',
        windowLabel: 'Mar 2027',
      },
    ],
  },
  'trav-lucia': {
    travelDnaTitle: 'The Alpine Wanderer',
    travelDnaCode: 'DNA · ALTITUDE',
    upcomingTrips: [
      {
        destinationId: 'cusco',
        destinationName: 'Cusco & Sacred Valley',
        departureDate: '2026-12-14',
        returnDate: '2026-12-28',
        windowLabel: 'Dec 2026',
      },
      {
        destinationId: 'banff',
        destinationName: 'Banff',
        departureDate: '2027-01-18',
        returnDate: '2027-01-27',
        windowLabel: 'Jan 2027',
      },
    ],
  },
  'trav-tom': {
    travelDnaTitle: 'The Ocean Nomad',
    travelDnaCode: 'DNA · PELAGIC',
    upcomingTrips: [
      {
        destinationId: 'santorini',
        destinationName: 'Santorini',
        departureDate: '2026-12-12',
        returnDate: '2026-12-21',
        windowLabel: 'Dec 2026',
      },
      {
        destinationId: 'amalfi',
        destinationName: 'Amalfi Coast',
        departureDate: '2027-04-08',
        returnDate: '2027-04-17',
        windowLabel: 'Apr 2027',
      },
    ],
  },
};

export function isMinorTraveller(
  dob: string,
  explicitMinorFlag?: boolean
): boolean {
  if (explicitMinorFlag === true) return true;
  const age = calculateAge(dob);
  if (age === null) return true; // Fail closed when DOB is missing/invalid
  return age < 18;
}

/**
 * Permanent Rule #7 (Child Safety):
 * Strictly blocks adult-to-minor and minor-to-adult buddy matching with zero opt-in bypass.
 */
export function isChildSafetyCompatibleForMatching(
  userDob: string,
  candidate: Pick<TravellerPersona, 'dob' | 'isMinor'>
): boolean {
  const userIsMinor = isMinorTraveller(userDob);
  const candidateIsMinor = isMinorTraveller(candidate.dob, candidate.isMinor);
  // Adult (18+) can NEVER match with minor (<18); minor (<18) can NEVER match with adult (18+)
  return userIsMinor === candidateIsMinor;
}

function datesOverlapOrSameMonth(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  if (!startA || !endA || !startB || !endB) return false;
  // Direct date interval overlap
  if (startA <= endB && startB <= endA) return true;
  // Same departure YYYY-MM month window (e.g. both visiting Kyoto in December 2026)
  return startA.slice(0, 7) === startB.slice(0, 7);
}

export interface FindTravelBuddyMatchesInput {
  profile: UserProfile;
  userTrips: Trip[];
  destinations: Destination[];
  vibeAnswers: VibeQuizAnswers | null;
  candidates?: TravellerPersona[];
}

/**
 * Matches the signed-in traveller against compatible VOYEXA community travellers
 * using Travel DNA parity and overlapping upcoming trip destinations.
 * Enforces Permanent Rule #7 child-safety separation with zero bypass.
 */
export function findTravelBuddyMatches(
  input: FindTravelBuddyMatchesInput
): TravelBuddyMatcherResult {
  const {
    profile,
    userTrips,
    destinations,
    vibeAnswers,
    candidates = SEED_TRAVELLERS,
  } = input;

  const userDna = computeTravelDnaProfile({
    profile,
    trips: userTrips,
    destinations,
    vibeAnswers,
  });

  const userIsMinor = isMinorTraveller(profile.dob);
  const destById = new Map(destinations.map((d) => [d.id, d]));

  let blockedCrossAgeCount = 0;
  const matches: TravelBuddyMatch[] = [];

  for (const candidate of candidates) {
    if (candidate.id === profile.id) continue;

    // Permanent Rule #7: hard block adult <-> minor matching
    if (!isChildSafetyCompatibleForMatching(profile.dob, candidate)) {
      blockedCrossAgeCount += 1;
      continue;
    }

    // Minor accounts do not expose direct buddy discovery against seed adults/minors
    if (userIsMinor) {
      blockedCrossAgeCount += 1;
      continue;
    }

    const seedMeta = SEED_BUDDY_PROFILES[candidate.id] ?? {
      travelDnaTitle: 'The Global Pathfinder',
      travelDnaCode: 'DNA · COMPASS',
      upcomingTrips: [],
    };

    const sameTravelDna =
      seedMeta.travelDnaTitle.toLowerCase() === userDna.title.toLowerCase();

    const overlappingTrips: TravelBuddyMatch['overlappingTrips'] = [];
    for (const buddyTrip of seedMeta.upcomingTrips) {
      const hasOverlap = userTrips.some((uTrip) => {
        const sameDest =
          uTrip.destinationId.toLowerCase() === buddyTrip.destinationId.toLowerCase() ||
          (destById.get(uTrip.destinationId)?.name.toLowerCase() ===
            buddyTrip.destinationName.toLowerCase());
        if (!sameDest) return false;
        return datesOverlapOrSameMonth(
          uTrip.departureDate,
          uTrip.returnDate,
          buddyTrip.departureDate,
          buddyTrip.returnDate
        );
      });

      if (hasOverlap) {
        overlappingTrips.push({
          destinationId: buddyTrip.destinationId,
          destinationName: buddyTrip.destinationName,
          windowLabel: buddyTrip.windowLabel,
        });
      }
    }

    const matchReasons: string[] = [];
    let matchScore = 62;

    if (sameTravelDna) {
      matchScore += 22;
      matchReasons.push(`Shared Travel DNA: ${seedMeta.travelDnaTitle}`);
    }
    if (overlappingTrips.length > 0) {
      matchScore += 16;
      const first = overlappingTrips[0];
      matchReasons.push(`Overlapping trip: ${first.destinationName} (${first.windowLabel})`);
    }
    if (matchReasons.length === 0) {
      const nextStop = seedMeta.upcomingTrips[0];
      matchReasons.push(
        nextStop
          ? `Complementary explorer · Heading to ${nextStop.destinationName} (${nextStop.windowLabel})`
          : `Verified community explorer based in ${candidate.homeCountry}`
      );
    }

    matches.push({
      persona: candidate,
      travelDnaTitle: seedMeta.travelDnaTitle,
      travelDnaCode: seedMeta.travelDnaCode,
      sameTravelDna,
      overlappingTrips,
      upcomingTrips: seedMeta.upcomingTrips,
      matchReasons,
      matchScore: Math.min(99, matchScore),
    });
  }

  matches.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return b.persona.followersCount - a.persona.followersCount;
  });

  return {
    userDna,
    userIsMinor,
    matches,
    blockedCrossAgeCount,
  };
}
