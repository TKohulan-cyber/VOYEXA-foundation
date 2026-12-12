import React from 'react';
import { BookOpen, Compass, Landmark, Sparkles, Star, X } from 'lucide-react';
import {
  buildHeritageThenAndNowPrompt,
  formatHeritageScoreLabel,
  HERITAGE_NON_FABRICATION_NOTICE,
} from '../lib/historicalHeritage';
import { Destination } from '../types/voyexa';

interface HistoricalTimelineModalProps {
  destination: Destination;
  onClose: () => void;
  onAskThenAndNowAi: (prompt: string) => void;
  onOpenDestinationGuide?: (destinationId: string) => void;
}

export const HistoricalTimelineModal: React.FC<HistoricalTimelineModalProps> = ({
  destination,
  onClose,
  onAskThenAndNowAi,
  onOpenDestinationGuide,
}) => {
  const heritage = destination.heritageSnapshot;
  if (!heritage) return null;

  const score = heritage.heritageScore;
  const aiPrompt = buildHeritageThenAndNowPrompt(destination);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="heritage-modal-title"
      className="voyexa-modal-backdrop fixed inset-0 z-[1000] flex items-center justify-center bg-[#0B1F3B]/70 p-4 backdrop-blur-md"
    >
      <div className="voyexa-modal-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-400/50 bg-white/95 shadow-2xl backdrop-blur-md dark:border-amber-400/40 dark:bg-[#112A4D]/95">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-amber-200/70 bg-gradient-to-r from-[#0B1F3B] via-[#132C52] to-[#1B355C] px-6 py-5 text-[#F5F7FA] dark:border-amber-400/25">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                <Landmark className="h-3.5 w-3.5" />
                Historical Timeline · {destination.region}
              </span>
              <span
                aria-label={`Heritage Score ${score} out of 5 stars`}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200"
              >
                <span className="inline-flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`h-3 w-3 ${
                        idx < score
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-500'
                      }`}
                    />
                  ))}
                </span>
                <span className="ml-0.5 font-mono tabular-nums">
                  {formatHeritageScoreLabel(score)}
                </span>
              </span>
            </div>
            <h2
              id="heritage-modal-title"
              className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white"
            >
              {destination.name}, {destination.country}
            </h2>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#00D4FF]">
              {heritage.era}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close historical timeline"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Curated Historical Snapshot */}
          <section className="rounded-2xl border border-amber-300/60 bg-gradient-to-br from-amber-50/85 via-white to-amber-50/40 p-5 dark:border-amber-400/35 dark:from-amber-950/30 dark:via-[#0E2444] dark:to-amber-900/20">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                <BookOpen className="h-3.5 w-3.5" />
                Historical Snapshot
              </p>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Curated Offline Catalog · $0.00
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {heritage.context}
            </p>
          </section>

          {/* Vertical Timeline of Key Historical Eras */}
          <section>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#0B1F3B] dark:text-[#00D4FF]">
              Key Historical Eras ({heritage.timeline.length})
            </h3>
            <ol className="relative mt-4 space-y-4 pl-7">
              <span
                aria-hidden="true"
                className="absolute bottom-3 left-[11px] top-3 w-0.5 rounded-full bg-gradient-to-b from-amber-500 via-amber-400/80 to-[#00D4FF]"
              />
              {heritage.timeline.map((step, index) => (
                <li
                  key={`${step.era}-${index}`}
                  className="relative rounded-xl border border-slate-200/90 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-amber-400 to-amber-600 font-mono text-[10px] font-bold text-[#0B1F3B] shadow-sm dark:border-[#112A4D]"
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {step.era}
                    </h4>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                      {step.period}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {step.summary}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* AI "Then & Now" Prompt Action */}
          <section className="rounded-2xl border border-[#00D4FF]/35 bg-[#0B1F3B] p-5 text-[#F5F7FA]">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#00D4FF]">
              Then &amp; Now Explorer
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              Compare {destination.name} five centuries ago with the city and landscape you can
              explore today.
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskThenAndNowAi(aiPrompt);
                }}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-left text-xs font-bold text-[#0B1F3B] shadow-md transition-all hover:bg-[#38E1FF] active:scale-95 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                Ask VOYEXA AI: What did this place look like 500 years ago?
              </button>
              {onOpenDestinationGuide && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDestinationGuide(destination.id);
                  }}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-white/20 active:scale-95"
                >
                  <Compass className="h-4 w-4 text-[#00D4FF]" />
                  Destination Guide
                </button>
              )}
            </div>
            <p className="mt-2.5 text-[11px] text-slate-300">
              {HERITAGE_NON_FABRICATION_NOTICE}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
