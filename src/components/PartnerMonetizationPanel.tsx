import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  DollarSign,
  Download,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildSimulatedRevenueSeries,
  computePartnerMonetizationMetrics,
  DEC_17_COMMERCIAL_DISCLAIMER,
  downloadSimulatedCommissionsCsv,
  PARTNER_SAAS_PLANS,
  PartnerSaasPlanOption,
} from '../lib/commercialHub';
import { Place, SandboxReservation } from '../types/voyexa';

interface PartnerMonetizationPanelProps {
  customPlaces: Place[];
  sandboxReservations: SandboxReservation[];
  onToast: (message: string) => void;
}

export const PartnerMonetizationPanel: React.FC<PartnerMonetizationPanelProps> = ({
  customPlaces,
  sandboxReservations,
  onToast,
}) => {
  const [selectedPlanId, setSelectedPlanId] = useState<PartnerSaasPlanOption['id']>('starter');
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [inlineCheckoutOpen, setInlineCheckoutOpen] = useState(false);
  const [stripeModalOpen, setStripeModalOpen] = useState(false);
  const [mockCardholder, setMockCardholder] = useState('VOYEXA Partner Sandbox');

  const metrics = useMemo(
    () => computePartnerMonetizationMetrics(customPlaces, sandboxReservations, selectedPlanId),
    [customPlaces, sandboxReservations, selectedPlanId]
  );

  const revenueSeries = useMemo(() => buildSimulatedRevenueSeries(metrics), [metrics]);

  const activePlan =
    PARTNER_SAAS_PLANS.find((p) => p.id === selectedPlanId) ?? PARTNER_SAAS_PLANS[0];

  useEffect(() => {
    if (!stripeModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStripeModalOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [stripeModalOpen]);

  const handleConfirmMockPlanUpgrade = (plan: PartnerSaasPlanOption) => {
    setSelectedPlanId(plan.id);
    setStripeModalOpen(false);
    onToast(
      `Partner plan preview switched to ${plan.name} ($${plan.monthlyFeeUsd}/mo simulated). $0.00 charged — DEC-17 approval required.`
    );
  };

  const handleExportCsv = () => {
    downloadSimulatedCommissionsCsv(revenueSeries, metrics);
    onToast(
      'Exported simulated revenue & affiliate commissions CSV ($0.00 real billing — DEC-17 sandbox).'
    );
  };

  return (
    <div className="space-y-5" aria-label="Partner Monetization Dashboard">
      {/* Strict DEC-17 Commercial Simulation Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <div>
          <p className="font-bold">{DEC_17_COMMERCIAL_DISCLAIMER}</p>
          <p className="mt-0.5 opacity-90">
            All SaaS fees, booking request totals, and estimated earnings shown below are 100%
            offline simulation data. Healthcare listings and verification can never be monetized or
            influenced by partner plans.
          </p>
        </div>
      </div>

      {/* 4 Core Monetization Scorecard Metrics */}
      <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/90 p-5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              VOYEXA Commercial Hub · B2B Revenue Simulation
            </p>
            <h3 className="mt-0.5 flex items-center gap-2 font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <TrendingUp className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Partner Revenue Overview
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-300">
            {metrics.activePlanName} · $0.00 Live Charge
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Building2 className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Active Listings: {metrics.listingsCount}
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {metrics.listingsCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Commercial partner storefront slots
            </p>
          </div>

          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <CreditCard className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Monthly SaaS Fee: ${metrics.monthlySaasFeeUsd} (Simulated)
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              ${metrics.monthlySaasFeeUsd}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Simulated monthly partner plan
            </p>
          </div>

          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Booking Requests: {metrics.bookingRequestsCount}
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {metrics.bookingRequestsCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Simulated traveller inquiries
            </p>
          </div>

          <div className="border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <DollarSign className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Estimated Earnings: ${metrics.estimatedEarningsUsd} (Simulated)
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
              ${metrics.estimatedEarningsUsd}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Illustrative sandbox projection
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
          <p className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Active billing status: <strong className="font-mono">$0.00 (Locked until DEC-17)</strong>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF] hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]"
            >
              <Download className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Export CSV
            </button>

            <button
              type="button"
              aria-expanded={inlineCheckoutOpen}
              onClick={() => setInlineCheckoutOpen((prev) => !prev)}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-[#00D4FF]/45 bg-[#00D4FF]/10 px-4 py-2 text-xs font-bold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/20 active:scale-95 dark:text-[#00D4FF]"
            >
              {inlineCheckoutOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              Inline Checkout Preview
            </button>

            <button
              type="button"
              onClick={() => setStripeModalOpen(true)}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <ArrowUpRight className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
              Upgrade Plan
            </button>
          </div>
        </div>
      </div>

      {/* Stage 6C: Recharts Revenue Breakdown Chart (Monthly SaaS Fees vs Estimated Affiliate Commissions) */}
      <section
        aria-label="Revenue Breakdown Chart"
        className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/90"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
              Simulated 6-Month Projection · Recharts Analytics
            </p>
            <h4 className="mt-0.5 flex items-center gap-2 font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
              <BarChart3 className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              Revenue Breakdown: Monthly SaaS Fees vs. Estimated Affiliate Commissions
            </h4>
          </div>

          {/* Interactive Area / Bar Chart Switcher */}
          <div
            role="group"
            aria-label="Select chart visualization type"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1F3B]"
          >
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={`min-h-[44px] touch-manipulation rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                chartType === 'area'
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Area Chart
            </button>
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`min-h-[44px] touch-manipulation rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                chartType === 'bar'
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Bar Chart
            </button>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart data={revenueSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="voyexaSaasFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B1F3B" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#0B1F3B" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="voyexaAffiliateFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#00D4FF" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" opacity={0.35} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  formatter={(value) => [
                    `$${Array.isArray(value) ? value[0] : (value ?? 0)} (Simulated)`,
                    '',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0B1F3B',
                    borderColor: 'rgba(0, 212, 255, 0.35)',
                    borderRadius: '12px',
                    color: '#F5F7FA',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="monthlySaasFeesUsd"
                  name="Monthly SaaS Fees"
                  stroke="#0B1F3B"
                  strokeWidth={2.5}
                  fill="url(#voyexaSaasFill)"
                />
                <Area
                  type="monotone"
                  dataKey="estimatedAffiliateCommissionsUsd"
                  name="Estimated Affiliate Commissions"
                  stroke="#00D4FF"
                  strokeWidth={2.5}
                  fill="url(#voyexaAffiliateFill)"
                />
              </AreaChart>
            ) : (
              <BarChart data={revenueSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" opacity={0.35} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  formatter={(value) => [
                    `$${Array.isArray(value) ? value[0] : (value ?? 0)} (Simulated)`,
                    '',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0B1F3B',
                    borderColor: 'rgba(0, 212, 255, 0.35)',
                    borderRadius: '12px',
                    color: '#F5F7FA',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="monthlySaasFeesUsd"
                  name="Monthly SaaS Fees"
                  fill="#0B1F3B"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="estimatedAffiliateCommissionsUsd"
                  name="Estimated Affiliate Commissions"
                  fill="#00D4FF"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Stage 6C Option 4: Inline Expandable Checkout Preview */}
      {inlineCheckoutOpen && (
        <section
          aria-label="Inline Expandable Checkout Preview"
          className="space-y-4 rounded-2xl border border-[#00D4FF]/35 bg-white/95 p-5 shadow-md backdrop-blur-md dark:border-[#00D4FF]/30 dark:bg-[#0E2444]/95"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-[#1E3A63]">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                Inline Checkout Preview · DEC-17 Sandbox
              </p>
              <h4 className="font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Quick Plan &amp; Billing Preview (No Page Exit)
              </h4>
            </div>
            <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
              Due Today: $0.00
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {PARTNER_SAAS_PLANS.map((plan) => {
              const selected = plan.id === selectedPlanId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`voyexa-tap min-h-[44px] touch-manipulation rounded-xl border p-3.5 text-left transition-all active:scale-95 ${
                    selected
                      ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#112A4D]'
                      : 'border-slate-200 bg-[#F5F7FA] text-[#0B1F3B] hover:border-[#00D4FF]/60 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]'
                  }`}
                >
                  <p className="text-xs font-bold">{plan.name}</p>
                  <p className="mt-1 font-mono text-lg font-extrabold tabular-nums">
                    ${plan.monthlyFeeUsd}
                    <span className="text-xs font-normal opacity-75">/mo</span>
                  </p>
                  <p className="mt-0.5 text-[11px] opacity-80">{plan.includedListings}</p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B] sm:flex-row sm:items-center">
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Selected Preview: {activePlan.name} (${activePlan.monthlyFeeUsd}/month simulated)
              </p>
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Sandbox Card: 4242 •••• •••• 4242 · Real Charge: $0.00 · DEC-17 Locked
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleConfirmMockPlanUpgrade(activePlan)}
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
              >
                <CreditCard className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Pay $0.00 (Simulated)
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Dedicated Glassmorphic Mock Stripe Checkout Modal (Option 2) */}
      {stripeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mock Stripe Checkout"
          onClick={() => setStripeModalOpen(false)}
          className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/30 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                    Mock Stripe Checkout · Offline Placeholder
                  </p>
                  <h4 className="truncate font-display text-lg font-extrabold text-white">
                    Upgrade Partner SaaS Plan
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStripeModalOpen(false)}
                aria-label="Close Mock Stripe Checkout"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              {/* Strict DEC-17 Warning */}
              <div
                role="note"
                className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
              >
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <div>
                  <p className="font-bold">{DEC_17_COMMERCIAL_DISCLAIMER}</p>
                  <p className="mt-0.5 opacity-90">
                    Mock Stripe Checkout preview with fake sandbox card fields only. Zero Stripe
                    SDK, zero API keys, and zero live card collection are active.
                  </p>
                </div>
              </div>

              {/* Plan Comparison Cards */}
              <div className="grid gap-4 md:grid-cols-3">
                {PARTNER_SAAS_PLANS.map((plan) => {
                  const isSelected = plan.id === selectedPlanId;
                  return (
                    <div
                      key={plan.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                        isSelected
                          ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#112A4D]'
                          : 'border-slate-200/80 bg-[#F5F7FA] text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#F5F7FA]'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            isSelected ? 'text-[#00D4FF]' : 'text-[#0284C7] dark:text-[#00D4FF]'
                          }`}
                        >
                          {plan.includedListings}
                        </p>
                        <h5 className="mt-1 font-display text-sm font-extrabold">{plan.name}</h5>
                        <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums">
                          ${plan.monthlyFeeUsd}
                          <span
                            className={`text-xs font-normal ${
                              isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            /month
                          </span>
                        </p>
                        <ul
                          className={`mt-3 space-y-1.5 text-xs ${
                            isSelected ? 'text-slate-200' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {plan.highlights.map((h) => (
                            <li key={h} className="flex items-start gap-1.5">
                              <Check
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                  isSelected
                                    ? 'text-[#00D4FF]'
                                    : 'text-[#0284C7] dark:text-[#00D4FF]'
                                }`}
                              />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`voyexa-tap mt-4 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                          isSelected
                            ? 'bg-[#00D4FF] text-[#0B1F3B] hover:bg-[#38E1FF]'
                            : 'bg-[#0B1F3B] text-white hover:bg-[#143058] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        }`}
                      >
                        {isSelected ? 'Selected Plan' : 'Select Preview Plan'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Fake Sandbox Credit Card Form */}
              <fieldset className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/75">
                <legend className="px-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
                  Fake Sandbox Credit Card Form (Do Not Enter Real Details)
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="partner-mock-card-name"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Cardholder (Sandbox)
                    </label>
                    <input
                      id="partner-mock-card-name"
                      type="text"
                      autoComplete="off"
                      value={mockCardholder}
                      onChange={(e) => setMockCardholder(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="partner-mock-card-num"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Test Card Number
                    </label>
                    <input
                      id="partner-mock-card-num"
                      type="text"
                      readOnly
                      value="4242 •••• •••• 4242"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#00D4FF]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="partner-mock-card-exp"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Expiry (Test)
                    </label>
                    <input
                      id="partner-mock-card-exp"
                      type="text"
                      readOnly
                      value="12 / 29"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="partner-mock-card-cvc"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      CVC (Test)
                    </label>
                    <input
                      id="partner-mock-card-cvc"
                      type="text"
                      readOnly
                      value="424"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                    />
                  </div>
                </div>
              </fieldset>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-5 py-4 dark:border-[#1E3A63] sm:px-6">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
                <ShieldCheck className="h-4 w-4" />
                Zero Real Billing · {activePlan.name}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStripeModalOpen(false)}
                  className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-200 dark:hover:bg-[#112A4D]"
                >
                  Close Preview
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmMockPlanUpgrade(activePlan)}
                  className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                >
                  <CreditCard className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                  Pay $0.00 (Simulated)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
