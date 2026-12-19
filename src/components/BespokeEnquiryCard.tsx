import React, { useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  Compass,
  Send,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import {
  BESPOKE_ENQUIRY_EXAMPLE_PROMPTS,
  BESPOKE_ENQUIRY_NON_FABRICATION_NOTICE,
  buildBespokeEnquiryContext,
} from '../data/editorialCollections';
import {
  parseActionableItinerary,
  ParsedAiItinerary,
} from '../lib/aiItineraryParser';
import { Destination, Place, UserProfile } from '../types/voyexa';

interface BespokeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  parsedPlan?: ParsedAiItinerary | null;
  saved?: boolean;
}

interface BespokeEnquiryCardProps {
  profile: UserProfile;
  destinations: Destination[];
  places: Place[];
  isOnline: boolean;
  onSaveAiTrip?: (plan: ParsedAiItinerary) => Promise<void> | void;
  onToast?: (message: string) => void;
}

export const BespokeEnquiryCard: React.FC<BespokeEnquiryCardProps> = ({
  profile,
  destinations,
  places,
  isOnline,
  onSaveAiTrip,
  onToast,
}) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<BespokeChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sendEnquiry = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    if (!isOnline) {
      setErrorMsg(
        'You are currently offline. Reconnect to chat with the Bespoke AI Concierge, or explore our 100% offline Collections in the Explore tab.'
      );
      return;
    }

    setErrorMsg(null);
    const userMessage: BespokeChatMessage = {
      id: `bespoke-u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode: 'general',
          screenContext: buildBespokeEnquiryContext(profile),
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !payload.reply) {
        throw new Error(
          payload.error || 'VOYEXA Bespoke Concierge is temporarily unavailable.'
        );
      }

      const parsedPlan = parseActionableItinerary(
        payload.reply,
        trimmed,
        destinations,
        places
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `bespoke-a-${Date.now()}`,
          role: 'assistant',
          content: payload.reply!,
          parsedPlan,
          saved: false,
        },
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach VOYEXA Bespoke Concierge right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTrip = async (msg: BespokeChatMessage) => {
    if (!msg.parsedPlan || !onSaveAiTrip || savingId) return;
    setSavingId(msg.id);
    try {
      await onSaveAiTrip(msg.parsedPlan);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, saved: true } : m))
      );
    } catch {
      onToast?.('Could not save this bespoke itinerary right now.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section
      aria-label="Tell Us Where to Begin — Bespoke Enquiry AI Concierge"
      className="voyexa-royal-hero-card relative overflow-hidden rounded-3xl border border-[#00D4FF]/30 p-6 text-[#F5F7FA] shadow-xl sm:p-8"
    >
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#00D4FF]/15 blur-3xl" />

      <div className="relative z-10 space-y-5">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
              <Sparkles className="h-3.5 w-3.5" />
              Bespoke Enquiry · VOYEXA AI Concierge
            </p>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Tell Us Where to Begin
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
              Describe your dream journey—destination, duration, travel style, or target budget—and VOYEXA AI will draft a multi-day itinerary you can save directly into My Trips.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#00D4FF] backdrop-blur-md">
            <ShieldCheck className="h-3.5 w-3.5" />
            AI Suggestion · $0.00
          </span>
        </div>

        {/* Example Prompt Chips */}
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
              Try a Bespoke Prompt
            </p>
            <div className="flex flex-wrap gap-2">
              {BESPOKE_ENQUIRY_EXAMPLE_PROMPTS.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => void sendEnquiry(example)}
                  disabled={loading}
                  className="voyexa-tap min-h-[44px] rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-left text-xs font-medium text-slate-100 backdrop-blur-md transition hover:border-[#00D4FF]/60 hover:bg-white/15 active:scale-95 disabled:opacity-50"
                >
                  &ldquo;{example}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Chat Thread */}
        {messages.length > 0 && (
          <div className="max-h-96 space-y-3.5 overflow-y-auto rounded-2xl border border-white/15 bg-[#07152B]/70 p-4 backdrop-blur-md">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%] ${
                    msg.role === 'user'
                      ? 'bg-[#00D4FF] font-medium text-[#0B1F3B]'
                      : 'border border-white/15 bg-white/10 text-[#F5F7FA] backdrop-blur-md'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#00D4FF]">
                      <Compass className="h-3 w-3" />
                      VOYEXA AI Suggestion
                    </div>
                  )}
                  <div className="whitespace-pre-wrap break-words">{msg.content}</div>

                  {msg.role === 'assistant' && msg.parsedPlan?.isActionable && onSaveAiTrip && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3">
                      <div className="text-xs text-slate-200">
                        <span className="font-semibold text-white">
                          {msg.parsedPlan.tripName}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono tabular-nums text-[#00D4FF]">
                          {msg.parsedPlan.daysCount} Days · {msg.parsedPlan.stops.length} Stops
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={msg.saved || savingId === msg.id}
                        onClick={() => void handleSaveTrip(msg)}
                        className={`voyexa-tap inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-md transition active:scale-95 ${
                          msg.saved
                            ? 'bg-emerald-400 text-[#0B1F3B]'
                            : 'bg-[#00D4FF] text-[#0B1F3B] hover:bg-[#38E1FF]'
                        }`}
                      >
                        {msg.saved ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Saved to My Trips
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-4 w-4" />
                            {savingId === msg.id ? 'Saving...' : 'Save as New Trip'}
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#00D4FF]/30 bg-white/10 px-4 py-2.5 text-xs font-medium text-[#00D4FF]">
                <span className="h-2 w-2 rounded-full bg-[#00D4FF] animate-pulse" />
                Drafting your bespoke itinerary...
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
            {!isOnline && <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />}
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Glassmorphic Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendEnquiry(input);
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tell us about your dream trip..."
            aria-label="Tell us about your dream trip"
            disabled={loading}
            className="min-h-[48px] flex-1 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 text-sm text-white placeholder:text-slate-300 backdrop-blur-md transition focus:border-[#00D4FF] focus:bg-white/15 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="voyexa-tap inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#00D4FF] px-6 py-3 text-sm font-bold text-[#0B1F3B] shadow-md transition hover:bg-[#38E1FF] active:scale-95 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {loading ? 'Drafting...' : 'Draft Itinerary'}
          </button>
        </form>

        <p className="text-[11px] leading-relaxed text-slate-300">
          {BESPOKE_ENQUIRY_NON_FABRICATION_NOTICE}
        </p>
      </div>
    </section>
  );
};
