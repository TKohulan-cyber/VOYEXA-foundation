import React, { useMemo } from 'react';
import { Award, Compass, Globe2, Map as MapIcon, CalendarDays, Flag } from 'lucide-react';
import { TravelAchievement } from '../lib/achievements';
import { computeMemberJourneyMap } from '../lib/memberJourneyMap';
import { Destination, Trip } from '../types/voyexa';

interface MemberJourneyMapCardProps {
  trips: Trip[];
  destinations: Destination[];
  achievements?: TravelAchievement[];
}

export const MemberJourneyMapCard: React.FC<MemberJourneyMapCardProps> = ({
  trips,
  destinations,
  achievements = [],
}) => {
  const journey = useMemo(
    () => computeMemberJourneyMap({ trips, destinations, achievements }),
    [trips, destinations, achievements]
  );

  return (
    <section
      aria-label="Your Journey Map"
      className="voyexa-royal-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/90"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] text-[#00D4FF] shadow-md">
            <MapIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              Member Atlas · 100% Offline Analytics
            </p>
            <h3 className="mt-0.5 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
              Your Journey Map
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              A living passport summary of every trip, country, continent, and day logged in your VOYEXA workspace.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
          {journey.totalContinents} / 6 Continents
        </span>
      </div>

      {/* 4 Royal KPI Stat Tiles */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Trips</span>
            <Compass className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
            {journey.totalTrips}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Countries</span>
            <Flag className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
            {journey.totalCountriesExplored}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Explored</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Continents</span>
            <Globe2 className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
            {journey.totalContinents}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Of 6 Global Regions</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Days Traveled</span>
            <CalendarDays className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
            {journey.totalDaysTraveled}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Logged Days</p>
        </div>
      </div>

      {/* Where You've Traveled — Continent Breakdown with Smooth CSS Progress Bars */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/60">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Where You&apos;ve Traveled
          </h4>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Breakdown by Continent
          </span>
        </div>

        <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
          {journey.continentBreakdown.map((row) => {
            const countryLabel =
              row.countriesCount === 1
                ? '1 country'
                : `${row.countriesCount} countries`;
            return (
              <div key={row.continent} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {row.continent}:{' '}
                    <span className="font-mono font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                      {countryLabel}
                    </span>
                  </span>
                  <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {row.countryNames.length > 0
                      ? row.countryNames.join(', ')
                      : 'Unexplored'}
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-[#183864]"
                  role="progressbar"
                  aria-valuenow={row.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${row.continent} exploration progress`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0B1F3B] to-[#00D4FF] transition-[width] duration-700 ease-out dark:from-[#0284C7] dark:to-[#00D4FF]"
                    style={{ width: `${row.progressPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Next Challenge Glassmorphic Card */}
      <div className="mt-5 rounded-2xl border border-[#00D4FF]/35 bg-gradient-to-r from-[#0B1F3B] via-[#112A4D] to-[#0E294C] p-5 text-[#F5F7FA] shadow-md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                Next Challenge · Suggested Region: {journey.nextChallenge.suggestedContinent}
              </p>
              <p className="mt-1 font-display text-base font-bold text-white">
                {journey.nextChallenge.headline}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {journey.nextChallenge.detail}
              </p>
            </div>
          </div>
          {journey.nextChallenge.unlockedBadgeTitle && (
            <div className="shrink-0 rounded-xl border border-[#00D4FF]/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-[#00D4FF] backdrop-blur-md">
              Latest Badge: {journey.nextChallenge.unlockedBadgeTitle}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
