import { getOfflineCulturalGuide } from './culturalConcierge';
import {
  CultureCheatSheet,
  Destination,
  SavedCultureCheatSheet,
} from '../types/voyexa';

export const CULTURE_COACH_AI_LABEL = 'AI Suggestion';
export const CULTURE_COACH_NON_MEDICAL_NOTE =
  'AI Suggestion for general cultural awareness only — not legal, official government, or medical advice. Always observe posted local signs and customs.';

export interface CultureCoachApiResponse {
  cheatSheet?: CultureCheatSheet;
  error?: string;
}

/**
 * Calls the server-side, rate-limited, Zod-validated `/api/ai/culture-coach` endpoint.
 */
export async function fetchCultureCheatSheet(
  destination: Pick<Destination, 'id' | 'name' | 'country' | 'region'>,
  language = 'en'
): Promise<{ ok: true; data: CultureCheatSheet } | { ok: false; error: string }> {
  try {
    const response = await fetch('/api/ai/culture-coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destinationId: destination.id,
        destinationName: destination.name,
        country: destination.country,
        region: destination.region,
        language,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as CultureCoachApiResponse;
    if (!response.ok || !payload.cheatSheet) {
      return {
        ok: false,
        error:
          payload.error ||
          'AI Culture Coach is temporarily unavailable. You can view the Offline Reference guide instead.',
      };
    }

    return {
      ok: true,
      data: {
        ...payload.cheatSheet,
        source: 'AI Suggestion',
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to reach AI Culture Coach while offline. Showing offline reference option.',
    };
  }
}

/**
 * Builds a strictly labeled Offline Reference cheat sheet from VOYEXA's curated $0.00 offline
 * cultural phrasebook when the user is offline or AI is temporarily unavailable.
 * Never mislabels offline reference data as live AI output.
 */
export function buildOfflineCultureFallback(
  destination: Pick<Destination, 'id' | 'name' | 'country'>
): CultureCheatSheet {
  const guide = getOfflineCulturalGuide(destination.id);
  return {
    destinationId: destination.id,
    destinationName: destination.name,
    country: destination.country,
    source: 'Offline Reference',
    greetingsAndEtiquette: [
      ...guide.etiquetteTips.slice(0, 2),
      `Local primary language: ${guide.languageLabel}. Use polite greetings when entering shops or restaurants.`,
    ],
    tippingRules: [guide.tippingNote],
    dos: [
      ...guide.etiquetteTips.slice(0, 2),
      'Check posted rules at temples, heritage landmarks, and quiet public transit zones.',
    ],
    donts: [
      'Avoid photographing residents or sacred ceremonies without clear permission.',
      'Do not assume tipping or dress expectations match your home country.',
    ],
    localPhrases: guide.phrases.map((p) => ({
      phrase: p.phrase,
      meaning: p.meaning,
      lang: p.lang,
    })),
    disclaimer:
      'Offline Reference from VOYEXA’s curated $0.00 cultural directory (non-medical, general travel etiquette only). Connect online to refresh with AI Culture Coach.',
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Converts a CultureCheatSheet into an offline Trip Vault entry stored in IndexedDB.
 */
export function createSavedCultureCheatSheet(
  sheet: CultureCheatSheet,
  tripId?: string
): SavedCultureCheatSheet {
  return {
    ...sheet,
    id: `culture-${sheet.destinationId}-${Date.now()}`,
    tripId: tripId || undefined,
    savedAt: new Date().toISOString(),
  };
}

/**
 * Formats a Culture Cheat Sheet into clean, readable plain text for clipboard copy.
 */
export function formatCultureCheatSheetText(sheet: CultureCheatSheet): string {
  const lines: string[] = [
    `VOYEXA Culture Coach — ${sheet.destinationName}, ${sheet.country} (${sheet.source})`,
    '',
    'Greetings & Etiquette:',
    ...sheet.greetingsAndEtiquette.map((item) => `- ${item}`),
    '',
    'Tipping Rules:',
    ...sheet.tippingRules.map((item) => `- ${item}`),
    '',
    "Do's:",
    ...sheet.dos.map((item) => `- ${item}`),
    '',
    "Don'ts:",
    ...sheet.donts.map((item) => `- ${item}`),
    '',
    'Local Phrases:',
    ...sheet.localPhrases.map(
      (p) => `- ${p.phrase} = ${p.meaning}${p.pronunciation ? ` (${p.pronunciation})` : ''}`
    ),
    '',
    sheet.disclaimer,
  ];
  return lines.join('\n');
}
