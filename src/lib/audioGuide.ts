import { ItineraryItem } from '../types/voyexa';

export const AUDIO_GUIDE_UNSUPPORTED_TOAST =
  'Audio guide is not supported on this browser.';

export interface AudioGuideSegment {
  id: string;
  label: string;
  timeLabel?: string;
  text: string;
}

export interface AudioGuideScript {
  dayNumber: number;
  destinationName: string;
  stopCount: number;
  estimatedSeconds: number;
  segments: AudioGuideSegment[];
  fullText: string;
}

export type AudioGuideStatus = 'idle' | 'speaking' | 'paused';

export function isAudioGuideSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Formats 24-hour itinerary times (e.g. "09:00", "14:30") into natural spoken English
 * ("9:00 AM", "2:30 PM") while gracefully preserving custom text labels.
 */
export function formatSpokenTime(rawTime: string): string {
  const trimmed = (rawTime || '').trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return trimmed || 'the start of your day';

  const hours24 = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    !Number.isInteger(hours24) ||
    !Number.isInteger(minutes) ||
    hours24 < 0 ||
    hours24 > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return trimmed;
  }

  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const paddedMin = minutes === 0 ? '' : `:${String(minutes).padStart(2, '0')}`;
  return `${hours12}${paddedMin} ${meridiem}`;
}

function ensureSentenceEnding(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

/**
 * Generates a structured, podcast-style spoken script for a single day of a trip itinerary.
 * 100% deterministic, offline, and $0.00 cost.
 */
export function buildDayAudioScript(params: {
  dayNumber: number;
  destinationName: string;
  items: ItineraryItem[];
}): AudioGuideScript {
  const dayNumber = Math.max(1, Math.floor(params.dayNumber || 1));
  const destinationName = (params.destinationName || 'your destination').trim();
  const ordered = [...params.items].sort((a, b) => a.sortOrder - b.sortOrder);

  const segments: AudioGuideSegment[] = [];

  if (ordered.length === 0) {
    const emptyText = `Welcome to Day ${dayNumber} in ${destinationName}. Your schedule for Day ${dayNumber} is currently open. Add stops to your itinerary to listen to your personalized audio guide.`;
    segments.push({
      id: `day-${dayNumber}-intro`,
      label: `Day ${dayNumber} Overview`,
      text: emptyText,
    });
    return {
      dayNumber,
      destinationName,
      stopCount: 0,
      estimatedSeconds: 10,
      segments,
      fullText: emptyText,
    };
  }

  ordered.forEach((item, index) => {
    const spokenTime = formatSpokenTime(item.startTime);
    const title = item.title.trim() || `Stop ${index + 1}`;
    const noteSentence = item.notes ? ` ${ensureSentenceEnding(item.notes)}` : '';

    let text: string;
    if (index === 0) {
      text = `Welcome to Day ${dayNumber} in ${destinationName}. Your itinerary starts at ${spokenTime} with ${title}.${noteSentence}`;
    } else if (index === ordered.length - 1) {
      text = `Finally, at ${spokenTime}, you will visit ${title}.${noteSentence} That wraps up your Day ${dayNumber} itinerary in ${destinationName}. Have a wonderful day with VOYEXA.`;
    } else {
      text = `Next, you will visit ${title} at ${spokenTime}.${noteSentence}`;
    }

    segments.push({
      id: item.id || `stop-${index}`,
      label: title,
      timeLabel: item.startTime,
      text,
    });
  });

  if (ordered.length === 1) {
    segments[0].text = `${segments[0].text} That wraps up your Day ${dayNumber} itinerary in ${destinationName}. Have a wonderful day with VOYEXA.`;
  }

  const fullText = segments.map((s) => s.text).join(' ');
  const wordCount = fullText.split(/\s+/).filter(Boolean).length;
  // Natural speech rate ~145 words per minute
  const estimatedSeconds = Math.max(6, Math.round((wordCount / 145) * 60));

  return {
    dayNumber,
    destinationName,
    stopCount: ordered.length,
    estimatedSeconds,
    segments,
    fullText,
  };
}

export interface SpeechCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: string) => void;
}

// Monotonically increasing session counter guards against rapid clicking / stale callbacks
let activeSpeechSessionId = 0;

export function getActiveSpeechSessionId(): number {
  return activeSpeechSessionId;
}

/**
 * Cancels any in-flight speech immediately and begins speaking the new script.
 * Safe against rapid clicking: stale utterance callbacks from superseded sessions are ignored.
 */
export function speakAudioGuideScript(
  script: AudioGuideScript,
  callbacks: SpeechCallbacks = {}
): { ok: boolean; sessionId: number; error?: string } {
  if (!isAudioGuideSupported()) {
    return {
      ok: false,
      sessionId: activeSpeechSessionId,
      error: AUDIO_GUIDE_UNSUPPORTED_TOAST,
    };
  }

  const synth = window.speechSynthesis;
  activeSpeechSessionId += 1;
  const sessionId = activeSpeechSessionId;

  // Always stop any previous speech cleanly before starting a new narration
  try {
    synth.cancel();
  } catch {
    // Some browsers throw if cancel() is called while idle; safe to ignore
  }

  const utterance = new window.SpeechSynthesisUtterance(script.fullText);
  utterance.lang = 'en-US';
  utterance.rate = 0.98;
  utterance.pitch = 1.0;

  utterance.onstart = () => {
    if (sessionId !== activeSpeechSessionId) return;
    callbacks.onStart?.();
  };

  utterance.onend = () => {
    if (sessionId !== activeSpeechSessionId) return;
    callbacks.onEnd?.();
  };

  utterance.onerror = (event) => {
    if (sessionId !== activeSpeechSessionId) return;
    const code = (event as SpeechSynthesisErrorEvent)?.error || 'interrupted';
    if (code === 'canceled' || code === 'interrupted') {
      return;
    }
    callbacks.onError?.(code);
  };

  try {
    synth.speak(utterance);
    return { ok: true, sessionId };
  } catch {
    return {
      ok: false,
      sessionId,
      error: AUDIO_GUIDE_UNSUPPORTED_TOAST,
    };
  }
}

export function pauseAudioGuideSpeech(): boolean {
  if (!isAudioGuideSupported()) return false;
  try {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resumeAudioGuideSpeech(): boolean {
  if (!isAudioGuideSupported()) return false;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function stopAudioGuideSpeech(): void {
  activeSpeechSessionId += 1;
  if (!isAudioGuideSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel edge cases
  }
}
