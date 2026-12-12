import { Destination, ItineraryItem, Trip } from '../types/voyexa';
import { getTripDurationDays } from './storage';

export interface ActiveTripAiContext {
  tripId: string;
  tripName: string;
  destinationId: string;
  destinationName: string;
  country: string;
  departureDate: string;
  returnDate: string;
  durationDays: number;
  travellers: number;
  purpose: Trip['purpose'];
  budgetTier: Trip['budgetTier'];
  budgetLimit: number;
  currency: string;
  stops: Array<{
    dayNumber: number;
    startTime: string;
    title: string;
    itemType: ItineraryItem['itemType'];
  }>;
}

export const GLOBAL_AI_WELCOME_MESSAGE =
  'Welcome to VOYEXA AI. Ask me in any language for itinerary ideas, hidden local gems, seasonal packing tips, or travel budgeting guidance. Every answer is clearly marked as an AI Suggestion and never invents live prices, bookings, or medical advice.';

export const GLOBAL_QUICK_PROMPTS = [
  'Suggest a 3-day budget cultural walk in Kyoto',
  'What hidden local gems should I visit around Ella, Sri Lanka?',
  'How should I pack for high altitude in Cusco?',
  'Tips for saving money with multi-currency travel budgets',
];

export function buildActiveTripContext(
  trip: Trip | null,
  destination: Destination | null,
  itineraryItems: ItineraryItem[]
): ActiveTripAiContext | null {
  if (!trip) return null;

  const stops = itineraryItems
    .filter((i) => i.tripId === trip.id)
    .sort((a, b) =>
      a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.sortOrder - b.sortOrder
    )
    .slice(0, 20)
    .map((i) => ({
      dayNumber: i.dayNumber,
      startTime: i.startTime || '09:00',
      title: i.title,
      itemType: i.itemType,
    }));

  return {
    tripId: trip.id,
    tripName: trip.name,
    destinationId: trip.destinationId,
    destinationName: destination?.name ?? trip.destinationId,
    country: destination?.country ?? '',
    departureDate: trip.departureDate,
    returnDate: trip.returnDate,
    durationDays: getTripDurationDays(trip.departureDate, trip.returnDate),
    travellers: trip.travellers,
    purpose: trip.purpose,
    budgetTier: trip.budgetTier,
    budgetLimit: trip.budgetLimit,
    currency: trip.currency,
    stops,
  };
}

export function buildTripCoPilotWelcome(tripContext: ActiveTripAiContext | null | undefined): string {
  if (!tripContext) {
    return GLOBAL_AI_WELCOME_MESSAGE;
  }
  return `Hello! I see you are planning your trip to ${tripContext.destinationName}. How can I help you refine your itinerary or budget today?`;
}

export function buildContextualQuickPrompts(
  tripContext: ActiveTripAiContext | null | undefined
): string[] {
  if (!tripContext) {
    return GLOBAL_QUICK_PROMPTS;
  }
  const dest = tripContext.destinationName;
  const maxDay = tripContext.stops.reduce((acc, s) => Math.max(acc, s.dayNumber), 1);
  const nextDay = Math.min(tripContext.durationDays, maxDay + 1);

  return [
    `What should I pack for ${dest} (${tripContext.departureDate} to ${tripContext.returnDate})?`,
    `Review my ${dest} itinerary and suggest local hidden gems`,
    `How can I stretch my ${tripContext.budgetTier.toLowerCase()} budget (${tripContext.budgetLimit} ${tripContext.currency}) in ${dest}?`,
    `Suggest a Day ${nextDay} walking itinerary in ${dest}`,
  ];
}

/**
 * Formats a compact, rich screen + active trip context string safely capped
 * well within the server's 2000-character Zod validation ceiling.
 */
export function buildTripContextPromptString(
  baseContextLabel: string,
  preferredLanguage: string,
  tripContext: ActiveTripAiContext | null | undefined
): string {
  const base = `${baseContextLabel} | Preferred UI language code: ${preferredLanguage}`;
  if (!tripContext) {
    return base.slice(0, 1800);
  }

  const destLabel = tripContext.country
    ? `${tripContext.destinationName}, ${tripContext.country}`
    : tripContext.destinationName;

  const stopsSummary =
    tripContext.stops.length > 0
      ? tripContext.stops
          .map((s) => `Day ${s.dayNumber} ${s.startTime} ${s.title} (${s.itemType})`)
          .join('; ')
      : 'No itinerary stops scheduled yet';

  const full = [
    base,
    `Active Trip Co-Pilot Context: Trip "${tripContext.tripName}" to ${destLabel}`,
    `Dates: ${tripContext.departureDate} to ${tripContext.returnDate} (${tripContext.durationDays} days)`,
    `Group & Budget: ${tripContext.travellers} traveller(s), ${tripContext.purpose}, ${tripContext.budgetTier} tier, budget limit ${tripContext.budgetLimit} ${tripContext.currency}`,
    `Current Itinerary Stops: ${stopsSummary}`,
  ].join(' | ');

  return full.length > 1800 ? `${full.slice(0, 1797)}...` : full;
}
