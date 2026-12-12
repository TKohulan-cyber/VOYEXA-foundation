import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  HeartPulse,
  Laptop,
  Lock,
  Mail,
  Mountain,
  Palmtree,
  ShieldCheck,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { saveWaitlistEntry, WaitlistEntry } from '../lib/waitlist';
import { MissionPersonaId } from '../types/voyexa';

interface WaitlistMissionCard {
  id: MissionPersonaId;
  title: string;
  tagline: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}

const WAITLIST_MISSIONS: WaitlistMissionCard[] = [
  {
    id: 'vacationer',
    title: 'The Vacationer',
    tagline: 'Bespoke Dossiers & Effortless Escapes',
    description:
      'Curated luxury editorial dossiers, family-safe planning, offline dining guides, and mood-filtered discovery.',
    icon: Palmtree,
  },
  {
    id: 'adventurer',
    title: 'The Adventurer',
    tagline: 'Offline Trails & Field Readiness',
    description:
      'Resilient offline maps, cached weather alerts, emergency contacts, and utility tools built for off-grid terrain.',
    icon: Mountain,
  },
  {
    id: 'digital_nomad',
    title: 'The Digital Nomad',
    tagline: 'Nomad Hub, Multi-FX & Private Vault',
    description:
      'Long-term multi-currency budgeting, curated Wi-Fi & power workspace spots, and AES-GCM-256 encrypted notes.',
    icon: Laptop,
  },
  {
    id: 'researcher',
    title: 'The Researcher',
    tagline: 'Verified Data & Historical Layers',
    description:
      'Transparent source provenance, historical map timelines, and an encrypted offline field notebook.',
    icon: BookOpen,
  },
  {
    id: 'local_explorer',
    title: 'The Local Explorer',
    tagline: 'Hidden Gems & Offline Urban Maps',
    description:
      'Neighborhood alleyways, community stories, and offline city navigation beyond the usual tourist corridors.',
    icon: Compass,
  },
  {
    id: 'crisis_traveler',
    title: 'The Crisis Traveler',
    tagline: '$0.00 Healthcare Discovery & Safe Corridor Routes',
    description:
      'Immediate $0.00 non-EHR healthcare provider discovery, Safe Corridor routing, and honest public emergency guidance.',
    icon: HeartPulse,
  },
];

interface WaitlistLandingPageProps {
  onReturnToApp: () => void;
}

