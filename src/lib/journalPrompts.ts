import { SupportedLanguage, WeatherSnapshot } from '../types/voyexa';

export interface JournalPromptStopInput {
  title: string;
  itemType?: string;
  notes?: string;
}

export interface JournalPromptWeatherInput {
  temperatureC: number | null;
  conditionLabel: string;
  windKmh: number | null;
}

export interface SmartJournalPromptsResult {
  prompts: string[];
  contextSummary: string;
  source: 'AI Suggestion' | 'Offline Reflection Prompts';
  isOfflineFallback: boolean;
  generatedAt: string;
  model?: string;
}

export const OFFLINE_JOURNAL_PROMPTS: string[] = [
  'What unexpected sight, sound, or local detail made today feel unforgettable?',
  'Which meal, neighborhood walk, or quiet pause stood out most—and how did it make you feel?',
  'If you could bottle one five-minute moment from today to revisit a year from now, which moment would you pick?',
];

export function describeWeatherCodeForJournal(code: number | null): string {
  if (code === null || !Number.isFinite(code)) return 'Local weather conditions';
  if (code === 0) return 'Clear sky';
  if (code >= 1 && code <= 3) return 'Partly cloudy skies';
  if (code === 45 || code === 48) return 'Misty fog';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 85 && code <= 86) return 'Snow showers';
  if (code >= 95 && code <= 99) return 'Thunderstorms';
  return 'Changing skies';
}

export function formatWeatherForJournalPrompt(
  snapshot: WeatherSnapshot | null | undefined
): JournalPromptWeatherInput | null {
  if (!snapshot) return null;
  if (snapshot.temperatureC === null && snapshot.weatherCode === null) return null;
  return {
    temperatureC: snapshot.temperatureC,
    conditionLabel: describeWeatherCodeForJournal(snapshot.weatherCode),
    windKmh: snapshot.windKmh,
  };
}

export function buildOfflineJournalPromptsFallback(
  destinationName?: string
): SmartJournalPromptsResult {
  return {
    prompts: [...OFFLINE_JOURNAL_PROMPTS],
    contextSummary: destinationName
      ? `Offline travel reflection prompts for ${destinationName} (no internet required).`
      : 'Offline travel reflection prompts (no internet required).',
    source: 'Offline Reflection Prompts',
    isOfflineFallback: true,
    generatedAt: new Date().toISOString(),
  };
}

export async function requestSmartJournalPrompts(params: {
  destinationName: string;
  tripName?: string;
  entryDate?: string;
  stops: JournalPromptStopInput[];
  weather?: JournalPromptWeatherInput | null;
  targetLanguage?: SupportedLanguage;
  isOnline: boolean;
}): Promise<SmartJournalPromptsResult> {
  const {
    destinationName,
    tripName,
    entryDate,
    stops,
    weather = null,
    targetLanguage = 'en',
    isOnline,
  } = params;

  if (!isOnline) {
    return buildOfflineJournalPromptsFallback(destinationName);
  }

  try {
    const response = await fetch('/api/ai/journal-prompt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        destinationName: destinationName.slice(0, 120),
        tripName: tripName?.slice(0, 140),
        entryDate,
        stops: stops.slice(0, 15).map((s) => ({
          title: s.title.slice(0, 140),
          itemType: s.itemType?.slice(0, 40),
          notes: s.notes?.slice(0, 240),
        })),
        weather: weather ?? undefined,
        targetLanguage,
      }),
    });

    if (!response.ok) {
      return buildOfflineJournalPromptsFallback(destinationName);
    }

    const data = (await response.json()) as {
      prompts?: unknown;
      contextSummary?: unknown;
      generatedAt?: unknown;
      model?: unknown;
    };

    const validPrompts = Array.isArray(data.prompts)
      ? data.prompts
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 4)
          .map((item) => item.trim())
          .slice(0, 3)
      : [];

    if (validPrompts.length === 0) {
      return buildOfflineJournalPromptsFallback(destinationName);
    }

    while (validPrompts.length < 3) {
      validPrompts.push(OFFLINE_JOURNAL_PROMPTS[validPrompts.length]);
    }

    return {
      prompts: validPrompts,
      contextSummary:
        typeof data.contextSummary === 'string' && data.contextSummary.trim().length > 0
          ? data.contextSummary.trim()
          : `Inspired by your ${destinationName} itinerary`,
      source: 'AI Suggestion',
      isOfflineFallback: false,
      generatedAt:
        typeof data.generatedAt === 'string' ? data.generatedAt : new Date().toISOString(),
      model: typeof data.model === 'string' ? data.model : undefined,
    };
  } catch {
    return buildOfflineJournalPromptsFallback(destinationName);
  }
}
