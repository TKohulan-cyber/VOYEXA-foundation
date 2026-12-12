import { TravelAchievement } from './achievements';
import {
  Destination,
  JourneyContinentBreakdown,
  JourneyContinentName,
  MemberJourneySummary,
  Trip,
} from '../types/voyexa';

export const JOURNEY_CONTINENT_ORDER: JourneyContinentName[] = [
  'Asia',
  'Europe',
  'Africa',
  'South America',
  'North America',
  'Oceania',
];

const COUNTRY_TO_CONTINENT: Record<string, JourneyContinentName> = {
  // Asia
  japan: 'Asia',
  'sri lanka': 'Asia',
  maldives: 'Asia',
  indonesia: 'Asia',
  singapore: 'Asia',
  thailand: 'Asia',
  vietnam: 'Asia',
  india: 'Asia',
  'south korea': 'Asia',
  korea: 'Asia',
  china: 'Asia',
  malaysia: 'Asia',
  philippines: 'Asia',
  nepal: 'Asia',
  jordan: 'Asia',
  uae: 'Asia',
  'united arab emirates': 'Asia',
  oman: 'Asia',
  cambodia: 'Asia',
  // Europe
  greece: 'Europe',
  france: 'Europe',
  portugal: 'Europe',
  iceland: 'Europe',
  italy: 'Europe',
  spain: 'Europe',
  switzerland: 'Europe',
  austria: 'Europe',
  germany: 'Europe',
  'united kingdom': 'Europe',
  uk: 'Europe',
  england: 'Europe',
  scotland: 'Europe',
  ireland: 'Europe',
  netherlands: 'Europe',
  norway: 'Europe',
  sweden: 'Europe',
  croatia: 'Europe',
  czechia: 'Europe',
  'czech republic': 'Europe',
  turkey: 'Europe',
  // Africa
  'south africa': 'Africa',
  morocco: 'Africa',
  kenya: 'Africa',
  tanzania: 'Africa',
  botswana: 'Africa',
  egypt: 'Africa',
  namibia: 'Africa',
  seychelles: 'Africa',
  rwanda: 'Africa',
  madagascar: 'Africa',
  // South America
  peru: 'South America',
  argentina: 'South America',
  brazil: 'South America',
  chile: 'South America',
  colombia: 'South America',
  ecuador: 'South America',
  bolivia: 'South America',
  uruguay: 'South America',
  // North America
  'united states': 'North America',
  usa: 'North America',
  canada: 'North America',
  mexico: 'North America',
  'costa rica': 'North America',
  jamaica: 'North America',
  panama: 'North America',
  // Oceania
  'new zealand': 'Oceania',
  australia: 'Oceania',
  fiji: 'Oceania',
  'french polynesia': 'Oceania',
  tahiti: 'Oceania',
  samoa: 'Oceania',
};

