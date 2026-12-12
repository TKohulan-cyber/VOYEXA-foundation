import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Crown,
  HeartPulse,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DEC_17_COMMERCIAL_DISCLAIMER,
  persistSimulatedProTier,
  PRO_SUBSCRIPTION_DISCLAIMER,
  readSimulatedProTier,
  VOYEXA_FREE_CORE_GUARANTEES,
  VOYEXA_PRO_FEATURES,
  VoyexaSubscriptionTier,
} from '../lib/commercialHub';

interface VoyexaProCardProps {
  onToast: (message: string) => void;
}

export const VoyexaProCard: React.FC<VoyexaProCardProps> = ({ onToast }) => {
  const [selectedTier, setSelectedTier] = useState<VoyexaSubscriptionTier>(() =>
    readSimulatedProTier()
  );
  const [activeSimulatedPlan, setActiveSimulatedPlan] = useState<VoyexaSubscriptionTier>(() =>
    readSimulatedProTier()
  );

  const handleSelectTier = (tier: VoyexaSubscriptionTier) => {
    setSelectedTier(tier);
  };

  const handleSimulateSubscribe = () => {
    persistSimulatedProTier('pro');
    setSelectedTier('pro');
    setActiveSimulatedPlan('pro');
    onToast(
      'VOYEXA Pro subscription simulated! $0.00 charged. Production billing requires DEC-17 approval.'
    );
  };

  const handleSwitchToFree = () => {
    persistSimulatedProTier('free');
    setSelectedTier('free');
    setActiveSimulatedPlan('free');
    onToast('Switched back to VOYEXA Free Tier ($0.00).');
  };

  const isViewingPro = selectedTier === 'pro';
  const isProSimulatedActive = activeSimulatedPlan === 'pro';

  return (
    <section
      aria-label="VOYEXA Pro Subscription"
      className="voyexa-royal-card voyexa-pro-glow group relative overflow-hidden rounded-2xl border border-[#00D4FF]/40 bg-white/90 p-6 shadow-lg shadow-[#0B1F3B]/10 backdrop-blur-md hover:border-[#00D4FF]/80 hover:shadow-xl hover:shadow-[#00D4FF]/15 dark:border-[#00D4FF]/35 dark:bg-[#112A4D]/90 dark:hover:border-[#00D4FF]/75"
    >
      {/* Subtle Top Cyan Highlight Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#00D4FF] to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Header + Segmented Free vs Pro Toggle */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-[#1E3A63] md:flex-row md:items-center">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
            VOYEXA Commercial Hub · Membership Preview
          </p>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] transition-transform duration-300 group-hover:translate-x-0.5 dark:text-[#F5F7FA]">
            <Crown className="h-5 w-5 text-[#0284C7] transition-transform duration-300 group-hover:scale-110 dark:text-[#00D4FF]" />
            VOYEXA Pro
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Optional power-traveller membership preview. Core healthcare, safety, and community
            services remain permanently $0.00 on every tier.
          </p>
        </div>

        {/* Interactive Segmented Tier Toggle */}
        <div
          role="tablist"
          aria-label="Compare VOYEXA subscription tiers"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200/90 bg-[#F5F7FA] p-1 dark:border-[#1E3A63] dark:bg-[#0B1F3B]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isViewingPro}
            onClick={() => handleSelectTier('free')}
            className={`voyexa-tap min-h-[44px] touch-manipulation rounded-lg px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
              !isViewingPro
                ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Free Tier
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isViewingPro}
            onClick={() => handleSelectTier('pro')}
            className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
              isViewingPro
                ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Pro Tier
          </button>
        </div>
      </div>

      {/* Tier Details Grid */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Selected Tier Feature Showcase */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                  {isViewingPro ? 'VOYEXA Pro Membership' : 'VOYEXA Core Access'}
                </p>
                <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {isViewingPro ? 'Pro Tier' : 'Free Tier'}
                </h3>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {isViewingPro ? '$9' : '$0'}
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    /month
                  </span>
                </p>
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {isProSimulatedActive && isViewingPro
                    ? 'Simulated Pro Active ($0.00 billed)'
                    : isViewingPro
                      ? 'Simulation preview only'
                      : 'Always free'}
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isViewingPro ? 'Pro Tier Features Included' : 'Core Free Features Included'}
              </p>
              <ul className="mt-3 space-y-2.5 text-sm text-[#0B1F3B] dark:text-[#F5F7FA]">
                {VOYEXA_PRO_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                        isViewingPro
                          ? 'bg-[#0B1F3B] text-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'bg-slate-200 text-slate-500 dark:bg-[#183864] dark:text-slate-400'
                      }`}
                    >
                      {isViewingPro ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                    </span>
                    <span className={isViewingPro ? 'font-medium' : 'text-slate-500 dark:text-slate-400'}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
            <button
              type="button"
              onClick={handleSimulateSubscribe}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Crown className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Subscribe for $9/month
            </button>

            {isProSimulatedActive && (
              <button
                type="button"
                onClick={handleSwitchToFree}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-200 dark:hover:bg-[#183864]"
              >
                Reset to Free Tier
              </button>
            )}
          </div>
        </div>

        {/* $0.00 Core Care Promise & Governance Disclaimers */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="rounded-2xl border border-[#00D4FF]/25 bg-[#0B1F3B] p-5 text-[#F5F7FA]">
            <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#00D4FF]">
              <HeartPulse className="h-4 w-4" />
              Permanent $0.00 Core Care Promise
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Upgrading to VOYEXA Pro never paywalls safety, healthcare, or social connection. These
              core pillars remain permanently free for every user:
            </p>
            <ul className="mt-3 space-y-2 text-xs text-slate-200">
              {VOYEXA_FREE_CORE_GUARANTEES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            role="note"
            className="space-y-1.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100"
          >
            <p className="flex items-start gap-2 font-bold">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>{PRO_SUBSCRIPTION_DISCLAIMER}</span>
            </p>
            <p className="pl-6 text-[11px] opacity-90">{DEC_17_COMMERCIAL_DISCLAIMER}</p>
          </div>
        </div>
      </div>
    </section>
  );
};
