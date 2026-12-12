import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Compass,
  Globe2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { Destination, Place } from '../types/voyexa';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { parseActionableItinerary, ParsedAiItinerary } from '../lib/aiItineraryParser';
import {
  ActiveTripAiContext,
  buildContextualQuickPrompts,
  buildTripContextPromptString,
  buildTripCoPilotWelcome,
} from '../lib/aiTripContext';
import {
  buildCulturalQuickPrompts,
  extractSpeakablePhrases,
  getOfflineCulturalGuide,
  isSpeechSynthesisSupported,
  resolveDestinationSpeechLang,
  speakLocalPhrase,
} from '../lib/culturalConcierge';
import {
  CONCIERGE_VOICE_UNSUPPORTED_TOAST,
  speakConciergeResponse,
  stopConciergeSpeech,
} from '../lib/conciergeVoice';
import { AiChatSkeleton } from './SkeletonLoader';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mode?: 'general' | 'cultural';
}

interface AiConciergeDrawerProps {
  isOpen: boolean;
  initialPrompt?: string;
  initialMode?: 'general' | 'cultural';
  contextLabel: string;
  preferredLanguage: string;
  isOnline: boolean;
  destinations: Destination[];
  places: Place[];
  activeDestination?: Destination | null;
  activeTripContext?: ActiveTripAiContext | null;
  onAddAiTripToMyTrips: (plan: ParsedAiItinerary) => Promise<void> | void;
  onClose: () => void;
  onClearInitialPrompt: () => void;
  onClearInitialMode?: () => void;
  onToast?: (message: string) => void;
}

