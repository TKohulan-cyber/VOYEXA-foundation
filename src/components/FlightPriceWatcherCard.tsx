import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  Download,
  GitCompareArrows,
  Minus,
  Plane,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateFlightSavingsSummary,
  createDefaultFlightWatchesForTrip,
  createFlightPriceWatch,
  downloadFlightPriceHistoryCsv,
  ensureThirtyDayHistory,
  evaluateFlightPriceAlerts,
  FLIGHT_PRICE_WATCHER_DISCLAIMER,
  FlightPriceWatch,
  getAlternateAirlineComparison,
  getThirtyDayTrendMetrics,
  getWatchSavingsMetrics,
  HISTORICAL_TREND_DAYS,
  simulateMarketPriceRefresh,
} from '../lib/flightPriceWatcher';
import { convertCurrencyAmount } from '../lib/fx';
import { FxRatesSnapshot, Trip } from '../types/voyexa';

interface FlightPriceWatcherCardProps {
  trip: Trip;
  watches: FlightPriceWatch[];
  fxRates: FxRatesSnapshot;
  displayCurrency: string;
  onUpdateWatches: (nextWatches: FlightPriceWatch[]) => void;
  onBookWatchedFlight?: (watch: FlightPriceWatch) => void;
  onToast?: (message: string) => void;
}

interface TooltipPayloadItem {
  dataKey?: string;
  value?: number;
  payload?: {
    label?: string;
    price?: number;
    alternatePrice?: number;
  };
}

interface CustomTrendTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  currency: string;
  thresholdValue: number;
  averageValue?: number;
  primaryLabel?: string;
  alternateLabel?: string;
  compact?: boolean;
}

