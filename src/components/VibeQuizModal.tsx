import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, RotateCcw, X } from 'lucide-react';
import {
  matchDestinationsByVibe,
  saveVibeQuizAnswers,
  VIBE_QUIZ_QUESTIONS,
  VibeBudget,
  VibeLandscape,
  VibeQuizAnswers,
  VibeStyle,
} from '../lib/vibeQuiz';
import { Destination, Place } from '../types/voyexa';
import { DestinationVisual } from './DestinationVisual';

interface VibeQuizModalProps {
  destinations: Destination[];
  places: Place[];
  onClose: () => void;
  onSelectDestination: (destinationId: string) => void;
  onApplyMatchesToGrid: (destinationIds: string[], summaryLabel: string) => void;
}

export const VibeQuizModal: React.FC<VibeQuizModalProps> = ({
  destinations,
  places,
  onClose,
  onSelectDestination,
  onApplyMatchesToGrid,
}) => {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [landscape, setLandscape] = useState<VibeLandscape | null>(null);
  const [style, setStyle] = useState<VibeStyle | null>(null);
  const [budget, setBudget] = useState<VibeBudget | null>(null);

  const isComplete = landscape !== null && style !== null && budget !== null && stepIndex >= 3;

  const recommendations = useMemo(() => {
    if (!landscape || !style || !budget) return [];
    const answers: VibeQuizAnswers = { landscape, style, budget };
    return matchDestinationsByVibe(destinations, answers, 2);
  }, [destinations, landscape, style, budget]);

  const currentQuestion = stepIndex < 3 ? VIBE_QUIZ_QUESTIONS[stepIndex] : null;

  const handleSelectOption = (value: string) => {
    if (stepIndex === 0) {
      setLandscape(value as VibeLandscape);
      setStepIndex(1);
    } else if (stepIndex === 1) {
      setStyle(value as VibeStyle);
      setStepIndex(2);
    } else if (stepIndex === 2) {
      const nextBudget = value as VibeBudget;
      setBudget(nextBudget);
      if (landscape && style) {
        saveVibeQuizAnswers({ landscape, style, budget: nextBudget });
      }
      setStepIndex(3);
    }
  };

  const handleRetake = () => {
    setLandscape(null);
    setStyle(null);
    setBudget(null);
    setStepIndex(0);
  };

  const activeValue =
    stepIndex === 0 ? landscape : stepIndex === 1 ? style : stepIndex === 2 ? budget : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vibe-quiz-title"
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/75 p-4 backdrop-blur-md"
    >
      <div className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 text-[#0B1F3B] shadow-2xl backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/95 dark:text-[#F5F7FA]">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-[#1E3A63]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
              {isComplete ? 'Your Curated Matches' : `Find Your Vibe · Question ${stepIndex + 1} of 3`}
            </p>
            <h2
              id="vibe-quiz-title"
              className="mt-0.5 font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]"
            >
              {isComplete ? 'Recommended Destinations' : currentQuestion?.prompt}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close travel quiz"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#183864] dark:hover:text-[#F5F7FA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-slate-100 dark:bg-[#0B1F3B]">
          <div
            className="h-full bg-[#00D4FF] transition-all duration-200"
            style={{ width: `${isComplete ? 100 : ((stepIndex + 1) / 3) * 100}%` }}
          />
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!isComplete && currentQuestion ? (
            <div key={`vibe-step-${stepIndex}`} className="voyexa-page-enter space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {currentQuestion.helper}
              </p>
              <div className="space-y-3">
                {currentQuestion.options.map((opt) => {
                  const selected = activeValue === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectOption(opt.value)}
                      className={`voyexa-tap flex min-h-[56px] w-full touch-manipulation items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 ${
                        selected
                          ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#00D4FF]/15 dark:text-[#F5F7FA]'
                          : 'border-slate-200 bg-[#F5F7FA] text-[#0B1F3B] hover:border-[#0284C7] hover:bg-white dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-[#F5F7FA] dark:hover:border-[#00D4FF] dark:hover:bg-[#0E2444]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm font-bold">{opt.label}</p>
                        <p
                          className={`mt-0.5 text-xs leading-relaxed ${
                            selected
                              ? 'text-slate-200 dark:text-slate-200'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {opt.detail}
                        </p>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          selected
                            ? 'text-[#00D4FF]'
                            : 'text-slate-400 dark:text-slate-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {stepIndex > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                    className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:bg-[#183864] dark:hover:text-[#F5F7FA]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous question
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Based on your answers, here are the closest matches from VOYEXA’s 12 curated editorial destinations (100% offline-ready).
              </p>

              {/* Results Grid using existing Destination Card anatomy and unboxed metadata */}
              <div className="grid gap-5 sm:grid-cols-2">
                {recommendations.map(({ destination: dest, matchSummary }) => {
                  const count = places.filter(
                    (p) => p.destinationId === dest.id && p.listingStatus === 'Published'
                  ).length;
                  return (
                    <article
                      key={dest.id}
                      onClick={() => {
                        onSelectDestination(dest.id);
                        onClose();
                      }}
                      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-[#0B1F3B]/40 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:hover:border-[#00D4FF]/60"
                    >
                      <DestinationVisual destination={dest} className="h-40 w-full" showCoordinates />
                      <div className="p-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-[#0B1F3B] group-hover:text-[#0284C7] dark:text-[#F5F7FA] dark:group-hover:text-[#00D4FF]">
                            {dest.name}
                          </h3>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {dest.country}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {dest.region} · Best {dest.bestSeason} · {count} places
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[#0284C7] dark:text-[#00D4FF]">
                          {matchSummary}
                        </p>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {dest.summary}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-[#1E3A63]">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0B1F3B] hover:bg-slate-50 dark:border-[#1E3A63] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retake Quiz
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matchedIds = recommendations.map((r) => r.destination.id);
                    const summaryLabel = recommendations[0]?.matchSummary ?? 'Custom Vibe Matches';
                    onApplyMatchesToGrid(matchedIds, summaryLabel);
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-lg bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Filter Explore to These Matches
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
