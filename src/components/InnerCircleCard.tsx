import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Crown,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import { InnerCircleMembership, UserProfile } from '../types/voyexa';

interface InnerCircleCardProps {
  profile: UserProfile;
  membership: InnerCircleMembership | null;
  issueNumber: number;
  weekLabel: string;
  compact?: boolean;
  onSubscribe: (memberName: string, memberHandle: string) => void;
  onUnsubscribe: () => void;
  onOpenDispatch: () => void;
}

export const InnerCircleCard: React.FC<InnerCircleCardProps> = ({
  profile,
  membership,
  issueNumber,
  weekLabel,
  compact = false,
  onSubscribe,
  onUnsubscribe,
  onOpenDispatch,
}) => {
  const isSubscribed = Boolean(membership?.subscribed);
  const [nameInput, setNameInput] = useState(
    membership?.memberName || profile.displayName || ''
  );
  const [handleInput, setHandleInput] = useState(
    membership?.memberHandle || profile.username || ''
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!membership) {
      setNameInput((prev) => prev || profile.displayName || '');
      setHandleInput((prev) => prev || profile.username || '');
    }
  }, [membership, profile.displayName, profile.username]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    const cleanHandle = handleInput.trim();
    if (!cleanName || !cleanHandle) {
      setFormError('Please enter both your name and handle or email to join the Inner Circle.');
      return;
    }
    setFormError(null);
    onSubscribe(cleanName.slice(0, 80), cleanHandle.slice(0, 80));
  };

  return (
    <section
      aria-label="VOYEXA Inner Circle"
      data-testid="voyexa-inner-circle-card"
      className="voyexa-royal-hero-card relative overflow-hidden rounded-2xl border border-[#00D4FF]/30 p-6 text-[#F5F7FA] shadow-[0_18px_42px_-16px_rgba(11,31,59,0.55),0_0_0_1px_rgba(0,212,255,0.16)] backdrop-blur-md dark:border-[#00D4FF]/35 sm:p-7"
    >
      {/* Subtle Royal ambient highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br from-[#00D4FF]/30 via-amber-300/20 to-transparent blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-[#00D4FF]/15 blur-2xl"
      />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
            <Crown className="h-3.5 w-3.5 text-amber-300" />
            VOYEXA Inner Circle · Issue #{issueNumber}
          </p>
          <span className="font-mono text-[11px] tabular-nums text-slate-300">
            $0.00 · Offline-Ready
          </span>
        </div>

        <h2
          className={`mt-2 font-display font-extrabold tracking-tight text-[#F5F7FA] ${
            compact ? 'text-xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          {isSubscribed
            ? 'Welcome to the VOYEXA Inner Circle'
            : 'Join the VOYEXA Inner Circle'}
        </h2>

        <p className="mt-1.5 font-sans text-xs leading-relaxed text-slate-300 sm:text-sm">
          {isSubscribed
            ? `Your ${weekLabel} curated editorial dispatch is unlocked—featuring a Hidden Gem of the Week, Community Spotlight, and AI Travel Tip.`
            : 'Unlock our exclusive Weekly Curated Dispatch right inside VOYEXA: hidden destination gems, community spotlights, and offline-ready AI travel insights.'}
        </p>

        {isSubscribed ? (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-3 backdrop-blur-sm">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-amber-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Active Member
                </p>
                <p className="mt-0.5 truncate font-display text-sm font-bold text-[#F5F7FA]">
                  {membership?.memberName}{' '}
                  <span className="font-mono text-xs font-normal text-slate-300">
                    ({membership?.memberHandle})
                  </span>
                </p>
              </div>
              <span className="font-mono text-[11px] text-slate-300">{weekLabel}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="open-weekly-dispatch-btn"
                onClick={onOpenDispatch}
                className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 font-display text-sm font-bold text-[#0B1F3B] shadow-[0_10px_24px_-8px_rgba(0,212,255,0.65)] transition-all hover:bg-[#33DDFF] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
              >
                <BookOpen className="h-4 w-4" />
                Open Weekly Curated Dispatch
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onUnsubscribe}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-95"
              >
                Leave Circle
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div className={compact ? 'space-y-2.5' : 'grid gap-3 sm:grid-cols-2'}>
              <div>
                <label
                  htmlFor={`inner-circle-name-${compact ? 'compact' : 'full'}`}
                  className="mb-1 block font-sans text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                >
                  Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00D4FF]" />
                  <input
                    id={`inner-circle-name-${compact ? 'compact' : 'full'}`}
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your display name"
                    maxLength={80}
                    className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-9 pr-3 font-sans text-sm text-[#F5F7FA] placeholder:text-slate-400 backdrop-blur-sm focus:border-[#00D4FF] focus:bg-white/15 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`inner-circle-handle-${compact ? 'compact' : 'full'}`}
                  className="mb-1 block font-sans text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                >
                  Handle or Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00D4FF]" />
                  <input
                    id={`inner-circle-handle-${compact ? 'compact' : 'full'}`}
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder="@handle or email"
                    maxLength={80}
                    className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-9 pr-3 font-sans text-sm text-[#F5F7FA] placeholder:text-slate-400 backdrop-blur-sm focus:border-[#00D4FF] focus:bg-white/15 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <p className="rounded-lg border border-amber-300/40 bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-200">
                {formError}
              </p>
            )}

            <button
              type="submit"
              data-testid="join-inner-circle-submit"
              className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 font-display text-sm font-bold text-[#0B1F3B] shadow-[0_10px_24px_-8px_rgba(0,212,255,0.65)] transition-all hover:bg-[#33DDFF] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
            >
              <Sparkles className="h-4 w-4" />
              Join the Inner Circle &amp; Unlock Dispatch
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