const CITY_KEYWORD_TO_COUNTRY: Array<{ pattern: RegExp; country: string }> = [
  { pattern: /\b(italy|rome|florence|venice|milan|amalfi|positano|capri|tuscany)\b/i, country: 'Italy' },
  { pattern: /\b(japan|kyoto|tokyo|osaka|shirakawa)\b/i, country: 'Japan' },
  { pattern: /\b(france|paris|nice|provence|lyon)\b/i, country: 'France' },
  { pattern: /\b(greece|santorini|athens|crete|mykonos)\b/i, country: 'Greece' },
  { pattern: /\b(portugal|lisbon|porto|douro)\b/i, country: 'Portugal' },
  { pattern: /\b(switzerland|zurich|zermatt|geneva|alps|st\.?\s*moritz)\b/i, country: 'Switzerland' },
  { pattern: /\b(austria|vienna|hallstatt|salzburg)\b/i, country: 'Austria' },
  { pattern: /\b(spain|barcelona|madrid|seville|mallorca)\b/i, country: 'Spain' },
  { pattern: /\b(london|edinburgh|uk|united kingdom|scotland)\b/i, country: 'United Kingdom' },
  { pattern: /\b(iceland|reykjavik|reykjavík)\b/i, country: 'Iceland' },
  { pattern: /\b(sri lanka|ella|colombo|kandy|galle)\b/i, country: 'Sri Lanka' },
  { pattern: /\b(maldives|malé|male)\b/i, country: 'Maldives' },
  { pattern: /\b(bali|ubud|indonesia)\b/i, country: 'Indonesia' },
  { pattern: /\b(singapore)\b/i, country: 'Singapore' },
  { pattern: /\b(thailand|bangkok|chiang mai|phuket)\b/i, country: 'Thailand' },
  { pattern: /\b(peru|cusco|machu picchu|lima)\b/i, country: 'Peru' },
  { pattern: /\b(argentina|buenos aires|patagonia)\b/i, country: 'Argentina' },
  { pattern: /\b(brazil|rio|sao paulo)\b/i, country: 'Brazil' },
  { pattern: /\b(chile|santiago|atacama)\b/i, country: 'Chile' },
  { pattern: /\b(south africa|cape town|kruger)\b/i, country: 'South Africa' },
  { pattern: /\b(kenya|maasai mara|masai mara|nairobi)\b/i, country: 'Kenya' },
  { pattern: /\b(tanzania|serengeti|zanzibar)\b/i, country: 'Tanzania' },
  { pattern: /\b(morocco|marrakech|fes)\b/i, country: 'Morocco' },
  { pattern: /\b(new zealand|queenstown|auckland)\b/i, country: 'New Zealand' },
  { pattern: /\b(australia|sydney|melbourne)\b/i, country: 'Australia' },
  { pattern: /\b(usa|united states|new york|sedona|california|hawaii)\b/i, country: 'United States' },
  { pattern: /\b(canada|vancouver|banff|toronto|montreal)\b/i, country: 'Canada' },
  { pattern: /\b(mexico|oaxaca|cdmx|tulum)\b/i, country: 'Mexico' },
];

/**
 * Pure inclusive day-count between YYYY-MM-DD departure and return dates.
 */
