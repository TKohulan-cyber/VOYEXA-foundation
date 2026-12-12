import { ItineraryItem, Place, WeatherSnapshot } from '../types/voyexa';
import { isRainWeatherCode, isSnowWeatherCode } from './weatherAlerts';

export type VenueSetting = 'outdoor' | 'indoor' | 'flexible';

export interface StopVenueClassification {
  setting: VenueSetting;
  label: string;
  reason: string;
}

export interface RescheduleInputStop {
  id: string;
  title: string;
  itemType: ItineraryItem['itemType'];
  dayNumber: number;
  sortOrder: number;
  startTime: string;
  notes: string;
  venueSetting: VenueSetting;
}

export interface RescheduledStopPlan {
  id: string;
  dayNumber: number;
  startTime: string;
  sortOrder: number;
  reason: string;
}

export interface SmartRescheduleApiResponse {
  source: 'AI Suggestion' | 'Offline Local Rule';
  model?: string;
  generatedAt: string;
  rationale: string;
  disclaimer: string;
  rainyDayNumber: number;
  targetSunnyDayNumber: number | null;
  rescheduledStops: RescheduledStopPlan[];
}

export interface DayScheduleBucket {
  dayNumber: number;
  isRainyDay: boolean;
  isTargetSunnyDay: boolean;
  items: Array<{
    item: ItineraryItem;
    classification: StopVenueClassification;
    movedFromDay?: number;
    timeChanged?: boolean;
    reason?: string;
  }>;
}

export interface RescheduleDiffSummary {
  beforeByDay: DayScheduleBucket[];
  afterByDay: DayScheduleBucket[];
  updatedItems: ItineraryItem[];
  movedAcrossDaysCount: number;
  reorderedCount: number;
  hasChanges: boolean;
}

const INDOOR_KEYWORDS = [
  'museum',
  'gallery',
  'restaurant',
  'cafe',
  'café',
  'coffee',
  'bistro',
  'ramen',
  'sushi',
  'dining',
  'dinner',
  'lunch',
  'breakfast',
  'bakery',
  'teahouse',
  'tea house',
  'hotel',
  'ryokan',
  'resort',
  'lodge',
  'hostel',
  'spa',
  'onsen',
  'mall',
  'shopping',
  'boutique',
  'theater',
  'theatre',
  'cinema',
  'aquarium',
  'library',
  'indoor',
  'cooking class',
  'tasting',
  'winery',
  'market hall',
  'covered market',
  'cathedral',
  'basilica',
  'studio',
  'workshop',
];

const OUTDOOR_KEYWORDS = [
  'park',
  'garden',
  'beach',
  'trail',
  'hike',
  'hiking',
  'mountain',
  'viewpoint',
  'lookout',
  'waterfall',
  'bridge',
  'lake',
  'coast',
  'cliff',
  'forest',
  'grove',
  'bamboo',
  'walk',
  'walking tour',
  'outdoor',
  'boat',
  'cruise',
  'island',
  'summit',
  'peak',
  'shrine',
  'ruins',
  'zoo',
  'botanical',
  'promenade',
  'plaza',
  'square',
  'canyon',
  'glacier',
  'lagoon',
  'volcano',
  'vineyard',
  'stroll',
  'kayak',
  'snorkel',
  'surf',
  'cycling',
  'bike',
];

/**
 * Deterministically classifies an itinerary stop as Outdoor, Indoor, or Flexible
 * using its linked catalog Place category, itemType, and descriptive keywords.
 */
export function classifyStopVenueSetting(
  item: ItineraryItem,
  places: Place[]
): StopVenueClassification {
  const matchedPlace = item.placeId
    ? places.find((p) => p.id === item.placeId)
    : places.find((p) => p.name.trim().toLowerCase() === item.title.trim().toLowerCase());

  const haystack = `${item.title} ${item.notes || ''} ${matchedPlace?.description || ''}`.toLowerCase();

  const matchesIndoorKeyword = INDOOR_KEYWORDS.some((kw) => haystack.includes(kw));
  const matchesOutdoorKeyword = OUTDOOR_KEYWORDS.some((kw) => haystack.includes(kw));

  // Explicit indoor keyword wins for museums/galleries/aquariums even when itemType is Attraction
  if (matchesIndoorKeyword && !matchesOutdoorKeyword) {
    return {
      setting: 'indoor',
      label: 'Indoor',
      reason: 'Sheltered venue suitable for rainy weather',
    };
  }

  // Restaurants, Meals, Hotels, and Accommodations are indoor by default
  if (
    item.itemType === 'Meal' ||
    item.itemType === 'Accommodation' ||
    matchedPlace?.category === 'Restaurant' ||
    matchedPlace?.category === 'Hotel' ||
    matchedPlace?.category === 'Food Delivery'
  ) {
    return {
      setting: 'indoor',
      label: 'Indoor',
      reason: `${matchedPlace?.category ?? item.itemType} stop sheltered from rain`,
    };
  }

  // Explicit outdoor keyword or outdoor-leaning catalog categories (Attractions, Hidden Gems, Parks)
  if (
    matchesOutdoorKeyword ||
    matchedPlace?.category === 'Attraction' ||
    matchedPlace?.category === 'Hidden Gem' ||
    matchedPlace?.category === 'Local Guide' ||
    item.itemType === 'Attraction' ||
    item.itemType === 'Activity'
  ) {
    return {
      setting: 'outdoor',
      label: 'Outdoor',
      reason: `${matchedPlace?.category ?? item.itemType} stop best enjoyed in clear weather`,
    };
  }

  return {
    setting: 'flexible',
    label: 'Flexible',
    reason: 'Logistics or flexible note adaptable to either day',
  };
}

