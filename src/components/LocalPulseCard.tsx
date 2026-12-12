import React from 'react';
import { Activity, ArrowRight, EyeOff, Info, Sparkles, Users } from 'lucide-react';
import { LocalPulseReading } from '../lib/localPulse';

interface LocalPulseCardProps {
  pulse: LocalPulseReading;
  stealthMode?: boolean;
  onExploreCommunityDestination: (destinationId: string) => void;
}

export const LocalPulseCard: React.FC<LocalPulseCardProps> = ({
  pulse,
  stealthMode = false,
  onExploreCommunityDestination,
}) => {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, pulse.vibeScore));
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  const levelTone =
    pulse.level === 'vibrant'
      ? 'text-[#00D4FF]'
      : pulse.level === 'steady'
      ? 'text-emerald-300'
      : 'text-slate-300';

  return (
    <section
      aria-label={`Local Pulse for ${pulse.destinationName}`}
      className="voyexa-royal-hero-card relative overflow-hidden rounded-2xl border border-[#00D4FF]/30 p-6 text-[#F5F7FA] shadow-xl backdrop-blur-md sm:p-7"
    >
      {/* Subtle ambient electric-cyan glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#00D4FF]/15 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {/* Pulsing Cyan Vibe Meter */}
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full bg-[#00D4FF]/15 animate-pulse motion-reduce:animate-none"
            />
            <svg
              className="h-24 w-24 -rotate-90"
              viewBox="0 0 88 88"
              role="img"
              aria-label={`Vibe score ${clampedScore} percent`}
            >
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="7"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#00D4FF"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-xl font-extrabold tabular-nums text-white">
                {clampedScore}%
              </span>
              <span className={`font-mono text-[9px] font-bold uppercase tracking-wider ${levelTone}`}>
                {pulse.level}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#00D4FF]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D4FF] opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00D4FF]" />
                </span>
                Local Pulse · Active Trip
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#00D4FF]">
                <Info className="h-3 w-3 shrink-0" />
                {pulse.disclaimer}
              </span>
            </div>

            <h2 className="mt-2 font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
              {pulse.headline}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[#00D4FF]" />
                {pulse.factorsSummary}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
                Trip: {pulse.tripName}
              </span>
            </div>

            {/* Horizontal Vibe Bar */}
            <div className="mt-3.5 h-2 w-full max-w-md overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0284C7] via-[#00D4FF] to-[#67E8F9] transition-all duration-700"
                style={{ width: `${clampedScore}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
          {stealthMode ? (
            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-300">
              <EyeOff className="h-4 w-4 shrink-0 text-[#00D4FF]" />
              <span>Community hidden in Stealth Mode</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onExploreCommunityDestination(pulse.destinationId)}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#0B1F3B] shadow-lg shadow-[#00D4FF]/20 transition-all hover:bg-[#38E1FF] active:scale-95"
            >
              <Users className="h-4 w-4" />
              <span>See What Travelers Are Doing</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <p className="text-[11px] text-slate-300/80">
            Simulated offline from local clock &amp; cached weather ($0.00)
          </p>
        </div>
      </div>
    </section>
  );
};
