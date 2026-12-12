import { SUPPORTED_CURRENCIES } from '../data/catalog';
import { CurrencyRateAlert, FxRatesSnapshot } from '../types/voyexa';
import { convertCurrencyAmount } from './fx';

export interface TriggeredCurrencyAlert {
  alert: CurrencyRateAlert;
  currentRate: number;
  formattedRate: string;
  message: string;
}

const CURRENCY_REGEX = /^[A-Z]{3}$/;

export function formatAlertRate(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '0';
  if (rate >= 100) {
    return Number(rate.toFixed(1)).toString();
  }
  if (rate >= 10) {
    return Number(rate.toFixed(2)).toString();
  }
  return Number(rate.toFixed(4)).toString();
}

export function normalizeCurrencyCode(code: string): string | null {
  const normalized = String(code || '').trim().toUpperCase();
  if (!CURRENCY_REGEX.test(normalized)) return null;
  if (!SUPPORTED_CURRENCIES.includes(normalized)) return null;
  return normalized;
}

export function createCurrencyRateAlert(params: {
  fromCurrency: string;
  toCurrency: string;
  targetRate: number;
  ownerId?: string;
  existingId?: string;
  active?: boolean;
  nowIso?: string;
}): { ok: true; alert: CurrencyRateAlert } | { ok: false; error: string } {
  const from = normalizeCurrencyCode(params.fromCurrency);
  const to = normalizeCurrencyCode(params.toCurrency);
  if (!from || !to) {
    return { ok: false, error: 'Please choose valid supported currency codes.' };
  }
  if (from === to) {
    return { ok: false, error: 'Source and target currencies must be different.' };
  }
  const target = Number(params.targetRate);
  if (!Number.isFinite(target) || target <= 0 || target > 100000000) {
    return { ok: false, error: 'Please enter a positive target exchange rate.' };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const id =
    params.existingId && params.existingId.trim().length > 0
      ? params.existingId.trim()
      : `fx-alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const alert: CurrencyRateAlert = {
    id,
    ownerId: params.ownerId,
    fromCurrency: from,
    toCurrency: to,
    targetRate: Number(target.toFixed(6)),
    active: params.active ?? true,
    createdAt: nowIso,
    updatedAt: nowIso,
    pendingCloudSync: Boolean(params.ownerId),
  };

  return { ok: true, alert };
}

/**
 * Evaluates all active CurrencyRateAlerts offline against the current or cached FX snapshot.
 * Triggers whenever the current unit rate meets or exceeds the user's target rate.
 */
export function evaluateCurrencyAlerts(
  alerts: CurrencyRateAlert[],
  fxRates: FxRatesSnapshot
): TriggeredCurrencyAlert[] {
  if (!Array.isArray(alerts) || alerts.length === 0) return [];
  if (!fxRates || !fxRates.rates) return [];

  const triggered: TriggeredCurrencyAlert[] = [];

  for (const alert of alerts) {
    if (!alert || !alert.active) continue;
    if (!alert.fromCurrency || !alert.toCurrency || alert.fromCurrency === alert.toCurrency) continue;
    if (!Number.isFinite(alert.targetRate) || alert.targetRate <= 0) continue;

    // Ensure both currencies exist in the FX snapshot to avoid silent 1:1 fallbacks
    if (
      typeof fxRates.rates[alert.fromCurrency] !== 'number' ||
      typeof fxRates.rates[alert.toCurrency] !== 'number'
    ) {
      continue;
    }

    const { unitRate } = convertCurrencyAmount(1, alert.fromCurrency, alert.toCurrency, fxRates);
    if (!Number.isFinite(unitRate) || unitRate <= 0) continue;

    if (unitRate >= alert.targetRate) {
      const formattedRate = formatAlertRate(unitRate);
      triggered.push({
        alert,
        currentRate: unitRate,
        formattedRate,
        message: `FX Alert: 1 ${alert.fromCurrency} is now ${formattedRate} ${alert.toCurrency}!`,
      });
    }
  }

  return triggered;
}
