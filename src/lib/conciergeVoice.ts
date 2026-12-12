/**
 * Stage 4C: Concierge Voice — Native Web Speech Synthesis Engine
 * - 100% offline, $0.00 cost via browser native window.speechSynthesis
 * - Strips Markdown formatting (bold, italics, headings, links, bullets, code) before speaking
 * - Selects a calm, high-quality local voice when available (slightly slower rate, warm pitch)
 * - Session-guarded playback prevents race conditions on rapid play/stop clicks
 */

export const CONCIERGE_VOICE_UNSUPPORTED_TOAST =
  'Voice playback not supported on this browser';

export const CONCIERGE_VOICE_RATE = 0.92;
export const CONCIERGE_VOICE_PITCH = 1.04;

export interface ConciergeVoiceOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: string) => void;
}

export interface ConciergeVoiceResult {
  ok: boolean;
  sessionId: number;
  cleanedText: string;
  error?: string;
}

/**
 * Checks whether the current browser supports native Web Speech Synthesis.
 */
export function isConciergeVoiceSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.speechSynthesis.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Strips Markdown syntax, raw URLs, language tags, and excessive symbols from an AI response
 * so browser Text-to-Speech reads clean, natural spoken prose.
 */
export function stripMarkdownForSpeech(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let cleaned = rawText;

  // Remove fenced code blocks while keeping inner plain text readable if short
  cleaned = cleaned.replace(/```[\w-]*\n?([\s\S]*?)```/g, ' $1 ');

  // Remove inline code backticks
  cleaned = cleaned.replace(/`([^`]+)`/g, '$1');

  // Replace markdown images ![alt](url) with alt text
  cleaned = cleaned.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1');

  // Replace markdown links [label](url) with label
  cleaned = cleaned.replace(/\[([^\]]+)\]\((?:https?:\/\/|mailto:|\/)[^)]+\)/g, '$1');

  // Remove trailing BCP-47 phrasebook tags like [ja-JP] or [en-US]
  cleaned = cleaned.replace(/\s*\[[a-z]{2}(?:-[A-Z]{2})?\]/gi, '');

  // Strip raw http(s) URLs so TTS does not read out slashes and query strings
  cleaned = cleaned.replace(/https?:\/\/\S+/gi, '');

  // Strip markdown heading prefixes (#, ##, ###)
  cleaned = cleaned.replace(/^\s{0,3}#{1,6}\s+/gm, '');

  // Strip blockquote markers
  cleaned = cleaned.replace(/^\s*>\s?/gm, '');

  // Strip horizontal rules (---, ***, ___)
  cleaned = cleaned.replace(/^\s*(?:[-*_]\s*){3,}$/gm, ' ');

  // Strip bold, italic, and strikethrough markers (**, __, *, _, ~~)
  cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, '$1');
  cleaned = cleaned.replace(/__([^_]+)__/g, '$1');
  cleaned = cleaned.replace(/~~([^~]+)~~/g, '$1');
  cleaned = cleaned.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?;:]|$)/g, '$1$2');
  cleaned = cleaned.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?;:]|$)/g, '$1$2');

  // Clean stray remaining asterisks or hashtags
  cleaned = cleaned.replace(/[*#]+/g, '');

  // Normalize bullet list prefixes (- , • , 1. ) into natural spoken pauses
  cleaned = cleaned.replace(/^\s*[-•]\s+/gm, '');

  // Turn line breaks into gentle sentence breaks if not already punctuated
  cleaned = cleaned
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/[.!?…,:;]$/.test(line) ? line : `${line}.`))
    .join(' ');

  // Collapse multiple spaces and clean stray duplicate periods
  cleaned = cleaned
    .replace(/\s{2,}/g, ' ')
    .replace(/\.{2,}/g, '.')
    .trim();

  return cleaned;
}

/**
 * Resolves a short VOYEXA language code ('en', 'es', 'fr', 'ja', 'si', 'ta') into a BCP-47 tag.
 */
export function resolveConciergeSpeechLang(preferredLanguage?: string | null): string {
  const code = (preferredLanguage || 'en').trim().toLowerCase();
  const map: Record<string, string> = {
    en: 'en-US',
    es: 'es-ES',
    fr: 'fr-FR',
    ja: 'ja-JP',
    si: 'si-LK',
    ta: 'ta-IN',
  };
  if (map[code]) return map[code];
  if (/^[a-z]{2}-[a-z]{2}$/i.test(code)) {
    const [lang, region] = code.split('-');
    return `${lang.toLowerCase()}-${region.toUpperCase()}`;
  }
  return 'en-US';
}

const PREMIUM_VOICE_HINTS = [
  'natural',
  'neural',
  'enhanced',
  'premium',
  'samantha',
  'karen',
  'moira',
  'serena',
  'aria',
  'jenny',
  'google us english',
  'google uk english female',
];

/**
 * Picks a calm, high-clarity voice matching the target language when the browser exposes voices.
 */
export function selectCalmConciergeVoice(
  voices: SpeechSynthesisVoice[],
  targetLang = 'en-US'
): SpeechSynthesisVoice | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const lowerTarget = targetLang.toLowerCase();
  const baseLang = lowerTarget.split('-')[0];

  const langMatches = voices.filter((v) => {
    const vLang = (v.lang || '').toLowerCase();
    return vLang === lowerTarget || vLang.startsWith(`${baseLang}-`) || vLang === baseLang;
  });

  const pool = langMatches.length > 0 ? langMatches : voices;

  // Prefer higher-quality / calmer named local or enhanced voices
  for (const hint of PREMIUM_VOICE_HINTS) {
    const found = pool.find((v) => (v.name || '').toLowerCase().includes(hint));
    if (found) return found;
  }

  // Next prefer an exact locale match, then a localService voice for reliable offline playback
  const exactLocale = pool.find((v) => (v.lang || '').toLowerCase() === lowerTarget);
  if (exactLocale) return exactLocale;

  const localVoice = pool.find((v) => v.localService);
  return localVoice ?? pool[0] ?? null;
}

// Monotonically increasing session counter guards against rapid play/stop clicks
let activeConciergeSessionId = 0;

export function getActiveConciergeVoiceSessionId(): number {
  return activeConciergeSessionId;
}

/**
 * Stops any active Concierge Voice playback immediately.
 */
export function stopConciergeSpeech(): void {
  activeConciergeSessionId += 1;
  if (!isConciergeVoiceSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel edge cases
  }
}

/**
 * Reads an AI response aloud using native window.speechSynthesis ($0.00 offline).
 * Strips markdown before speaking and configures calm concierge pacing.
 */
export function speakConciergeResponse(
  rawText: string,
  options: ConciergeVoiceOptions = {}
): ConciergeVoiceResult {
  const cleanedText = stripMarkdownForSpeech(rawText);
  if (!cleanedText) {
    return {
      ok: false,
      sessionId: activeConciergeSessionId,
      cleanedText: '',
      error: 'Nothing to read aloud.',
    };
  }

  if (!isConciergeVoiceSupported()) {
    return {
      ok: false,
      sessionId: activeConciergeSessionId,
      cleanedText,
      error: CONCIERGE_VOICE_UNSUPPORTED_TOAST,
    };
  }

  const synth = window.speechSynthesis;
  activeConciergeSessionId += 1;
  const sessionId = activeConciergeSessionId;

  try {
    synth.cancel();
  } catch {
    // Safe to ignore if nothing was speaking
  }

  const targetLang = resolveConciergeSpeechLang(options.lang);
  const utterance = new window.SpeechSynthesisUtterance(cleanedText);
  utterance.lang = targetLang;
  utterance.rate = options.rate ?? CONCIERGE_VOICE_RATE;
  utterance.pitch = options.pitch ?? CONCIERGE_VOICE_PITCH;

  const voices =
    typeof synth.getVoices === 'function' ? synth.getVoices() : [];
  const chosenVoice = selectCalmConciergeVoice(voices, targetLang);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
  }

  utterance.onstart = () => {
    if (sessionId !== activeConciergeSessionId) return;
    options.onStart?.();
  };

  utterance.onend = () => {
    if (sessionId !== activeConciergeSessionId) return;
    options.onEnd?.();
  };

  utterance.onerror = (event) => {
    if (sessionId !== activeConciergeSessionId) return;
    const code = (event as SpeechSynthesisErrorEvent)?.error || 'interrupted';
    if (code === 'canceled' || code === 'interrupted') {
      options.onEnd?.();
      return;
    }
    options.onError?.(code);
  };

  try {
    synth.speak(utterance);
    return {
      ok: true,
      sessionId,
      cleanedText,
    };
  } catch {
    return {
      ok: false,
      sessionId,
      cleanedText,
      error: CONCIERGE_VOICE_UNSUPPORTED_TOAST,
    };
  }
}
