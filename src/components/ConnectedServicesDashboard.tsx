import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Lock,
  PlugZap,
  Server,
  ShieldCheck,
} from 'lucide-react';
import {
  ACTIVE_BOOKING_PROVIDER,
  ACTIVE_PAYMENT_PROVIDER,
  CONNECTED_SERVICES_DISCLAIMER,
  CONNECTED_SERVICES_REGISTRY,
  ConnectedServiceEntry,
  ConnectedServiceStatusCategory,
  getPartnerBookingService,
  PartnerSearchResult,
} from '../lib/partnerAPIs';

interface ConnectedServicesDashboardProps {
  canModerate: boolean;
  onToast?: (message: string) => void;
}

type ServiceFilter = 'all' | 'live' | 'dec17';

const STATUS_DOT_STYLE: Record<ConnectedServiceStatusCategory, string> = {
  live_free: 'bg-emerald-500 voyexa-pulse-live',
  live_paid: 'bg-emerald-500 voyexa-pulse-live',
  sandbox_dec17: 'bg-amber-500 voyexa-pulse-sandbox',
  not_connected_dec17: 'bg-amber-500 voyexa-pulse-sandbox',
};

const STATUS_TEXT_STYLE: Record<ConnectedServiceStatusCategory, string> = {
  live_free: 'text-emerald-700 dark:text-emerald-300',
  live_paid: 'text-[#0284C7] dark:text-[#00D4FF]',
  sandbox_dec17: 'text-amber-800 dark:text-amber-300',
  not_connected_dec17: 'text-rose-700 dark:text-rose-300',
};

const SIMULATED_PING_BASELINES_MS: Record<string, number> = {
  'weather-open-meteo': 42,
  'fx-frankfurter': 36,
  'maps-carto-nominatim-osrm': 49,
};

const DEC_17_TOOLTIP_COPY =
  'DEC-17 Governance Gate: External commercial booking and payment APIs stay disconnected in Sandbox until explicit Owner approval of commission schedules, fees, and server-side credentials.';

/**
 * Custom smooth SVG spinner (respects prefers-reduced-motion via .voyexa-ping-spinner).
 */