/**
 * Selects the best target sunny day for moving outdoor stops away from a rainy day.
 * Inspects cached daily WMO forecast codes when available, or chooses the next available trip day.
 */
export function findNextSunnyDayNumber(params: {
  rainyDayNumber: number;
  totalTripDays: number;
  weather?: WeatherSnapshot | null;
}): number | null {
  const totalDays = Math.max(1, Math.floor(params.totalTripDays || 1));
  const rainyDay = Math.max(1, Math.min(totalDays, Math.floor(params.rainyDayNumber || 1)));
  if (totalDays <= 1) return null;

  const dailyCodes = params.weather?.daily?.weather_code;
  if (Array.isArray(dailyCodes) && dailyCodes.length > 0) {
    // Prefer the next day after rainyDay whose forecast code is not rain/snow
    for (let day = rainyDay + 1; day <= totalDays; day += 1) {
      const code = dailyCodes[day - 1];
      if (typeof code === 'number' && !isRainWeatherCode(code) && !isSnowWeatherCode(code)) {
        return day;
      }
    }
    // Check earlier days if no later forecast code is clear
    for (let day = 1; day < rainyDay; day += 1) {
      const code = dailyCodes[day - 1];
      if (typeof code === 'number' && !isRainWeatherCode(code) && !isSnowWeatherCode(code)) {
        return day;
      }
    }
  }

  // Fallback: next chronological day, or previous day if already on the last day of the trip
  if (rainyDay < totalDays) return rainyDay + 1;
  return rainyDay - 1;
}

/**
 * Collects the scope of stops eligible for weather rescheduling (rainy day + target sunny day).
 */
export function selectStopsForWeatherReschedule(params: {
  allTripItems: ItineraryItem[];
  rainyDayNumber: number;
  targetSunnyDayNumber: number | null;
  places: Place[];
}): {
  scopedItems: ItineraryItem[];
  inputStops: RescheduleInputStop[];
  classificationsById: Map<string, StopVenueClassification>;
} {
  const { allTripItems, rainyDayNumber, targetSunnyDayNumber, places } = params;
  const relevantDays = new Set<number>([rainyDayNumber]);
  if (targetSunnyDayNumber !== null) {
    relevantDays.add(targetSunnyDayNumber);
  }

  const scopedItems = allTripItems
    .filter((item) => relevantDays.has(item.dayNumber))
    .sort((a, b) => (a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.sortOrder - b.sortOrder));

  const classificationsById = new Map<string, StopVenueClassification>();
  const inputStops: RescheduleInputStop[] = scopedItems.map((item) => {
    const classification = classifyStopVenueSetting(item, places);
    classificationsById.set(item.id, classification);
    return {
      id: item.id,
      title: item.title,
      itemType: item.itemType,
      dayNumber: item.dayNumber,
      sortOrder: item.sortOrder,
      startTime: item.startTime,
      notes: item.notes,
      venueSetting: classification.setting,
    };
  });

  return { scopedItems, inputStops, classificationsById };
}

/**
 * Calls the server-side, rate-limited `/api/ai/reschedule` endpoint.
 */
