import { getTripDurationDays } from './storage';
import { Destination, JournalEntry, Trip } from '../types/voyexa';

export interface RegionFootprintStat {
  region: string;
  tripCount: number;
  days: number;
  percentage: number;
}

export interface TravelFootprintStats {
  totalTrips: number;
  totalDaysTraveled: number;
  uniqueDestinationsCount: number;
  regionBreakdown: RegionFootprintStat[];
}

export interface LatestJournalMemory {
  entry: JournalEntry;
  trip: Trip | null;
  destination: Destination | null;
  sanitizedThumbnail: string | null;
}

/**
 * Validates that a stored journal thumbnail is an already-sanitized local data URL
 * produced by VOYEXA's HTMLCanvas EXIF/GPS sanitizer (JPEG, PNG, or WebP).
 */
export function isSanitizedDataImageUrl(src?: string | null): src is string {
  if (!src || typeof src !== 'string') return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src.trim());
}

/**
 * Aggregates client-side travel statistics strictly offline from IndexedDB / synced trips.
 * Zero network calls, zero API costs.
 */
export function computeTravelFootprint(
  trips: Trip[],
  destinations: Destination[]
): TravelFootprintStats {
  if (!Array.isArray(trips) || trips.length === 0) {
    return {
      totalTrips: 0,
      totalDaysTraveled: 0,
      uniqueDestinationsCount: 0,
      regionBreakdown: [],
    };
  }

  const destMap = new Map<string, Destination>();
  for (const dest of destinations) {
    destMap.set(dest.id, dest);
  }

  const uniqueDestIds = new Set<string>();
  const regionAgg = new Map<string, { tripCount: number; days: number }>();
  let totalDaysTraveled = 0;

  for (const trip of trips) {
    const duration = getTripDurationDays(trip.departureDate, trip.returnDate);
    totalDaysTraveled += duration;

    const cleanDestId = (trip.destinationId || '').trim();
    if (cleanDestId) {
      uniqueDestIds.add(cleanDestId);
    }

    const dest = destMap.get(cleanDestId);
    const region = dest?.region || 'Other';
    const prev = regionAgg.get(region) ?? { tripCount: 0, days: 0 };
    regionAgg.set(region, {
      tripCount: prev.tripCount + 1,
      days: prev.days + duration,
    });
  }

  const totalTrips = trips.length;
  const regionBreakdown: RegionFootprintStat[] = Array.from(regionAgg.entries())
    .map(([region, stats]) => ({
      region,
      tripCount: stats.tripCount,
      days: stats.days,
      percentage: Math.round((stats.tripCount / totalTrips) * 100),
    }))
    .sort((a, b) => {
      if (b.tripCount !== a.tripCount) return b.tripCount - a.tripCount;
      if (b.days !== a.days) return b.days - a.days;
      return a.region.localeCompare(b.region);
    });

  return {
    totalTrips,
    totalDaysTraveled,
    uniqueDestinationsCount: uniqueDestIds.size,
    regionBreakdown,
  };
}

/**
 * Selects the single most recent travel journal memory (sorted by entryDate desc, then updatedAt/createdAt desc)
 * and resolves its owning trip, destination, and already-sanitized EXIF-stripped thumbnail.
 */
export function getLatestJournalMemory(
  entries: JournalEntry[],
  trips: Trip[],
  destinations: Destination[]
): LatestJournalMemory | null {
  if (!Array.isArray(entries) || entries.length === 0) {
    return null;
  }

  const sorted = [...entries].sort((a, b) => {
    const dateCmp = (b.entryDate || '').localeCompare(a.entryDate || '');
    if (dateCmp !== 0) return dateCmp;
    const bStamp = b.updatedAt || b.createdAt || '';
    const aStamp = a.updatedAt || a.createdAt || '';
    return bStamp.localeCompare(aStamp);
  });

  const latest = sorted[0];
  const trip = trips.find((t) => t.id === latest.tripId) ?? null;
  const destination = trip
    ? destinations.find((d) => d.id === trip.destinationId) ?? null
    : null;

  const firstPhoto = Array.isArray(latest.photos) ? latest.photos[0] : undefined;
  const sanitizedThumbnail = isSanitizedDataImageUrl(firstPhoto) ? firstPhoto : null;

  return {
    entry: latest,
    trip,
    destination,
    sanitizedThumbnail,
  };
}
