/**
 * Stage 3N: Offline Smart Route Optimizer (Pure Client-Side Haversine + 2-Opt Loop)
 * - 100% offline ($0.00 cost), zero external routing API calls
 * - Resolves lat/lng directly from itinerary stops or the VOYEXA destination catalog
 * - Sorts a day's stops to minimize geographic travel loop distance
 */
import { ItineraryItem, Place } from '../types/voyexa';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface OptimizedRouteResult {
  orderedItems: ItineraryItem[];
  geocodedCount: number;
  ungeocodedCount: number;
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  savedKm: number;
  improved: boolean;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers between two WGS84 coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const rLat1 = toRadians(lat1);
  const rLat2 = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

/**
 * Resolves coordinates from an ItineraryItem or matches it against the VOYEXA Place catalog.
 */
export function resolveItemCoordinates(
  item: ItineraryItem,
  places: Place[]
): Coordinates | null {
  if (
    typeof item.latitude === 'number' &&
    Number.isFinite(item.latitude) &&
    typeof item.longitude === 'number' &&
    Number.isFinite(item.longitude) &&
    (item.latitude !== 0 || item.longitude !== 0)
  ) {
    return { latitude: item.latitude, longitude: item.longitude };
  }

  if (item.placeId) {
    const byId = places.find((p) => p.id === item.placeId);
    if (byId && Number.isFinite(byId.latitude) && Number.isFinite(byId.longitude)) {
      return { latitude: byId.latitude, longitude: byId.longitude };
    }
  }

  const normalizedTitle = item.title.trim().toLowerCase();
  if (!normalizedTitle) return null;

  const exactMatch = places.find((p) => p.name.trim().toLowerCase() === normalizedTitle);
  if (exactMatch) {
    return { latitude: exactMatch.latitude, longitude: exactMatch.longitude };
  }

  const partialMatch = places.find((p) => {
    const pName = p.name.trim().toLowerCase();
    return normalizedTitle.includes(pName) || pName.includes(normalizedTitle);
  });
  if (partialMatch) {
    return { latitude: partialMatch.latitude, longitude: partialMatch.longitude };
  }

  return null;
}

interface GeocodedEntry {
  item: ItineraryItem;
  coords: Coordinates;
}

function computeLoopDistance(entries: GeocodedEntry[]): number {
  if (entries.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < entries.length - 1; i++) {
    total += haversineDistanceKm(
      entries[i].coords.latitude,
      entries[i].coords.longitude,
      entries[i + 1].coords.latitude,
      entries[i + 1].coords.longitude
    );
  }
  // Close the loop back to the first stop when 3+ stops exist
  if (entries.length >= 3) {
    total += haversineDistanceKm(
      entries[entries.length - 1].coords.latitude,
      entries[entries.length - 1].coords.longitude,
      entries[0].coords.latitude,
      entries[0].coords.longitude
    );
  }
  return total;
}

/**
 * Nearest-neighbor heuristic anchored at index 0, refined with 2-opt loop swaps
 * to guarantee an equal-or-shorter geographic loop offline.
 */
function solveNearestNeighborWithTwoOpt(entries: GeocodedEntry[]): GeocodedEntry[] {
  if (entries.length <= 2) return [...entries];

  const remaining = entries.slice(1);
  const route: GeocodedEntry[] = [entries[0]];

  while (remaining.length > 0) {
    const current = route[route.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dist = haversineDistanceKm(
        current.coords.latitude,
        current.coords.longitude,
        remaining[i].coords.latitude,
        remaining[i].coords.longitude
      );
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    route.push(remaining.splice(bestIdx, 1)[0]);
  }

  // 2-opt refinement keeping index 0 anchored as the day's starting stop
  let improved = true;
  let iterations = 0;
  while (improved && iterations < 50) {
    improved = false;
    iterations++;
    const currentDist = computeLoopDistance(route);
    for (let i = 1; i < route.length - 1; i++) {
      for (let k = i + 1; k < route.length; k++) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, k + 1).reverse(),
          ...route.slice(k + 1),
        ];
        if (computeLoopDistance(candidate) + 1e-6 < currentDist) {
          route.splice(0, route.length, ...candidate);
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
  }

  return route;
}

/**
 * Optimizes a single day's itinerary stops into a geographically tight loop using offline Haversine math.
 */
export function optimizeDayRoute(
  dayItems: ItineraryItem[],
  places: Place[]
): OptimizedRouteResult {
  const sortedInput = [...dayItems].sort((a, b) => a.sortOrder - b.sortOrder);
  const geocoded: GeocodedEntry[] = [];
  const ungeocoded: ItineraryItem[] = [];

  for (const item of sortedInput) {
    const coords = resolveItemCoordinates(item, places);
    if (coords) {
      geocoded.push({
        item: {
          ...item,
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
        coords,
      });
    } else {
      ungeocoded.push(item);
    }
  }

  if (geocoded.length < 2) {
    return {
      orderedItems: sortedInput.map((item, idx) => ({ ...item, sortOrder: idx })),
      geocodedCount: geocoded.length,
      ungeocodedCount: ungeocoded.length,
      originalDistanceKm: 0,
      optimizedDistanceKm: 0,
      savedKm: 0,
      improved: false,
    };
  }

  const originalDistanceKm = computeLoopDistance(geocoded);
  const candidateRoute = solveNearestNeighborWithTwoOpt(geocoded);
  const candidateDistanceKm = computeLoopDistance(candidateRoute);

  // Only adopt candidate if it is strictly shorter or equal (never worsen the loop)
  const useCandidate = candidateDistanceKm <= originalDistanceKm + 1e-6;
  const finalGeocoded = useCandidate ? candidateRoute : geocoded;
  const optimizedDistanceKm = useCandidate ? candidateDistanceKm : originalDistanceKm;

  const combined: ItineraryItem[] = [
    ...finalGeocoded.map((entry) => entry.item),
    ...ungeocoded,
  ].map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));

  const savedKm = Math.max(0, Number((originalDistanceKm - optimizedDistanceKm).toFixed(2)));
  const orderChanged = combined.some((item, idx) => item.id !== sortedInput[idx]?.id);

  return {
    orderedItems: combined,
    geocodedCount: geocoded.length,
    ungeocodedCount: ungeocoded.length,
    originalDistanceKm: Number(originalDistanceKm.toFixed(2)),
    optimizedDistanceKm: Number(optimizedDistanceKm.toFixed(2)),
    savedKm,
    improved: orderChanged && savedKm > 0,
  };
}