export function calculateTripDays(departureDate: string, returnDate: string): number {
  const start = new Date(`${departureDate}T00:00:00`);
  const end = new Date(`${returnDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 1;
  }
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(365, diff));
}

export function resolveContinentForCountry(
  country: string,
  fallbackRegion?: Destination['region']
): JourneyContinentName {
  const normalized = country.trim().toLowerCase();
  const direct = COUNTRY_TO_CONTINENT[normalized];
  if (direct) return direct;

  if (fallbackRegion === 'Asia') return 'Asia';
  if (fallbackRegion === 'Europe') return 'Europe';
  if (fallbackRegion === 'Africa') return 'Africa';
  if (fallbackRegion === 'Oceania') return 'Oceania';
  if (fallbackRegion === 'Americas') return 'South America';
  return 'Europe';
}

function resolveTripCountryAndContinent(
  trip: Trip,
  destinationById: Map<string, Destination>
): { country: string; continent: JourneyContinentName } | null {
  const dest = destinationById.get(trip.destinationId);
  if (dest) {
    return {
      country: dest.country,
      continent: resolveContinentForCountry(dest.country, dest.region),
    };
  }

  // Fallback for bespoke/AI-generated trips outside the 12-city offline catalog
  const textToScan = `${trip.name} ${trip.notes || ''} ${trip.destinationId}`.trim();
  for (const rule of CITY_KEYWORD_TO_COUNTRY) {
    if (rule.pattern.test(textToScan)) {
      return {
        country: rule.country,
        continent: resolveContinentForCountry(rule.country),
      };
    }
  }
  return null;
}

/**
 * Computes the 100% offline Member's Journey Map summary for the Profile tab.
 */
export function computeMemberJourneyMap(params: {
  trips: Trip[];
  destinations: Destination[];
  achievements?: TravelAchievement[];
}): MemberJourneySummary {
  const { trips, destinations, achievements = [] } = params;
  const destinationById = new Map<string, Destination>();
  for (const dest of destinations) {
    destinationById.set(dest.id, dest);
  }

  const countriesByContinent = new Map<JourneyContinentName, Set<string>>();
  const tripsByContinent = new Map<JourneyContinentName, number>();
  for (const cont of JOURNEY_CONTINENT_ORDER) {
    countriesByContinent.set(cont, new Set<string>());
    tripsByContinent.set(cont, 0);
  }

  const uniqueCountries = new Set<string>();
  let totalDaysTraveled = 0;

  for (const trip of trips) {
    totalDaysTraveled += calculateTripDays(trip.departureDate, trip.returnDate);
    const resolved = resolveTripCountryAndContinent(trip, destinationById);
    if (!resolved) continue;
    uniqueCountries.add(resolved.country);
    countriesByContinent.get(resolved.continent)?.add(resolved.country);
    tripsByContinent.set(
      resolved.continent,
      (tripsByContinent.get(resolved.continent) ?? 0) + 1
    );
  }

  const maxCountriesOnAnyContinent = Math.max(
    1,
    ...JOURNEY_CONTINENT_ORDER.map((c) => countriesByContinent.get(c)?.size ?? 0)
  );

  const continentBreakdown: JourneyContinentBreakdown[] = JOURNEY_CONTINENT_ORDER.map((continent) => {
    const countrySet = countriesByContinent.get(continent) ?? new Set<string>();
    const countriesCount = countrySet.size;
    const tripsCount = tripsByContinent.get(continent) ?? 0;
    const progressPercent =
      countriesCount === 0
        ? 0
        : Math.max(18, Math.round((countriesCount / Math.max(3, maxCountriesOnAnyContinent)) * 100));

    return {
      continent,
      countriesCount,
      tripsCount,
      countryNames: Array.from(countrySet).sort(),
      progressPercent: Math.min(100, progressPercent),
    };
  });

  const exploredContinents = continentBreakdown.filter((item) => item.countriesCount > 0);
  const unexploredContinents = continentBreakdown.filter((item) => item.countriesCount === 0);

  const unlockedBadges = achievements.filter((a) => a.earned);
  const latestBadge =
    unlockedBadges.length > 0 ? unlockedBadges[unlockedBadges.length - 1] : null;

  // Choose next challenge continent cleanly (prefer South America -> Europe -> Asia -> Africa -> Oceania -> North America)
  const challengePriority: JourneyContinentName[] = [
    'South America',
    'Europe',
    'Asia',
    'Africa',
    'Oceania',
    'North America',
  ];
  const suggestedContinent =
    challengePriority.find((c) => unexploredContinents.some((u) => u.continent === c)) ??
    'South America';

  let headline: string;
  let detail: string;

  if (trips.length === 0) {
    headline = `Begin your VOYEXA atlas. Your next challenge: ${suggestedContinent}.`;
    detail =
      'Plan your first itinerary using Tell Us Where to Begin or explore an Editorial Collection to stamp your first country and continent.';
  } else if (unexploredContinents.length === 0) {
    headline = latestBadge
      ? `You've unlocked the ${latestBadge.title} badge. All 6 continents explored!`
      : 'All 6 inhabited continents explored!';
    detail = `You've logged ${trips.length} ${trips.length === 1 ? 'trip' : 'trips'} across ${uniqueCountries.size} ${uniqueCountries.size === 1 ? 'country' : 'countries'}. Keep deepening your regional passport.`;
  } else {
    const topExplored = [...exploredContinents].sort(
      (a, b) => b.countriesCount - a.countriesCount
    )[0];
    if (latestBadge) {
      headline = `You've unlocked the ${latestBadge.title} badge. Your next challenge: ${suggestedContinent}.`;
    } else if (topExplored) {
      headline = `You've explored ${topExplored.continent}. Your next challenge: ${suggestedContinent}.`;
    } else {
      headline = `Your next challenge: ${suggestedContinent}.`;
    }
    detail = `Add a trip to ${suggestedContinent} to expand from ${exploredContinents.length} to ${exploredContinents.length + 1} continents on your Journey Map.`;
  }

  return {
    totalTrips: trips.length,
    totalCountriesExplored: uniqueCountries.size,
    totalContinents: exploredContinents.length,
    totalDaysTraveled,
    continentBreakdown,
    nextChallenge: {
      unlockedBadgeTitle: latestBadge?.title ?? null,
      headline,
      detail,
      suggestedContinent,
    },
  };
}
