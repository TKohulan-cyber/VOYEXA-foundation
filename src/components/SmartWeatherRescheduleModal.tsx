import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CloudRain,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  buildRescheduleDiff,
  computeOfflineLocalWeatherReschedule,
  findNextSunnyDayNumber,
  requestAiWeatherReschedule,
  selectStopsForWeatherReschedule,
  SmartRescheduleApiResponse,
} from '../lib/weatherRescheduler';
import { DayWeatherAlert } from '../lib/weatherAlerts';
import { ItineraryItem, Place, WeatherSnapshot } from '../types/voyexa';

interface SmartWeatherRescheduleModalProps {
  isOpen: boolean;
  tripId: string;
  destinationName: string;
  rainyDayNumber: number;
  totalTripDays: number;
  weatherAlert: DayWeatherAlert;
  weatherSnapshot?: WeatherSnapshot | null;
  allTripItems: ItineraryItem[];
  places: Place[];
  isOnline: boolean;
  onApplyRescheduledItems: (tripId: string, updatedItems: ItineraryItem[]) => Promise<void> | void;
  onClose: () => void;
  onToast: (message: string) => void;
}

export const SmartWeatherRescheduleModal: React.FC<SmartWeatherRescheduleModalProps> = ({
  isOpen,
  tripId,
  destinationName,
  rainyDayNumber,
  totalTripDays,
  weatherAlert,
  weatherSnapshot,
  allTripItems,
  places,
  isOnline,
  onApplyRescheduledItems,
  onClose,
  onToast,
}) => {
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<SmartRescheduleApiResponse | null>(null);

  const targetSunnyDayNumber = useMemo(
    () =>
      findNextSunnyDayNumber({
        rainyDayNumber,
        totalTripDays,
        weather: weatherSnapshot,
      }),
    [rainyDayNumber, totalTripDays, weatherSnapshot]
  );

  const { scopedItems, inputStops, classificationsById } = useMemo(
    () =>
      selectStopsForWeatherReschedule({
        allTripItems,
        rainyDayNumber,
        targetSunnyDayNumber,
        places,
      }),
    [allTripItems, rainyDayNumber, targetSunnyDayNumber, places]
  );

  const runAiReschedule = useCallback(async () => {
    setError(null);
    setProposal(null);

    if (inputStops.length === 0) {
      setError(`Add at least one stop to Day ${rainyDayNumber} before running Smart Reschedule.`);
      return;
    }

    if (!isOnline) {
      setError(
        'You are currently offline. You can run the Offline Local Rule reorder below ($0.00) or reconnect for VOYEXA AI rescheduling.'
      );
      return;
    }

    setLoading(true);
    try {
      const result = await requestAiWeatherReschedule({
        destinationName,
        rainyDayNumber,
        targetSunnyDayNumber,
        totalTripDays,
        weatherCondition: `${weatherAlert.headline} ${weatherAlert.detail}`.slice(0, 140),
        stops: inputStops,
      });
      setProposal(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Smart weather rescheduling is temporarily unavailable.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    destinationName,
    inputStops,
    isOnline,
    rainyDayNumber,
    targetSunnyDayNumber,
    totalTripDays,
    weatherAlert.detail,
    weatherAlert.headline,
  ]);

  useEffect(() => {
    if (isOpen) {
      void runAiReschedule();
    } else {
      setProposal(null);
      setError(null);
      setLoading(false);
    }
  }, [isOpen, runAiReschedule]);

  const diff = useMemo(() => {
    if (!proposal) return null;
    return buildRescheduleDiff({
      scopedItems,
      proposedPlan: proposal.rescheduledStops,
      classificationsById,
      rainyDayNumber,
      targetSunnyDayNumber,
      totalTripDays,
    });
  }, [
    proposal,
    scopedItems,
    classificationsById,
    rainyDayNumber,
    targetSunnyDayNumber,
    totalTripDays,
  ]);

  if (!isOpen) return null;

  const handleUseOfflineLocalRule = () => {
    if (inputStops.length === 0) return;
    setError(null);
    const localPlan = computeOfflineLocalWeatherReschedule({
      stops: inputStops,
      rainyDayNumber,
      targetSunnyDayNumber,
    });
    setProposal(localPlan);
  };

  const handleApply = async () => {
    if (!diff || applying) return;
    setApplying(true);
    try {
      await onApplyRescheduledItems(tripId, diff.updatedItems);
      onToast(
        diff.movedAcrossDaysCount > 0
          ? `New itinerary applied: ${diff.movedAcrossDaysCount} stop${diff.movedAcrossDaysCount === 1 ? '' : 's'} shifted for better weather.`
          : 'New itinerary order applied and saved.'
      );
      onClose();
    } catch {
      onToast('Could not save the rescheduled itinerary. Please try again.');
    } finally {
      setApplying(false);
    }
  };

  const indoorCount = inputStops.filter((s) => s.venueSetting === 'indoor').length;
  const outdoorCount = inputStops.filter((s) => s.venueSetting === 'outdoor').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Smart Weather Rescheduling"
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/70 p-4 backdrop-blur-md"
    >
      <div className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#00D4FF]/30 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#00D4FF]/35 dark:bg-[#112A4D]/95">
        {/* Header */}
        <div className="voyexa-royal-hero-card flex items-start justify-between gap-3 border-b border-white/10 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF] ring-1 ring-[#00D4FF]/35">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                Smart Weather Reschedule
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                {destinationName} · Day {rainyDayNumber} Weather Advisory
                {targetSunnyDayNumber !== null ? ` → Swap with Day ${targetSunnyDayNumber}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smart Weather Reschedule"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* Weather & Stop Classification Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-4 py-3 text-xs text-slate-700 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-200">
            <div className="flex items-center gap-2">
              <CloudRain className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <span className="font-semibold">{weatherAlert.headline}</span>
            </div>
            <div className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-300">
              <span>{inputStops.length} existing stops analyzed</span>
              {' · '}
              <span>{indoorCount} Indoor</span>
              {' · '}
              <span>{outdoorCount} Outdoor</span>
            </div>
          </div>

          {/* Non-Fabrication Governance Strip */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#0284C7]/25 bg-sky-50/70 px-4 py-3 text-xs text-[#0B1F3B] dark:border-[#00D4FF]/25 dark:bg-[#0D274A]/80 dark:text-slate-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
            <p className="leading-relaxed">
              <span className="font-bold">Strict Non-Fabrication Guarantee:</span> Smart Reschedule
              only reorders your existing saved stops to prioritize indoor venues on rainy days and
              shift outdoor attractions to clearer days. Zero new venues, prices, or reservations are
              invented.
            </p>
          </div>

          {/* Loading Shimmer State */}
          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="space-y-3 rounded-2xl border border-[#00D4FF]/30 bg-[#F5F7FA] p-5 dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3B] dark:text-[#00D4FF]">
                <Sparkles className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
                <span>Analyzing indoor &amp; outdoor stops with VOYEXA AI...</span>
              </div>
              <div className="voyexa-shimmer h-2.5 w-full rounded-full" />
              <div className="grid gap-3 pt-1 lg:grid-cols-2">
                <div className="voyexa-shimmer h-36 rounded-xl" />
                <div className="voyexa-shimmer h-36 rounded-xl" />
              </div>
            </div>
          )}

          {/* Error / Offline State */}
          {!loading && error && (
            <div className="space-y-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-5 text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/40 dark:text-amber-100">
              <p className="text-sm font-bold">Could not load AI reschedule proposal</p>
              <p className="text-xs leading-relaxed opacity-90">{error}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {isOnline && inputStops.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void runAiReschedule()}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry AI Reschedule
                  </button>
                )}
                {inputStops.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUseOfflineLocalRule}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-amber-400/70 bg-white px-4 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-amber-100/50 active:scale-95 dark:border-amber-400/50 dark:bg-[#0B1F3B] dark:text-amber-100"
                  >
                    Use Offline Local Rule ($0)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Before / After Comparison View */}
          {!loading && proposal && diff && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3 text-xs text-slate-700 dark:border-[#1E3A63] dark:bg-[#0E2444]/85 dark:text-slate-200">
                <p className="font-semibold text-[#0B1F3B] dark:text-[#00D4FF]">
                  {proposal.source} · Summary
                </p>
                <p className="mt-1 leading-relaxed">{proposal.rationale}</p>
                <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {diff.movedAcrossDaysCount} shifted across days · {diff.reorderedCount} time/order adjusted
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* BEFORE Column */}
                <section
                  aria-label="Before rescheduling"
                  className="rounded-2xl border border-slate-200/90 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-200/80 pb-2.5 dark:border-[#1E3A63]">
                    <h3 className="font-display text-sm font-extrabold text-slate-600 dark:text-slate-300">
                      Before
                    </h3>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Current schedule
                    </span>
                  </div>

                  <div className="space-y-4">
                    {diff.beforeByDay.map((bucket) => (
                      <div key={`before-day-${bucket.dayNumber}`} className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {bucket.isRainyDay ? (
                            <CloudRain className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                          ) : (
                            <Sun className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                          )}
                          <span>
                            Day {bucket.dayNumber} ·{' '}
                            {bucket.isRainyDay ? 'Rain Expected' : 'Next Clearer Day'}
                          </span>
                        </div>
                        {bucket.items.length === 0 ? (
                          <p className="text-xs italic text-slate-500 dark:text-slate-400">
                            No stops scheduled yet.
                          </p>
                        ) : (
                          <ol className="space-y-2">
                            {bucket.items.map(({ item, classification }) => (
                              <li
                                key={`before-${item.id}`}
                                className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-[#1E3A63] dark:bg-[#112A4D]"
                              >
                                <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                                  <span className="font-mono font-semibold tabular-nums">
                                    {item.startTime}
                                  </span>
                                  {' · '}
                                  <span>{item.itemType}</span>
                                  {' · '}
                                  <span
                                    className={
                                      classification.setting === 'outdoor'
                                        ? 'font-semibold text-amber-700 dark:text-amber-300'
                                        : 'font-semibold text-emerald-700 dark:text-emerald-300'
                                    }
                                  >
                                    {classification.label}
                                  </span>
                                </p>
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {/* AFTER Column */}
                <section
                  aria-label="After rescheduling"
                  className="rounded-2xl border border-[#00D4FF]/45 bg-sky-50/45 p-4 dark:border-[#00D4FF]/40 dark:bg-[#0D274A]/85"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-[#0284C7]/20 pb-2.5 dark:border-[#00D4FF]/25">
                    <h3 className="font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#00D4FF]">
                      After
                    </h3>
                    <span className="text-[11px] font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                      Weather-optimized order
                    </span>
                  </div>

                  <div className="space-y-4">
                    {diff.afterByDay.map((bucket) => (
                      <div key={`after-day-${bucket.dayNumber}`} className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {bucket.isRainyDay ? (
                            <CloudRain className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                          ) : (
                            <Sun className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                          )}
                          <span>
                            Day {bucket.dayNumber} ·{' '}
                            {bucket.isRainyDay ? 'Indoor Priority' : 'Outdoor Priority'}
                          </span>
                        </div>
                        {bucket.items.length === 0 ? (
                          <p className="text-xs italic text-slate-500 dark:text-slate-400">
                            Open day after shifting outdoor stops.
                          </p>
                        ) : (
                          <ol className="space-y-2">
                            {bucket.items.map(({ item, classification, movedFromDay, reason }) => (
                              <li
                                key={`after-${item.id}`}
                                className={`rounded-xl border px-3.5 py-2.5 ${
                                  movedFromDay !== undefined
                                    ? 'border-[#00D4FF]/60 bg-white shadow-xs dark:border-[#00D4FF]/55 dark:bg-[#112A4D]'
                                    : 'border-slate-200/80 bg-white/95 dark:border-[#1E3A63] dark:bg-[#112A4D]/90'
                                }`}
                              >
                                <p className="text-xs font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                                  <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#00D4FF]">
                                    {item.startTime}
                                  </span>
                                  {' · '}
                                  <span>{item.itemType}</span>
                                  {' · '}
                                  <span
                                    className={
                                      classification.setting === 'outdoor'
                                        ? 'font-semibold text-amber-700 dark:text-amber-300'
                                        : 'font-semibold text-emerald-700 dark:text-emerald-300'
                                    }
                                  >
                                    {classification.label}
                                  </span>
                                  {movedFromDay !== undefined && (
                                    <>
                                      {' · '}
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                                        Day {movedFromDay}
                                        <ArrowRight className="inline h-3 w-3" />
                                        Day {item.dayNumber}
                                      </span>
                                    </>
                                  )}
                                </p>
                                {reason && (
                                  <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                                    {reason}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-white/90 px-6 py-4 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/90">
          <button
            type="button"
            onClick={onClose}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {proposal && !loading && (
              <button
                type="button"
                onClick={() => void runAiReschedule()}
                disabled={!isOnline}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#0B1F3B] transition-all hover:border-[#0284C7] active:scale-95 disabled:opacity-45 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </button>
            )}
            <button
              type="button"
              disabled={!diff || loading || applying}
              onClick={() => void handleApply()}
              className="voyexa-tap inline-flex min-h-[48px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
            >
              <Check className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              <span>{applying ? 'Applying New Itinerary...' : 'Apply New Itinerary'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