const FlightTrendTooltip: React.FC<CustomTrendTooltipProps> = ({
  active,
  payload,
  label,
  currency,
  thresholdValue,
  averageValue,
  primaryLabel,
  alternateLabel,
  compact = false,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const primaryPoint = payload.find((item) => item.dataKey === 'price') ?? payload[0];
  const alternatePoint = payload.find((item) => item.dataKey === 'alternatePrice');
  const priceValue = Number(primaryPoint?.value ?? primaryPoint?.payload?.price ?? 0);
  const alternatePriceValue =
    alternatePoint !== undefined
      ? Number(alternatePoint.value)
      : typeof primaryPoint?.payload?.alternatePrice === 'number'
        ? primaryPoint.payload.alternatePrice
        : null;
  const dayLabel = primaryPoint?.payload?.label ?? label ?? 'Day';
  const deltaToTarget = Math.round(priceValue - thresholdValue);
  const isAtOrBelowTarget = deltaToTarget <= 0;

  if (compact) {
    return (
      <div
        data-testid="sparkline-hover-tooltip"
        className="voyexa-chart-tooltip pointer-events-none min-w-[152px] rounded-xl border border-[#00D4FF]/40 bg-[#0B1F3B]/95 px-2.5 py-2 text-left text-[#F5F7FA] shadow-[0_12px_28px_-8px_rgba(2,8,23,0.75)] backdrop-blur-md"
      >
        <p className="font-mono text-[10px] font-medium text-slate-300">{dayLabel}</p>
        <p className="mt-0.5 font-mono text-xs font-extrabold tabular-nums text-white">
          {primaryLabel ? `${primaryLabel}: ` : ''}
          {currency} {Math.round(priceValue).toLocaleString()}
        </p>
        {alternatePriceValue !== null && alternateLabel && (
          <p className="mt-0.5 font-mono text-[10px] font-semibold tabular-nums text-amber-300">
            {alternateLabel}: {currency} {Math.round(alternatePriceValue).toLocaleString()}
          </p>
        )}
        <p
          className={`mt-0.5 font-mono text-[10px] font-semibold tabular-nums ${
            isAtOrBelowTarget ? 'text-emerald-300' : 'text-[#00D4FF]'
          }`}
        >
          {isAtOrBelowTarget
            ? deltaToTarget === 0
              ? 'At target fare'
              : `${currency} ${Math.abs(deltaToTarget).toLocaleString()} below target`
            : `+${currency} ${deltaToTarget.toLocaleString()} above target`}
        </p>
      </div>
    );
  }

  const deltaToAverage =
    typeof averageValue === 'number' && averageValue > 0
      ? Math.round(priceValue - averageValue)
      : null;
  const spreadVsAlternate =
    alternatePriceValue !== null ? Math.round(priceValue - alternatePriceValue) : null;

  return (
    <div
      data-testid="trend-hover-tooltip"
      className="voyexa-chart-tooltip pointer-events-none min-w-[192px] rounded-xl border border-[#00D4FF]/40 bg-[#0B1F3B]/95 px-3 py-2.5 text-left text-[#F5F7FA] shadow-[0_14px_32px_-8px_rgba(2,8,23,0.78)] backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-1.5">
        <span className="font-mono text-[11px] font-semibold text-slate-300">{dayLabel}</span>
        <span className="font-mono text-[10px] text-[#00D4FF]">Simulated</span>
      </div>
      <p className="mt-1.5 font-mono text-sm font-extrabold tabular-nums text-white">
        {primaryLabel ? `${primaryLabel}: ` : ''}
        {currency} {Math.round(priceValue).toLocaleString()}
      </p>
      {alternatePriceValue !== null && alternateLabel && (
        <div className="mt-1 border-t border-white/10 pt-1">
          <p className="font-mono text-[11px] font-semibold tabular-nums text-amber-300">
            {alternateLabel}: {currency} {Math.round(alternatePriceValue).toLocaleString()}
          </p>
          {spreadVsAlternate !== null && (
            <p className="font-mono text-[10px] tabular-nums text-slate-300">
              {spreadVsAlternate < 0
                ? `Primary saves ${currency} ${Math.abs(spreadVsAlternate).toLocaleString()}`
                : spreadVsAlternate > 0
                  ? `Alternate ${currency} ${spreadVsAlternate.toLocaleString()} lower`
                  : 'Same fare on both carriers'}
            </p>
          )}
        </div>
      )}
      <p
        className={`mt-1 font-mono text-[11px] font-semibold tabular-nums ${
          isAtOrBelowTarget ? 'text-emerald-300' : 'text-slate-300'
        }`}
      >
        {isAtOrBelowTarget
          ? deltaToTarget === 0
            ? 'Matches target threshold'
            : `${currency} ${Math.abs(deltaToTarget).toLocaleString()} below target`
          : `${currency} ${deltaToTarget.toLocaleString()} above target`}
      </p>
      {deltaToAverage !== null && (
        <p className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-400">
          {deltaToAverage <= 0
            ? `${currency} ${Math.abs(deltaToAverage).toLocaleString()} under 30d avg`
            : `+${currency} ${deltaToAverage.toLocaleString()} over 30d avg`}
        </p>
      )}
    </div>
  );
};

export const FlightPriceWatcherCard: React.FC<FlightPriceWatcherCardProps> = ({
  trip,
  watches,
  fxRates,
  displayCurrency,
  onUpdateWatches,
  onBookWatchedFlight,
  onToast,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    setPrefersReducedMotion(media.matches);
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }
    return undefined;
  }, []);
  const [selectedWatchId, setSelectedWatchId] = useState<string | null>(null);
  const [compareAlternates, setCompareAlternates] = useState<boolean>(false);
  const [refreshStep, setRefreshStep] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add route form state
  const [originInput, setOriginInput] = useState(watches[0]?.originCode ?? 'LHR');
  const [destinationInput, setDestinationInput] = useState(
    watches[0]?.destinationCode ?? (trip.destinationId.slice(0, 3).toUpperCase() || 'KIX')
  );
  const [airlineInput, setAirlineInput] = useState('');
  const [flightNumberInput, setFlightNumberInput] = useState('');
  const [baselineInput, setBaselineInput] = useState('480');
  const [thresholdInput, setThresholdInput] = useState('410');
  const [formError, setFormError] = useState<string | null>(null);

  const safeCurrency =
    displayCurrency && typeof fxRates.rates[displayCurrency] === 'number'
      ? displayCurrency
      : 'USD';

  const formatMoney = (usdAmount: number): string => {
    const converted =
      safeCurrency === 'USD'
        ? usdAmount
        : convertCurrencyAmount(usdAmount, 'USD', safeCurrency, fxRates).converted;
    const rounded = Math.round(converted);
    return `${safeCurrency} ${rounded.toLocaleString()}`;
  };

  const summary = useMemo(() => calculateFlightSavingsSummary(watches), [watches]);
  const triggeredAlerts = useMemo(() => evaluateFlightPriceAlerts(watches), [watches]);
  const visibleAlerts = useMemo(
    () => triggeredAlerts.filter((item) => !item.watch.alertDismissed),
    [triggeredAlerts]
  );

  const selectedWatch = useMemo(() => {
    if (watches.length === 0) return null;
    return watches.find((w) => w.id === selectedWatchId) ?? watches[0];
  }, [watches, selectedWatchId]);

  const selectedWatchHistory = useMemo(() => {
    if (!selectedWatch) return [];
    return ensureThirtyDayHistory(selectedWatch);
  }, [selectedWatch]);

  const selectedWatchTrend = useMemo(
    () => getThirtyDayTrendMetrics(selectedWatchHistory),
    [selectedWatchHistory]
  );

  const selectedWatchAlternate = useMemo(() => {
    if (!selectedWatch) return null;
    return getAlternateAirlineComparison(selectedWatch, watches);
  }, [selectedWatch, watches]);

  const chartData = useMemo(() => {
    return selectedWatchHistory.map((pt, idx) => {
      const converted =
        safeCurrency === 'USD'
          ? pt.priceUsd
          : Math.round(convertCurrencyAmount(pt.priceUsd, 'USD', safeCurrency, fxRates).converted);
      const altUsd = selectedWatchAlternate?.priceHistory[idx]?.priceUsd;
      const convertedAlt =
        typeof altUsd === 'number'
          ? safeCurrency === 'USD'
            ? altUsd
            : Math.round(convertCurrencyAmount(altUsd, 'USD', safeCurrency, fxRates).converted)
          : undefined;

      return {
        label: pt.label,
        price: converted,
        ...(compareAlternates && convertedAlt !== undefined
          ? { alternatePrice: convertedAlt }
          : {}),
      };
    });
  }, [selectedWatchHistory, selectedWatchAlternate, compareAlternates, safeCurrency, fxRates]);

  const convertedSelectedThreshold = useMemo(() => {
    if (!selectedWatch) return 0;
    return safeCurrency === 'USD'
      ? selectedWatch.thresholdPriceUsd
      : Math.round(
          convertCurrencyAmount(
            selectedWatch.thresholdPriceUsd,
            'USD',
            safeCurrency,
            fxRates
          ).converted
        );
  }, [selectedWatch, safeCurrency, fxRates]);

  const convertedSelectedAverage = useMemo(() => {
    if (!selectedWatch || selectedWatchTrend.average30dUsd <= 0) return 0;
    return safeCurrency === 'USD'
      ? selectedWatchTrend.average30dUsd
      : Math.round(
          convertCurrencyAmount(
            selectedWatchTrend.average30dUsd,
            'USD',
            safeCurrency,
            fxRates
          ).converted
        );
  }, [selectedWatch, selectedWatchTrend.average30dUsd, safeCurrency, fxRates]);

  const handleRefreshPrices = (mode: 'auto' | 'drop') => {
    const nextStep = refreshStep + 1;
    setRefreshStep(nextStep);
    const { updatedWatches, newlyTriggered } = simulateMarketPriceRefresh(
      watches,
      mode,
      new Date().toISOString(),
      nextStep
    );
    onUpdateWatches(updatedWatches);

    if (newlyTriggered.length > 0) {
      const lead = newlyTriggered[0];
      onToast?.(
        newlyTriggered.length === 1
          ? lead.headline
          : `${newlyTriggered.length} watched flights dropped below your target threshold (best: ${lead.watch.flightNumber} at ${formatMoney(lead.watch.currentPriceUsd)}).`
      );
    } else if (mode === 'auto') {
      onToast?.('Simulated sandbox fares refreshed — no new routes crossed below target yet.');
    }
  };

  const handleAdjustThreshold = (watchId: string, nextThresholdUsd: number) => {
    const clamped = Math.max(45, Math.min(50000, Math.round(nextThresholdUsd)));
    let crossedAlertWatch: FlightPriceWatch | null = null;

    const updated = watches.map((w) => {
      if (w.id !== watchId) return w;
      const wasBelow = w.currentPriceUsd <= w.thresholdPriceUsd;
      const isNowBelow = w.currentPriceUsd <= clamped;
      const nextWatch: FlightPriceWatch = {
        ...w,
        thresholdPriceUsd: clamped,
        alertDismissed: isNowBelow && !wasBelow ? false : w.alertDismissed,
      };
      if (w.active && isNowBelow && !wasBelow) {
        crossedAlertWatch = nextWatch;
      }
      return nextWatch;
    });

    onUpdateWatches(updated);

    if (crossedAlertWatch) {
      const triggered = crossedAlertWatch as FlightPriceWatch;
      onToast?.(
        `Threshold Alert: ${triggered.flightNumber} (${triggered.originCode} → ${triggered.destinationCode}) is now at or below your ${formatMoney(triggered.thresholdPriceUsd)} target.`
      );
    }
  };

  const handleToggleActive = (watchId: string) => {
    onUpdateWatches(
      watches.map((w) => (w.id === watchId ? { ...w, active: !w.active } : w))
    );
  };

  const handleDismissAlert = (watchId: string) => {
    onUpdateWatches(
      watches.map((w) => (w.id === watchId ? { ...w, alertDismissed: true } : w))
    );
  };

  const handleRemoveWatch = (watchId: string) => {
    const next = watches.filter((w) => w.id !== watchId);
    onUpdateWatches(next);
    if (selectedWatchId === watchId) {
      setSelectedWatchId(next[0]?.id ?? null);
    }
  };

  const handleRestoreDefaults = () => {
    const seeded = createDefaultFlightWatchesForTrip(trip);
    onUpdateWatches(seeded);
    setSelectedWatchId(seeded[0]?.id ?? null);
    onToast?.(`Restored ${seeded.length} sandbox flight price watches for ${trip.name}.`);
  };

  const handleExportCsv = () => {
    if (!selectedWatch) return;
    const exported = downloadFlightPriceHistoryCsv({
      tripName: trip.name,
      watch: selectedWatch,
      allWatches: watches,
      includeAlternate: compareAlternates,
      currency: safeCurrency,
      convertUsd: (usd) =>
        safeCurrency === 'USD'
          ? Math.round(usd)
          : Math.round(convertCurrencyAmount(usd, 'USD', safeCurrency, fxRates).converted),
    });
    onToast?.(
      `Exported ${exported.rowCount}-day price trend for ${selectedWatch.flightNumber} (${selectedWatch.originCode} → ${selectedWatch.destinationCode}) to ${exported.filename}.`
    );
  };

  const handleAddWatchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const baselineNum = Number(baselineInput);
    const thresholdNum = Number(thresholdInput);

    const result = createFlightPriceWatch({
      tripId: trip.id,
      destinationId: trip.destinationId,
      originCode: originInput,
      destinationCode: destinationInput,
      airline: airlineInput || 'Voyexa Partner Air',
      flightNumber: flightNumberInput,
      travellers: trip.travellers,
      baselinePriceUsd: baselineNum,
      thresholdPriceUsd: thresholdNum,
      currentPriceUsd: baselineNum,
    });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    const next = [result.watch, ...watches];
    onUpdateWatches(next);
    setSelectedWatchId(result.watch.id);
    setAirlineInput('');
    setFlightNumberInput('');
    setShowAddForm(false);

    if (result.watch.currentPriceUsd <= result.watch.thresholdPriceUsd) {
      onToast?.(
        `Price Drop Alert: ${result.watch.flightNumber} (${result.watch.originCode} → ${result.watch.destinationCode}) already meets your ${formatMoney(result.watch.thresholdPriceUsd)} threshold.`
      );
    } else {
      onToast?.(
        `Watching ${result.watch.originCode} → ${result.watch.destinationCode} for drops below ${formatMoney(result.watch.thresholdPriceUsd)}.`
      );
    }
  };

  return (
    <section
      id="trip-flight-price-watcher"
      aria-label="Flight Price Watcher and Estimated Savings"
      className="voyexa-exec-enter voyexa-stagger-0 voyexa-exec-card-hover relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white/90 p-5 shadow-[0_14px_38px_-14px_rgba(11,31,59,0.2)] backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#112A4D]/90 dark:shadow-[0_16px_42px_-14px_rgba(0,0,0,0.6)] sm:p-6"
    >
      {/* Subtle Royal Top Accent Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B1F3B] via-[#00D4FF] to-emerald-500"
      />

      {/* Section Header & Primary Actions */}
      <div className="voyexa-exec-enter voyexa-stagger-1 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-[#1E3A63]">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] ring-1 ring-[#00D4FF]/35">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
              Flight Price Watcher · {trip.name}
            </p>
            <h3 className="mt-0.5 font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
              Estimated Flight Savings &amp; Fare Drop Alerts
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-300">
              Tracks target fare thresholds for {trip.travellers}{' '}
              {trip.travellers === 1 ? 'traveller' : 'travellers'} · Displays in {safeCurrency}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="toggle-compare-airlines"
            aria-pressed={compareAlternates}
            disabled={watches.length === 0}
            onClick={() => setCompareAlternates((prev) => !prev)}
            className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors active:scale-95 disabled:opacity-50 motion-reduce:transition-none ${
              compareAlternates
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-950 dark:border-amber-400/55 dark:bg-amber-400/15 dark:text-amber-200'
                : 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#0284C7]/50 hover:bg-[#F5F7FA] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/50'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
            {compareAlternates ? 'Comparing Airlines' : 'Compare Airlines'}
          </button>
          <button
            type="button"
            onClick={() => handleRefreshPrices('auto')}
            disabled={watches.length === 0}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:border-[#0284C7]/50 hover:bg-[#F5F7FA] active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/50 motion-reduce:transition-none"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            Check Fares
          </button>
          <button
            type="button"
            onClick={() => handleRefreshPrices('drop')}
            disabled={watches.length === 0}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-[#00D4FF] transition-colors hover:bg-[#13325C] active:scale-95 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF] motion-reduce:transition-none"
          >
            <ArrowDownRight className="h-3.5 w-3.5" />
            Simulate Drop
          </button>
          <button
            type="button"
            data-testid="export-flight-trend-csv"
            onClick={handleExportCsv}
            disabled={!selectedWatch}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:border-[#0284C7]/50 hover:bg-[#F5F7FA] active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/50 motion-reduce:transition-none"
          >
            <Download className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setShowAddForm((prev) => !prev);
            }}
            aria-expanded={showAddForm}
            className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#0284C7]/35 bg-[#00D4FF]/10 px-3.5 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:bg-[#00D4FF]/20 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] motion-reduce:transition-none"
          >
            <Plus className="h-3.5 w-3.5" />
            Watch Route
          </button>
        </div>
      </div>

      {/* Triggered Price Drop Alert Banner(s) */}
      {visibleAlerts.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          data-testid="flight-price-drop-banner"
          className="voyexa-exec-enter voyexa-stagger-1 mt-4 divide-y divide-emerald-500/20 rounded-2xl border border-emerald-500/35 bg-emerald-50/85 px-4 py-3 dark:border-emerald-400/35 dark:bg-emerald-950/35"
        >
          {visibleAlerts.slice(0, 2).map((alert) => (
            <div
              key={alert.watch.id}
              className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
            >
              <div className="flex items-start gap-2.5">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                <div>
                  <p className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                    Price Drop Alert · {alert.watch.flightNumber} ({alert.watch.originCode}{' '}
                    → {alert.watch.destinationCode})
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-900/90 dark:text-emerald-200/90">
                    Current fare{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {formatMoney(alert.watch.currentPriceUsd)}
                    </span>{' '}
                    is below your{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMoney(alert.watch.thresholdPriceUsd)}
                    </span>{' '}
                    target
                    {alert.estimatedSavingsUsd > 0 ? (
                      <>
                        {' '}
                        · Est. savings{' '}
                        <span className="font-mono font-bold tabular-nums">
                          {formatMoney(alert.estimatedSavingsUsd)} ({alert.savingsPercent}%)
                        </span>
                      </>
                    ) : null}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onBookWatchedFlight && (
                  <button
                    type="button"
                    data-testid="flight-price-drop-quick-book"
                    onClick={() => onBookWatchedFlight(alert.watch)}
                    className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-95 dark:bg-emerald-400 dark:text-[#0B1F3B] dark:hover:bg-emerald-300 motion-reduce:transition-none"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    Quick Book · {formatMoney(alert.watch.currentPriceUsd)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDismissAlert(alert.watch.id)}
                  aria-label={`Dismiss price drop alert for ${alert.watch.flightNumber}`}
                  className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-emerald-500/30 text-emerald-800 transition-colors hover:bg-emerald-500/15 active:scale-95 dark:text-emerald-200 motion-reduce:transition-none"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expandable Inline Add-Route Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddWatchSubmit}
          className="mt-4 rounded-2xl border border-slate-200/85 bg-[#F5F7FA]/90 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <h4 className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              Add Custom Flight Price Watch
            </h4>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:bg-[#183864]"
              aria-label="Close watch route form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label
                htmlFor="fpw-origin"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Origin (IATA)
              </label>
              <input
                id="fpw-origin"
                type="text"
                maxLength={3}
                required
                value={originInput}
                onChange={(e) => setOriginInput(e.target.value.toUpperCase())}
                placeholder="LHR"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm uppercase text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              />
            </div>

            <div>
              <label
                htmlFor="fpw-dest"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Destination (IATA)
              </label>
              <input
                id="fpw-dest"
                type="text"
                maxLength={3}
                required
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value.toUpperCase())}
                placeholder="KIX"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm uppercase text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="fpw-airline"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Airline / Carrier
              </label>
              <input
                id="fpw-airline"
                type="text"
                required
                value={airlineInput}
                onChange={(e) => setAirlineInput(e.target.value)}
                placeholder="e.g., Horizon Airways"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              />
            </div>

            <div>
              <label
                htmlFor="fpw-baseline"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Baseline (USD)
              </label>
              <input
                id="fpw-baseline"
                type="number"
                min={50}
                max={50000}
                required
                value={baselineInput}
                onChange={(e) => setBaselineInput(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              />
            </div>

            <div>
              <label
                htmlFor="fpw-threshold"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Alert Target (USD)
              </label>
              <input
                id="fpw-threshold"
                type="number"
                min={45}
                max={50000}
                required
                value={thresholdInput}
                onChange={(e) => setThresholdInput(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="fpw-flight-no"
                className="text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Flight # (optional):
              </label>
              <input
                id="fpw-flight-no"
                type="text"
                maxLength={10}
                value={flightNumberInput}
                onChange={(e) => setFlightNumberInput(e.target.value.toUpperCase())}
                placeholder="VX-402"
                className="min-h-[44px] w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs uppercase text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
              />
            </div>

            <button
              type="submit"
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-bold text-[#0B1F3B] transition-colors hover:bg-[#38E1FF] active:scale-95 motion-reduce:transition-none"
            >
              <Bell className="h-3.5 w-3.5" />
              Save Price Alert
            </button>
          </div>

          {formError && (
            <p role="alert" className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Empty State */}
      {watches.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 px-6 py-10 text-center dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF]">
            <Plane className="h-5 w-5" />
          </div>
          <h4 className="mt-3 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No flight routes watched for {trip.name}
          </h4>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Add a flight route with a target fare threshold to monitor estimated savings and trigger price-drop alerts inside this trip workspace.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-[#00D4FF] transition-colors hover:bg-[#13325C] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B]"
            >
              Restore Trip Routes
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-colors hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA]"
            >
              <Plus className="h-3.5 w-3.5" />
              Watch Custom Route
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* 3-Column Estimated Savings KPI Strip (Hairline Dividers, Zero Nested Card Sandwiches) */}
          <div className="mt-5 grid grid-cols-1 divide-y divide-slate-200/80 border-y border-slate-200/80 dark:divide-[#1E3A63] dark:border-[#1E3A63] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="voyexa-exec-enter voyexa-stagger-1 voyexa-exec-kpi-hover rounded-xl px-2 py-3.5 sm:px-3 sm:pr-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Estimated Flight Savings
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <p
                  data-testid="flight-estimated-savings"
                  className="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300"
                >
                  {formatMoney(summary.totalSavingsUsd)}
                </p>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                  {summary.averageSavingsPercent}% vs baseline
                </span>
              </div>
            </div>

            <div className="voyexa-exec-enter voyexa-stagger-2 voyexa-exec-kpi-hover rounded-xl px-2 py-3.5 sm:px-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Threshold Drop Alerts
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <p
                  data-testid="flight-triggered-count"
                  className="font-mono text-2xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]"
                >
                  {summary.triggeredAlertCount}
                </p>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  of {summary.activeWatchCount} active{' '}
                  {summary.activeWatchCount === 1 ? 'route' : 'routes'} below target
                </span>
              </div>
            </div>

            <div className="voyexa-exec-enter voyexa-stagger-3 voyexa-exec-kpi-hover rounded-xl px-2 py-3.5 sm:px-3 sm:pl-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Lowest Tracked Fare
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <p className="font-mono text-2xl font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                  {summary.lowestCurrentFareUsd !== null
                    ? formatMoney(summary.lowestCurrentFareUsd)
                    : '—'}
                </p>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {trip.travellers} {trip.travellers === 1 ? 'traveller' : 'travellers'}
                </span>
              </div>
            </div>
          </div>

          {/* Selected Route 30-Day Historical Price Trend LineChart */}
          {selectedWatch && (
            <div className="voyexa-exec-enter voyexa-stagger-3 mt-5" data-testid="flight-30day-trend-chart">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                    {HISTORICAL_TREND_DAYS}-Day Historical Price Trend · {selectedWatch.originCode}{' '}
                    → {selectedWatch.destinationCode} ({selectedWatch.flightNumber})
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedWatch.airline} · {selectedWatch.cabinClass} · {selectedWatch.stopsLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    <span>
                      30d Low{' '}
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {formatMoney(selectedWatchTrend.low30dUsd)}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span>
                      30d Avg{' '}
                      <strong className="text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {formatMoney(selectedWatchTrend.average30dUsd)}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span>
                      30d High{' '}
                      <strong className="text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {formatMoney(selectedWatchTrend.high30dUsd)}
                      </strong>
                    </span>
                  </div>

                  {onBookWatchedFlight &&
                    selectedWatch.active &&
                    getWatchSavingsMetrics(selectedWatch).isBelowThreshold && (
                      <button
                        type="button"
                        data-testid="chart-target-quick-book"
                        onClick={() => onBookWatchedFlight(selectedWatch)}
                        className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-800 active:scale-95 dark:bg-emerald-400 dark:text-[#0B1F3B] dark:hover:bg-emerald-300 motion-reduce:transition-none"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Quick Book · {formatMoney(selectedWatch.currentPriceUsd)}
                      </button>
                    )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <span className="inline-block h-0.5 w-4 bg-[#0284C7] dark:bg-[#00D4FF]" />
                    {selectedWatch.flightNumber} (Primary)
                  </span>
                  {compareAlternates && selectedWatchAlternate && (
                    <span
                      data-testid="alternate-airline-legend"
                      className="inline-flex items-center gap-1.5 font-mono tabular-nums text-amber-700 dark:text-amber-300"
                    >
                      <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
                      {selectedWatchAlternate.alternateFlightNumber} ·{' '}
                      {selectedWatchAlternate.alternateAirline.replace(' (Simulated)', '')}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-emerald-500" />
                    Alert Target ({formatMoney(selectedWatch.thresholdPriceUsd)})
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <span className="inline-block h-0.5 w-4 border-t border-dotted border-slate-400" />
                    30d Avg
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {compareAlternates && selectedWatchAlternate && (
                    <span className="font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                      {selectedWatchAlternate.priceDeltaUsd < 0
                        ? `Primary ${formatMoney(Math.abs(selectedWatchAlternate.priceDeltaUsd))} cheaper today`
                        : selectedWatchAlternate.priceDeltaUsd > 0
                          ? `Alternate ${formatMoney(selectedWatchAlternate.priceDeltaUsd)} cheaper today`
                          : 'Equal fare today'}
                    </span>
                  )}
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      selectedWatchTrend.trendDirection === 'down'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : selectedWatchTrend.trendDirection === 'up'
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {selectedWatchTrend.change30dUsd > 0 ? '+' : ''}
                    {selectedWatchTrend.change30dPercent}% over 30 days
                  </span>
                </div>
              </div>

              <div
                key={`trend-canvas-${selectedWatch.id}-${compareAlternates ? 'cmp' : 'single'}`}
                className="voyexa-sparkline-enter h-52 w-full pt-2"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 14, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(148, 163, 184, 0.25)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      interval={5}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={54}
                      domain={['dataMin - 20', 'dataMax + 20']}
                    />
                    <Tooltip
                      cursor={{
                        stroke: 'rgba(0, 212, 255, 0.55)',
                        strokeWidth: 1.5,
                        strokeDasharray: '3 3',
                      }}
                      wrapperStyle={{ zIndex: 40, outline: 'none' }}
                      content={
                        <FlightTrendTooltip
                          currency={safeCurrency}
                          thresholdValue={convertedSelectedThreshold}
                          averageValue={convertedSelectedAverage}
                          primaryLabel={selectedWatch.flightNumber}
                          alternateLabel={
                            compareAlternates && selectedWatchAlternate
                              ? selectedWatchAlternate.alternateFlightNumber
                              : undefined
                          }
                        />
                      }
                    />
                    {convertedSelectedAverage > 0 && (
                      <ReferenceLine
                        y={convertedSelectedAverage}
                        stroke="#94A3B8"
                        strokeDasharray="2 4"
                        strokeWidth={1.25}
                      />
                    )}
                    <ReferenceLine
                      y={convertedSelectedThreshold}
                      stroke="#10B981"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#0284C7"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5, fill: '#00D4FF', stroke: '#0B1F3B', strokeWidth: 2 }}
                      isAnimationActive={!prefersReducedMotion}
                      animationDuration={720}
                      animationEasing="ease-out"
                    />
                    {compareAlternates && selectedWatchAlternate && (
                      <Line
                        type="monotone"
                        dataKey="alternatePrice"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        strokeDasharray="6 3"
                        dot={false}
                        activeDot={{ r: 4.5, fill: '#F59E0B', stroke: '#0B1F3B', strokeWidth: 2 }}
                        isAnimationActive={!prefersReducedMotion}
                        animationBegin={120}
                        animationDuration={720}
                        animationEasing="ease-out"
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Watched Routes List with Inline 30-Day Sparklines & Threshold Controls */}
          <div className="mt-5 space-y-2 border-t border-slate-200/80 pt-3 dark:border-[#1E3A63]">
            {watches.map((watch, watchIdx) => {
              const metrics = getWatchSavingsMetrics(watch);
              const isSelected = selectedWatch?.id === watch.id;
              const isTriggered = watch.active && metrics.isBelowThreshold;
              const rowStaggerClass =
                ['voyexa-stagger-2', 'voyexa-stagger-3', 'voyexa-stagger-4', 'voyexa-stagger-5'][
                  Math.min(watchIdx, 3)
                ];
              const sparklineHistory = ensureThirtyDayHistory(watch);
              const sparklineTrend = getThirtyDayTrendMetrics(sparklineHistory);
              const sparklineAlternate = compareAlternates
                ? getAlternateAirlineComparison(watch, watches)
                : null;
              const sparklineThreshold =
                safeCurrency === 'USD'
                  ? watch.thresholdPriceUsd
                  : Math.round(
                      convertCurrencyAmount(
                        watch.thresholdPriceUsd,
                        'USD',
                        safeCurrency,
                        fxRates
                      ).converted
                    );
              const sparklineData = sparklineHistory.map((pt, idx) => {
                const altUsd = sparklineAlternate?.priceHistory[idx]?.priceUsd;
                return {
                  label: pt.label,
                  price:
                    safeCurrency === 'USD'
                      ? pt.priceUsd
                      : Math.round(
                          convertCurrencyAmount(pt.priceUsd, 'USD', safeCurrency, fxRates).converted
                        ),
                  ...(sparklineAlternate && typeof altUsd === 'number'
                    ? {
                        alternatePrice:
                          safeCurrency === 'USD'
                            ? altUsd
                            : Math.round(
                                convertCurrencyAmount(altUsd, 'USD', safeCurrency, fxRates)
                                  .converted
                              ),
                      }
                    : {}),
                };
              });
              const sparklineStroke = isTriggered
                ? '#10B981'
                : sparklineTrend.trendDirection === 'down'
                  ? '#0284C7'
                  : '#64748B';

              return (
                <div
                  key={watch.id}
                  className={`voyexa-exec-enter ${rowStaggerClass} voyexa-exec-row-hover flex flex-col gap-3 rounded-2xl border px-3 py-4 transition-colors motion-reduce:transition-none sm:px-3.5 ${
                    isSelected
                      ? 'border-[#0284C7]/30 bg-[#00D4FF]/[0.05] dark:border-[#00D4FF]/35 dark:bg-[#00D4FF]/[0.08]'
                      : 'border-slate-200/70 bg-white/60 hover:bg-slate-50/90 dark:border-[#1E3A63]/80 dark:bg-[#0B1F3B]/30 dark:hover:bg-[#0B1F3B]/55'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    {/* Left: Clickable Route Selector */}
                    <button
                      type="button"
                      onClick={() => setSelectedWatchId(watch.id)}
                      className="min-h-[44px] flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] rounded-lg"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-extrabold tracking-wider text-[#0B1F3B] dark:text-[#00D4FF]">
                          {watch.flightNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                          {watch.originCode}
                          <ArrowRight className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                          {watch.destinationCode}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          · {watch.cabinClass} · {watch.stopsLabel}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {watch.airline}
                      </p>

                      {/* Explicit Semantic Alert State (Icon + Text, Never Color Alone) */}
                      <p
                        className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold ${
                          !watch.active
                            ? 'text-slate-500 dark:text-slate-400'
                            : isTriggered
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {!watch.active ? (
                          <>
                            <BellOff className="h-3.5 w-3.5 shrink-0" />
                            Alerts paused
                          </>
                        ) : isTriggered ? (
                          <>
                            <BellRing className="h-3.5 w-3.5 shrink-0" />
                            Below threshold
                            {metrics.belowThresholdByUsd > 0
                              ? ` by ${formatMoney(metrics.belowThresholdByUsd)}`
                              : ' (target met)'}
                          </>
                        ) : (
                          <>
                            <Bell className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                            {formatMoney(metrics.aboveThresholdByUsd)} above target threshold
                          </>
                        )}
                      </p>
                    </button>

                    {/* Center-Right: Inline 30-Day Recharts Sparkline with Smooth Hover Tooltip & Entrance Animation */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedWatchId(watch.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedWatchId(watch.id);
                        }
                      }}
                      aria-label={`Inspect 30-day sparkline trend for ${watch.flightNumber}`}
                      data-testid="route-30day-sparkline"
                      className="voyexa-sparkline-enter hidden min-h-[44px] cursor-pointer flex-col items-end justify-center rounded-xl px-2.5 py-1.5 text-right transition-colors hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] dark:hover:bg-[#183864]/55 sm:flex motion-reduce:transition-none"
                    >
                      <div className="h-10 w-32">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={sparklineData}
                            margin={{ top: 4, right: 4, left: 4, bottom: 4 }}
                          >
                            <Tooltip
                              cursor={{
                                stroke: '#00D4FF',
                                strokeWidth: 1,
                                strokeDasharray: '2 2',
                              }}
                              allowEscapeViewBox={{ x: true, y: true }}
                              wrapperStyle={{ zIndex: 45, pointerEvents: 'none', outline: 'none' }}
                              content={
                                <FlightTrendTooltip
                                  currency={safeCurrency}
                                  thresholdValue={sparklineThreshold}
                                  primaryLabel={watch.flightNumber}
                                  alternateLabel={sparklineAlternate?.alternateFlightNumber}
                                  compact
                                />
                              }
                            />
                            <ReferenceLine
                              y={sparklineThreshold}
                              stroke="#10B981"
                              strokeDasharray="2 2"
                              strokeWidth={1}
                            />
                            <Line
                              type="monotone"
                              dataKey="price"
                              stroke={sparklineStroke}
                              strokeWidth={2}
                              dot={false}
                              activeDot={{
                                r: 3.5,
                                fill: '#00D4FF',
                                stroke: '#0B1F3B',
                                strokeWidth: 1.5,
                              }}
                              isAnimationActive={!prefersReducedMotion}
                              animationBegin={Math.min(watchIdx * 90, 270)}
                              animationDuration={620}
                              animationEasing="ease-out"
                            />
                            {sparklineAlternate && (
                              <Line
                                type="monotone"
                                dataKey="alternatePrice"
                                stroke="#F59E0B"
                                strokeWidth={1.5}
                                strokeDasharray="3 2"
                                dot={false}
                                activeDot={{
                                  r: 3,
                                  fill: '#F59E0B',
                                  stroke: '#0B1F3B',
                                  strokeWidth: 1.5,
                                }}
                                isAnimationActive={!prefersReducedMotion}
                                animationBegin={Math.min(watchIdx * 90 + 100, 320)}
                                animationDuration={620}
                                animationEasing="ease-out"
                              />
                            )}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                        {sparklineAlternate
                          ? `vs ${sparklineAlternate.alternateFlightNumber} · ${
                              sparklineAlternate.priceDeltaUsd <= 0
                                ? `-${formatMoney(Math.abs(sparklineAlternate.priceDeltaUsd))}`
                                : `+${formatMoney(sparklineAlternate.priceDeltaUsd)}`
                            }`
                          : `30d ${sparklineTrend.change30dUsd > 0 ? '+' : ''}${sparklineTrend.change30dPercent}%`}
                      </span>
                    </div>

                    {/* Right: Current Fare + Baseline + Estimated Savings */}
                    <div className="text-right">
                      <p className="font-mono text-lg font-extrabold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {formatMoney(watch.currentPriceUsd)}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        Baseline{' '}
                        <span className={metrics.estimatedSavingsUsd > 0 ? 'line-through' : ''}>
                          {formatMoney(watch.baselinePriceUsd)}
                        </span>
                      </p>
                      {metrics.estimatedSavingsUsd > 0 ? (
                        <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                          Est. save {formatMoney(metrics.estimatedSavingsUsd)} ({metrics.savingsPercent}
                          %)
                        </p>
                      ) : (
                        <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          No savings vs baseline yet
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Interactive Threshold Control Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Target Threshold (USD):
                      </span>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleAdjustThreshold(watch.id, watch.thresholdPriceUsd - 25)
                          }
                          aria-label={`Decrease target threshold for ${watch.flightNumber} by 25 dollars`}
                          className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0B1F3B] transition-colors hover:border-[#0284C7]/50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={45}
                          max={50000}
                          aria-label={`Target threshold in USD for ${watch.flightNumber}`}
                          value={watch.thresholdPriceUsd}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val >= 45) {
                              handleAdjustThreshold(watch.id, val);
                            }
                          }}
                          className="min-h-[44px] w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-center font-mono text-xs font-bold tabular-nums text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAdjustThreshold(watch.id, watch.thresholdPriceUsd + 25)
                          }
                          aria-label={`Increase target threshold for ${watch.flightNumber} by 25 dollars`}
                          className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0B1F3B] transition-colors hover:border-[#0284C7]/50 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onBookWatchedFlight && isTriggered && (
                        <button
                          type="button"
                          data-testid="route-target-quick-book"
                          onClick={() => onBookWatchedFlight(watch)}
                          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-800 active:scale-95 dark:bg-emerald-400 dark:text-[#0B1F3B] dark:hover:bg-emerald-300 motion-reduce:transition-none"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          Quick Book · {formatMoney(watch.currentPriceUsd)}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleActive(watch.id)}
                        aria-pressed={watch.active}
                        className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors active:scale-95 motion-reduce:transition-none ${
                          watch.active
                            ? 'border-[#0284C7]/40 bg-[#00D4FF]/10 text-[#0B1F3B] dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-slate-300'
                        }`}
                      >
                        {watch.active ? (
                          <>
                            <Bell className="h-3.5 w-3.5" />
                            Watching
                          </>
                        ) : (
                          <>
                            <BellOff className="h-3.5 w-3.5" />
                            Paused
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveWatch(watch.id)}
                        aria-label={`Remove price watch for ${watch.flightNumber}`}
                        className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:border-red-500/40 dark:hover:bg-red-950/40 dark:hover:text-red-300 motion-reduce:transition-none"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Mandatory DEC-17 Sandbox Governance Notice */}
      <div
        role="note"
        className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3.5 text-[11px] text-slate-500 dark:border-[#1E3A63] dark:text-slate-400"
      >
        <p className="flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{FLIGHT_PRICE_WATCHER_DISCLAIMER}</span>
        </p>
        <p className="flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
          Saved offline on this device · $0.00 charged
        </p>
      </div>
    </section>
  );
};