export const WaitlistLandingPage: React.FC<WaitlistLandingPageProps> = ({
  onReturnToApp,
}) => {
  const [email, setEmail] = useState('');
  const [selectedMission, setSelectedMission] = useState<MissionPersonaId | undefined>(
    undefined
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successModal, setSuccessModal] = useState<{
    entry: WaitlistEntry;
    alreadyRegistered: boolean;
  } | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'VOYEXA — Founding 100 Early Access Waitlist';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (!successModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSuccessModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [successModal]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);

    const result = saveWaitlistEntry(email, selectedMission);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    setEmail('');
    setSuccessModal({
      entry: result.entry,
      alreadyRegistered: result.alreadyRegistered,
    });
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0B1F3B] text-[#F5F7FA] selection:bg-[#00D4FF] selection:text-[#0B1F3B]">
      {/* Ambient Royal Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#00D4FF]/15 blur-3xl" />
        <div className="absolute right-0 top-1/4 h-[28rem] w-[28rem] rounded-full bg-[#0284C7]/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#00D4FF]/10 blur-3xl" />
      </div>

      {/* Minimal Glass Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1F3B]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/12 text-[#00D4FF] shadow-md">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-display text-base font-extrabold tracking-[0.14em] text-white">
                VOYEXA
              </span>
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                Founding 100 · Early Access
              </span>
            </div>
          </div>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onReturnToApp();
            }}
            className="voyexa-tap inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2 text-xs font-semibold text-[#F5F7FA] backdrop-blur-md transition hover:border-[#00D4FF]/50 hover:bg-white/15 active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#00D4FF]" />
            Return to App
          </a>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-24 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8">
        {/* 1. THE HERO SECTION */}
        <section
          aria-labelledby="waitlist-hero-heading"
          className="voyexa-royal-hero-card relative overflow-hidden rounded-3xl border border-[#00D4FF]/25 px-6 py-12 shadow-2xl sm:px-12 sm:py-16 lg:px-16 lg:py-20"
        >
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
              <Sparkles className="h-3.5 w-3.5" />
              Founding 100 Waitlist · Coming Soon
            </p>

            <h1
              id="waitlist-hero-heading"
              className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Your intelligent workspace for every journey.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              One World. One Platform. Endless Possibilities. Join the Founding 100 and be
              the first to experience the AI-powered, offline-first Operating System for
              Human Mobility.
            </p>

            {/* Glassmorphic Email Capture Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mx-auto mt-9 max-w-xl"
            >
              <div className="flex flex-col gap-3 rounded-2xl border border-white/20 bg-white/10 p-2 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center">
                <div className="relative flex flex-1 items-center">
                  <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#00D4FF]" />
                  <input
                    id="voyexa-waitlist-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Enter your email address..."
                    aria-label="Email address for Founding 100 early access"
                    aria-invalid={Boolean(errorMsg)}
                    className="min-h-[52px] w-full rounded-xl bg-transparent py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-300 focus:outline-none sm:text-base"
                  />
                </div>
                <button
                  type="submit"
                  className="voyexa-tap inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-6 py-3 text-sm font-extrabold text-[#0B1F3B] shadow-[0_0_28px_rgba(0,212,255,0.45)] transition hover:bg-[#38E1FF] hover:shadow-[0_0_36px_rgba(0,212,255,0.65)] active:scale-95"
                >
                  Request Early Access
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="mt-3 text-left text-xs font-medium text-amber-300 sm:text-center"
                >
                  {errorMsg}
                </p>
              )}

              {selectedMission && (
                <p className="mt-3 font-mono text-[11px] text-[#00D4FF]">
                  Selected Primary Mission:{' '}
                  <span className="font-bold">
                    {WAITLIST_MISSIONS.find((m) => m.id === selectedMission)?.title}
                  </span>{' '}
                  (optional — tap card again to clear)
                </p>
              )}
            </form>

            {/* Subtle Trust Line */}
            <p className="mt-6 text-xs font-medium tracking-wide text-slate-300 sm:text-sm">
              Trusted by solo travellers, digital nomads, families, and researchers.
            </p>

            {/* Core Architecture Guarantees */}
            <div className="mt-10 grid grid-cols-1 gap-3 border-t border-white/10 pt-8 text-left sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
                  <WifiOff className="h-3.5 w-3.5" />
                  100% Offline-First
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Maps, dossiers, currency tools, and itineraries stay ready even when signal drops.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
                  <HeartPulse className="h-3.5 w-3.5" />
                  $0.00 Core Care
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Healthcare discovery, administrative requests, social, and public emergency info remain free.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00D4FF]">
                  <Lock className="h-3.5 w-3.5" />
                  Private By Design
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  AES-GCM-256 encrypted local vaults and strict server-side child-safety protections.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. THE 6 MISSIONS (Grid Section) */}
        <section aria-labelledby="waitlist-missions-heading" className="space-y-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
              One Account · 6 Adaptive Missions
            </p>
            <h2
              id="waitlist-missions-heading"
              className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Built for how you actually move.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Tap any mission below to personalize your early-access invite—switch between
              all six anytime inside one VOYEXA account.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WAITLIST_MISSIONS.map((mission, idx) => {
              const Icon = mission.icon;
              const isSelected = selectedMission === mission.id;
              return (
                <button
                  key={mission.id}
                  type="button"
                  onClick={() =>
                    setSelectedMission((prev) =>
                      prev === mission.id ? undefined : mission.id
                    )
                  }
                  aria-pressed={isSelected}
                  className={`voyexa-royal-card voyexa-tap group flex min-h-[210px] flex-col justify-between rounded-2xl border p-6 text-left backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${
                    isSelected
                      ? 'border-[#00D4FF] bg-[#112A4D]/90 shadow-[0_0_28px_rgba(0,212,255,0.22)]'
                      : 'border-white/15 bg-white/8 hover:border-[#00D4FF]/50 hover:bg-white/12'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                          isSelected
                            ? 'bg-[#00D4FF] text-[#0B1F3B]'
                            : 'border border-[#00D4FF]/30 bg-[#00D4FF]/12 text-[#00D4FF]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-slate-400">
                        0{idx + 1}
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-lg font-extrabold tracking-tight text-white">
                      {mission.title}
                    </h3>
                    <p className="mt-1 font-mono text-[11px] font-semibold text-[#00D4FF]">
                      {mission.tagline}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                      {mission.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs font-semibold text-slate-300">
                    <span>{isSelected ? 'Selected for Early Access' : 'Select Mission'}</span>
                    <ShieldCheck
                      className={`h-4 w-4 transition-colors ${
                        isSelected
                          ? 'text-[#00D4FF]'
                          : 'text-slate-500 group-hover:text-[#00D4FF]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. THE FOUNDER'S NOTE (Trust Section) */}
        <section
          aria-labelledby="waitlist-founder-note-heading"
          className="mx-auto max-w-4xl"
        >
          <div className="voyexa-royal-card relative overflow-hidden rounded-3xl border border-[#00D4FF]/25 bg-gradient-to-br from-[#112A4D]/90 via-[#0E2444]/90 to-[#08172E]/95 p-8 shadow-2xl backdrop-blur-xl sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#00D4FF]/12 blur-3xl" />

            <div className="relative z-10 space-y-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                A Note From The Founder
              </p>

              <blockquote
                id="waitlist-founder-note-heading"
                className="font-display text-xl font-bold leading-relaxed tracking-tight text-[#F5F7FA] sm:text-2xl sm:leading-relaxed"
              >
                &ldquo;Built by a solo founder with a vision for a safer, smarter, and
                more connected world. VOYEXA is the Operating System for Human Mobility.
                Join us and help shape the future of travel.&rdquo;
              </blockquote>

              <div className="flex flex-col justify-between gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-base font-extrabold text-white">
                    — T Kokulan, Founder of VOYEXA
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-300">
                    One World. One Platform. Endless Possibilities.
                  </p>
                </div>

                <a
                  href="#voyexa-waitlist-email"
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById('voyexa-waitlist-email');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el?.focus();
                  }}
                  className="voyexa-tap inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/15 px-5 py-2.5 text-xs font-bold text-[#00D4FF] transition hover:bg-[#00D4FF] hover:text-[#0B1F3B] active:scale-95"
                >
                  Join the Founding 100
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Return to App link */}
      <footer className="relative z-10 border-t border-white/10 bg-[#07152A]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <p className="font-display text-sm font-extrabold tracking-wider text-white">
              VOYEXA
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              One World. One Platform. Endless Possibilities. · Offline-First Founding 100 Preview
            </p>
          </div>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onReturnToApp();
            }}
            className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#00D4FF] transition hover:bg-white/8 hover:underline active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to App
          </a>
        </div>
      </footer>

      {/* Premium Success Modal */}
      {successModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="waitlist-success-title"
          className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#061224]/80 p-4 backdrop-blur-xl"
        >
          <div className="voyexa-modal-panel relative w-full max-w-md overflow-hidden rounded-3xl border border-[#00D4FF]/40 bg-[#0E2444]/95 p-7 text-center shadow-2xl backdrop-blur-xl sm:p-8">
            <button
              type="button"
              onClick={() => setSuccessModal(null)}
              aria-label="Close confirmation modal"
              className="voyexa-tap absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/15 text-[#00D4FF] shadow-[0_0_28px_rgba(0,212,255,0.3)]">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
              {successModal.alreadyRegistered
                ? 'Already Reserved · Founding 100'
                : 'Spot Reserved · Founding 100'}
            </p>

            <h2
              id="waitlist-success-title"
              className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white"
            >
              Welcome to the Founding 100! Keep an eye on your inbox.
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              We&apos;ve saved{' '}
              <span className="font-mono font-semibold text-[#00D4FF]">
                {successModal.entry.email}
              </span>{' '}
              locally to your Founding 100 waitlist record.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setSuccessModal(null)}
                className="voyexa-tap inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-white/20 bg-white/8 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 active:scale-95"
              >
                Stay on Page
              </button>
              <button
                type="button"
                onClick={() => {
                  setSuccessModal(null);
                  onReturnToApp();
                }}
                className="voyexa-tap inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-extrabold text-[#0B1F3B] shadow-md transition hover:bg-[#38E1FF] active:scale-95"
              >
                Explore Prototype
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
