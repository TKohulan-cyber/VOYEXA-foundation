import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Footprints,
  Globe2,
  Lock,
  Sparkles,
  Users,
} from 'lucide-react';
import { AchievementIconKey, TravelAchievement } from '../lib/achievements';

interface TravelAchievementsSectionProps {
  achievements: TravelAchievement[];
  onToast?: (message: string) => void;
}

export function renderAchievementIcon(
  icon: AchievementIconKey,
  className = 'h-5 w-5'
): React.ReactNode {
  switch (icon) {
    case 'footprints':
      return <Footprints className={className} />;
    case 'globe':
      return <Globe2 className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    default:
      return <Award className={className} />;
  }
}

export const TravelAchievementsSection: React.FC<TravelAchievementsSectionProps> = ({
  achievements,
  onToast,
}) => {
  const earnedCount = achievements.filter((b) => b.earned).length;
  const totalCount = achievements.length;
  const completionPercent = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  return (
    <section
      aria-label="Travel Achievements"
      className="voyexa-royal-card relative overflow-hidden rounded-2xl p-6 sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/70 pb-5 dark:border-[#1E3A63]/80 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            <Award className="h-3.5 w-3.5 text-amber-500 dark:text-[#00D4FF]" />
            Traveller Milestones · Offline Calculated
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
            Travel Achievements
          </h2>
          <p className="mt-1 font-sans text-xs text-slate-600 dark:text-slate-300">
            Unlock badges as you plan journeys, explore new regions, document memories, and share with the VOYEXA community.
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <p
            data-testid="achievements-progress-count"
            className="font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            {earnedCount} / {totalCount} Unlocked
          </p>
          <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#0B1F3B]/80">
            <div
              style={{ width: `${Math.max(earnedCount > 0 ? 10 : 0, completionPercent)}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#00D4FF] via-[#38BDF8] to-amber-400 transition-all duration-300"
            />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((badge) => {
          const isEarned = badge.earned;
          return (
            <button
              key={badge.id}
              type="button"
              data-testid={`achievement-card-${badge.id}`}
              data-earned={isEarned ? 'true' : 'false'}
              onClick={() => {
                if (onToast) {
                  onToast(
                    isEarned
                      ? `${badge.title} unlocked — ${badge.description}.`
                      : `${badge.title} (${badge.progressLabel}) — ${badge.hint}`
                  );
                }
              }}
              className={`voyexa-tap group relative flex min-h-[44px] w-full touch-manipulation flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                isEarned
                  ? 'border-amber-400/55 bg-gradient-to-br from-amber-50/90 via-white/95 to-sky-50/90 shadow-[0_14px_34px_-14px_rgba(245,158,11,0.42),0_0_0_1px_rgba(0,212,255,0.22)] backdrop-blur-md hover:-translate-y-0.5 hover:border-[#00D4FF]/70 dark:border-[#00D4FF]/50 dark:from-[#1A355E]/95 dark:via-[#112A4D]/95 dark:to-[#273348]/95 dark:shadow-[0_16px_38px_-14px_rgba(0,212,255,0.34),0_0_24px_-8px_rgba(251,191,36,0.24)]'
                  : 'border-slate-200/80 bg-slate-100/75 opacity-80 backdrop-blur-sm hover:opacity-95 dark:border-[#1E3A63]/75 dark:bg-[#0B1F3B]/65'
              }`}
            >
              {/* Soft royal gold/cyan glassmorphic ambient corner glow for earned badges */}
              {isEarned && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-amber-300/35 via-[#00D4FF]/25 to-transparent blur-xl dark:from-amber-400/25 dark:via-[#00D4FF]/30"
                />
              )}

              <div className="relative flex items-start justify-between gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                    isEarned
                      ? 'border border-amber-300/60 bg-gradient-to-br from-[#0B1F3B] via-[#13325C] to-[#0B1F3B] text-[#00D4FF] shadow-[0_6px_18px_-4px_rgba(245,158,11,0.45),0_0_12px_rgba(0,212,255,0.3)] dark:border-amber-300/50 dark:from-[#0B1F3B] dark:to-[#183864] dark:text-amber-300'
                      : 'border border-slate-200 bg-white/80 text-slate-400 dark:border-[#1E3A63] dark:bg-[#112A4D]/80 dark:text-slate-500'
                  }`}
                >
                  {renderAchievementIcon(badge.icon, 'h-5 w-5')}
                </div>

                {isEarned ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-[#00D4FF]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-amber-500 dark:text-[#00D4FF]" />
                    Earned
                  </span>
                ) : (
                  <span
                    aria-label="Locked badge"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Locked
                  </span>
                )}
              </div>

              <div className="relative mt-4">
                <h3
                  className={`font-display text-lg font-bold tracking-tight ${
                    isEarned
                      ? 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {badge.title}
                </h3>
                <p
                  className={`mt-1 font-sans text-xs leading-relaxed ${
                    isEarned
                      ? 'text-slate-600 dark:text-slate-200'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {badge.description}
                </p>
              </div>

              <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-slate-200/60 pt-3 dark:border-white/10">
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    isEarned
                      ? 'text-[#0284C7] dark:text-amber-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {badge.progressLabel}
                </span>
                <span
                  className={`font-sans text-[11px] font-medium ${
                    isEarned
                      ? 'text-amber-700 dark:text-[#00D4FF]'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {isEarned ? 'Unlocked' : 'Tap for tip'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
