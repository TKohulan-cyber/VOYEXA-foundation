import { Destination, DestinationCategory, ItineraryItem, Place, Trip, UserProfile } from '../types/voyexa';

export interface ParsedAiStop {
  dayNumber: number;
  startTime: string;
  title: string;
  itemType: ItineraryItem['itemType'];
  notes: string;
  placeId?: string;
  latitude?: number;
  longitude?: number;
}

export interface ParsedAiItinerary {
  isActionable: boolean;
  tripName: string;
  destinationId: string;
  destinationLabel: string;
  daysCount: number;
  budgetTier: Trip['budgetTier'];
  purpose: Trip['purpose'];
  interests: DestinationCategory[];
  stops: ParsedAiStop[];
}

export interface BuiltAiTripResult {
  trip: Trip;
  items: ItineraryItem[];
}

const DEFAULT_SLOTS = ['09:00', '11:30', '14:00', '16:30', '19:00', '20:30'];

const NON_STOP_PREFIXES = [
  'note:',
  'notes:',
  'tip:',
  'tips:',
  'pro tip:',
  'travel tip:',
  'disclaimer:',
  'important:',
  'reminder:',
  'remember:',
  'budget:',
  'budget note:',
  'cost:',
  'estimated cost:',
  'ai suggestion:',
  'safety:',
  'getting around:',
  'transport tip:',
  'packing:',
  'best time:',
  'verify:',
];

const MAX_STOPS_PER_DAY = 12;

const TIME_CUE_PATTERN =
  /\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\b(?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:am|pm)\b|\b(?:early\s+morning|late\s+morning|morning|midday|noon|lunch|late\s+afternoon|afternoon|sunset|evening|dinner|night|sunrise)\s*(?:\([^)]*\))?\s*[:\-–—]/im;

const PACKING_STRONG_PATTERN =
  /\b(packing\s+list|what\s+to\s+pack|packing\s+checklist|pack\s+for\s+high|pack\s+for\s+your)\b/i;
const PACKING_CATEGORY_PATTERN =
  /\b(clothing|gear|footwear|toiletries|documents|what\s+to\s+pack|packing)\b/i;
const PACKING_CATEGORY_GLOBAL_PATTERN =
  /\b(clothing|gear|footwear|toiletries|documents|what\s+to\s+pack|packing)\b/gi;

const LANGUAGE_CODE_TAG_PATTERN = /\([a-z]{2}-[A-Z]{2}\)/;
const PHRASE_LIST_PATTERN = /\bphrases?\b/i;

const ETIQUETTE_PATTERN =
  /\b(tipping|etiquette|customs|dress\s+code|do['’]?s\s*(?:&|and)\s*don['’]?ts|etiquette\s+and\s+tipping)\b/i;

const BUDGET_TIPS_PATTERN =
  /\b(multi[- ]currency|saving\s+money|tips\s+for\s+managing|travel\s+budget\s+tips)\b/i;

const DISCLAIMER_WITHOUT_DAYS_PATTERN = /\b(no\s+live\s+prices|medical\s+advice)\b/i;

const NON_ITINERARY_ONLY_PATTERN =
  /\b(packing list|what to pack|currency|exchange rate|fx rate|emergency number|ambulance|police|hospital|clinic|medical|diagnosis|medication|symptom|passport|visa requirement)\b/i;

