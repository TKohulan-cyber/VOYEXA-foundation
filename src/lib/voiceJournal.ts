import { JournalMood, SupportedLanguage } from '../types/voyexa';

export interface FormattedVoiceJournalResult {
  suggestedTitle: string;
  formattedBody: string;
  suggestedMood: JournalMood | null;
  source: 'AI Suggestion' | 'Offline Voice Transcript';
  isOfflineFallback: boolean;
  generatedAt: string;
  model?: string;
}

const VALID_MOODS: JournalMood[] = [
  'Inspired',
  'Relaxed',
  'Adventurous',
  'Grateful',
  'Reflective',
];

export function normalizeJournalMood(raw: unknown): JournalMood | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  return VALID_MOODS.find((m) => m.toLowerCase() === cleaned) ?? null;
}

/**
 * Clean 100% offline ($0.00) transcript formatter used when offline or if
 * the server-side AI formatter is unreachable. Never invents new facts.
 */
export function formatVoiceTranscriptLocally(
  rawTranscript: string,
  destinationName: string
): FormattedVoiceJournalResult {
  const normalized = rawTranscript
    .replace(/\s+/g, ' ')
    .trim();

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const cap = s.charAt(0).toUpperCase() + s.slice(1);
      return /[.!?]$/.test(cap) ? cap : `${cap}.`;
    });

  const formattedBody = sentences.join(' ');
  const firstWords = normalized.split(' ').slice(0, 6).join(' ');
  const suggestedTitle = destinationName
    ? `Voice Note in ${destinationName}`
    : firstWords
      ? firstWords.charAt(0).toUpperCase() + firstWords.slice(1)
      : 'Travel Voice Reflection';

  return {
    suggestedTitle: suggestedTitle.slice(0, 120),
    formattedBody: formattedBody.slice(0, 4800),
    suggestedMood: 'Reflective',
    source: 'Offline Voice Transcript',
    isOfflineFallback: true,
    generatedAt: new Date().toISOString(),
  };
}

export async function requestFormattedJournalEntry(params: {
  rawTranscript: string;
  destinationName: string;
  tripName?: string;
  entryDate?: string;
  targetLanguage?: SupportedLanguage;
  isOnline: boolean;
}): Promise<FormattedVoiceJournalResult> {
  const {
    rawTranscript,
    destinationName,
    tripName,
    entryDate,
    targetLanguage = 'en',
    isOnline,
  } = params;

  const trimmed = rawTranscript.trim();
  if (!isOnline || trimmed.length < 3) {
    return formatVoiceTranscriptLocally(trimmed, destinationName);
  }

  try {
    const response = await fetch('/api/ai/format-journal', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        rawTranscript: trimmed.slice(0, 4000),
        destinationName: destinationName.slice(0, 120),
        tripName: tripName?.slice(0, 140),
        entryDate,
        targetLanguage,
      }),
    });

    if (!response.ok) {
      return formatVoiceTranscriptLocally(trimmed, destinationName);
    }

    const data = (await response.json()) as {
      suggestedTitle?: unknown;
      formattedBody?: unknown;
      suggestedMood?: unknown;
      generatedAt?: unknown;
      model?: unknown;
    };

    const bodyText =
      typeof data.formattedBody === 'string' && data.formattedBody.trim().length > 0
        ? data.formattedBody.trim().slice(0, 4800)
        : '';

    if (!bodyText) {
      return formatVoiceTranscriptLocally(trimmed, destinationName);
    }

    const fallback = formatVoiceTranscriptLocally(trimmed, destinationName);
    return {
      suggestedTitle:
        typeof data.suggestedTitle === 'string' && data.suggestedTitle.trim().length > 0
          ? data.suggestedTitle.trim().slice(0, 140)
          : fallback.suggestedTitle,
      formattedBody: bodyText,
      suggestedMood: normalizeJournalMood(data.suggestedMood) ?? 'Reflective',
      source: 'AI Suggestion',
      isOfflineFallback: false,
      generatedAt:
        typeof data.generatedAt === 'string' ? data.generatedAt : new Date().toISOString(),
      model: typeof data.model === 'string' ? data.model : undefined,
    };
  } catch {
    return formatVoiceTranscriptLocally(trimmed, destinationName);
  }
}
