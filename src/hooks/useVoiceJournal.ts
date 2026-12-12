import { useCallback, useEffect, useRef, useState } from 'react';
import { getLanguageMeta } from '../lib/i18n';
import { SupportedLanguage } from '../types/voyexa';

interface SpeechRecognitionAltLike {
  transcript: string;
}

interface SpeechRecognitionResultItemLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionAltLike;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultItemLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface ContinuousSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type ContinuousSpeechRecognitionCtor = new () => ContinuousSpeechRecognitionInstance;

export const VOICE_JOURNAL_UNSUPPORTED_MESSAGE =
  'Voice dictation is not supported in this browser. You can still type your reflection below.';

function getSpeechCtor(): ContinuousSpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: ContinuousSpeechRecognitionCtor;
    webkitSpeechRecognition?: ContinuousSpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isVoiceJournalSupported(): boolean {
  return Boolean(getSpeechCtor());
}

export function formatRecordingElapsed(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface UseVoiceJournalOptions {
  onFinishedTranscript?: (transcript: string) => void;
  onUnsupported?: (message: string) => void;
}

export function useVoiceJournal(
  language: SupportedLanguage | string,
  options?: UseVoiceJournalOptions
) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<ContinuousSpeechRecognitionInstance | null>(null);
  const finalBufferRef = useRef('');
  const interimBufferRef = useRef('');
  const stopRequestedRef = useRef(false);
  const onFinishedRef = useRef(options?.onFinishedTranscript);
  const onUnsupportedRef = useRef(options?.onUnsupported);

  useEffect(() => {
    onFinishedRef.current = options?.onFinishedTranscript;
  }, [options?.onFinishedTranscript]);

  useEffect(() => {
    onUnsupportedRef.current = options?.onUnsupported;
  }, [options?.onUnsupported]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      stopRequestedRef.current = true;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const isSupported = isVoiceJournalSupported();

  const stopRecording = useCallback(() => {
    stopRequestedRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;
    setIsRecording(false);

    const combined = `${finalBufferRef.current} ${interimBufferRef.current}`
      .replace(/\s+/g, ' ')
      .trim();
    if (combined) {
      onFinishedRef.current?.(combined);
    }
  }, []);

  const startRecording = useCallback(() => {
    setVoiceError(null);
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setVoiceError(VOICE_JOURNAL_UNSUPPORTED_MESSAGE);
      onUnsupportedRef.current?.(VOICE_JOURNAL_UNSUPPORTED_MESSAGE);
      return;
    }

    if (isRecording) {
      stopRecording();
      return;
    }

    finalBufferRef.current = '';
    interimBufferRef.current = '';
    stopRequestedRef.current = false;
    setLiveTranscript('');
    setElapsedSeconds(0);

    try {
      const recognition = new Ctor();
      recognition.lang = getLanguageMeta(language as SupportedLanguage).speechLocale;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item?.[0]?.transcript ?? '';
          if (item?.isFinal) {
            finalText += `${text} `;
          } else {
            interimText += `${text} `;
          }
        }
        finalBufferRef.current = finalText.trim();
        interimBufferRef.current = interimText.trim();
        setLiveTranscript(`${finalBufferRef.current} ${interimBufferRef.current}`.trim());
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(
            'Microphone permission was declined. VOYEXA only transcribes while recording and never stores raw audio.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected yet. Tap Record Voice Note and speak clearly.');
        } else if (event.error !== 'aborted') {
          setVoiceError(`Voice dictation paused (${event.error}).`);
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsRecording(false);
        if (!stopRequestedRef.current) {
          const combined = `${finalBufferRef.current} ${interimBufferRef.current}`
            .replace(/\s+/g, ' ')
            .trim();
          if (combined) {
            onFinishedRef.current?.(combined);
          }
        }
      };

      recognitionRef.current = recognition;
      setIsRecording(true);
      recognition.start();
    } catch {
      setVoiceError('Unable to start microphone voice dictation on this device.');
      setIsRecording(false);
    }
  }, [isRecording, language, stopRecording]);

  return {
    isSupported,
    isRecording,
    elapsedSeconds,
    liveTranscript,
    voiceError,
    startRecording,
    stopRecording,
    clearVoiceError: () => setVoiceError(null),
  };
}