function isRejectedAsNonItinerary(
  assistantText: string,
  userPrompt: string | undefined,
  distinctDayCount: number
): boolean {
  const combined = `${userPrompt ?? ''}\n${assistantText}`;
  const promptText = userPrompt ?? '';

  // Packing lists (prompt or body signals)
  if (PACKING_STRONG_PATTERN.test(combined)) {
    return true;
  }
  const packingMatches = new Set(
    (assistantText.match(PACKING_CATEGORY_GLOBAL_PATTERN) ?? []).map((m) => m.toLowerCase())
  );
  if (packingMatches.size >= 2) {
    return true;
  }
  if (
    distinctDayCount < 2 &&
    (PACKING_CATEGORY_PATTERN.test(promptText) || PACKING_CATEGORY_PATTERN.test(assistantText))
  ) {
    return true;
  }

  // Phrase lists (quoted phrases with language tags like "(ja-JP)" or "Phrase"/"Phrases")
  if (LANGUAGE_CODE_TAG_PATTERN.test(assistantText)) {
    return true;
  }
  if (
    PHRASE_LIST_PATTERN.test(combined) &&
    (distinctDayCount < 2 || PHRASE_LIST_PATTERN.test(promptText))
  ) {
    return true;
  }

  // Etiquette, tipping, customs, dress code, Do's & Don'ts
  if (
    ETIQUETTE_PATTERN.test(combined) &&
    (distinctDayCount < 2 || ETIQUETTE_PATTERN.test(promptText))
  ) {
    return true;
  }

  // Budget / multi-currency advice
  if (
    BUDGET_TIPS_PATTERN.test(combined) &&
    (distinctDayCount < 2 || BUDGET_TIPS_PATTERN.test(promptText))
  ) {
    return true;
  }

  // Guardrail disclaimers without real multi-day structure
  if (distinctDayCount === 0 && DISCLAIMER_WITHOUT_DAYS_PATTERN.test(assistantText)) {
    return true;
  }
  if (distinctDayCount < 2 && NON_ITINERARY_ONLY_PATTERN.test(promptText)) {
    return true;
  }

  return false;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function stripMarkdown(value: string): string {
  return value
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#+\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clamp(value: string, maxLen: number): string {
  const clean = value.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function inferTimeFromText(text: string, indexInDay: number): string {
  const explicit24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (explicit24) {
    const hh = explicit24[1].padStart(2, '0');
    return `${hh}:${explicit24[2]}`;
  }

  const explicit12 = text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i);
  if (explicit12) {
    let hour = Number(explicit12[1]);
    const mins = explicit12[2] ?? '00';
    const meridiem = explicit12[3].toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${mins}`;
  }

  const lower = text.toLowerCase();
  if (/\b(sunrise|early morning|breakfast)\b/.test(lower)) return '08:30';
  if (/\b(morning)\b/.test(lower)) return '09:30';
  if (/\b(late morning|brunch)\b/.test(lower)) return '11:00';
  if (/\b(lunch|midday|noon)\b/.test(lower)) return '12:30';
  if (/\b(afternoon)\b/.test(lower)) return '14:30';
  if (/\b(late afternoon|sunset|golden hour)\b/.test(lower)) return '17:30';
  if (/\b(dinner|evening|night)\b/.test(lower)) return '19:30';

  return DEFAULT_SLOTS[Math.min(indexInDay, DEFAULT_SLOTS.length - 1)];
}

function inferItemType(title: string, notes: string): ItineraryItem['itemType'] {
  const combined = `${title} ${notes}`.toLowerCase();
  if (
    /\b(breakfast|lunch|dinner|brunch|cafe|café|coffee|tea house|teahouse|restaurant|ramen|izakaya|taverna|bistro|bakery|street food|hawker|eatery|warung|dining|food stall|market food)\b/.test(
      combined
    )
  ) {
    return 'Meal';
  }
  if (/\b(hotel|ryokan|hostel|guesthouse|resort|villa|check-in|check in|stay|lodge)\b/.test(combined)) {
    return 'Accommodation';
  }
  if (
    /\b(train|rail|bus|ferry|boat|flight|airport|station|tram|metro|subway|transfer|drive|shuttle)\b/.test(
      combined
    )
  ) {
    return 'Transport';
  }
  if (
    /\b(walk|hike|trek|cycling|bike|kayak|snorkel|surf|cooking class|workshop|tour|cruise|climb|swim|stroll)\b/.test(
      combined
    )
  ) {
    return 'Activity';
  }
  return 'Attraction';
}

function inferBudgetTier(text: string): Trip['budgetTier'] {
  const lower = text.toLowerCase();
  if (/\b(budget|backpacker|cheap|affordable|low-cost|frugal|shoestring)\b/.test(lower)) {
    return 'Budget';
  }
  if (/\b(luxury|upscale|five-star|5-star|premium|boutique|fine dining|splurge)\b/.test(lower)) {
    return 'Luxury';
  }
  return 'Moderate';
}

function inferPurpose(text: string): Trip['purpose'] {
  const lower = text.toLowerCase();
  if (/\b(family|kids|children)\b/.test(lower)) return 'Family';
  if (/\b(solo|alone)\b/.test(lower)) return 'Solo';
  if (/\b(adventure|hike|trek|climb|surf|kayak)\b/.test(lower)) return 'Adventure';
  if (/\b(workation|remote work|coworking)\b/.test(lower)) return 'Workation';
  return 'Leisure';
}

function matchDestination(
  assistantText: string,
  userPrompt: string | undefined,
  destinations: Destination[],
  contextLabel?: string
): { destination: Destination; customLabel?: string } {
  const combinedNorm = normalizeText(`${userPrompt ?? ''} ${assistantText}`);

  // 1. Score catalog destinations by mention frequency & specificity
  let bestDest: Destination | null = null;
  let bestScore = 0;

  for (const dest of destinations) {
    const nameNorm = normalizeText(dest.name);
    const countryNorm = normalizeText(dest.country);
    const idNorm = normalizeText(dest.id).replace(/-/g, ' ');
    let score = 0;

    // Split multi-part names like "Ubud & Bali" or "Malé Atolls"
    const nameParts = nameNorm
      .split(/[&,/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);

    for (const part of [nameNorm, idNorm, ...nameParts]) {
      const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'g');
      const matches = combinedNorm.match(regex);
      if (matches) {
        score += matches.length * 4;
      }
    }

    if (countryNorm.length >= 4) {
      const escapedCountry = countryNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const countryMatches = combinedNorm.match(new RegExp(`\\b${escapedCountry}\\b`, 'g'));
      if (countryMatches) {
        score += countryMatches.length * 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestDest = dest;
    }
  }

  if (bestDest && bestScore > 0) {
    return { destination: bestDest };
  }

  // 2. Check contextLabel e.g. "(Destination: kyoto)"
  if (contextLabel) {
    const ctxMatch = contextLabel.match(/Destination:\s*([a-z0-9-]+)/i);
    if (ctxMatch) {
      const found = destinations.find((d) => d.id.toLowerCase() === ctxMatch[1].toLowerCase());
      if (found) return { destination: found };
    }
  }

  // 3. Extract custom city name from prompt/text ("in Tokyo", "to Rome", "around Lisbon")
  const fallbackDest = destinations[0] ?? {
    id: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
    region: 'Asia',
    summary: '',
    visualPalette: ['#0B1F3B', '#00D4FF', '#F5F7FA'],
    categories: ['History & Culture'],
    bestSeason: 'Year-round',
    latitude: 35.0116,
    longitude: 135.7681,
    trending: false,
    defaultCurrency: 'USD',
    savedCount: 0,
  };

  const placePhrase = `${userPrompt ?? ''} ${assistantText}`.match(
    /\b(?:in|to|around|for|visiting)\s+([A-Z][a-zA-ZÀ-ÿ-]+(?:\s+[A-Z][a-zA-ZÀ-ÿ-]+)?)/
  );
  const candidate = placePhrase?.[1]?.trim();
  const stopWords = new Set(['Day', 'Morning', 'Afternoon', 'Evening', 'VOYEXA', 'Hidden', 'Here', 'The', 'Your']);
  if (candidate && !stopWords.has(candidate.split(' ')[0])) {
    return { destination: fallbackDest, customLabel: candidate };
  }

  return { destination: fallbackDest };
}

function matchCatalogPlace(
  stopTitle: string,
  stopNotes: string,
  destinationId: string,
  places: Place[]
): Place | undefined {
  const haystack = normalizeText(`${stopTitle} ${stopNotes}`);
  const destPlaces = places.filter((p) => p.destinationId === destinationId);
  const candidates = destPlaces.length > 0 ? [...destPlaces, ...places] : places;

  for (const place of candidates) {
    const placeNameNorm = normalizeText(place.name);
    if (placeNameNorm.length >= 4 && haystack.includes(placeNameNorm)) {
      return place;
    }
    // Check significant words (e.g., "Fushimi Inari" inside "Fushimi Inari Taisha")
    const coreWords = placeNameNorm
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['temple', 'shrine', 'park', 'beach', 'market', 'hotel', 'cafe', 'trail'].includes(w));
    if (coreWords.length >= 2 && coreWords.slice(0, 2).every((w) => haystack.includes(w))) {
      return place;
    }
  }
  return undefined;
}

function parseStopLine(rawContent: string): { title: string; notes: string } | null {
  const cleaned = stripMarkdown(rawContent);
  if (cleaned.length < 4) return null;

  const lower = cleaned.toLowerCase();
  if (NON_STOP_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return null;
  }

  // Strip leading time-of-day label like "Morning — Fushimi Inari: walk the torii gates"
  const withoutSlotLabel = cleaned.replace(
    /^(?:early\s+morning|late\s+morning|morning|midday|lunch|late\s+afternoon|afternoon|sunset|evening|dinner|night|sunrise)\s*(?:\([^)]*\))?\s*[:\-–—]\s*/i,
    ''
  );
  const target = withoutSlotLabel.length >= 4 ? withoutSlotLabel : cleaned;

  // Split on first strong separator (: or — or – or " - ")
  const sepMatch = target.match(/^(.{3,85}?)(?:\s*[—–]\s*|\s+-\s+|:\s+)(.+)$/);
  if (sepMatch) {
    const title = clamp(sepMatch[1].replace(/[.,;]+$/, ''), 110);
    const notes = clamp(sepMatch[2], 280);
    if (title.length >= 3) {
      return { title, notes };
    }
  }

  // Otherwise take first sentence/clause as title
  const dotIdx = target.indexOf('. ');
  if (dotIdx > 3 && dotIdx <= 90) {
    return {
      title: clamp(target.slice(0, dotIdx), 110),
      notes: clamp(target.slice(dotIdx + 2), 280),
    };
  }

  return {
    title: clamp(target, 110),
    notes: 'Added from VOYEXA AI Suggestion — verify hours and availability locally.',
  };
}

function buildTripTitle(
  destinationLabel: string,
  daysCount: number,
  userPrompt: string | undefined,
  assistantText: string
): string {
  const combined = `${userPrompt ?? ''} ${assistantText}`;
  const lower = combined.toLowerCase();

  let theme = 'Explorer';
  if (/\bcultural?\s+walk\b/.test(lower)) theme = 'Cultural Walk';
  else if (/\bfood|culinary|dining|ramen|caf[eé]\b/.test(lower)) theme = 'Food & Culture';
  else if (/\bhidden gems?\b/.test(lower)) theme = 'Hidden Gems';
  else if (/\bhik(e|ing)|nature|mountain|trail\b/.test(lower)) theme = 'Nature & Trails';
  else if (/\bbeach|island|coast|lagoon\b/.test(lower)) theme = 'Coastal Escape';
  else if (/\bfamily\b/.test(lower)) theme = 'Family Plan';
  else if (/\bbudget\b/.test(lower)) theme = 'Budget Journey';

  const dayTag = daysCount > 1 ? `${daysCount}-Day ` : '';
  return clamp(`${destinationLabel} ${dayTag}${theme} (AI)`, 95);
}

/**
 * Deterministically parses a natural-language VOYEXA AI Companion response into
 * an actionable trip plan with day-by-day stops ready to populate "My Trips".
 */
export function parseActionableItinerary(
  assistantText: string,
  userPrompt: string | undefined,
  destinations: Destination[],
  places: Place[],
  contextLabel?: string
): ParsedAiItinerary {
  const emptyResult: ParsedAiItinerary = {
    isActionable: false,
    tripName: '',
    destinationId: destinations[0]?.id ?? 'kyoto',
    destinationLabel: destinations[0]?.name ?? 'Kyoto',
    daysCount: 1,
    budgetTier: 'Moderate',
    purpose: 'Leisure',
    interests: ['History & Culture'],
    stops: [],
  };

  if (!assistantText || assistantText.trim().length < 50) {
    return emptyResult;
  }

  const lines = assistantText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const { destination, customLabel } = matchDestination(
    assistantText,
    userPrompt,
    destinations,
    contextLabel
  );
  const destinationLabel = customLabel ?? destination.name;

  let currentDay = 1;
  let explicitDayHeaders = 0;
  const distinctDayNumbers = new Set<number>();
  let maxDaySeen = 1;
  const stopsByDayCount = new Map<number, number>();
  const dayHeaderSubtitles = new Map<number, string>();
  const dayProseLines = new Map<number, string[]>();
  const parsedStops: ParsedAiStop[] = [];
  const MAX_SCAN_STOPS = 60;

  for (const rawLine of lines) {
    const cleanLine = stripMarkdown(rawLine);

    // Detect "Day 1", "**Day 1**", "Day 2: Arashiyama & Temples", "### Day 3 - Food Tour", "1. Day 1: ..."
    const dayHeaderMatch = cleanLine.match(
      /^(?:\d{1,2}[.)]\s+)?day\s+(\d{1,2})\b(?:\s*\([^)]*\))?(?:\s*[:\-–—]\s*(.*))?$/i
    );
    if (dayHeaderMatch) {
      const parsedDay = Math.max(1, Math.min(10, Number(dayHeaderMatch[1])));
      currentDay = parsedDay;
      maxDaySeen = Math.max(maxDaySeen, parsedDay);
      explicitDayHeaders++;
      distinctDayNumbers.add(parsedDay);
      const subtitle = (dayHeaderMatch[2] ?? '').trim();
      if (subtitle.length >= 3) {
        dayHeaderSubtitles.set(parsedDay, subtitle);
      }
      continue;
    }

    // Detect bullet or numbered list item
    const listMatch = rawLine.match(/^(?:[-*•]+|\d{1,2}[.)])\s+(.+)$/);
    if (listMatch) {
      const itemBody = listMatch[1].trim();

      // Check inline "Day 2: ..." inside a bullet
      const inlineDayMatch = stripMarkdown(itemBody).match(/^day\s+(\d{1,2})\s*[:\-–—]\s*(.+)$/i);
      const effectiveText = inlineDayMatch ? inlineDayMatch[2] : itemBody;
      if (inlineDayMatch) {
        const inlineDay = Math.max(1, Math.min(10, Number(inlineDayMatch[1])));
        currentDay = inlineDay;
        maxDaySeen = Math.max(maxDaySeen, inlineDay);
        explicitDayHeaders++;
        distinctDayNumbers.add(inlineDay);
      }

      const parsed = parseStopLine(effectiveText);
      if (!parsed) continue;

      const idxInDay = stopsByDayCount.get(currentDay) ?? 0;
      stopsByDayCount.set(currentDay, idxInDay + 1);

      const matchedPlace = matchCatalogPlace(parsed.title, parsed.notes, destination.id, places);
      parsedStops.push({
        dayNumber: currentDay,
        startTime: inferTimeFromText(effectiveText, idxInDay),
        title: parsed.title,
        itemType: inferItemType(parsed.title, parsed.notes),
        notes: parsed.notes,
        placeId: matchedPlace?.id,
        latitude: matchedPlace?.latitude ?? destination.latitude,
        longitude: matchedPlace?.longitude ?? destination.longitude,
      });

      if (parsedStops.length >= MAX_SCAN_STOPS) break;
      continue;
    }

    // Also support bold sub-entries like "**Morning:** Fushimi Inari — ..." without leading dash
    const timePrefixedMatch = cleanLine.match(
      /^(?:early\s+morning|late\s+morning|morning|midday|lunch|afternoon|sunset|evening|dinner|night)\s*[:\-–—]\s*(.+)$/i
    );
    if (timePrefixedMatch && explicitDayHeaders > 0) {
      const parsed = parseStopLine(cleanLine);
      if (!parsed) continue;
      const idxInDay = stopsByDayCount.get(currentDay) ?? 0;
      stopsByDayCount.set(currentDay, idxInDay + 1);
      const matchedPlace = matchCatalogPlace(parsed.title, parsed.notes, destination.id, places);
      parsedStops.push({
        dayNumber: currentDay,
        startTime: inferTimeFromText(cleanLine, idxInDay),
        title: parsed.title,
        itemType: inferItemType(parsed.title, parsed.notes),
        notes: parsed.notes,
        placeId: matchedPlace?.id,
        latitude: matchedPlace?.latitude ?? destination.latitude,
        longitude: matchedPlace?.longitude ?? destination.longitude,
      });
      if (parsedStops.length >= MAX_SCAN_STOPS) break;
      continue;
    }

    // Capture prose lines beneath an explicit Day header in case Gemini responds without bullet points
    if (explicitDayHeaders > 0 && cleanLine.length >= 15) {
      const lower = cleanLine.toLowerCase();
      if (!NON_STOP_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
        const existing = dayProseLines.get(currentDay) ?? [];
        existing.push(cleanLine);
        dayProseLines.set(currentDay, existing);
      }
    }
  }

  // Handle Day headers that used prose paragraphs or inline titles instead of bullets
  if (explicitDayHeaders > 0) {
    for (let d = 1; d <= maxDaySeen; d++) {
      if ((stopsByDayCount.get(d) ?? 0) > 0) continue;
      const subtitle = dayHeaderSubtitles.get(d);
      const prose = (dayProseLines.get(d) ?? []).join(' ').trim();
      if (!subtitle && !prose) continue;

      const title = clamp(
        subtitle || parseStopLine(prose)?.title || `${destinationLabel} Day ${d} Walk`,
        110
      );
      const notes = clamp(
        prose || 'Added from VOYEXA AI Suggestion — verify hours and availability locally.',
        280
      );
      const matchedPlace = matchCatalogPlace(title, notes, destination.id, places);
      parsedStops.push({
        dayNumber: d,
        startTime: inferTimeFromText(`${title} ${notes}`, 0),
        title,
        itemType: inferItemType(title, notes),
        notes,
        placeId: matchedPlace?.id,
        latitude: matchedPlace?.latitude ?? destination.latitude,
        longitude: matchedPlace?.longitude ?? destination.longitude,
      });
      stopsByDayCount.set(d, 1);
    }
  }

  // Decide whether this response is genuinely actionable as a day-by-day Trip/Itinerary
  const combinedPromptAndText = `${userPrompt ?? ''}\n${assistantText}`;
  const strippedAssistantText = lines.map(stripMarkdown).join('\n');
  const hasRealTimeCues = TIME_CUE_PATTERN.test(strippedAssistantText);
  const distinctDayCount = distinctDayNumbers.size;

  const hasStrongItinerarySignal =
    distinctDayCount >= 2 || (distinctDayCount >= 1 && hasRealTimeCues);

  const rejectedByNegativeGuard = isRejectedAsNonItinerary(
    strippedAssistantText,
    userPrompt,
    distinctDayCount
  );

  // Reject implausibly high stop counts (> 12 stops per day)
  const inferredDaysCount = Math.max(
    maxDaySeen,
    distinctDayCount >= 1
      ? Math.max(
          distinctDayCount,
          (() => {
            const promptDaysMatch = combinedPromptAndText.match(/\b(\d{1,2})\s*[- ]?days?\b/i);
            return promptDaysMatch ? Math.max(1, Math.min(10, Number(promptDaysMatch[1]))) : 1;
          })()
        )
      : 1
  );
  const maxStopsInAnyDay = Math.max(0, ...Array.from(stopsByDayCount.values()));
  const exceedsStopDensityLimit =
    maxStopsInAnyDay > MAX_STOPS_PER_DAY ||
    parsedStops.length > inferredDaysCount * MAX_STOPS_PER_DAY;

  const isActionable =
    hasStrongItinerarySignal &&
    !rejectedByNegativeGuard &&
    !exceedsStopDensityLimit &&
    parsedStops.length >= 1;

  if (!isActionable) {
    return emptyResult;
  }

  const daysCount = inferredDaysCount;
  const distributedStops: ParsedAiStop[] = parsedStops;

  const budgetTier = inferBudgetTier(combinedPromptAndText);
  const purpose = inferPurpose(combinedPromptAndText);

  return {
    isActionable: true,
    tripName: buildTripTitle(destinationLabel, daysCount, userPrompt, assistantText),
    destinationId: destination.id,
    destinationLabel,
    daysCount,
    budgetTier,
    purpose,
    interests: destination.categories.slice(0, 3),
    stops: distributedStops,
  };
}

function addDaysIso(start: Date, offsetDays: number): string {
  const next = new Date(start.getTime() + offsetDays * 86_400_000);
  return next.toISOString().slice(0, 10);
}

/**
 * Builds a complete Trip + AI-Suggestion-tagged ItineraryItem[] ready to be
 * saved to IndexedDB and synced to Firestore under the user's account.
 */
export function buildTripAndItemsFromAi(
  plan: ParsedAiItinerary,
  profile: UserProfile,
  destinations: Destination[]
): BuiltAiTripResult {
  const now = new Date();
  const timestamp = Date.now();
  const suffix = Math.random().toString(36).slice(2, 6);
  const tripId = `trip-ai-${timestamp}-${suffix}`;

  const matchedDest = destinations.find((d) => d.id === plan.destinationId) ?? destinations[0];
  const departureDate = addDaysIso(now, 7);
  const returnDate = addDaysIso(now, 7 + Math.max(1, plan.daysCount) - 1);

  const dailyRate =
    plan.budgetTier === 'Budget' ? 120 : plan.budgetTier === 'Luxury' ? 550 : 260;

  const trip: Trip = {
    id: tripId,
    name: clamp(plan.tripName || `${plan.destinationLabel} Trip (AI)`, 110),
    startingLocation: profile.homeCountry?.trim() || 'Home City',
    destinationId: matchedDest?.id ?? plan.destinationId,
    departureDate,
    returnDate,
    travellers: plan.purpose === 'Family' ? 3 : plan.purpose === 'Solo' ? 1 : 2,
    purpose: plan.purpose,
    budgetTier: plan.budgetTier,
    budgetLimit: dailyRate * Math.max(1, plan.daysCount),
    currency: profile.baseCurrency || 'USD',
    interests: plan.interests.length > 0 ? plan.interests : ['History & Culture'],
    notes:
      'Created from VOYEXA AI Suggestion — verify opening hours, transit schedules, and pricing directly with local providers.',
    createdAt: now.toISOString(),
  };

  const dayCounters = new Map<number, number>();
  const items: ItineraryItem[] = plan.stops.map((stop, idx) => {
    const dayNumber = Math.max(1, Math.min(plan.daysCount, stop.dayNumber));
    const sortOrder = dayCounters.get(dayNumber) ?? 0;
    dayCounters.set(dayNumber, sortOrder + 1);

    return {
      id: `itin-ai-${timestamp}-${idx}-${suffix}`,
      tripId,
      placeId: stop.placeId,
      title: clamp(stop.title, 130),
      itemType: stop.itemType,
      dayNumber,
      sortOrder,
      startTime: stop.startTime || DEFAULT_SLOTS[Math.min(sortOrder, DEFAULT_SLOTS.length - 1)],
      notes: clamp(stop.notes, 450),
      latitude: stop.latitude ?? matchedDest?.latitude,
      longitude: stop.longitude ?? matchedDest?.longitude,
      source: 'AI Suggestion',
    };
  });

  return { trip, items };
}