const PingSpinnerIcon: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    className="voyexa-ping-spinner h-3.5 w-3.5 shrink-0"
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path
      d="M21 12a9 9 0 0 0-9-9"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const ConnectedServicesDashboard: React.FC<ConnectedServicesDashboardProps> = ({
  canModerate,
  onToast,
}) => {
  const [filter, setFilter] = useState<ServiceFilter>('all');
  const [probeResults, setProbeResults] = useState<PartnerSearchResult[] | null>(null);
  const [probeRunning, setProbeRunning] = useState(false);
  const [openTooltipId, setOpenTooltipId] = useState<string | null>(null);
  const [pingingMap, setPingingMap] = useState<Record<string, boolean>>({});
  const [latencyMap, setLatencyMap] = useState<Record<string, number>>({});
  const [lastPingBanner, setLastPingBanner] = useState<string | null>(null);

  const visibleServices = useMemo(() => {
    if (filter === 'all') return CONNECTED_SERVICES_REGISTRY;
    if (filter === 'live') {
      return CONNECTED_SERVICES_REGISTRY.filter(
        (svc) => svc.statusCategory === 'live_free' || svc.statusCategory === 'live_paid'
      );
    }
    return CONNECTED_SERVICES_REGISTRY.filter(
      (svc) =>
        svc.statusCategory === 'sandbox_dec17' || svc.statusCategory === 'not_connected_dec17'
    );
  }, [filter]);

  const liveCount = CONNECTED_SERVICES_REGISTRY.filter(
    (s) => s.statusCategory === 'live_free' || s.statusCategory === 'live_paid'
  ).length;
  const lockedCount = CONNECTED_SERVICES_REGISTRY.length - liveCount;

  const handleRunSandboxProbe = async () => {
    setProbeRunning(true);
    try {
      const adapter = getPartnerBookingService(ACTIVE_BOOKING_PROVIDER);
      const sample = await adapter.search({ maxResults: 3 });
      setProbeResults(sample);
    } finally {
      setProbeRunning(false);
    }
  };

  /**
   * Stage 6C: 100% Client-Side Live Latency Ping Simulator (no real external fetch).
   */
  const handleTestConnection = (service: ConnectedServiceEntry) => {
    if (pingingMap[service.id]) return;
    setPingingMap((prev) => ({ ...prev, [service.id]: true }));

    const base = SIMULATED_PING_BASELINES_MS[service.id] ?? 42;
    const jitter = Math.floor((Date.now() % 11) - 4);
    const simulatedMs = Math.max(18, base + jitter);

    window.setTimeout(() => {
      setPingingMap((prev) => ({ ...prev, [service.id]: false }));
      setLatencyMap((prev) => ({ ...prev, [service.id]: simulatedMs }));
      const message = `Success: ${service.label} connection check passed in ${simulatedMs}ms (simulated ping).`;
      setLastPingBanner(message);
      onToast?.(message);
    }, 360);
  };

  if (!canModerate) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white/90 p-6 backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/90">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0B1F3B] dark:text-[#00D4FF]" />
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Connected Services (Admin Only)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              API connection telemetry and DEC-17 commercial adapter controls are restricted to
              verified VOYEXA administrators.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Connected Services"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/95"
    >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <PlugZap className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Connected Services
          </h3>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Admin-only API integration inventory and plug-and-play partner adapter readiness.{' '}
            <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
              {liveCount} Live
            </span>{' '}
            ·{' '}
            <span className="font-mono font-semibold tabular-nums text-amber-800 dark:text-amber-300">
              {lockedCount} DEC-17 Locked
            </span>
          </p>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div
          role="group"
          aria-label="Filter connected services"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1F3B]"
        >
          {(
            [
              { id: 'all', label: `All (${CONNECTED_SERVICES_REGISTRY.length})` },
              { id: 'live', label: `Live (${liveCount})` },
              { id: 'dec17', label: `DEC-17 Locked (${lockedCount})` },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              className={`min-h-[44px] touch-manipulation rounded-lg px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${
                filter === option.id
                  ? 'bg-[#0B1F3B] text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mandatory Governance Transparency Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/10 p-3.5 text-xs leading-relaxed text-[#0B1F3B] dark:border-[#00D4FF]/30 dark:bg-[#0B1F3B]/80 dark:text-[#F5F7FA]"
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
        <p className="font-medium">{CONNECTED_SERVICES_DISCLAIMER}</p>
      </div>

      {lastPingBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-emerald-300/80 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
          <span>{lastPingBanner}</span>
        </div>
      )}

      {/* Connected Services Matrix (Clean Unboxed Typographic Statuses + Pulsing Indicators + DEC-17 Tooltips + Ping Simulator) */}
      <div className="divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/90 bg-[#F5F7FA] dark:divide-[#1E3A63] dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
        {visibleServices.map((service) => {
          const isDec17Locked =
            service.statusCategory === 'sandbox_dec17' ||
            service.statusCategory === 'not_connected_dec17';
          const isLivePingable = service.statusCategory === 'live_free';
          const isPinging = Boolean(pingingMap[service.id]);
          const lastLatency = latencyMap[service.id];
          const tooltipOpen = openTooltipId === service.id;

          return (
            <div
              key={service.id}
              className="flex flex-col justify-between gap-3 px-4 py-3.5 lg:flex-row lg:items-center"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT_STYLE[service.statusCategory]}`}
                  />
                  <p className="text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {service.label}
                  </p>
                  {typeof lastLatency === 'number' && (
                    <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                      · {lastLatency}ms
                    </span>
                  )}
                </div>
                <p className="pl-5 text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-300">
                    {service.endpointOrAdapter}
                  </span>{' '}
                  · {service.notes}
                </p>

                {/* Expandable Accessible DEC-17 Tooltip Explanation */}
                {isDec17Locked && tooltipOpen && (
                  <div
                    role="tooltip"
                    id={`dec17-tooltip-${service.id}`}
                    className="mt-2 ml-5 max-w-xl rounded-lg border border-amber-300/80 bg-amber-50/95 px-3 py-2 text-[11px] leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-100"
                  >
                    {DEC_17_TOOLTIP_COPY}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pl-5 lg:shrink-0 lg:justify-end lg:pl-0">
                <span
                  className={`font-mono text-xs font-bold tracking-tight ${STATUS_TEXT_STYLE[service.statusCategory]}`}
                >
                  {service.statusLabel}
                </span>

                {isDec17Locked && (
                  <button
                    type="button"
                    aria-label={`Explain DEC-17 status for ${service.label}`}
                    aria-expanded={tooltipOpen}
                    aria-describedby={tooltipOpen ? `dec17-tooltip-${service.id}` : undefined}
                    title={DEC_17_TOOLTIP_COPY}
                    onClick={() =>
                      setOpenTooltipId((prev) => (prev === service.id ? null : service.id))
                    }
                    className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-amber-300/70 bg-white text-amber-800 transition-all hover:bg-amber-50 active:scale-95 dark:border-amber-500/40 dark:bg-[#112A4D] dark:text-amber-300 dark:hover:bg-amber-950/40"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                )}

                {isLivePingable && (
                  <button
                    type="button"
                    disabled={isPinging}
                    onClick={() => handleTestConnection(service)}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:border-[#00D4FF] hover:bg-slate-50 active:scale-95 disabled:opacity-60 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]"
                  >
                    {isPinging ? (
                      <>
                        <PingSpinnerIcon />
                        Pinging…
                      </>
                    ) : (
                      <>
                        <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-[#00D4FF]" />
                        Test Connection
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Plug-and-Play PartnerAPI Adapter Readiness Footer */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-[#1E3A63] dark:bg-[#0E2444] sm:flex-row sm:items-center">
        <div className="space-y-0.5 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <Server className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            Plug-and-Play PartnerAPI Adapter Status
          </p>
          <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
            Booking Adapter: <strong className="text-[#0B1F3B] dark:text-[#00D4FF]">{ACTIVE_BOOKING_PROVIDER}</strong> ·
            Payment Adapter: <strong className="text-[#0B1F3B] dark:text-[#00D4FF]">{ACTIVE_PAYMENT_PROVIDER}</strong> ·
            Real Charges: <strong className="text-emerald-700 dark:text-emerald-300">$0.00</strong>
          </p>
        </div>

        <button
          type="button"
          disabled={probeRunning}
          onClick={() => {
            void handleRunSandboxProbe();
          }}
          className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl border border-[#0B1F3B]/15 bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-50 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
        >
          <FlaskConical className="h-4 w-4" />
          {probeRunning ? 'Testing Adapter…' : 'Verify Sandbox Adapter'}
        </button>
      </div>

      {probeResults && (
        <div className="rounded-xl border border-emerald-300/70 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-100">
          <p className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
            Sandbox PartnerAPI adapter verified offline ({probeResults.length} non-healthcare offers returned, $0.00 live network spend):
          </p>
          <ul className="mt-1.5 space-y-1 pl-5 text-[11px]">
            {probeResults.map((item) => (
              <li key={item.id} className="list-disc">
                <span className="font-semibold">{item.name}</span> ({item.category}) ·{' '}
                {item.poweredByLabel} ·{' '}
                <span className="font-mono tabular-nums">${item.simulatedPriceUsd} simulated</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