export const AiConciergeDrawer: React.FC<AiConciergeDrawerProps> = ({
  isOpen,
  initialPrompt,
  initialMode = 'general',
  contextLabel,
  preferredLanguage,
  isOnline,
  destinations,
  places,
  activeDestination = null,
  activeTripContext = null,
  onAddAiTripToMyTrips,
  onClose,
  onClearInitialPrompt,
  onClearInitialMode,
  onToast,
}) => {
  const [chatMode, setChatMode] = useState<'general' | 'cultural'>(initialMode);
  const [messages, setMessages] = useState<ChatTurn[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: buildTripCoPilotWelcome(activeTripContext),
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [speakingPhrase, setSpeakingPhrase] = useState<string | null>(null);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [addedTurnIds, setAddedTurnIds] = useState<Record<string, boolean>>({});
  const [addingTurnId, setAddingTurnId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastContextTripIdRef = useRef<string | null>(activeTripContext?.tripId ?? null);

  const {
    isListening,
    voiceError,
    startListening,
    stopListening,
    clearVoiceError,
  } = useVoiceSearch(
    preferredLanguage,
    (transcript) => {
      setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    },
    {
      onUnsupported: (msg) => {
        onToast?.(msg);
      },
    }
  );

  useEffect(() => {
    if (!isOpen) {
      if (isListening) stopListening();
      stopConciergeSpeech();
      setSpeakingTurnId(null);
    }
  }, [isOpen, isListening, stopListening]);

  useEffect(() => {
    return () => {
      stopConciergeSpeech();
    };
  }, []);

  const speechSupported = useMemo(() => isSpeechSynthesisSupported(), []);

  const resolvedDestId =
    activeDestination?.id ?? activeTripContext?.destinationId ?? 'kyoto';
  const resolvedDestName =
    activeDestination?.name ?? activeTripContext?.destinationName ?? 'Kyoto';

  const offlineCulturalGuide = useMemo(
    () => getOfflineCulturalGuide(resolvedDestId),
    [resolvedDestId]
  );

  const activeSpeechLang = useMemo(
    () => resolveDestinationSpeechLang(resolvedDestId || contextLabel),
    [resolvedDestId, contextLabel]
  );

  const quickPrompts = useMemo(() => {
    if (chatMode === 'cultural') {
      return buildCulturalQuickPrompts(resolvedDestName);
    }
    return buildContextualQuickPrompts(activeTripContext);
  }, [chatMode, resolvedDestName, activeTripContext]);

  // Sync mode when opened from Explore's Cultural Concierge CTA
  useEffect(() => {
    if (isOpen && initialMode) {
      setChatMode(initialMode);
      onClearInitialMode?.();
    }
  }, [isOpen, initialMode, onClearInitialMode]);

  // Sync welcome message whenever user enters, switches, or leaves a specific trip workspace
  useEffect(() => {
    const nextTripId = activeTripContext?.tripId ?? null;
    const welcomeText = buildTripCoPilotWelcome(activeTripContext);
    const contextChanged = lastContextTripIdRef.current !== nextTripId;
    lastContextTripIdRef.current = nextTripId;

    setMessages((prev) => {
      if (contextChanged && !isOpen) {
        return [
          {
            id: 'welcome',
            role: 'assistant',
            text: welcomeText,
            timestamp: new Date().toISOString(),
          },
        ];
      }
      return prev.map((turn) =>
        turn.id === 'welcome' ? { ...turn, text: welcomeText } : turn
      );
    });
  }, [activeTripContext, isOpen]);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      setInput(initialPrompt);
      onClearInitialPrompt();
    }
  }, [isOpen, initialPrompt, onClearInitialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSpeakPhrase = (phrase: string, lang: string) => {
    setSpeechNotice(null);
    setSpeakingTurnId(null);
    const res = speakLocalPhrase(phrase, lang);
    if (!res.ok) {
      setSpeechNotice(
        res.error || 'Voice pronunciation is not supported in this browser.'
      );
      return;
    }
    setSpeakingPhrase(phrase);
    window.setTimeout(() => {
      setSpeakingPhrase((curr) => (curr === phrase ? null : curr));
    }, 1800);
  };

  const handleToggleSpeakTurn = (turn: ChatTurn) => {
    setSpeechNotice(null);
    setSpeakingPhrase(null);

    if (speakingTurnId === turn.id) {
      stopConciergeSpeech();
      setSpeakingTurnId(null);
      return;
    }

    const result = speakConciergeResponse(turn.text, {
      lang: preferredLanguage,
      onStart: () => {
        setSpeakingTurnId(turn.id);
      },
      onEnd: () => {
        setSpeakingTurnId((curr) => (curr === turn.id ? null : curr));
      },
      onError: () => {
        setSpeakingTurnId((curr) => (curr === turn.id ? null : curr));
        if (onToast) {
          onToast(CONCIERGE_VOICE_UNSUPPORTED_TOAST);
        } else {
          setSpeechNotice(CONCIERGE_VOICE_UNSUPPORTED_TOAST);
        }
      },
    });

    if (!result.ok) {
      const msg = result.error || CONCIERGE_VOICE_UNSUPPORTED_TOAST;
      if (onToast) {
        onToast(msg);
      } else {
        setSpeechNotice(msg);
      }
      return;
    }

    setSpeakingTurnId(turn.id);
  };

  const handleSendMessage = async (overrideMessage?: string) => {
    const finalMessageString = (
      typeof overrideMessage === 'string' ? overrideMessage : input
    ).trim();
    if (!finalMessageString || loading) return;
    if (!isOnline) {
      setError(
        'You are currently offline. You can still tap any offline essential phrase above to hear pronunciation, or reconnect to chat with VOYEXA AI.'
      );
      return;
    }

    setError(null);
    const priorHistory = messages.slice(-8).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 1200),
    }));

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: finalMessageString,
      timestamp: new Date().toISOString(),
      mode: chatMode,
    };

    setMessages((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          message: finalMessageString,
          mode: chatMode,
          context: buildTripContextPromptString(
            contextLabel,
            preferredLanguage,
            activeTripContext
          ),
          history: priorHistory,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      const rawBody = await res.text();
      let data: { reply?: string; source?: string; generatedAt?: string; error?: string } = {};

      if (contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawBody);
        } catch {
          throw new Error('VOYEXA AI is temporarily unavailable. Please try again.');
        }
      } else {
        throw new Error('VOYEXA AI is temporarily unavailable. Please try again.');
      }

      if (!res.ok) {
        throw new Error(data.error || 'VOYEXA AI is temporarily unavailable. Please try again.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'I could not generate a suggestion right now.',
          timestamp: data.generatedAt || new Date().toISOString(),
          mode: chatMode,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach VOYEXA AI.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="voyexa-modal-backdrop fixed inset-0 z-50 flex justify-end bg-[#0B1F3B]/55 backdrop-blur-md">
      <aside
        aria-label="VOYEXA AI Companion"
        className="voyexa-drawer-panel flex h-full w-full max-w-md flex-col border-l border-slate-200/70 bg-white/92 text-[#0B1F3B] shadow-[0_24px_60px_-12px_rgba(11,31,59,0.45)] backdrop-blur-xl dark:border-[#1E3A63]/80 dark:bg-[#0B1F3B]/92 dark:text-[#F5F7FA]"
      >
        {/* Header */}
        <div className="voyexa-royal-hero-card flex items-center justify-between border-b border-white/10 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF] ring-1 ring-[#00D4FF]/30">
              {chatMode === 'cultural' ? (
                <Globe2 className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </span>
            <div>
              <h2 className="font-display text-sm font-bold tracking-wide">
                {chatMode === 'cultural'
                  ? 'Cultural Concierge'
                  : activeTripContext
                  ? 'VOYEXA AI Co-Pilot'
                  : 'VOYEXA AI Companion'}
              </h2>
              <p className="text-[11px] text-slate-300">
                {chatMode === 'cultural'
                  ? `Etiquette, Tipping & Phrasebook · AI Suggestion`
                  : activeTripContext
                  ? `${activeTripContext.destinationName} Trip Context · AI Suggestion`
                  : 'Multilingual Travel Planner · AI Suggestion'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Companion"
            className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher: Travel Planner vs Cultural Concierge */}
        <div className="flex gap-2 border-b border-slate-200/70 bg-[#F5F7FA]/90 px-4 py-2.5 dark:border-[#1E3A63]/80 dark:bg-[#0E2444]/90">
          <button
            type="button"
            onClick={() => setChatMode('general')}
            aria-pressed={chatMode === 'general'}
            className={`inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
              chatMode === 'general'
                ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'border border-slate-200/80 bg-white/80 text-slate-600 hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D]/70 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Travel Planner</span>
          </button>
          <button
            type="button"
            onClick={() => setChatMode('cultural')}
            aria-pressed={chatMode === 'cultural'}
            className={`inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
              chatMode === 'cultural'
                ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'border border-slate-200/80 bg-white/80 text-slate-600 hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D]/70 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Cultural Concierge</span>
          </button>
        </div>

        {/* Cultural Concierge Offline Phrasebook Strip ($0.00 Web Speech API) */}
        {chatMode === 'cultural' && (
          <div className="border-b border-sky-200/70 bg-sky-50/85 px-4 py-3 dark:border-[#00D4FF]/25 dark:bg-[#0D274A]/90">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                {offlineCulturalGuide.destinationName} Essential Phrases ({offlineCulturalGuide.languageLabel})
              </p>
              <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                $0 Offline Audio
              </span>
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5">
              {offlineCulturalGuide.phrases.map((item) => {
                const isSpeaking = speakingPhrase === item.phrase;
                return (
                  <button
                    key={item.phrase}
                    type="button"
                    onClick={() => handleSpeakPhrase(item.phrase, item.lang)}
                    aria-label={`Speak phrase ${item.phrase}`}
                    className={`inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition-all active:scale-95 ${
                      isSpeaking
                        ? 'border-[#00D4FF] bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'border-slate-200/90 bg-white/95 text-[#0B1F3B] hover:border-[#00D4FF] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]'
                    }`}
                  >
                    <Volume2
                      className={`h-4 w-4 shrink-0 ${
                        isSpeaking
                          ? 'text-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'text-[#0284C7] dark:text-[#00D4FF]'
                      }`}
                    />
                    <span className="flex flex-col leading-tight">
                      <span className="text-xs font-bold">{item.phrase}</span>
                      <span
                        className={`text-[10px] ${
                          isSpeaking
                            ? 'text-slate-200 dark:text-[#0B1F3B]/80'
                            : 'text-slate-500 dark:text-slate-300'
                        }`}
                      >
                        {item.meaning}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {!speechSupported && (
              <p className="mt-1.5 text-[10px] text-amber-800 dark:text-amber-200">
                Browser speech synthesis is unavailable on this device; phrases remain readable offline.
              </p>
            )}
          </div>
        )}

        {/* Active Trip Context Strip (shown when opened inside a trip workspace) */}
        {activeTripContext && chatMode === 'general' && (
          <div className="flex items-center gap-2 border-b border-sky-200/70 bg-sky-50/90 px-5 py-2.5 text-[11px] text-[#0B1F3B] dark:border-[#00D4FF]/25 dark:bg-[#0D274A] dark:text-[#F5F7FA]">
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
            <p className="min-w-0 truncate">
              <span className="font-semibold">{activeTripContext.destinationName}</span>
              {' · '}
              <span className="font-mono tabular-nums">
                {activeTripContext.departureDate} to {activeTripContext.returnDate}
              </span>
              {' · '}
              <span className="font-mono tabular-nums">
                {activeTripContext.stops.length}{' '}
                {activeTripContext.stops.length === 1 ? 'stop' : 'stops'}
              </span>
            </p>
          </div>
        )}

        {/* Honesty Guardrail Strip */}
        <div className="flex items-start gap-2.5 border-b border-slate-200/70 bg-[#F5F7FA]/85 px-5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-[#1E3A63]/80 dark:bg-[#0E2444]/85 dark:text-slate-300">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
          <span>
            AI output is for planning &amp; cultural guidance only — never verified live pricing, bookings, emergency dispatch, or medical diagnosis.
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {speechNotice && (
            <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
              {speechNotice}
            </div>
          )}

          {messages.map((turn, idx) => {
            const prevUserTurn =
              turn.role === 'assistant'
                ? [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user')
                : undefined;
            const actionablePlan =
              turn.role === 'assistant' && turn.id !== 'welcome'
                ? parseActionableItinerary(
                    turn.text,
                    prevUserTurn?.text,
                    destinations,
                    places,
                    contextLabel
                  )
                : null;
            const speakablePhrases =
              turn.role === 'assistant' && turn.id !== 'welcome'
                ? extractSpeakablePhrases(turn.text, activeSpeechLang)
                : [];
            const alreadyAdded = Boolean(addedTurnIds[turn.id]);
            const isAdding = addingTurnId === turn.id;

            return (
              <div
                key={turn.id}
                className={`max-w-[92%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed shadow-xs ${
                  turn.role === 'user'
                    ? 'ml-auto bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:font-medium dark:text-[#0B1F3B]'
                    : 'border border-slate-200/70 bg-[#F5F7FA] text-[#0B1F3B] dark:border-[#1E3A63]/80 dark:bg-[#112A4D] dark:text-[#F5F7FA]'
                }`}
              >
                {turn.role === 'assistant' && (
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                      {turn.mode === 'cultural'
                        ? 'VOYEXA Cultural Concierge · AI Suggestion'
                        : 'VOYEXA AI · AI Suggestion'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleToggleSpeakTurn(turn)}
                      aria-label={
                        speakingTurnId === turn.id
                          ? 'Stop reading AI response'
                          : 'Read AI response aloud'
                      }
                      aria-pressed={speakingTurnId === turn.id}
                      title={
                        speakingTurnId === turn.id
                          ? 'Stop Concierge Voice'
                          : 'Play Concierge Voice (Offline)'
                      }
                      className={`voyexa-tap -mr-1.5 -mt-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                        speakingTurnId === turn.id
                          ? 'bg-[#00D4FF]/20 text-[#0284C7] shadow-[0_0_14px_rgba(0,212,255,0.45)] ring-1 ring-[#00D4FF]/60 dark:bg-[#00D4FF]/25 dark:text-[#00D4FF]'
                          : 'text-slate-400 hover:bg-slate-200/70 hover:text-[#0B1F3B] dark:text-slate-400 dark:hover:bg-[#183864] dark:hover:text-[#00D4FF]'
                      }`}
                    >
                      <Volume2
                        className={`h-4 w-4 ${
                          speakingTurnId === turn.id
                            ? 'animate-pulse text-[#00D4FF] motion-reduce:animate-none'
                            : ''
                        }`}
                      />
                    </button>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{turn.text}</p>

                {/* Speak Phrase buttons for AI-generated local phrases */}
                {speakablePhrases.length > 0 && (
                  <div className="mt-3.5 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]/90">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Tap to Pronounce Local Phrases ($0 Offline)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {speakablePhrases.map((item) => {
                        const isSpeaking = speakingPhrase === item.phrase;
                        return (
                          <button
                            key={`${turn.id}-${item.phrase}`}
                            type="button"
                            onClick={() => handleSpeakPhrase(item.phrase, item.lang)}
                            aria-label={`Speak phrase ${item.phrase}`}
                            className={`inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition-all active:scale-95 ${
                              isSpeaking
                                ? 'border-[#00D4FF] bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                                : 'border-slate-200/90 bg-white text-[#0B1F3B] hover:border-[#00D4FF] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]'
                            }`}
                          >
                            <Volume2
                              className={`h-4 w-4 shrink-0 ${
                                isSpeaking
                                  ? 'text-[#00D4FF] dark:text-[#0B1F3B]'
                                  : 'text-[#0284C7] dark:text-[#00D4FF]'
                              }`}
                            />
                            <span className="flex flex-col leading-tight">
                              <span className="font-bold">{item.phrase}</span>
                              <span
                                className={`text-[10px] ${
                                  isSpeaking
                                    ? 'text-slate-200 dark:text-[#0B1F3B]/80'
                                    : 'text-slate-500 dark:text-slate-300'
                                }`}
                              >
                                {item.meaning}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {actionablePlan?.isActionable && (
                  <div className="mt-3.5 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]/90">
                    <p className="mb-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-[#0B1F3B] dark:text-white">
                        {actionablePlan.destinationLabel}
                      </span>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {actionablePlan.daysCount}{' '}
                        {actionablePlan.daysCount === 1 ? 'day' : 'days'}
                      </span>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {actionablePlan.stops.length}{' '}
                        {actionablePlan.stops.length === 1 ? 'stop' : 'stops'}
                      </span>
                      {' · AI Suggestion'}
                    </p>
                    <button
                      type="button"
                      disabled={alreadyAdded || isAdding}
                      onClick={async () => {
                        if (alreadyAdded || isAdding) return;
                        setAddingTurnId(turn.id);
                        try {
                          await onAddAiTripToMyTrips(actionablePlan);
                          setAddedTurnIds((prev) => ({ ...prev, [turn.id]: true }));
                        } finally {
                          setAddingTurnId(null);
                        }
                      }}
                      className={`inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                        alreadyAdded
                          ? 'border border-emerald-300/70 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'bg-[#0B1F3B] text-white hover:bg-[#132E54] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]'
                      }`}
                    >
                      {alreadyAdded ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                          <span>Added to My Trips</span>
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                          <span>{isAdding ? 'Creating Trip...' : 'Add to My Trips'}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {loading && <AiChatSkeleton />}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Prompts */}
        <div className="flex gap-2 overflow-x-auto border-t border-slate-200/70 px-5 py-3 dark:border-[#1E3A63]/80">
          {quickPrompts.map((suggestionText) => (
            <button
              key={suggestionText}
              type="button"
              disabled={loading}
              onClick={() => handleSendMessage(suggestionText)}
              className="min-h-[44px] shrink-0 touch-manipulation rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-[11px] font-medium text-[#0B1F3B] shadow-xs transition-all hover:border-[#0284C7]/50 hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/60 dark:hover:bg-[#183864]"
            >
              {suggestionText}
            </button>
          ))}
        </div>

        {/* Voice Listening / Error Feedback Bar */}
        {(isListening || (voiceError && !onToast)) && (
          <div className="border-t border-sky-200/70 bg-sky-50/95 px-5 py-2.5 text-xs dark:border-[#00D4FF]/25 dark:bg-[#0D274A]/95">
            {isListening ? (
              <div className="flex items-center justify-between gap-2 text-[#0B1F3B] dark:text-[#00D4FF]">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D4FF] opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00D4FF]" />
                  </span>
                  <span>
                    Listening... Speak your{' '}
                    {activeTripContext ? 'Co-Pilot' : chatMode === 'cultural' ? 'Cultural Concierge' : 'VOYEXA AI'}{' '}
                    question
                  </span>
                </span>
                <button
                  type="button"
                  onClick={stopListening}
                  className="rounded-lg px-2 py-1 text-[11px] font-bold text-[#0284C7] hover:underline dark:text-[#00D4FF]"
                >
                  Stop
                </button>
              </div>
            ) : (
              voiceError && (
                <p className="font-medium text-amber-800 dark:text-amber-300">{voiceError}</p>
              )
            )}
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isListening) stopListening();
            void handleSendMessage();
          }}
          className="flex gap-2 border-t border-slate-200/70 bg-white/80 px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-[#1E3A63]/80 dark:bg-[#0B1F3B]/80"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              clearVoiceError();
            }}
            placeholder={
              isListening
                ? 'Listening...'
                : activeTripContext
                ? `Ask Co-Pilot about ${activeTripContext.destinationName}...`
                : chatMode === 'cultural'
                ? `Ask etiquette, tipping, or phrases for ${resolvedDestName}...`
                : 'Ask in any language...'
            }
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-sm text-[#0B1F3B] shadow-xs focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:placeholder:text-slate-400 dark:focus:border-[#00D4FF]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={startListening}
            aria-label={isListening ? 'Stop voice input' : 'Voice input for VOYEXA AI'}
            aria-pressed={isListening}
            title={isListening ? 'Listening... Tap to stop' : 'Speak to VOYEXA AI'}
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border px-3 shadow-xs transition-all active:scale-95 disabled:opacity-50 ${
              isListening
                ? 'border-[#00D4FF] bg-[#00D4FF]/20 text-[#0B1F3B] ring-2 ring-[#00D4FF]/50 animate-pulse motion-reduce:animate-none dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'border-slate-200/80 bg-white text-slate-600 hover:border-[#00D4FF] hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:border-[#00D4FF] dark:hover:text-[#00D4FF]'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl bg-[#0B1F3B] px-3.5 text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
          >
            <Send className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
          </button>
        </form>
      </aside>
    </div>
  );
};

