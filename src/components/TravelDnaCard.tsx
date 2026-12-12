import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Compass, Download, Globe2, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  computeTravelDnaProfile,
  downloadCanvasImage,
  renderTravelDnaCanvasDataUrl,
  TRAVEL_DNA_CANVAS_SIZE,
} from '../lib/travelDna';
import {
  loadVibeQuizAnswers,
  saveVibeQuizAnswers,
  VibeBudget,
  VibeLandscape,
  VibeQuizAnswers,
  VibeStyle,
} from '../lib/vibeQuiz';
import { Destination, Trip, UserProfile } from '../types/voyexa';

interface TravelDnaCardProps {
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  onToast: (message: string) => void;
}

const LANDSCAPE_CHOICES: Array<{ value: VibeLandscape; label: string }> = [
  { value: 'mountains', label: 'Mountains' },
  { value: 'beaches', label: 'Beaches' },
  { value: 'cities', label: 'Historic Cities' },
];

const STYLE_CHOICES: Array<{ value: VibeStyle; label: string }> = [
  { value: 'culture', label: 'Culture & Food' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'relaxed', label: 'Relaxed Pace' },
];

const BUDGET_CHOICES: Array<{ value: VibeBudget; label: string }> = [
  { value: 'budget', label: 'Smart Value' },
  { value: 'moderate', label: 'Balanced' },
  { value: 'luxury', label: 'Luxury' },
];