export async function requestAiWeatherReschedule(params: {
  destinationName: string;
  rainyDayNumber: number;
  targetSunnyDayNumber: number | null;
  totalTripDays: number;
  weatherCondition: string;
  stops: RescheduleInputStop[];
}): Promise<SmartRescheduleApiResponse> {
  const response = await fetch('/api/ai/reschedule', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(params),
  });

  const contentType = response.headers.get('content-type') || '';
  const rawBody = await response.text();
  let parsed: Partial<SmartRescheduleApiResponse> & { error?: string } = {};

  if (contentType.includes('application/json')) {
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      throw new Error('Smart weather rescheduling returned an unreadable response.');
    }
  } else {
    throw new Error('Smart weather rescheduling is temporarily unavailable.');
  }

  if (!response.ok) {
    throw new Error(parsed.error || 'Smart weather rescheduling is temporarily unavailable.');
  }

  if (!Array.isArray(parsed.rescheduledStops)) {
    throw new Error('Smart weather rescheduling returned an incomplete schedule.');
  }

  return {
    source: 'AI Suggestion',
    model: parsed.model,
    generatedAt: parsed.generatedAt || new Date().toISOString(),
    rationale:
      typeof parsed.rationale === 'string' && parsed.rationale.trim()
        ? parsed.rationale.trim()
        : `Prioritized indoor stops for Day ${params.rainyDayNumber} and shifted outdoor stops to clearer weather.`,
    disclaimer:
      typeof parsed.disclaimer === 'string' && parsed.disclaimer.trim()
        ? parsed.disclaimer.trim()
        : 'AI Suggestion — only your existing stops were reordered; no new venues, prices, or bookings were invented.',
    rainyDayNumber: params.rainyDayNumber,
    targetSunnyDayNumber: params.targetSunnyDayNumber,
    rescheduledStops: parsed.rescheduledStops,
  };
}

/**
 * Explicit user-triggered offline fallback (100% deterministic, $0.00 cost) when the user is offline.
 * Strictly preserves every existing stop ID without inventing or removing stops.
 */
export function computeOfflineLocalWeatherReschedule(params: {
  stops: RescheduleInputStop[];
  rainyDayNumber: number;
  targetSunnyDayNumber: number | null;
}): SmartRescheduleApiResponse {
  const { stops, rainyDayNumber, targetSunnyDayNumber } = params;
  const indoorOrFlex = stops.filter((s) => s.venueSetting !== 'outdoor');
  const outdoor = stops.filter((s) => s.venueSetting === 'outdoor');

  const timeSlots = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '20:30'];
  const rescheduledStops: RescheduledStopPlan[] = [];

  if (targetSunnyDayNumber !== null && targetSunnyDayNumber !== rainyDayNumber) {
    // Move indoor stops onto rainyDayNumber, outdoor stops onto targetSunnyDayNumber
    indoorOrFlex.forEach((stop, idx) => {
      rescheduledStops.push({
        id: stop.id,
        dayNumber: rainyDayNumber,
        sortOrder: idx,
        startTime: stop.startTime || timeSlots[idx % timeSlots.length],
        reason:
          stop.dayNumber === rainyDayNumber
            ? 'Kept on rainy day (sheltered indoor/flexible stop)'
            : `Moved to Day ${rainyDayNumber} to stay sheltered during rain`,
      });
    });

    outdoor.forEach((stop, idx) => {
      rescheduledStops.push({
        id: stop.id,
        dayNumber: targetSunnyDayNumber,
        sortOrder: idx,
        startTime: stop.startTime || timeSlots[idx % timeSlots.length],
        reason:
          stop.dayNumber === targetSunnyDayNumber
            ? 'Kept on clearer day for outdoor enjoyment'
            : `Moved from Day ${rainyDayNumber} to Day ${targetSunnyDayNumber} for clearer weather`,
      });
    });
  } else {
    // Single-day trip: place indoor stops earlier in the day, push outdoor stops later
    const ordered = [...indoorOrFlex, ...outdoor];
    ordered.forEach((stop, idx) => {
      rescheduledStops.push({
        id: stop.id,
        dayNumber: rainyDayNumber,
        sortOrder: idx,
        startTime: timeSlots[idx % timeSlots.length],
        reason:
          stop.venueSetting === 'indoor'
            ? 'Prioritized indoor stop first during expected rain'
            : 'Shifted outdoor stop later in the day when showers may ease',
      });
    });
  }

  return {
    source: 'Offline Local Rule',
    generatedAt: new Date().toISOString(),
    rationale:
      targetSunnyDayNumber !== null
        ? `Offline local rule prioritized sheltered indoor stops on Day ${rainyDayNumber} and shifted outdoor stops to Day ${targetSunnyDayNumber}.`
        : `Offline local rule prioritized sheltered indoor stops first on Day ${rainyDayNumber}.`,
    disclaimer:
      'Offline local rule — reordered only your existing stops without inventing new venues or bookings.',
    rainyDayNumber,
    targetSunnyDayNumber,
    rescheduledStops,
  };
}

const VALID_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Builds a strict, non-fabricating Before / After diff from a proposed reschedule plan.
 * Guarantees 100% stop conservation: unknown/invented IDs are rejected, every original stop is preserved,
 * and titles/notes/itemTypes are never modified.
 */
