import { Expense, FxRatesSnapshot, Trip } from '../types/voyexa';
import { convertCurrencyAmount, formatCurrencyAmount } from './fx';

export interface MemberDebtBalance {
  memberKey: string;
  memberName: string;
  paidAmount: number;
  fairShare: number;
  netBalance: number; // positive = creditor (is owed money), negative = debtor (owes money)
}

export interface SettlementTransaction {
  id: string;
  fromName: string;
  toName: string;
  amount: number;
  currency: string;
  formattedAmount: string;
  statement: string;
}

export interface GroupSettlementSummary {
  baseCurrency: string;
  participantCount: number;
  totalSpent: number;
  perPersonShare: number;
  currenciesConverted: string[];
  memberBalances: MemberDebtBalance[];
  transactions: SettlementTransaction[];
  isSettled: boolean;
}

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'IDR', 'ISK', 'LKR']);

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
  NZD: 'NZ$',
};

export function formatMoneyWithSymbol(amount: number, currency: string): string {
  const cleanCode = (currency || 'USD').toUpperCase();
  const formattedNumber = formatCurrencyAmount(Math.abs(amount), cleanCode);
  const symbol = CURRENCY_SYMBOLS[cleanCode];
  return symbol ? `${symbol}${formattedNumber}` : `${cleanCode} ${formattedNumber}`;
}

function getMinorUnitScale(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has((currency || 'USD').toUpperCase()) ? 1 : 100;
}

/**
 * Resolves an expense amount accurately in the group's base currency.
 * Preserves the exact converted amount when logged in the matching base currency,
 * and converts dynamically via the offline/live FX snapshot whenever currencies differ.
 */
export function resolveExpenseInBaseCurrency(
  expense: Expense,
  baseCurrency: string,
  fxRates: FxRatesSnapshot
): number {
  const target = (baseCurrency || 'USD').toUpperCase();
  const origCurrency = (expense.currencyOriginal || target).toUpperCase();
  const loggedBase = (expense.currencyBase || '').toUpperCase();

  if (origCurrency === target && Number.isFinite(expense.amountOriginal) && expense.amountOriginal >= 0) {
    return expense.amountOriginal;
  }

  if (loggedBase === target && Number.isFinite(expense.amountConverted) && expense.amountConverted >= 0) {
    return expense.amountConverted;
  }

  const { converted } = convertCurrencyAmount(
    expense.amountOriginal,
    origCurrency,
    target,
    fxRates
  );
  return Number.isFinite(converted) && converted >= 0 ? converted : 0;
}

/**
 * Pure, 100% offline Group Debt Settlement engine.
 * Converts multi-currency expenses into the group's base currency, calculates exact
 * integer minor-unit net balances per participant, and matches largest creditors with
 * largest debtors (with exact-pair preference) to produce the minimum set of transfers.
 */
