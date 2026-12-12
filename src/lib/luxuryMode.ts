import { Destination, Place, PlaceCategory, TravelStyleMode } from '../types/voyexa';

export const LUXURY_MODE_TOAST =
  'Luxury Mode filters for premium experiences, not sponsored placements.';

export function normalizeTravelStyleMode(value: unknown): TravelStyleMode {
  return value === 'luxury' ? 'luxury' : 'standard';
}

export function isPremiumPlace(place: Place): boolean {
  return place.luxuryTier === 'premium';
}

export function isLuxuryHighlightCategory(category: PlaceCategory): boolean {
  return category === 'Hotel' || category === 'Restaurant' || category === 'Local Guide';
}

export function getPremiumPlacesForDestination(
  destinationId: string,
  places: Place[]
): Place[] {
  return places.filter(
    (p) =>
      p.destinationId === destinationId &&
      p.listingStatus === 'Published' &&
      isPremiumPlace(p)
  );
}

export interface DestinationTravelStyleEntry {
  destination: Destination;
  publishedCount: number;
  premiumCount: number;
  hasPremiumStayOrDining: boolean;
}

/**
 * Pure client-side catalog filter/sorter for Travel Style (Standard vs Luxury).
 * Complies with DEC-17 (0% commission): never uses paid rankings or sponsored placements.
 */
export function rankDestinationsForTravelStyle(
  destinations: Destination[],
  places: Place[],
  mode: TravelStyleMode
): DestinationTravelStyleEntry[] {
  const entries: DestinationTravelStyleEntry[] = destinations.map((destination) => {
    const published = places.filter(
      (p) => p.destinationId === destination.id && p.listingStatus === 'Published'
    );
    const premium = published.filter(isPremiumPlace);
    const hasPremiumStayOrDining = premium.some((p) =>
      isLuxuryHighlightCategory(p.category)
    );
    return {
      destination,
      publishedCount: published.length,
      premiumCount: premium.length,
      hasPremiumStayOrDining,
    };
  });

  if (mode !== 'luxury') {
    return entries;
  }

  // Promote destinations with curated premium stays, fine dining, and exclusive guides first
  return [...entries].sort((a, b) => {
    if (Number(b.hasPremiumStayOrDining) !== Number(a.hasPremiumStayOrDining)) {
      return Number(b.hasPremiumStayOrDining) - Number(a.hasPremiumStayOrDining);
    }
    if (b.premiumCount !== a.premiumCount) {
      return b.premiumCount - a.premiumCount;
    }
    return 0;
  });
}

/**
 * Promotes premium catalog places to the top when Luxury Mode is active,
 * with an optional strict premium-only filter for destination place lists.
 */
export function filterAndSortPlacesForTravelStyle(
  places: Place[],
  mode: TravelStyleMode,
  premiumOnly = false
): Place[] {
  if (mode !== 'luxury') {
    return places;
  }
  const filtered = premiumOnly ? places.filter(isPremiumPlace) : places;
  return [...filtered].sort((a, b) => Number(isPremiumPlace(b)) - Number(isPremiumPlace(a)));
}