export const TravelDnaCard: React.FC<TravelDnaCardProps> = ({
  profile,
  trips,
  destinations,
  onToast,
}) => {
  const [vibeAnswers, setVibeAnswers] = useState<VibeQuizAnswers | null>(() => loadVibeQuizAnswers());
  const [showVibeControls, setShowVibeControls] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const dnaModel = useMemo(
    () =>
      computeTravelDnaProfile({
        profile,
        trips,
        destinations,
        vibeAnswers,
      }),
    [profile, trips, destinations, vibeAnswers]
  );

  useEffect(() => {
    let active = true;
    setRendering(true);
    setRenderError(null);
    setDownloaded(false);

    const frameId = window.requestAnimationFrame(() => {
      if (!active) return;
      renderTravelDnaCanvasDataUrl(dnaModel)
        .then((dataUrl) => {
          if (active) setPreviewUrl(dataUrl);
        })
        .catch(() => {
          if (active) {
            setRenderError('Unable to render your Travel DNA card in this browser.');
          }
        })
        .finally(() => {
          if (active) setRendering(false);
        });
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [dnaModel]);

  const handleVibeUpdate = <K extends keyof VibeQuizAnswers>(
    key: K,
    value: VibeQuizAnswers[K]
  ) => {
    const next: VibeQuizAnswers = {
      landscape: vibeAnswers?.landscape ?? 'cities',
      style: vibeAnswers?.style ?? 'culture',
      budget: vibeAnswers?.budget ?? 'moderate',
      [key]: value,
    };
    setVibeAnswers(next);
    saveVibeQuizAnswers(next);
  };

  const handleDownload = () => {
    if (!previewUrl) return;
    downloadCanvasImage(previewUrl, dnaModel.filename);
    setDownloaded(true);
    onToast(`Downloaded Travel DNA card "${dnaModel.filename}".`);
  };

  return (
    <section
      aria-labelledby="voyexa-travel-dna-heading"
      className="voyexa-royal-card overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-[#1E3A63]">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            <Compass className="h-3.5 w-3.5" />
            Your Travel DNA · {dnaModel.archetypeCode}
          </p>
          <h2
            id="voyexa-travel-dna-heading"
            className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            {dnaModel.title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {dnaModel.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowVibeControls((prev) => !prev)}
            aria-expanded={showVibeControls}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            {showVibeControls ? 'Hide Vibe Tuning' : 'Tune Vibe'}
          </button>

          <button
            type="button"
            disabled={!previewUrl || rendering}
            onClick={handleDownload}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#132E54] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
          >
            {downloaded ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                <span>Downloaded PNG</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                <span>Download Travel DNA</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Optional inline Vibe Quiz tuning */}
      {showVibeControls && (
        <div className="mt-5 rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
          <p className="text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Refine Your Vibe Profile (Updates your 1080 × 1080 card live · saved locally)
          </p>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Landscape
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {LANDSCAPE_CHOICES.map((opt) => {
                  const active = vibeAnswers?.landscape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleVibeUpdate('landscape', opt.value)}
                      className={`min-h-[44px] touch-manipulation rounded-lg px-3 text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0284C7] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:border-[#00D4FF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Travel Style
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {STYLE_CHOICES.map((opt) => {
                  const active = vibeAnswers?.style === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleVibeUpdate('style', opt.value)}
                      className={`min-h-[44px] touch-manipulation rounded-lg px-3 text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0284C7] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:border-[#00D4FF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Comfort Tier
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {BUDGET_CHOICES.map((opt) => {
                  const active = vibeAnswers?.budget === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleVibeUpdate('budget', opt.value)}
                      className={`min-h-[44px] touch-manipulation rounded-lg px-3 text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0284C7] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:border-[#00D4FF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Split: 1080x1080 Canvas Preview + Regions & Footprint Breakdown */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Live 1080x1080 Canvas Preview */}
        <div className="lg:col-span-5">
          {rendering && (
            <div
              role="status"
              aria-label="Rendering Travel DNA card"
              className="mx-auto flex aspect-square w-full max-w-[340px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#0B1F3B]/95 p-6 shadow-xl dark:border-[#1E3A63]"
            >
              <div className="space-y-3">
                <div className="voyexa-shimmer h-5 w-32 rounded-lg" />
                <div className="voyexa-shimmer h-10 w-4/5 rounded-xl" />
                <div className="voyexa-shimmer h-4 w-3/4 rounded-lg" />
              </div>
              <div className="space-y-2.5">
                <div className="voyexa-shimmer h-10 w-full rounded-xl" />
                <div className="voyexa-shimmer h-10 w-full rounded-xl" />
                <div className="voyexa-shimmer h-10 w-full rounded-xl" />
              </div>
              <div className="voyexa-shimmer h-4 w-44 rounded-lg" />
            </div>
          )}

          {!rendering && renderError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200">
              {renderError}
            </div>
          )}

          {!rendering && previewUrl && (
            <div className="mx-auto max-w-[340px]">
              <img
                src={previewUrl}
                alt={`VOYEXA Travel DNA card for ${dnaModel.travellerName}: ${dnaModel.title}`}
                referrerPolicy="no-referrer"
                className="aspect-square w-full rounded-2xl border border-slate-200/80 shadow-[0_22px_50px_-16px_rgba(11,31,59,0.45)] dark:border-[#1E3A63]"
              />
              <p className="mt-2.5 text-center font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {TRAVEL_DNA_CANVAS_SIZE} × {TRAVEL_DNA_CANVAS_SIZE} PNG · 100% Offline · $0.00
              </p>
            </div>
          )}
        </div>

        {/* Right: Structured DNA Signals & Top 3 Visited Regions */}
        <div className="space-y-5 lg:col-span-7">
          {/* Footprint Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Trips
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                {dnaModel.totalTrips}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Regions
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                {dnaModel.uniqueRegionsCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Countries
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                {dnaModel.uniqueCountriesCount}
              </p>
            </div>
          </div>

          {/* Signature Vibe & Traits */}
          <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
              <Sparkles className="h-3.5 w-3.5" />
              Active Vibe Signature
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {dnaModel.vibeSummary}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Core Traits: {dnaModel.traits.join(' · ')}
            </p>
          </div>

          {/* Top 3 Visited Regions */}
          <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/80 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                <Globe2 className="h-3.5 w-3.5" />
                Top 3 Visited Regions
              </p>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {dnaModel.topRegions.length}/3 logged
              </span>
            </div>

            {dnaModel.topRegions.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                No regions recorded yet. Create your first trip in <strong>My Trips</strong> to chart
                your top visited regions honestly on your Travel DNA card.
              </p>
            ) : (
              <ol className="mt-3 divide-y divide-slate-200/80 dark:divide-[#1E3A63]">
                {dnaModel.topRegions.map((item, idx) => (
                  <li
                    key={item.region}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {item.region}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          Featured stop: {item.sampleDestination}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                      {item.tripCount} {item.tripCount === 1 ? 'trip' : 'trips'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
