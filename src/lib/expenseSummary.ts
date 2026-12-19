import { Expense } from '../types/voyexa';

export type ExpenseCategory = Expense['category'];

export interface ExpenseCategoryBucket {
  category: ExpenseCategory;
  totalAmount: number;
  count: number;
  averageAmount: number;
  /** Unrounded percentage (0–100) for accurate chart proportions */
  share: number;
  /** Rounded integer percentage (0–100) for display */
  percentage: number;
  color: string;
}

export interface ExpenseCategorySummary {
  totalSpent: number;
  totalCount: number;
  averageExpense: number;
  categories: ExpenseCategoryBucket[];
  topCategory: ExpenseCategoryBucket | null;
  budgetLimit: number;
  remainingBudget: number;
  budgetPercentUsed: number;
  isOverBudget: boolean;
}

/**
 * Distinct, accessible category palette anchored to VOYEXA Navy (#0B1F3B)
 * and Cyan (#00D4FF) with clear contrast in both light and dark modes.
 */
export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Accommodation: '#0B1F3B',
  'Food & Dining': '#00B4D8',
  Transport: '#2563EB',
  Activities: '#0D9488',
  'Gear & Shopping': '#D97706',
  Other: '#64748B',
};

/**
 * Pure aggregator that groups a trip's converted expenses by category,
 * sorted descending by total spend, without mutating input arrays.
 */
export function buildExpenseCategorySummary(
  tripExpenses: Expense[],
  budgetLimit: number
): ExpenseCategorySummary {
  const safeLimit = Number.isFinite(budgetLimit) && budgetLimit > 0 ? budgetLimit : 0;
  const buckets = new Map<ExpenseCategory, { total: number; count: number }>();

  let totalSpent = 0;
  let totalCount = 0;

  for (const exp of tripExpenses) {
    const amount = Number.isFinite(exp.amountConverted) && exp.amountConverted > 0 ? exp.amountConverted : 0;
    if (amount <= 0) continue;
    const prev = buckets.get(exp.category) ?? { total: 0, count: 0 };
    buckets.set(exp.category, {
      total: prev.total + amount,
      count: prev.count + 1,
    });
    totalSpent += amount;
    totalCount += 1;
  }

  const categories: ExpenseCategoryBucket[] = Array.from(buckets.entries())
    .map(([category, { total, count }]) => {
      const share = totalSpent > 0 ? (total / totalSpent) * 100 : 0;
      return {
        category,
        totalAmount: Number(total.toFixed(2)),
        count,
        averageAmount: count > 0 ? Number((total / count).toFixed(2)) : 0,
        share,
        percentage: Math.round(share),
        color: EXPENSE_CATEGORY_COLORS[category] ?? '#64748B',
      };
    })
    .sort((a, b) => b.totalAmount - a.totalAmount || b.count - a.count || a.category.localeCompare(b.category));

  const roundedTotal = Number(totalSpent.toFixed(2));
  const remainingBudget = Number((safeLimit - roundedTotal).toFixed(2));
  const budgetPercentUsed = safeLimit > 0 ? Math.min(999, Math.round((roundedTotal / safeLimit) * 100)) : 0;

  return {
    totalSpent: roundedTotal,
    totalCount,
    averageExpense: totalCount > 0 ? Number((roundedTotal / totalCount).toFixed(2)) : 0,
    categories,
    topCategory: categories[0] ?? null,
    budgetLimit: safeLimit,
    remainingBudget,
    budgetPercentUsed,
    isOverBudget: safeLimit > 0 && roundedTotal > safeLimit,
  };
}
