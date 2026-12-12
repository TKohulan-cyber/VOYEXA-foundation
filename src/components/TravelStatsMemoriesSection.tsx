import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Compass,
  Globe2,
  MapPin,
  PenLine,
  ShieldCheck,
} from 'lucide-react';
import { getRecentEarnedBadges, TravelAchievement } from '../lib/achievements';
import { computeTravelFootprint, getLatestJournalMemory } from '../lib/travelStats';
import { Destination, JournalEntry, Trip } from '../types/voyexa';
import { renderAchievementIcon } from './TravelAchievementsSection';

interface TravelStatsMemoriesSectionProps {
  signedIn: boolean;
  trips: Trip[];
  destinations: Destination[];
  journalEntries: JournalEntry[];
  achievements?: TravelAchievement[];
  onOpenTripJournal: (tripId?: string) => void;
  onNavigateToTrips: () => void;
  onOpenAchievements?: () => void;
}

const REGION_SEGMENT_COLORS: Record<string, string> = {
  Asia: 'bg-[#00D4FF]',
  Europe: 'bg-[#0284C7]',
  Americas: 'bg-[#0B1F3B] dark:bg-[#38BDF8]',
  Africa: 'bg-[#0F766E] dark:bg-[#2DD4BF]',
  Oceania: 'bg-[#475569] dark:bg-[#94A3B8]',
  Other: 'bg-slate-400 dark:bg-slate-500',
};

function getRegionBarColor(region: string): string {
  return REGION_SEGMENT_COLORS[region] ?? REGION_SEGMENT_COLORS.Other;
}

