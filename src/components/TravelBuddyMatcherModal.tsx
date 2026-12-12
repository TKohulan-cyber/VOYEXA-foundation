import React, { useEffect, useMemo } from 'react';
import {
  Calendar,
  Compass,
  Lock,
  MapPin,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { findTravelBuddyMatches } from '../lib/travelBuddyMatcher';
import { loadVibeQuizAnswers } from '../lib/vibeQuiz';
import { Destination, TravellerPersona, Trip, UserProfile } from '../types/voyexa';

interface TravelBuddyMatcherModalProps {
  isOpen: boolean;
  profile: UserProfile;
  trips: Trip[];
  destinations: Destination[];
  onClose: () => void;
  onMessageBuddy: (buddy: TravellerPersona) => void;
}

export const TravelBuddyMatcherModal: React.FC<TravelBuddyMatcherModalProps> = ({
  isOpen,
  profile,
  trips,
  destinations,
  onClose,
  onMessageBuddy,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const result = useMemo(() => {
    const vibeAnswers = loadVibeQuizAnswers();
    return findTravelBuddyMatches({
      profile,
      userTrips: trips,
      destinations,
      vibeAnswers,
    });
  }, [profile, trips, destinations]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Travel Buddy Matcher"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#00D4FF]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                VOYEXA Community · Free ($0.00)
              </p>
              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                Travel Buddy Matcher
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Travel Buddy Matcher"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Your Travel DNA Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00D4FF]/25 bg-[#0B1F3B] px-5 py-4 text-[#F5F7FA]">
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                Your Travel DNA · {result.userDna.archetypeCode}
              </p>
              <p className="mt-0.5 font-display text-lg font-extrabold text-white">
                {result.userDna.title}
              </p>
            </div>
            <p className="font-mono text-[11px] text-slate-300">
              Offline Prototype Matcher · E2EE Messaging Ready
            </p>
          </div>

          {/* Child-Safety Notice (Permanent Rule #7) */}
          {result.userIsMinor ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <p className="font-display font-bold">
                  Child-Safety Protection Active (Permanent Rule #7)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Travel Buddy Matching and adult-to-minor direct messaging are permanently disabled for minor (&lt;18) accounts with zero opt-in bypass. You can continue exploring destinations and saving trips privately.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {result.matches.map((match) => {
                  const initials = match.persona.displayName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <article
                      key={match.persona.id}
                      className="voyexa-royal-card flex flex-col justify-between gap-4 rounded-2xl p-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3B] font-mono text-sm font-bold text-[#00D4FF]">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <h4 className="truncate font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                                {match.persona.displayName}
                              </h4>
                              <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                                {match.persona.username} · {match.persona.roleLabel}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                            {match.matchScore}% match
                          </span>
                        </div>

                        {/* Travel DNA Archetype Label */}
                        <div className="rounded-xl bg-[#0B1F3B]/5 px-3.5 py-2.5 dark:bg-[#0B1F3B]/70">
                          <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#00D4FF]">
                            <Compass className="h-3.5 w-3.5 shrink-0" />
                            {match.travelDnaCode}
                          </p>
                          <p className="mt-0.5 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                            {match.travelDnaTitle}
                          </p>
                        </div>

                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {match.persona.bio}
                        </p>

                        {/* Match Reasons & Schedule */}
                        <div className="space-y-1.5 text-xs">
                          {match.matchReasons.map((reason, idx) => (
                            <p
                              key={idx}
                              className="flex items-center gap-1.5 font-medium text-[#0B1F3B] dark:text-slate-200"
                            >
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                              <span>{reason}</span>
                            </p>
                          ))}
                          <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>Based in {match.persona.homeCountry}</span>
                          </p>
                          {match.upcomingTrips[0] && (
                            <p className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Next: {match.upcomingTrips[0].destinationName} ·{' '}
                                {match.upcomingTrips[0].windowLabel}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onMessageBuddy(match.persona)}
                        className="voyexa-tap inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                      >
                        <MessageCircle className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                        Send Message
                        <Lock className="h-3.5 w-3.5 opacity-80" />
                      </button>
                    </article>
                  );
                })}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-3.5 text-xs leading-relaxed text-slate-600 dark:border-[#1E3A63] dark:bg-[#112A4D]/60 dark:text-slate-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                <span>
                  Child-Safety Rule #7 enforced locally and server-side: only verified 18+ adult profiles are eligible for adult matching ({result.blockedCrossAgeCount} minor safety profile excluded with zero opt-in bypass). Messages open inside VOYEXA’s AES-GCM encrypted room.
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
