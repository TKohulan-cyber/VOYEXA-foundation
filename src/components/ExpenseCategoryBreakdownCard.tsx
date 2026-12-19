import React, { useMemo, useState } from 'react';
import { BarChart3, ListOrdered, PieChart as PieChartIcon, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildExpenseCategorySummary,
  ExpenseCategory,
} from '../lib/expenseSummary';
import { Expense } from '../types/voyexa';

type BreakdownViewMode = 'donut' | 'bar' | 'list';

interface ExpenseCategoryBreakdownCardProps {
  currency: string;
  budgetLimit: number;
  tripExpenses: Expense[];
  onFocusLogExpense?: () => void;
  children?: React.ReactNode;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0B1F3B',
  borderColor: 'rgba(0, 212, 255, 0.35)',
  borderRadius: '12px',
  color: '#F5F7FA',
  fontSize: '12px',
  padding: '8px 12px',
  boxShadow: '0 10px 24px -8px rgba(11, 31, 59, 0.45)',
};

function formatCompactMoney(currency: string, value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${currency} ${(value / 1000).toFixed(1)}k`;
  }
  return `${currency} ${value.toFixed(0)}`;
}

export const ExpenseCategoryBreakdownCard: React.FC<ExpenseCategoryBreakdownCardProps> = ({
  currency,
  budgetLimit,
  tripExpenses,
  onFocusLogExpense,
  children,
}) => {
  const [viewMode, setViewMode] = useState<BreakdownViewMode>('donut');
  const [activeCategory, setActiveCategory] = useState<ExpenseCategory | null>(null);

  const summary = useMemo(
    () => buildExpenseCategorySummary(tripExpenses, budgetLimit),
    [tripExpenses, budgetLimit]
  );

  const selectedBucket = useMemo(
    () =>
      activeCategory
        ? summary.categories.find((c) => c.category === activeCategory) ?? null
        : null,
    [activeCategory, summary.categories]
  );

  return (
    <section
      aria-label="Expense category summary chart and breakdown"
      className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#1E3A63] dark:bg-[#112A4D]"
    >
      {/* Header + Segmented View Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Category Breakdown &amp; Monthly Insights
          </h3>
          {summary.totalCount > 0 ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{summary.categories.length} {summary.categories.length === 1 ? 'category' : 'categories'}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{summary.totalCount} {summary.totalCount === 1 ? 'expense' : 'expenses'}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">
                Avg {currency} {summary.averageExpense.toFixed(2)}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Expenses grouped by category in {currency}
            </p>
          )}
        </div>

        {summary.categories.length > 0 && (
          <div
            role="tablist"
            aria-label="Breakdown chart mode"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0E2444]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'donut'}
              aria-label="Donut chart view"
              onClick={() => setViewMode('donut')}
              className={`inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                viewMode === 'donut'
                  ? 'bg-white text-[#0B1F3B] shadow-xs dark:bg-[#193B6B] dark:text-[#00D4FF]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <PieChartIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'bar'}
              aria-label="Bar chart view"
              onClick={() => setViewMode('bar')}
              className={`inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                viewMode === 'bar'
                  ? 'bg-white text-[#0B1F3B] shadow-xs dark:bg-[#193B6B] dark:text-[#00D4FF]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              aria-label="List breakdown view"
              onClick={() => setViewMode('list')}
              className={`inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                viewMode === 'list'
                  ? 'bg-white text-[#0B1F3B] shadow-xs dark:bg-[#193B6B] dark:text-[#00D4FF]'
                  : 'text-slate-600 hover:text-[#0B1F3B] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <ListOrdered className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {summary.categories.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center dark:border-[#1E3A63] dark:bg-[#0E2444]/60">
          <PieChartIcon className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
          <p className="mt-2 text-sm font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">
            Log expenses to see category splits.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Your Donut and Bar spending charts will appear here as soon as you record an expense.
          </p>
          {onFocusLogExpense && (
            <button
              type="button"
              onClick={onFocusLogExpense}
              className="voyexa-tap mt-3 inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
            >
              <Plus className="h-3.5 w-3.5" />
              Log First Expense
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Interactive Chart Area */}
          {viewMode === 'donut' && (
            <div className="relative h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.categories}
                    dataKey="totalAmount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={summary.categories.length > 1 ? 2 : 0}
                    stroke="transparent"
                    onMouseEnter={(_, idx) => {
                      const entry = summary.categories[idx];
                      if (entry) setActiveCategory(entry.category);
                    }}
                    onMouseLeave={() => setActiveCategory(null)}
                    onClick={(_, idx) => {
                      const entry = summary.categories[idx];
                      if (!entry) return;
                      setActiveCategory((prev) =>
                        prev === entry.category ? null : entry.category
                      );
                    }}
                  >
                    {summary.categories.map((entry) => {
                      const dimmed =
                        activeCategory !== null && activeCategory !== entry.category;
                      return (
                        <Cell
                          key={entry.category}
                          fill={entry.color}
                          fillOpacity={dimmed ? 0.35 : 1}
                          className="cursor-pointer transition-opacity duration-200"
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => {
                      const num = Number(Array.isArray(value) ? value[0] : (value ?? 0));
                      const bucket = summary.categories.find((c) => c.category === String(name));
                      const pctLabel = bucket ? ` (${bucket.percentage}%)` : '';
                      return [`${currency} ${num.toFixed(2)}${pctLabel}`, String(name)];
                    }}
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: '#F5F7FA' }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Metric Readout */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="max-w-[104px] truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {selectedBucket ? selectedBucket.category : 'Total Spent'}
                </span>
                <span className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {formatCompactMoney(
                    currency,
                    selectedBucket ? selectedBucket.totalAmount : summary.totalSpent
                  )}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                  {selectedBucket
                    ? `${selectedBucket.percentage}% share`
                    : summary.isOverBudget
                    ? 'Over cap'
                    : `${summary.budgetPercentUsed}% of cap`}
                </span>
              </div>
            </div>
          )}

          {viewMode === 'bar' && (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.categories}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#CBD5E1"
                    opacity={0.35}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={(v) => formatCompactMoney(currency, Number(v))}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={102}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(0, 212, 255, 0.08)' }}
                    formatter={(value, _name, item) => {
                      const num = Number(Array.isArray(value) ? value[0] : (value ?? 0));
                      const payload = item?.payload as { percentage?: number; count?: number } | undefined;
                      const detail = payload
                        ? ` · ${payload.percentage}% (${payload.count} ${payload.count === 1 ? 'item' : 'items'})`
                        : '';
                      return [`${currency} ${num.toFixed(2)}${detail}`, 'Total'];
                    }}
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: '#F5F7FA' }}
                  />
                  <Bar
                    dataKey="totalAmount"
                    radius={[0, 6, 6, 0]}
                    barSize={18}
                    onClick={(_data, idx) => {
                      const entry = summary.categories[idx];
                      if (!entry) return;
                      setActiveCategory((prev) => (prev === entry.category ? null : entry.category));
                    }}
                  >
                    {summary.categories.map((entry) => {
                      const dimmed =
                        activeCategory !== null && activeCategory !== entry.category;
                      return (
                        <Cell
                          key={entry.category}
                          fill={entry.color}
                          fillOpacity={dimmed ? 0.35 : 1}
                          className="cursor-pointer transition-opacity duration-200"
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top Category Quiet Metadata Line */}
          {summary.topCategory && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 py-2.5 text-xs dark:border-[#1E3A63]">
              <span className="text-slate-500 dark:text-slate-400">
                {selectedBucket ? 'Selected' : 'Top category'}:{' '}
                <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {(selectedBucket ?? summary.topCategory).category}
                </span>
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#0B1F3B] dark:text-[#00D4FF]">
                {currency} {(selectedBucket ?? summary.topCategory).totalAmount.toFixed(2)} (
                {(selectedBucket ?? summary.topCategory).percentage}%)
              </span>
            </div>
          )}

          {/* Interactive Category Breakdown List */}
          <div className="divide-y divide-slate-100 dark:divide-[#1E3A63]">
            {summary.categories.map((bucket) => {
              const isSelected = activeCategory === bucket.category;
              return (
                <button
                  key={bucket.category}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) =>
                      prev === bucket.category ? null : bucket.category
                    )
                  }
                  className={`flex min-h-[44px] w-full flex-col justify-center gap-1.5 rounded-lg px-2 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF] ${
                    isSelected
                      ? 'bg-[#00D4FF]/10 dark:bg-[#00D4FF]/12'
                      : 'hover:bg-slate-50 dark:hover:bg-[#0E2444]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: bucket.color }}
                      />
                      <span className="truncate text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                        {bucket.category}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        · {bucket.count} {bucket.count === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                      {currency} {bucket.totalAmount.toFixed(2)}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        ({bucket.percentage}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0E2444]">
                    <div
                      className="h-full rounded-full transition-all duration-300 ease-out"
                      style={{
                        width: `${Math.max(bucket.share, 2)}%`,
                        backgroundColor: bucket.color,
                      }}
                    />
                  </div>
                  {isSelected && (
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-300">
                      Average per expense: {currency} {bucket.averageAmount.toFixed(2)}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {children}
    </section>
  );
};