export const TravelStatsMemoriesSection: React.FC<TravelStatsMemoriesSectionProps> = ({
  signedIn,
  trips,
  destinations,
  journalEntries,
  achievements = [],
  onOpenTripJournal,
  onNavigateToTrips,
  onOpenAchievements,
}) => {
  const showFootprint = signedIn && trips.length >= 1;

  const footprint = useMemo(
    () => computeTravelFootprint(trips, destinations),
    [trips, destinations]
  );

  const latestMemory = useMemo(
    () => getLatestJournalMemory(journalEntries, trips, destinations),
    [journalEntries, trips, destinations]
  );

  const recentEarnedBadges = useMemo(
    () => getRecentEarnedBadges(achievements, 3),
    [achievements]
  );
  const totalEarnedBadges = useMemo(
    () => achievements.filter((b) => b.earned).length,
    [achievements]
  );

  return (
    <section
      aria-label="Travel Footprint and Latest Journal Memory"
      className="space-y-6"
    >
      {/* 1. Your Travel Footprint Executive Card (Visible to signed-in users with 1+ trips) */}
      {showFootprint && (
        <div className="voyexa-royal-hero-card relative overflow-hidden rounded-2xl border border-white/10 p-6 text-[#F5F7FA] dark:border-[#1E3A63] dark:bg-[#112A4D] sm:p-8">
          <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-wide text-[#00D4FF]">
                <Globe2 className="h-3.5 w-3.5" />
                Offline Travel Analytics · $0 Client-Side
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-3xl">
                Your Travel Footprint
              </h2>
            </div>
            <button
              type="button"
              onClick={onNavigateToTrips}
              className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 self-start rounded-xl border border-white/15 bg-white/10 px-4 py-2 font-sans text-xs font-semibold text-[#F5F7FA] backdrop-blur-sm transition-all hover:border-[#00D4FF]/60 hover:bg-white/15 hover:text-[#00D4FF] active:scale-95 sm:self-auto"
            >
              Manage Trips
              <ArrowRight className="h-4 w-4 text-[#00D4FF]" />
            </button>
          </div>

          {/* 3 Primary Executive KPI Counters (JetBrains Mono numerals + DM Sans labels) */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
              <p className="font-sans text-xs font-medium text-slate-300">
                Total Trips
              </p>
              <p
                data-testid="stat-total-trips"
                className="mt-2 font-mono text-3xl font-bold tabular-nums tracking-tight text-[#F5F7FA]"
              >
                {footprint.totalTrips}
              </p>
              <p className="mt-1.5 font-sans text-xs text-slate-400">
                Private &amp; shared itineraries
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
              <p className="font-sans text-xs font-medium text-slate-300">
                Total Days Traveled
              </p>
              <p
                data-testid="stat-total-days"
                className="mt-2 font-mono text-3xl font-bold tabular-nums tracking-tight text-[#F5F7FA]"
              >
                {footprint.totalDaysTraveled}
              </p>
              <p className="mt-1.5 font-sans text-xs text-slate-400">
                Sum of planned trip durations
              </p>
            </div>

            <div className="rounded-xl border border-[#00D4FF]/25 bg-[#00D4FF]/[0.08] p-5 backdrop-blur-sm">
              <p className="font-sans text-xs font-medium text-slate-200">
                Total Destinations
              </p>
              <p
                data-testid="stat-unique-destinations"
                className="mt-2 font-mono text-3xl font-bold tabular-nums tracking-tight text-[#00D4FF]"
              >
                {footprint.uniqueDestinationsCount}
              </p>
              <p className="mt-1.5 font-sans text-xs text-slate-300">
                Unique cities &amp; regions
              </p>
            </div>
          </div>

          {/* Continent / Region Visual Breakdown */}
          {footprint.regionBreakdown.length > 0 && (
            <div className="mt-6 border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Compass className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Trips by Region
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-300">
                  {footprint.regionBreakdown.length}{' '}
                  {footprint.regionBreakdown.length === 1 ? 'region' : 'regions'} explored
                </span>
              </div>

              {/* Stacked Proportional Bar */}
              <div
                role="img"
                aria-label={`Trips by region: ${footprint.regionBreakdown
                  .map((r) => `${r.region} ${r.percentage}%`)
                  .join(', ')}`}
                className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-white/10"
              >
                {footprint.regionBreakdown.map((item) => (
                  <div
                    key={item.region}
                    style={{ width: `${Math.max(4, item.percentage)}%` }}
                    className={`h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full ${getRegionBarColor(
                      item.region
                    )}`}
                    title={`${item.region}: ${item.tripCount} ${
                      item.tripCount === 1 ? 'trip' : 'trips'
                    } (${item.percentage}%)`}
                  />
                ))}
              </div>

              {/* Per-Region Breakdown Rows */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {footprint.regionBreakdown.map((item) => (
                  <div
                    key={item.region}
                    className="rounded-xl border border-white/10 bg-white/[0.05] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-[#F5F7FA]">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${getRegionBarColor(
                            item.region
                          )}`}
                        />
                        {item.region}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#00D4FF]">
                        {item.percentage}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: `${Math.max(6, item.percentage)}%` }}
                        className={`h-full rounded-full ${getRegionBarColor(item.region)}`}
                      />
                    </div>
                    <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-300">
                      {item.tripCount} {item.tripCount === 1 ? 'trip' : 'trips'} · {item.days}{' '}
                      {item.days === 1 ? 'day' : 'days'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stage 3K: Recent Earned Achievements Preview (3 most recently earned badges) */}
          {achievements.length > 0 && (
            <div
              data-testid="home-recent-achievements"
              className="mt-6 border-t border-white/10 pt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Award className="h-3.5 w-3.5 text-amber-300" />
                  Recent Achievements
                </h3>
                <button
                  type="button"
                  onClick={onOpenAchievements}
                  className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 font-mono text-xs font-semibold tabular-nums text-[#00D4FF] transition-all hover:border-[#00D4FF]/60 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00D4FF]"
                >
                  View All ({totalEarnedBadges}/{achievements.length})
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {recentEarnedBadges.length > 0 ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {recentEarnedBadges.map((badge) => (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={onOpenAchievements}
                      data-testid={`home-badge-${badge.id}`}
                      className="group flex min-h-[44px] touch-manipulation items-center gap-3 rounded-xl border border-amber-300/35 bg-gradient-to-br from-amber-400/15 via-white/[0.07] to-[#00D4FF]/15 p-3.5 text-left shadow-[0_10px_28px_-12px_rgba(251,191,36,0.35),0_0_0_1px_rgba(0,212,255,0.18)] backdrop-blur-md transition-all hover:border-[#00D4FF]/60 hover:bg-white/[0.12] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00D4FF]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/45 bg-[#0B1F3B]/80 text-amber-300 shadow-[0_0_12px_rgba(0,212,255,0.28)] transition-transform duration-200 group-hover:scale-105">
                        {renderAchievementIcon(badge.icon, 'h-4 w-4')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-[#F5F7FA]">
                          {badge.title}
                        </p>
                        <p className="truncate font-sans text-[11px] text-slate-300">
                          {badge.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 font-sans text-xs text-slate-300">
                  Start exploring, journaling, or planning with AI to unlock your first travel achievements.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. Quick Journal Memory Widget (Always directly below Travel Footprint) */}
      <div className="voyexa-royal-card rounded-2xl border border-slate-200/70 bg-white dark:border-[#1E3A63]/80 dark:bg-[#112A4D]">
        {latestMemory ? (
          <button
            type="button"
            onClick={() => onOpenTripJournal(latestMemory.entry.tripId)}
            className="group flex min-h-[44px] w-full touch-manipulation flex-col items-stretch overflow-hidden rounded-2xl text-left transition-all hover:bg-[#F5F7FA]/70 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#00D4FF] dark:hover:bg-[#183864]/50 sm:flex-row"
          >
            {latestMemory.sanitizedThumbnail ? (
              <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#0B1F3B] sm:h-auto sm:w-56">
                <img
                  src={latestMemory.sanitizedThumbnail}
                  alt={latestMemory.entry.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
            ) : (
              <div className="voyexa-royal-hero-card flex h-40 w-full shrink-0 flex-col items-center justify-center px-6 text-center text-white sm:h-auto sm:w-48">
                <BookOpen className="h-7 w-7 text-[#00D4FF]" />
                <span className="mt-2 font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  Trip Diary
                </span>
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col justify-between p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                    <BookOpen className="h-3.5 w-3.5" />
                    Latest Memory
                  </p>
                  <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                    {latestMemory.entry.entryDate}
                  </span>
                </div>

                <h3
                  title={latestMemory.entry.title}
                  className="mt-2 truncate font-display text-xl font-bold text-[#0B1F3B] transition-colors group-hover:text-[#0284C7] dark:text-[#F5F7FA] dark:group-hover:text-[#00D4FF]"
                >
                  {latestMemory.entry.title}
                </h3>

                <p className="mt-2 line-clamp-2 break-words font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {latestMemory.entry.body}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-[#1E3A63]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-xs text-slate-500 dark:text-slate-400">
                  {latestMemory.trip && (
                    <span className="font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {latestMemory.trip.name}
                    </span>
                  )}
                  {latestMemory.destination && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                        {latestMemory.destination.name}, {latestMemory.destination.country}
                      </span>
                    </>
                  )}
                  {latestMemory.sanitizedThumbnail && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
                        EXIF stripped
                      </span>
                    </>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                  Open Trip Journal
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenTripJournal(trips[0]?.id)}
            className="group flex min-h-[44px] w-full touch-manipulation flex-col items-start justify-between gap-4 rounded-2xl p-6 text-left transition-all hover:bg-[#F5F7FA]/70 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#00D4FF] dark:hover:bg-[#183864]/50 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-sm dark:ring-1 dark:ring-[#00D4FF]/30">
                <PenLine className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-sans text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                  Latest Memory · Travel Journal
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  Write your first travel journal entry
                </h3>
                <p className="mt-1 font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Capture daily highlights and EXIF-free photos offline inside your trip workspace—your most recent memory will appear here automatically.
                </p>
              </div>
            </div>

            <span className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-5 py-2.5 font-sans text-xs font-semibold text-white shadow-sm transition-colors group-hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:group-hover:bg-[#33DDFF]">
              {trips[0] ? 'Open Travel Journal' : 'Start a Trip'}
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        )}
      </div>
    </section>
  );
};