export function buildRescheduleDiff(params: {
  scopedItems: ItineraryItem[];
  proposedPlan: RescheduledStopPlan[];
  classificationsById: Map<string, StopVenueClassification>;
  rainyDayNumber: number;
  targetSunnyDayNumber: number | null;
  totalTripDays: number;
}): RescheduleDiffSummary {
  const {
    scopedItems,
    proposedPlan,
    classificationsById,
    rainyDayNumber,
    targetSunnyDayNumber,
    totalTripDays,
  } = params;

  const originalById = new Map<string, ItineraryItem>(scopedItems.map((i) => [i.id, i]));
  const proposedById = new Map<string, RescheduledStopPlan>();

  // Strictly accept ONLY existing stop IDs (reject any fabricated/hallucinated IDs)
  for (const entry of proposedPlan) {
    if (!entry || typeof entry.id !== 'string') continue;
    if (!originalById.has(entry.id) || proposedById.has(entry.id)) continue;
    proposedById.set(entry.id, entry);
  }

  const allowedDays = new Set<number>([rainyDayNumber]);
  if (targetSunnyDayNumber !== null && targetSunnyDayNumber >= 1 && targetSunnyDayNumber <= totalTripDays) {
    allowedDays.add(targetSunnyDayNumber);
  }

  // Construct merged items preserving ALL original fields except dayNumber, startTime, sortOrder
  const draftItems: Array<{
    item: ItineraryItem;
    reason?: string;
    proposedOrder: number;
  }> = [];

  // Keep proposed ordering first, then append any omitted original items to guarantee 100% conservation
  const orderedIds: string[] = [
    ...Array.from(proposedById.keys()),
    ...scopedItems.map((i) => i.id).filter((id) => !proposedById.has(id)),
  ];

  orderedIds.forEach((id, idx) => {
    const orig = originalById.get(id)!;
    const plan = proposedById.get(id);
    const candidateDay =
      plan && Number.isInteger(plan.dayNumber) && allowedDays.has(plan.dayNumber)
        ? plan.dayNumber
        : orig.dayNumber;
    const candidateTime =
      plan && typeof plan.startTime === 'string' && VALID_TIME_RE.test(plan.startTime.trim())
        ? plan.startTime.trim()
        : orig.startTime;

    draftItems.push({
      item: {
        ...orig,
        dayNumber: candidateDay,
        startTime: candidateTime,
      },
      reason: plan?.reason?.trim() || undefined,
      proposedOrder: plan && Number.isFinite(plan.sortOrder) ? plan.sortOrder : idx,
    });
  });

  // Assign clean per-day sortOrder (0, 1, 2...)
  const dayList = Array.from(allowedDays).sort((a, b) => a - b);
  const updatedItems: ItineraryItem[] = [];
  const reasonById = new Map<string, string | undefined>();

  for (const dayNum of dayList) {
    const inDay = draftItems
      .filter((d) => d.item.dayNumber === dayNum)
      .sort((a, b) => a.proposedOrder - b.proposedOrder);
    inDay.forEach((entry, index) => {
      updatedItems.push({
        ...entry.item,
        sortOrder: index,
      });
      reasonById.set(entry.item.id, entry.reason);
    });
  }

  const defaultClass: StopVenueClassification = {
    setting: 'flexible',
    label: 'Flexible',
    reason: 'Flexible stop',
  };

  const beforeByDay: DayScheduleBucket[] = dayList.map((dayNumber) => ({
    dayNumber,
    isRainyDay: dayNumber === rainyDayNumber,
    isTargetSunnyDay: targetSunnyDayNumber !== null && dayNumber === targetSunnyDayNumber,
    items: scopedItems
      .filter((i) => i.dayNumber === dayNumber)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => ({
        item,
        classification: classificationsById.get(item.id) ?? defaultClass,
      })),
  }));

  let movedAcrossDaysCount = 0;
  let reorderedCount = 0;

  const afterByDay: DayScheduleBucket[] = dayList.map((dayNumber) => ({
    dayNumber,
    isRainyDay: dayNumber === rainyDayNumber,
    isTargetSunnyDay: targetSunnyDayNumber !== null && dayNumber === targetSunnyDayNumber,
    items: updatedItems
      .filter((i) => i.dayNumber === dayNumber)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => {
        const orig = originalById.get(item.id)!;
        const movedFromDay = orig.dayNumber !== item.dayNumber ? orig.dayNumber : undefined;
        const timeChanged = orig.startTime !== item.startTime;
        if (movedFromDay !== undefined) {
          movedAcrossDaysCount += 1;
        } else if (orig.sortOrder !== item.sortOrder || timeChanged) {
          reorderedCount += 1;
        }
        return {
          item,
          classification: classificationsById.get(item.id) ?? defaultClass,
          movedFromDay,
          timeChanged,
          reason: reasonById.get(item.id),
        };
      }),
  }));

  return {
    beforeByDay,
    afterByDay,
    updatedItems,
    movedAcrossDaysCount,
    reorderedCount,
    hasChanges: movedAcrossDaysCount > 0 || reorderedCount > 0,
  };
}
