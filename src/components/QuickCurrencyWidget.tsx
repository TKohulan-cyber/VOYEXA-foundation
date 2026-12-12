import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Bell, RefreshCw } from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../data/catalog';
import { convertCurrencyAmount, formatCurrencyAmount } from '../lib/fx';
import { CurrencyRateAlert, FxRatesSnapshot } from '../types/voyexa';
import { CurrencyRateAlertModal } from './CurrencyRateAlertModal';
import { FxRateSkeleton } from './SkeletonLoader';

interface QuickCurrencyWidgetProps {
  fxRates: FxRatesSnapshot;
  defaultFromCurrency: string;
  defaultToCurrency?: string;
  idPrefix?: string;
  isOnline: boolean;
  onRefreshFx: () => Promise<void> | void;
  currencyAlerts?: CurrencyRateAlert[];
  onSaveCurrencyAlert?: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
}

export const QuickCurrencyWidget: React.FC<QuickCurrencyWidgetProps> = ({
  fxRates,
  defaultFromCurrency,
  defaultToCurrency,
  idPrefix = 'home-fx',
  isOnline,
  onRefreshFx,
  currencyAlerts = [],
  onSaveCurrencyAlert,
}) => {
  const resolvedFrom = SUPPORTED_CURRENCIES.includes(defaultFromCurrency)
    ? defaultFromCurrency
    : 'USD';
  const resolvedTo =
    defaultToCurrency &&
    SUPPORTED_CURRENCIES.includes(defaultToCurrency) &&
    defaultToCurrency !== resolvedFrom
      ? defaultToCurrency
      : resolvedFrom === 'EUR'
        ? 'JPY'
        : 'EUR';

  const [amountInput, setAmountInput] = useState<string>('100');
  const [fromCurrency, setFromCurrency] = useState<string>(resolvedFrom);
  const [toCurrency, setToCurrency] = useState<string>(resolvedTo);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [alertModalOpen, setAlertModalOpen] = useState<boolean>(false);

  // Respect updates to the user's default base currency (or trip target currency)
  useEffect(() => {
    setFromCurrency(resolvedFrom);
    setToCurrency((prevTo) => {
      if (
        defaultToCurrency &&
        SUPPORTED_CURRENCIES.includes(defaultToCurrency) &&
        defaultToCurrency !== resolvedFrom
      ) {
        return defaultToCurrency;
      }
      if (prevTo === resolvedFrom) {
        return resolvedFrom === 'EUR' ? 'JPY' : 'EUR';
      }
      return prevTo;
    });
  }, [resolvedFrom, defaultToCurrency]);

  const activeAlertsCount = useMemo(
    () => currencyAlerts.filter((a) => a.active).length,
    [currencyAlerts]
  );

  const numericAmount = useMemo(() => {
    const parsed = Number.parseFloat(amountInput);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }, [amountInput]);

  const { converted, unitRate } = useMemo(
    () => convertCurrencyAmount(numericAmount, fromCurrency, toCurrency, fxRates),
    [numericAmount, fromCurrency, toCurrency, fxRates]
  );

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleRefresh = async () => {
    if (!isOnline || refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshFx();
    } finally {
      setRefreshing(false);
    }
  };

  const amountId = `${idPrefix}-amount`;
  const fromId = `${idPrefix}-from`;
  const toId = `${idPrefix}-to`;

  return (
    <div className="voyexa-royal-card rounded-2xl border border-slate-200/70 bg-white p-6 dark:border-[#1E3A63]/80 dark:bg-[#112A4D]">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
            Quick Currency Converter
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {fxRates.isLive ? 'Live ECB reference' : 'Offline cached baseline'} · {fxRates.date}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onSaveCurrencyAlert && (
            <button
              type="button"
              onClick={() => setAlertModalOpen(true)}
              aria-label="Set Rate Alert"
              title="Set Rate Alert"
              className="voyexa-tap relative inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-[#0284C7]/35 bg-[#00D4FF]/10 text-[#0284C7] transition-all hover:bg-[#00D4FF]/20 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25"
            >
              <Bell className="h-4 w-4" />
              {activeAlertsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0B1F3B] px-1 font-mono text-[10px] font-bold text-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]">
                  {activeAlertsCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={!isOnline || refreshing}
            aria-label="Refresh exchange rates"
            title={isOnline ? 'Refresh live rates from /api/fx' : 'Offline — using cached rates'}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200/80 text-slate-600 transition-all hover:bg-slate-50 hover:text-[#0B1F3B] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#183864] dark:hover:text-[#00D4FF]"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'text-[#00D4FF]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Amount + Currency Selectors */}
      <div className="mt-4 space-y-3">
        <div>
          <label
            htmlFor={amountId}
            className="block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Amount
          </label>
          <input
            id={amountId}
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 font-mono text-base font-semibold tabular-nums text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
          />
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <label
              htmlFor={fromId}
              className="block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              From
            </label>
            <select
              id={fromId}
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-sm font-semibold text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap currencies"
            title="Swap From and To currencies"
            className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg border border-slate-200 bg-[#F5F7FA] text-[#0B1F3B] transition-colors hover:border-[#0284C7] hover:bg-slate-100 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#00D4FF] dark:hover:border-[#00D4FF] dark:hover:bg-[#183864]"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div>
            <label
              htmlFor={toId}
              className="block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              To
            </label>
            <select
              id={toId}
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-sm font-semibold text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Converted Output — JetBrains Mono tabular-nums or Shimmering Skeleton while refreshing */}
      <div className="mt-5 rounded-xl border border-slate-200/75 bg-[#F5F7FA] px-4 py-3.5 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
        <p className="text-xs text-slate-500 dark:text-slate-400">Estimated converted total</p>
        {refreshing ? (
          <div className="mt-1.5">
            <FxRateSkeleton />
          </div>
        ) : (
          <>
            <p
              data-testid="fx-converted-output"
              className="mt-1 truncate font-mono text-2xl font-bold tabular-nums tracking-tight text-[#0B1F3B] dark:text-[#00D4FF]"
            >
              {toCurrency} {formatCurrencyAmount(converted, toCurrency)}
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              1 {fromCurrency} = {unitRate >= 10 ? unitRate.toFixed(2) : unitRate.toFixed(4)} {toCurrency}
            </p>
          </>
        )}
      </div>

      {alertModalOpen && onSaveCurrencyAlert && (
        <CurrencyRateAlertModal
          fxRates={fxRates}
          initialFromCurrency={fromCurrency}
          initialToCurrency={toCurrency}
          onSave={onSaveCurrencyAlert}
          onClose={() => setAlertModalOpen(false)}
        />
      )}
    </div>
  );
};
