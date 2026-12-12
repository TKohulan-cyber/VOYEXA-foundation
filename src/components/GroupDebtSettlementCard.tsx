import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Scale,
  Wallet,
} from 'lucide-react';
import {
  calculateGroupSettlement,
  formatMoneyWithSymbol,
} from '../lib/debtSettlement';
import { Expense, FxRatesSnapshot, Trip } from '../types/voyexa';

interface GroupDebtSettlementCardProps {
  trip: Trip;
  expenses: Expense[];
  fxRates: FxRatesSnapshot;
  fallbackMemberName?: string;
  onJumpToBudget?: () => void;
  onToast: (message: string) => void;
}

export const GroupDebtSettlementCard: React.FC<GroupDebtSettlementCardProps> = ({
  trip,
  expenses,
  fxRates,
  fallbackMemberName,
  onJumpToBudget,
  onToast,
}) => {
  const [markedIds, setMarkedIds] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const settlement = useMemo(
    () =>
      calculateGroupSettlement({
        trip,
        expenses,
        fxRates,
        fallbackMemberName,
      }),
    [trip, expenses, fxRates, fallbackMemberName]
  );

  const toggleMarkedSettled = (txId: string) => {
    setMarkedIds((prev) => ({
      ...prev,
      [txId]: !prev[txId],
    }));
  };

  const handleCopySummary = async () => {
    const lines = [
      `VOYEXA Settle Up — ${trip.name} (${settlement.baseCurrency})`,
      `Total group spend: ${formatMoneyWithSymbol(settlement.totalSpent, settlement.baseCurrency)} (${formatMoneyWithSymbol(settlement.perPersonShare, settlement.baseCurrency)} / person)`,
      '',
      ...(settlement.transactions.length > 0
        ? settlement.transactions.map((tx, idx) => `${idx + 1}. ${tx.statement}`)
        : ['Everyone is settled up.']),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      onToast('Settle Up summary copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Unable to copy summary on this browser.');
    }
  };

  return (
    <section
      aria-labelledby="voyexa-settle-up-heading"
      className="voyexa-royal-card rounded-2xl p-6 lg:col-span-12"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-[#1E3A63]">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
            <Scale className="h-3.5 w-3.5" />
            Settle Up · Minimum Transfers
          </p>
          <h3
            id="voyexa-settle-up-heading"
            className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#0B1F3B] dark:text-[#F5F7FA]"
          >
            Group Debt Settlement
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Simplifies shared multi-currency expenses into the fewest possible transfers in{' '}
            <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
              {settlement.baseCurrency}
            </span>
            {' · '}100% offline ($0.00).
            {settlement.currenciesConverted.length > 1 && (
              <>
                {' '}
                Converted from {settlement.currenciesConverted.join(', ')}.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onJumpToBudget && (
            <button
              type="button"
              onClick={onJumpToBudget}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-100 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
            >
              <Wallet className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Log Expense
            </button>
          )}
          <button
            type="button"
            disabled={settlement.totalSpent <= 0}
            onClick={() => void handleCopySummary()}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#132E54] active:scale-95 disabled:opacity-45 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Copy Settle Up
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Group Spend
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
            {formatMoneyWithSymbol(settlement.totalSpent, settlement.baseCurrency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Fair Share ({settlement.participantCount}{' '}
            {settlement.participantCount === 1 ? 'member' : 'members'})
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
            {formatMoneyWithSymbol(settlement.perPersonShare, settlement.baseCurrency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FA]/85 p-4 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/75">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Transfers Needed
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            {settlement.transactions.length}
          </p>
        </div>
      </div>

      {/* Main Content Split: Recommended Transfers + Per-Member Net Balances */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Minimum Transactions List */}
        <div className="lg:col-span-7">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recommended Settlement Transfers
          </p>

          {settlement.totalSpent === 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 p-5 text-sm text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70 dark:text-slate-300">
              No group expenses logged yet. Add shared hotel, meal, or transport costs in{' '}
              <strong>Budget &amp; Expenses</strong> and VOYEXA will calculate the minimum transfers
              needed to settle up automatically.
            </div>
          ) : settlement.isSettled ? (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#00D4FF]/35 bg-[#00D4FF]/10 p-5 text-sm font-semibold text-[#0B1F3B] dark:bg-[#00D4FF]/12 dark:text-[#F5F7FA]">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>
                All group balances are even — zero transfers needed.
              </span>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {settlement.transactions.map((tx) => {
                const isDone = Boolean(markedIds[tx.id]);
                return (
                  <div
                    key={tx.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 backdrop-blur-md transition-colors ${
                      isDone
                        ? 'border-[#00D4FF]/45 bg-[#00D4FF]/10 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/12'
                        : 'border-slate-200/80 bg-white/85 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`flex flex-wrap items-center gap-1.5 font-display text-sm font-bold ${
                          isDone
                            ? 'text-slate-500 line-through dark:text-slate-400'
                            : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                        }`}
                      >
                        <span>{tx.fromName}</span>
                        <span className="font-sans text-xs font-medium text-slate-500 dark:text-slate-400">
                          owes
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                        <span>{tx.toName}</span>
                        <span className="ml-1 font-mono text-base font-extrabold tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
                          {tx.formattedAmount}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {tx.statement} · {isDone ? 'Marked paid locally' : 'Pending settlement'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleMarkedSettled(tx.id)}
                      aria-pressed={isDone}
                      className={`voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all active:scale-95 ${
                        isDone
                          ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                          : 'border border-slate-200 bg-[#F5F7FA] text-[#0B1F3B] hover:bg-slate-100 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isDone ? 'Settled' : 'Mark Paid'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Member Net Balances */}
        <div className="lg:col-span-5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Member Net Balances
          </p>
          <div className="mt-3 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-[#F5F7FA]/80 px-4 py-1 dark:divide-[#1E3A63] dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
            {settlement.memberBalances.map((member) => {
              const statusLabel =
                member.netBalance > 0.004
                  ? `Gets back ${formatMoneyWithSymbol(member.netBalance, settlement.baseCurrency)}`
                  : member.netBalance < -0.004
                  ? `Owes ${formatMoneyWithSymbol(member.netBalance, settlement.baseCurrency)}`
                  : 'Settled';

              return (
                <div
                  key={member.memberKey}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {member.memberName}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      Paid {formatMoneyWithSymbol(member.paidAmount, settlement.baseCurrency)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                      member.netBalance > 0.004
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : member.netBalance < -0.004
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
