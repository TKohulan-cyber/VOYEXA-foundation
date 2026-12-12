import { sanitizeImageFile } from './mediaSanitizer';
import { Expense } from '../types/voyexa';

export type ReceiptScanCategory = 'Food' | 'Transport' | 'Stay' | 'Shopping' | 'Other';

export const RECEIPT_SCAN_FALLBACK_TOAST = "Couldn't scan receipt. Please enter manually.";

export interface ScannedReceiptData {
  readable: boolean;
  unreadableReason: string | null;
  merchantName: string;
  amount: number | null;
  currency: string | null;
  category: ReceiptScanCategory;
  mappedCategory: Expense['category'];
  date: string | null;
  source: 'AI Suggestion';
  disclaimer: string;
  model?: string;
}

export interface ScanReceiptOutcome {
  ok: boolean;
  data?: ScannedReceiptData;
  error?: string;
}

export function mapReceiptCategoryToExpenseCategory(
  category: string | null | undefined
): Expense['category'] {
  switch ((category ?? '').trim().toLowerCase()) {
    case 'food':
    case 'food & dining':
    case 'dining':
    case 'restaurant':
      return 'Food & Dining';
    case 'transport':
    case 'transportation':
    case 'transit':
    case 'taxi':
      return 'Transport';
    case 'stay':
    case 'accommodation':
    case 'hotel':
    case 'lodging':
      return 'Accommodation';
    case 'shopping':
    case 'gear & shopping':
    case 'retail':
      return 'Gear & Shopping';
    default:
      return 'Other';
  }
}

export function normalizeReceiptCategory(category: string | null | undefined): ReceiptScanCategory {
  switch ((category ?? '').trim().toLowerCase()) {
    case 'food':
    case 'food & dining':
    case 'dining':
    case 'restaurant':
      return 'Food';
    case 'transport':
    case 'transportation':
    case 'transit':
      return 'Transport';
    case 'stay':
    case 'accommodation':
    case 'hotel':
    case 'lodging':
      return 'Stay';
    case 'shopping':
    case 'gear & shopping':
    case 'retail':
      return 'Shopping';
    default:
      return 'Other';
  }
}

export function normalizeScannedCurrency(
  code: string | null | undefined,
  supportedCurrencies: readonly string[],
  fallbackCurrency: string
): string {
  const cleaned = (code ?? '').trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(cleaned) && supportedCurrencies.includes(cleaned)) {
    return cleaned;
  }
  return fallbackCurrency;
}

/**
 * Strips EXIF & GPS metadata from a receipt image on-device via Canvas sanitizer,
 * then sends the sanitized image to the server-side /api/ai/receipt-scanner endpoint.
 * Never fabricates amounts when offline or when a receipt is blurry/unreadable.
 */
export async function scanReceiptImage(params: {
  file: File;
  isOnline: boolean;
}): Promise<ScanReceiptOutcome> {
  const { file, isOnline } = params;

  if (!isOnline) {
    return {
      ok: false,
      error: RECEIPT_SCAN_FALLBACK_TOAST,
    };
  }

  let sanitizedDataUrl: string;
  try {
    sanitizedDataUrl = await sanitizeImageFile(file);
  } catch {
    return {
      ok: false,
      error: RECEIPT_SCAN_FALLBACK_TOAST,
    };
  }

  try {
    const response = await fetch('/api/ai/receipt-scanner', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        imageDataUrl: sanitizedDataUrl,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: RECEIPT_SCAN_FALLBACK_TOAST,
      };
    }

    const payload = (await response.json()) as {
      readable?: unknown;
      unreadableReason?: unknown;
      merchantName?: unknown;
      amount?: unknown;
      currency?: unknown;
      category?: unknown;
      date?: unknown;
      disclaimer?: unknown;
      model?: unknown;
    };

    const readable = Boolean(payload.readable);
    const parsedAmount =
      typeof payload.amount === 'number' && Number.isFinite(payload.amount) && payload.amount > 0
        ? Math.round(payload.amount * 100) / 100
        : null;

    const category = normalizeReceiptCategory(
      typeof payload.category === 'string' ? payload.category : 'Other'
    );

    const rawCurrency =
      typeof payload.currency === 'string' && /^[A-Za-z]{3}$/.test(payload.currency.trim())
        ? payload.currency.trim().toUpperCase()
        : null;

    const rawDate =
      typeof payload.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.date.trim())
        ? payload.date.trim()
        : null;

    const data: ScannedReceiptData = {
      readable: readable && parsedAmount !== null,
      unreadableReason:
        typeof payload.unreadableReason === 'string' && payload.unreadableReason.trim().length > 0
          ? payload.unreadableReason.trim()
          : !readable || parsedAmount === null
            ? 'The receipt photo was too blurry or did not show a clear total amount.'
            : null,
      merchantName:
        typeof payload.merchantName === 'string' ? payload.merchantName.trim().slice(0, 120) : '',
      amount: parsedAmount,
      currency: rawCurrency,
      category,
      mappedCategory: mapReceiptCategoryToExpenseCategory(category),
      date: rawDate,
      source: 'AI Suggestion',
      disclaimer:
        typeof payload.disclaimer === 'string' && payload.disclaimer.trim().length > 0
          ? payload.disclaimer.trim()
          : 'AI Suggestion — please verify the merchant, amount, currency, and category before saving.',
      model: typeof payload.model === 'string' ? payload.model : undefined,
    };

    if (!data.readable) {
      return {
        ok: false,
        data,
        error: RECEIPT_SCAN_FALLBACK_TOAST,
      };
    }

    return {
      ok: true,
      data,
    };
  } catch {
    return {
      ok: false,
      error: RECEIPT_SCAN_FALLBACK_TOAST,
    };
  }
}
