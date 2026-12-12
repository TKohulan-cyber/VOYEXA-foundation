import React from 'react';
import {
  ArrowRight,
  CalendarClock,
  Compass,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { Place, WeeklyIntelligenceReport } from '../types/voyexa';

interface TravelIntelligenceReportCardProps {
  report: WeeklyIntelligenceReport;
  places: Place[];
  onOpenTrip: (tripId: string) => void;
  onSelectPlace: (place: Place) => void;
  onOpenMissionsBoard: () => void;
  onGetAiRecommendations: (prompt: string) => void;
}

export const TravelIntelligenceReportCard: React.FC<TravelIntelligenceReportCardProps> = ({
  report,
  places,
  onOpenTrip,
  onSelectPlace,
  onOpenMissionsBoard,
  onGetAiRecommendations,
}) => {
  const recommendedPlaceObjects = report.dnaInsight.recommendedPlaceIds
    .map((id) => places.find((p) => p.id === id))
    .filter((p): p is Place => Boolean(p));

  const cappedProgress = Math.min(100, Math.max(0, report.budgetInsight.spentPercent));
  const isOverBudget = report.budgetInsight.spentPercent > 100;

  return (
    <section
      aria-label="Your Weekly Intelligence Report"
      className="voyexa-royal-card rounded-2xl border border-[#00D4FF]/30 bg-white/85 p-6 shadow-sm backdrop-blur-md dark:border-[#00D4FF]/25 dark:bg-[#112A4D]/85"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-[#1E3A63] md:flex-row md:items-center">
        <div>
          <p className="font-mono text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
            Offline Client Intelligence · Refreshed Daily · {report.generatedDateKey}
          </p>
          <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-2xl">
            Your Weekly Intelligence Report
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Computed locally from your own trips, budget logs, Travel DNA, and community board — zero external tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onGetAiRecommendations(report.aiRecommendationPrompt)}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#14305A] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
        >
          <Sparkles className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
          Get AI Recommendations
        </button>
      </div>

      {/* 4 Structured Insights Grid */}
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {/* 1. Trip Countdown */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0E2444]/85">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                <CalendarClock className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                Trip Countdown
              </span>
              <span className="font-mono tabular-nums">{report.focusDestinationName}</span>
            </div>
            <p className="mt-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {report.tripCountdown.headline}
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {report.tripCountdown.detail}
            </p>
          </div>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => onOpenTrip(report.focusTripId)}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-[#0284C7] transition-colors hover:text-[#0B1F3B] active:scale-95 dark:text-[#00D4FF] dark:hover:text-white"
            >
              Open Trip Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 2. Budget Insight */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0E2444]/85">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                <Wallet className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                Budget Insight
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  isOverBudget
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-[#0284C7] dark:text-[#00D4FF]'
                }`}
              >
                {report.budgetInsight.spentPercent}% used
              </span>
            </div>
            <p className="mt-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {report.budgetInsight.headline}
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {report.budgetInsight.detail}
            </p>
          </div>
          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1E3A63]">
              <div
                className={`h-full rounded-full transition-all ${
                  isOverBudget ? 'bg-rose-500' : 'bg-[#00D4FF]'
                }`}
                style={{ width: `${cappedProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3. DNA Insight */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0E2444]/85">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                <Compass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                DNA Insight
              </span>
              <span className="font-mono">{report.dnaInsight.archetypeTitle}</span>
            </div>
            <p className="mt-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {report.dnaInsight.headline}
            </p>
          </div>

          {recommendedPlaceObjects.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {recommendedPlaceObjects.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onSelectPlace(place)}
                  className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-semibold text-[#0B1F3B] transition-colors hover:border-[#00D4FF] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
                >
                  <span>{place.name}</span>
                  <ArrowRight className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4. Community Insight */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0E2444]/85">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                <Users className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                Community Insight
              </span>
              <span className="font-mono tabular-nums">
                {report.communityInsight.travellerCount} active
              </span>
            </div>
            <p className="mt-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {report.communityInsight.headline}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {report.communityInsight.detail}
            </p>
          </div>
          <div className="mt-3">
            <button
              type="button"
              onClick={onOpenMissionsBoard}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-[#0284C7] transition-colors hover:text-[#0B1F3B] active:scale-95 dark:text-[#00D4FF] dark:hover:text-white"
            >
              Browse Global Missions Board
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