export function calculateGroupSettlement(params: {
  trip: Trip;
  expenses: Expense[];
  fxRates: FxRatesSnapshot;
  fallbackMemberName?: string;
}): GroupSettlementSummary {
  const { trip, expenses, fxRates, fallbackMemberName } = params;
  const baseCurrency = (trip.currency || 'USD').toUpperCase();
  const scale = getMinorUnitScale(baseCurrency);

  const tripExpenses = expenses.filter((e) => e.tripId === trip.id);

  // 1. Build deduplicated participant roster (preserving uid-to-name mapping where available)
  const uidToKey = new Map<string, string>();
  const keyToName = new Map<string, string>();

  const registerMember = (rawName: string, uid?: string): string => {
    const cleanName = rawName.trim() || 'Collaborator';
    if (uid && uidToKey.has(uid)) {
      return uidToKey.get(uid)!;
    }
    const normalized = cleanName.toLowerCase();
    // Check if an existing participant already matches this normalized name
    for (const [existingKey, existingName] of keyToName.entries()) {
      if (existingName.toLowerCase() === normalized) {
        if (uid) uidToKey.set(uid, existingKey);
        return existingKey;
      }
    }
    const key = uid || `name:${normalized}`;
    keyToName.set(key, cleanName);
    if (uid) uidToKey.set(uid, key);
    return key;
  };

  if (Array.isArray(trip.memberNames) && trip.memberNames.length > 0) {
    trip.memberNames.forEach((name, idx) => {
      const uid = trip.memberUids?.[idx];
      registerMember(name, uid);
    });
  } else if (trip.ownerName) {
    registerMember(trip.ownerName, trip.ownerId);
  } else if (fallbackMemberName) {
    registerMember(fallbackMemberName);
  }

  // Ensure any payer recorded on an expense is also part of the roster
  const currenciesSet = new Set<string>();
  const paidMinorByMember = new Map<string, number>();

  for (const exp of tripExpenses) {
    const origCode = (exp.currencyOriginal || baseCurrency).toUpperCase();
    currenciesSet.add(origCode);
    const payerName =
      exp.paidByName?.trim() ||
      trip.ownerName?.trim() ||
      fallbackMemberName?.trim() ||
      'Organizer';
    const memberKey = registerMember(payerName, exp.paidByUid);
    const amountInBase = resolveExpenseInBaseCurrency(exp, baseCurrency, fxRates);
    const minorUnits = Math.round(amountInBase * scale);
    paidMinorByMember.set(memberKey, (paidMinorByMember.get(memberKey) ?? 0) + minorUnits);
  }

  const memberKeys = Array.from(keyToName.keys());
  const participantCount = memberKeys.length;

  let totalMinor = 0;
  for (const val of paidMinorByMember.values()) {
    totalMinor += val;
  }

  if (participantCount <= 1 || totalMinor === 0) {
    const singleBalances: MemberDebtBalance[] = memberKeys.map((key) => {
      const paid = (paidMinorByMember.get(key) ?? 0) / scale;
      const share = participantCount > 0 ? totalMinor / scale / participantCount : 0;
      return {
        memberKey: key,
        memberName: keyToName.get(key) ?? 'Traveller',
        paidAmount: paid,
        fairShare: share,
        netBalance: 0,
      };
    });

    return {
      baseCurrency,
      participantCount,
      totalSpent: totalMinor / scale,
      perPersonShare: participantCount > 0 ? totalMinor / scale / participantCount : 0,
      currenciesConverted: Array.from(currenciesSet).sort(),
      memberBalances: singleBalances,
      transactions: [],
      isSettled: true,
    };
  }

  // 2. Compute exact integer minor-unit shares (distributing any remainder cents fairly so sum(net) === 0)
  const baseShareMinor = Math.floor(totalMinor / participantCount);
  const remainderMinor = totalMinor - baseShareMinor * participantCount;

  // Deterministic ordering by memberName for fair remainder distribution
  const orderedKeys = [...memberKeys].sort((a, b) =>
    (keyToName.get(a) ?? '').localeCompare(keyToName.get(b) ?? '')
  );

  const memberBalances: MemberDebtBalance[] = [];
  const creditors: Array<{ key: string; name: string; amount: number }> = [];
  const debtors: Array<{ key: string; name: string; amount: number }> = [];

  orderedKeys.forEach((key, idx) => {
    const name = keyToName.get(key) ?? 'Collaborator';
    const paidMinor = paidMinorByMember.get(key) ?? 0;
    const shareMinor = baseShareMinor + (idx < remainderMinor ? 1 : 0);
    const netMinor = paidMinor - shareMinor;

    memberBalances.push({
      memberKey: key,
      memberName: name,
      paidAmount: paidMinor / scale,
      fairShare: shareMinor / scale,
      netBalance: netMinor / scale,
    });

    if (netMinor > 0) {
      creditors.push({ key, name, amount: netMinor });
    } else if (netMinor < 0) {
      debtors.push({ key, name, amount: -netMinor });
    }
  });

  // 3. Simplify debts: match exact pairs first, then greedily match largest creditor & largest debtor
  const transactions: SettlementTransaction[] = [];
  let txCounter = 0;

  const pushTx = (fromName: string, toName: string, amountMinor: number) => {
    const amount = amountMinor / scale;
    const formattedAmount = formatMoneyWithSymbol(amount, baseCurrency);
    txCounter += 1;
    transactions.push({
      id: `settle-${txCounter}-${fromName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      fromName,
      toName,
      amount,
      currency: baseCurrency,
      formattedAmount,
      statement: `${fromName} owes ${toName} ${formattedAmount}`,
    });
  };

  // Pass A: Exact-match elimination (guarantees minimum possible transfers when subsets balance)
  for (const debtor of debtors) {
    if (debtor.amount <= 0) continue;
    const exactCreditor = creditors.find((c) => c.amount === debtor.amount && c.amount > 0);
    if (exactCreditor) {
      pushTx(debtor.name, exactCreditor.name, debtor.amount);
      debtor.amount = 0;
      exactCreditor.amount = 0;
    }
  }

  // Pass B: Greedy largest-creditor vs largest-debtor matching
  while (true) {
    const activeCreditors = creditors
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
    const activeDebtors = debtors
      .filter((d) => d.amount > 0)
      .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));

    if (activeCreditors.length === 0 || activeDebtors.length === 0) break;

    const topCreditor = activeCreditors[0];
    const topDebtor = activeDebtors[0];
    const settleMinor = Math.min(topCreditor.amount, topDebtor.amount);

    if (settleMinor <= 0) break;

    pushTx(topDebtor.name, topCreditor.name, settleMinor);
    topCreditor.amount -= settleMinor;
    topDebtor.amount -= settleMinor;
  }

  return {
    baseCurrency,
    participantCount,
    totalSpent: totalMinor / scale,
    perPersonShare: totalMinor / scale / participantCount,
    currenciesConverted: Array.from(currenciesSet).sort(),
    memberBalances,
    transactions,
    isSettled: transactions.length === 0,
  };
}
