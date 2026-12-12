import { FxRatesSnapshot } from '../types/voyexa';

export interface FxConversionResult {
  converted: number;
  unitRate: number;
}

/**
 * Converts between any two supported currencies using the active FxRatesSnapshot
 * (either live rates from `/api/fx` or the cached offline fallback baseline).
 */
export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  fxRates: FxRatesSnapshot
): FxConversionResult {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  if (fromCurrency === toCurrency) {
    return { converted: safeAmount, unitRate: 1 };
  }

  const fromRate = fxRates.rates[fromCurrency] ?? 1;
  const toRate = fxRates.rates[toCurrency] ?? 1;
  if (fromRate <= 0 || toRate <= 0) {
    return { converted: safeAmount, unitRate: 1 };
  }

  const unitRate = toRate / fromRate;
  return {
    converted: safeAmount * unitRate,
    unitRate,
  };
}

export function formatCurrencyAmount(value: number, currency: string): string {
  const zeroDecimalCurrencies = new Set(['JPY', 'IDR', 'ISK', 'LKR']);
  const fractionDigits = zeroDecimalCurrencies.has(currency) ? 0 : 2;
  return value.toLocaleString(undefined, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}
