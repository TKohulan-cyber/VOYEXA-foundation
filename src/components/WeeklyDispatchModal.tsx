import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Crown,
  Heart,
  MapPin,
  RefreshCw,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { WeeklyDispatch } from '../lib/innerCircle';
import { InnerCircleMembership, SupportedLanguage } from '../types/voyexa';
import { DestinationVisual } from './DestinationVisual';

interface WeeklyDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispatch: WeeklyDispatch;
  membership: InnerCircleMembership | null;
  isOnline: boolean;
  preferredLanguage: SupportedLanguage;
  onExploreDestination?: (destinationId: string) => void;
  onSendPostcardForDestination?: (destinationId: string) => void;
}

export const WeeklyDispatchModal: React.FC<WeeklyDispatchModalProps> = ({
  isOpen,
  onClose,
  dispatch,
  membership,
  isOnline,
  preferredLanguage,
  onExploreDestination,
  onSendPostcardForDestination,
}) => {
  const [aiTipText, setAiTipText] = useState(dispatch.offlineAiTip);
  const [aiTipSource, setAiTipSource] = useState<'Offline Curated' | 'Live Gemini'>(
    'Offline Curated'
  );
  const [loadingAiTip, setLoadingAiTip] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  useEffect(() => {
    setAiTipText(dispatch.offlineAiTip);
    setAiTipSource('Offline Curated');
    setAiNotice(null);
  }, [dispatch.offlineAiTip, dispatch.issueNumber]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { hiddenGemDestination, hiddenGemPlace, spotlightPost } = dispatch;

  const handleRefreshAiTip = async () => {
    if (!isOnline) {
      setAiNotice(
        'You are currently offline — displaying VOYEXA’s curated offline editorial tip.'
      );
      return;
    }
    setLoadingAiTip(true);
    setAiNotice(null);
    try {
      const res = await fetch('/api/ai/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Give one concise, practical, authentic insider travel tip (2 sentences max) for visiting ${hiddenGemDestination.name}, ${hiddenGemDestination.country} during ${hiddenGemDestination.bestSeason}. Do not fabricate prices or live availability.`,
          context: `VOYEXA Inner Circle Weekly Curated Dispatch · Issue #${dispatch.issueNumber}`,
          language: preferredLanguage,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'AI service temporarily unavailable');
      }
      setAiTipText(data.reply.trim());
      setAiTipSource('Live Gemini');
    } catch {
      setAiTipText(dispatch.offlineAiTip);
      setAiTipSource('Offline Curated');
      setAiNotice(
        'Live AI tip unavailable right now — seamlessly displaying the offline curated dispatch tip.'
      );
    } finally {
      setLoadingAiTip(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-dispatch-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-enter relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/30 bg-[#F5F7FA]/95 shadow-2xl backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Editorial Navy Header */}
        <div className="voyexa-royal-hero-card relative flex items-start justify-between gap-4 border-b border-white/10 px-6 py-6 text-[#F5F7FA]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              VOYEXA Inner Circle · Issue #{dispatch.issueNumber} · {dispatch.weekLabel}
            </p>
            <h2
              id="weekly-dispatch-title"
              className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-3xl"
            >
              Weekly Curated Dispatch
            </h2>
            {membership?.memberName && (
              <p className="mt-1 font-sans text-xs text-slate-300">
                Prepared exclusively for{' '}
                <span className="font-semibold text-white">{membership.memberName}</span> (
                {membership.memberHandle})
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Weekly Curated Dispatch"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:border-[#00D4FF]/60 hover:text-[#00D4FF] active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Editorial Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* 1. Hidden Gem of the Week */}
          <article className="voyexa-royal-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-[#1E3A63] dark:bg-[#112A4D]">
            <div className="grid sm:grid-cols-12">
              <div className="relative h-52 sm:col-span-5 sm:h-auto">
                <DestinationVisual
                  destination={hiddenGemDestination}
                  className="h-full w-full"
                />
              </div>
              <div className="flex flex-col justify-between p-5 sm:col-span-7">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                    <Compass className="h-3.5 w-3.5" />
                    Hidden Gem of the Week · {hiddenGemDestination.region}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {hiddenGemDestination.name}, {hiddenGemDestination.country}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {hiddenGemDestination.summary}
                  </p>

                  {hiddenGemPlace && (
                    <div className="mt-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
                      <p className="inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Featured Spot: {hiddenGemPlace.name}
                      </p>
                      <p className="mt-1 font-sans text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {hiddenGemPlace.description}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Source: {hiddenGemPlace.infoSource} · Best Season:{' '}
                        {hiddenGemDestination.bestSeason}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {onExploreDestination && (
                    <button
                      type="button"
                      onClick={() => {
                        onExploreDestination(hiddenGemDestination.id);
                        onClose();
                      }}
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                    >
                      Explore {hiddenGemDestination.name}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onSendPostcardForDestination && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSendPostcardForDestination(hiddenGemDestination.id);
                      }}
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF] dark:hover:text-[#00D4FF]"
                    >
                      <Send className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      Send Postcard from Here
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>

          {/* 2. Community Spotlight */}
          {spotlightPost && (
            <article className="voyexa-royal-card rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-[#1E3A63] dark:bg-[#112A4D]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                  <Users className="h-3.5 w-3.5" />
                  Community Spotlight · Free Traveller Network
                </p>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  {spotlightPost.likes} likes
                </span>
              </div>

              <blockquote className="mt-3 border-l-2 border-[#00D4FF] pl-4 font-sans text-sm italic leading-relaxed text-slate-700 dark:text-slate-200">
                “{spotlightPost.caption}”
              </blockquote>

              <p className="mt-3 font-sans text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                {spotlightPost.authorName}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  {spotlightPost.authorHandle} · {spotlightPost.authorLocation}
                </span>
              </p>
            </article>
          )}

          {/* 3. AI Travel Tip (Offline-First with Optional Live Refresh) */}
          <article className="voyexa-royal-card rounded-2xl border border-[#00D4FF]/35 bg-gradient-to-br from-[#0B1F3B] via-[#112A4D] to-[#163661] p-5 text-[#F5F7FA]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  AI Travel Tip · AI Suggestion ({aiTipSource})
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#F5F7FA]">
                  Insider Note for {dispatch.aiTipDestinationName}
                </h3>
              </div>

              <button
                type="button"
                disabled={loadingAiTip}
                onClick={() => void handleRefreshAiTip()}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-[#F5F7FA] transition-colors hover:border-[#00D4FF] hover:text-[#00D4FF] active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#00D4FF]" />
                {loadingAiTip ? 'Generating...' : 'Refresh with VOYEXA AI'}
              </button>
            </div>

            {loadingAiTip ? (
              <div className="mt-4 space-y-2.5" aria-busy="true">
                <div className="voyexa-shimmer h-4 w-11/12 rounded-md bg-white/10" />
                <div className="voyexa-shimmer h-4 w-4/5 rounded-md bg-white/10" />
              </div>
            ) : (
              <p className="mt-3 font-sans text-sm leading-relaxed text-slate-200">
                {aiTipText}
              </p>
            )}

            {aiNotice && (
              <p className="mt-2.5 font-sans text-xs text-amber-200">{aiNotice}</p>
            )}

            <p className="mt-3 border-t border-white/10 pt-2.5 font-sans text-[11px] text-slate-400">
              AI Suggestion — verify local hours, transit advisories, and seasonal access before departure.
            </p>
          </article>
        </div>
      </div>
    </div>
  );
};
