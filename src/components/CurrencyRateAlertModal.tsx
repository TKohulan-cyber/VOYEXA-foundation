import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Bell, Check, X } from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../data/catalog';
import { formatAlertRate } from '../lib/currencyAlerts';
import { convertCurrencyAmount } from '../lib/fx';
import { CurrencyRateAlert, FxRatesSnapshot } from '../types/voyexa';

interface CurrencyRateAlertModalProps {
  fxRates: FxRatesSnapshot;
  initialFromCurrency: string;
  initialToCurrency: string;
  editingAlert?: CurrencyRateAlert | null;
  onSave: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
  onClose: () => void;
}

export const CurrencyRateAlertModal: React.FC<CurrencyRateAlertModalProps> = ({
  fxRates,
  initialFromCurrency,
  initialToCurrency,
  editingAlert = null,
  onSave,
  onClose,
}) => {
  const defaultFrom = editingAlert?.fromCurrency
    ? editingAlert.fromCurrency
    : SUPPORTED_CURRENCIES.includes(initialFromCurrency)
    ? initialFromCurrency
    : 'USD';
  const defaultTo = editingAlert?.toCurrency
    ? editingAlert.toCurrency
    : SUPPORTED_CURRENCIES.includes(initialToCurrency) && initialToCurrency !== defaultFrom
    ? initialToCurrency
    : defaultFrom === 'JPY'
    ? 'EUR'
    : 'JPY';

  const [fromCurrency, setFromCurrency] = useState<string>(defaultFrom);
  const [toCurrency, setToCurrency] = useState<string>(defaultTo);

  const currentUnitRate = useMemo(
    () => convertCurrencyAmount(1, fromCurrency, toCurrency, fxRates).unitRate,
    [fromCurrency, toCurrency, fxRates]
  );

  const [targetInput, setTargetInput] = useState<string>(() => {
    if (editingAlert) return String(editingAlert.targetRate);
    const suggested = currentUnitRate * 1.01;
    return formatAlertRate(suggested);
  });
  const [error, setError] = useState<string | null>(null);

  const handleSwap = () => {
    const nextFrom = toCurrency;
    const nextTo = fromCurrency;
    setFromCurrency(nextFrom);
    setToCurrency(nextTo);
    const nextRate = convertCurrencyAmount(1, nextFrom, nextTo, fxRates).unitRate;
    setTargetInput(formatAlertRate(nextRate * 1.01));
    setError(null);
  };

  const applyQuickOffset = (multiplier: number) => {
    const computed = currentUnitRate * multiplier;
    setTargetInput(formatAlertRate(computed));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromCurrency === toCurrency) {
      setError('Choose two different currencies for a rate alert.');
      return;
    }
    const parsed = Number.parseFloat(targetInput);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100000000) {
      setError('Enter a valid positive target exchange rate.');
      return;
    }
    onSave({
      fromCurrency,
      toCurrency,
      targetRate: parsed,
      existingId: editingAlert?.id,
      active: editingAlert?.active ?? true,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingAlert ? 'Edit Currency Rate Alert' : 'Set Currency Rate Alert'}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/65 p-4 backdrop-blur-md"
    >
      <div className="voyexa-modal-panel w-full max-w-md rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-2xl backdrop-blur-md dark:border-[#1E3A63] dark:bg-[#112A4D]/95">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00D4FF]/15 text-[#0284C7] dark:text-[#00D4FF]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]">
                {editingAlert ? 'Edit Rate Alert' : 'Set Rate Alert'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                100% offline check against cached &amp; live FX rates ($0.00)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rate alert modal"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1F3B] active:scale-95 dark:hover:bg-[#183864] dark:hover:text-[#F5F7FA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label
                htmlFor="alert-from-currency"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                1 Unit Of
              </label>
              <select
                id="alert-from-currency"
                value={fromCurrency}
                onChange={(e) => {
                  const next = e.target.value;
                  setFromCurrency(next);
                  const r = convertCurrencyAmount(1, next, toCurrency, fxRates).unitRate;
                  setTargetInput(formatAlertRate(r * 1.01));
                  setError(null);
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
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
              aria-label="Swap alert currencies"
              className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-[#F5F7FA] text-[#0B1F3B] transition-all hover:border-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-[#00D4FF] dark:hover:border-[#00D4FF]"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div>
              <label
                htmlFor="alert-to-currency"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Reaches In
              </label>
              <select
                id="alert-to-currency"
                value={toCurrency}
                onChange={(e) => {
                  const next = e.target.value;
                  setToCurrency(next);
                  const r = convertCurrencyAmount(1, fromCurrency, next, fxRates).unitRate;
                  setTargetInput(formatAlertRate(r * 1.01));
                  setError(null);
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-[#0B1F3B] focus:border-[#0284C7] focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-4 py-3 dark:border-[#1E3A63] dark:bg-[#0B1F3B]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current {fxRates.isLive ? 'ECB reference' : 'cached offline'} rate
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0B1F3B] dark:text-[#00D4FF]">
              1 {fromCurrency} = {formatAlertRate(currentUnitRate)} {toCurrency}
            </p>
          </div>

          <div>
            <label
              htmlFor="alert-target-rate"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Notify me when 1 {fromCurrency} reaches ({toCurrency})
            </label>
            <input
              id="alert-target-rate"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.000001"
              required
              value={targetInput}
              onChange={(e) => {
                setTargetInput(e.target.value);
                setError(null);
              }}
              placeholder={formatAlertRate(currentUnitRate)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 font-mono text-base font-bold tabular-nums text-[#0B1F3B] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:focus:border-[#00D4FF]"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyQuickOffset(1.0)}
                className="voyexa-tap min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-slate-700 transition-all hover:border-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-200 dark:hover:border-[#00D4FF]"
              >
                Current
              </button>
              <button
                type="button"
                onClick={() => applyQuickOffset(1.02)}
                className="voyexa-tap min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-slate-700 transition-all hover:border-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-200 dark:hover:border-[#00D4FF]"
              >
                +2%
              </button>
              <button
                type="button"
                onClick={() => applyQuickOffset(1.05)}
                className="voyexa-tap min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-slate-700 transition-all hover:border-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-200 dark:hover:border-[#00D4FF]"
              >
                +5%
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-amber-300/80 bg-amber-50/90 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-200 dark:hover:bg-[#183864]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Check className="h-4 w-4" />
              {editingAlert ? 'Update Alert' : 'Save Rate Alert'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
