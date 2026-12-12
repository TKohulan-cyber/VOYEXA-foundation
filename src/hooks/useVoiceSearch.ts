import { useCallback, useEffect, useRef, useState } from 'react';
import { getLanguageMeta } from '../lib/i18n';
import { SupportedLanguage } from '../types/voyexa';

interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export const VOICE_UNSUPPORTED_MESSAGE = 'Voice input not supported on this browser';

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export interface UseVoiceSearchOptions {
  onUnsupported?: (message: string) => void;
}

export function useVoiceSearch(
  language: SupportedLanguage | string,
  onTranscript: (text: string) => void,
  options?: UseVoiceSearchOptions
) {
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const onUnsupportedRef = useRef(options?.onUnsupported);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    onUnsupportedRef.current = options?.onUnsupported;
  }, [options?.onUnsupported]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
      recognitionRef.current = null;
    };
  }, []);

  const isSupported = isSpeechRecognitionSupported();

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setVoiceError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(VOICE_UNSUPPORTED_MESSAGE);
      onUnsupportedRef.current?.(VOICE_UNSUPPORTED_MESSAGE);
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = getLanguageMeta(language as SupportedLanguage).speechLocale;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        if (transcript) {
          onTranscriptRef.current(transcript);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(
            'Microphone permission was declined. VOYEXA only listens while active and never records audio.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected. Tap the microphone again and speak clearly.');
        } else {
          setVoiceError(`Voice recognition stopped (${event.error}).`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setVoiceError('Unable to start microphone recognition right now.');
      setIsListening(false);
    }
  }, [isListening, language, stopListening]);

  return {
    isSupported,
    isListening,
    voiceError,
    startListening,
    stopListening,
    clearVoiceError: () => setVoiceError(null),
  };
}
