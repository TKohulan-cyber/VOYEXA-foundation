import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Globe2,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { TravelAchievement } from '../lib/achievements';
import {
  computeTripWrappedModel,
  generateAndDownloadTripWrapped,
  TripWrappedModel,
} from '../lib/tripWrapped';
import { loadVibeQuizAnswers } from '../lib/vibeQuiz';
import { Destination, Trip, UserProfile } from '../types/voyexa';

interface TripWrappedModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  achievements: TravelAchievement[];
  onToast?: (message: string) => void;
}

const TOTAL_CARDS = 5;

const CARD_META = [
  { id: 'year', label: '01 · Your Travel Year' },
  { id: 'region', label: '02 · Top Region' },
  { id: 'dna', label: '03 · Travel DNA' },
  { id: 'badge', label: '04 · Top Badge' },
  { id: 'destination', label: '05 · Top Destination' },
] as const;

export const TripWrappedModal: React.FC<TripWrappedModalProps> = ({
  isOpen,
  onClose,
  profile,
  trips,
  destinations,
  achievements,
  onToast,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [downloading, setDownloading] = useState(false);

  const vibeAnswers = useMemo(() => (isOpen ? loadVibeQuizAnswers() : null), [isOpen]);

  const model: TripWrappedModel = useMemo(
    () =>
      computeTripWrappedModel({
        profile,
        trips,
        destinations,
        achievements,
        vibeAnswers,
      }),
    [profile, trips, destinations, achievements, vibeAnswers]
  );

  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setDirection(1);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setDirection(1);
        setStep((prev) => Math.min(TOTAL_CARDS - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDirection(-1);
        setStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const goNext = () => {
    if (step >= TOTAL_CARDS - 1) return;
    setDirection(1);
    setStep((prev) => Math.min(TOTAL_CARDS - 1, prev + 1));
  };

  const goPrev = () => {
    if (step <= 0) return;
    setDirection(-1);
    setStep((prev) => Math.max(0, prev - 1));
  };

  const jumpTo = (target: number) => {
    if (target === step) return;
    setDirection(target > step ? 1 : -1);
    setStep(target);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -60) {
      goNext();
    } else if (info.offset.x > 60) {
      goPrev();
    }
  };

  const handleDownloadWrapped = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await generateAndDownloadTripWrapped(model);
      onToast?.(`Saved 1080×1920 Trip Wrapped (${model.yearLabel}) offline.`);
    } catch {
      onToast?.('Could not generate the Trip Wrapped image on this device.');
    } finally {
      setDownloading(false);
    }
  };

  const cardVariants = {
    enter: (dir: number) => ({
      x: prefersReducedMotion ? 0 : dir > 0 ? 72 : -72,
      opacity: 0,
      scale: prefersReducedMotion ? 1 : 0.96,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (dir: number) => ({
      x: prefersReducedMotion ? 0 : dir > 0 ? -72 : 72,
      opacity: 0,
      scale: prefersReducedMotion ? 1 : 0.96,
    }),
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`VOYEXA Trip Wrapped ${model.yearLabel}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-[#071426]/95 px-4 py-5 text-[#F5F7FA] backdrop-blur-xl sm:px-6 sm:py-8"
    >
      {/* Subtle Royal Atmospheric Background Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#00D4FF]/15 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
      </div>

      {/* Top Segmented Progress Bar + Close Button */}
      <div className="relative z-10 w-full max-w-md space-y-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Trip Wrapped slides">
          {CARD_META.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={step === idx}
              aria-label={`Go to slide ${idx + 1}: ${card.label}`}
              onClick={() => jumpTo(idx)}
              className="group relative flex h-8 flex-1 touch-manipulation items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
            >
              <span className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <span
                  className={`block h-full rounded-full transition-all duration-300 ${
                    idx < step
                      ? 'w-full bg-[#00D4FF]'
                      : idx === step
                        ? 'w-full bg-[#00D4FF] shadow-[0_0_10px_rgba(0,212,255,0.65)]'
                        : 'w-0 bg-white/30'
                  }`}
                />
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                VOYEXA · Trip Wrapped {model.yearLabel}
              </p>
              <p className="truncate text-xs text-slate-300">
                {model.displayName} · 100% Offline Summary
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Trip Wrapped"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Swipeable Glassmorphic Story Card */}
      <div className="relative z-10 my-4 flex w-full max-w-md flex-1 items-center justify-center">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={CARD_META[step].id}
            custom={direction}
            variants={cardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.22}
            onDragEnd={handleDragEnd}
            className="relative flex min-h-[470px] w-full cursor-grab flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-[#0B1F3B]/85 p-7 shadow-2xl backdrop-blur-xl active:cursor-grabbing sm:p-8"
          >
            {/* Card Eyebrow */}
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                {CARD_META[step].label}
              </p>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {step + 1} / {TOTAL_CARDS}
              </span>
            </div>

            {/* CARD 1: YOUR TRAVEL YEAR */}
            {step === 0 && (
              <div className="my-auto space-y-6 py-4">
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
                    <Calendar className="h-6 w-6" />
                  </span>
                  <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    Your Travel Year
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Every itinerary saved in your offline workspace shaped your {model.yearLabel}{' '}
                    story.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-2xl border border-[#00D4FF]/35 bg-[#00D4FF]/10 p-4">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                      Total Trips
                    </p>
                    <p className="mt-2 font-mono text-4xl font-extrabold tabular-nums text-white sm:text-5xl">
                      {model.totalTrips}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      {model.totalTrips === 1 ? 'curated journey' : 'curated journeys'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                      Total Days
                    </p>
                    <p className="mt-2 font-mono text-4xl font-extrabold tabular-nums text-[#00D4FF] sm:text-5xl">
                      {model.totalDays}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      {model.totalDays === 1 ? 'day planned' : 'days planned'}
                    </p>
                  </div>
                </div>

                <p className="border-t border-white/10 pt-4 font-mono text-xs tabular-nums text-slate-300">
                  {model.uniqueDestinationsCount} destination
                  {model.uniqueDestinationsCount === 1 ? '' : 's'} · {model.uniqueCountriesCount}{' '}
                  countr{model.uniqueCountriesCount === 1 ? 'y' : 'ies'} explored
                </p>
              </div>
            )}

            {/* CARD 2: TOP REGION */}
            {step === 1 && (
              <div className="my-auto space-y-6 py-4">
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
                    <Globe2 className="h-6 w-6" />
                  </span>
                  <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                    {model.topRegionHeadline}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Your compass kept pulling you toward {model.topRegion} across your planned
                    routes.
                  </p>
                </div>

                <div className="space-y-3">
                  {model.regionBreakdown.map((item, idx) => (
                    <div key={item.region} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-white">{item.region}</span>
                        <span className="font-mono tabular-nums text-[#00D4FF]">
                          {item.percent}% · {item.count} trip{item.count === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            idx === 0 ? 'bg-[#00D4FF]' : 'bg-sky-300/60'
                          }`}
                          style={{ width: `${Math.max(8, item.percent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CARD 3: TRAVEL DNA */}
            {step === 2 && (
              <div className="my-auto space-y-6 py-4">
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
                    <Compass className="h-6 w-6" />
                  </span>
                  <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                    {model.dna.archetypeCode}
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                    {model.dnaHeadline}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {model.dna.description}
                  </p>
                </div>

                <div className="space-y-2 border-t border-white/10 pt-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Signature Travel Traits
                  </p>
                  <p className="text-sm font-semibold text-[#00D4FF]">
                    {model.dna.traits.slice(0, 3).join(' · ')}
                  </p>
                </div>
              </div>
            )}

            {/* CARD 4: TOP BADGE */}
            {step === 3 && (
              <div className="my-auto space-y-6 py-4">
                <div>
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00D4FF]/45 bg-[#00D4FF]/15 text-[#00D4FF] shadow-[0_0_24px_rgba(0,212,255,0.22)]">
                    <Award className="h-7 w-7" />
                  </span>
                  <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                    {model.topBadge.earned ? 'Highest Earned Badge' : 'Next Badge Milestone'}
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {model.topBadge.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {model.topBadge.description}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">
                      {model.topBadge.earned ? 'Achievement Unlocked' : 'Current Progress'}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#00D4FF]">
                      {model.topBadge.progressLabel}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-400">
                    {model.topBadge.earnedCount} of {model.topBadge.totalBadges} VOYEXA badges
                    earned
                  </p>
                </div>
              </div>
            )}

            {/* CARD 5: YOUR TOP DESTINATION + DOWNLOAD CTA */}
            {step === 4 && (
              <div className="my-auto space-y-5 py-3">
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/15 text-[#00D4FF]">
                    <MapPin className="h-6 w-6" />
                  </span>
                  <p className="mt-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                    Your Top Destination
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {model.topDestination.name}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-slate-200">
                    {model.topDestination.country} · {model.topDestination.region}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 p-4">
                  <p className="font-mono text-xs font-semibold text-[#00D4FF]">
                    {model.topDestination.reasonLabel}
                  </p>
                  <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-200">
                    {model.topDestination.totalDays} total day
                    {model.topDestination.totalDays === 1 ? '' : 's'} planned
                    {model.topDestination.highestBudget > 0
                      ? ` · ${model.topDestination.currency} ${model.topDestination.highestBudget.toLocaleString()} budget cap`
                      : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownloadWrapped()}
                  className="voyexa-tap inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-3 text-sm font-bold text-[#0B1F3B] shadow-lg transition-all hover:bg-[#38E1FF] active:scale-95 disabled:opacity-65"
                >
                  <Download className="h-4 w-4" />
                  {downloading ? 'Rendering 1080×1920 Poster...' : 'Download Your Wrapped'}
                </button>
                <p className="text-center font-mono text-[11px] text-slate-400">
                  1080×1920 PNG · Generated 100% offline ($0.00)
                </p>
              </div>
            )}

            {/* Card Footer Branding */}
            <div className="flex items-center justify-between border-t border-white/10 pt-3.5 text-[11px] text-slate-400">
              <span className="font-semibold tracking-wide text-slate-200">VOYEXA</span>
              <span>Swipe or tap arrows to explore</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 flex w-full max-w-md items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          disabled={step === 0}
          className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/20 active:scale-95 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        {step < TOTAL_CARDS - 1 ? (
          <button
            type="button"
            onClick={goNext}
            className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#0B1F3B] transition-all hover:bg-[#38E1FF] active:scale-95"
          >
            Next Card
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-4 py-2.5 text-sm font-semibold text-[#00D4FF] transition-all hover:bg-[#00D4FF]/25 active:scale-95"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
};
