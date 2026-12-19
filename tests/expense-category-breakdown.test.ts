import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildExpenseCategorySummary,
  EXPENSE_CATEGORY_COLORS,
} from '../src/lib/expenseSummary';
import { Expense } from '../src/types/voyexa';

const ROOT = process.cwd();

function makeExpense(overrides: Partial<Expense> & Pick<Expense, 'id' | 'category' | 'amountConverted'>): Expense {
  return {
    tripId: 'trip-kyoto',
    title: 'Sample Expense',
    amountOriginal: overrides.amountConverted,
    currencyOriginal: 'USD',
    currencyBase: 'USD',
    fxRateUsed: 1,
    fxTimestamp: '2026-12-19T00:00:00.000Z',
    date: '2026-12-19',
    ...overrides,
  };
}

describe('Trip Budget Expense Category Summary Chart & Breakdown', () => {
  it('handles empty expense list gracefully', () => {
    const summary = buildExpenseCategorySummary([], 1200);
    assert.equal(summary.totalSpent, 0);
    assert.equal(summary.totalCount, 0);
    assert.equal(summary.averageExpense, 0);
    assert.equal(summary.categories.length, 0);
    assert.equal(summary.topCategory, null);
    assert.equal(summary.remainingBudget, 1200);
    assert.equal(summary.budgetPercentUsed, 0);
    assert.equal(summary.isOverBudget, false);
  });

  it('groups expenses by category, sorts descending by total, and computes shares, averages, and budget status', () => {
    const expenses: Expense[] = [
      makeExpense({ id: 'e1', category: 'Food & Dining', amountConverted: 45.5 }),
      makeExpense({ id: 'e2', category: 'Food & Dining', amountConverted: 54.5 }),
      makeExpense({ id: 'e3', category: 'Accommodation', amountConverted: 250 }),
      makeExpense({ id: 'e4', category: 'Transport', amountConverted: 50 }),
      makeExpense({ id: 'e5', category: 'Other', amountConverted: 0 }), // ignored non-positive
    ];

    const summary = buildExpenseCategorySummary(expenses, 350);

    assert.equal(summary.totalSpent, 400);
    assert.equal(summary.totalCount, 4);
    assert.equal(summary.averageExpense, 100);
    assert.equal(summary.isOverBudget, true);
    assert.equal(summary.remainingBudget, -50);
    assert.equal(summary.categories.length, 3);

    // Sorted descending by totalAmount
    assert.equal(summary.categories[0].category, 'Accommodation');
    assert.equal(summary.categories[0].totalAmount, 250);
    assert.equal(summary.categories[0].count, 1);
    assert.equal(summary.categories[0].percentage, 63);
    assert.equal(summary.categories[0].color, EXPENSE_CATEGORY_COLORS.Accommodation);

    assert.equal(summary.categories[1].category, 'Food & Dining');
    assert.equal(summary.categories[1].totalAmount, 100);
    assert.equal(summary.categories[1].count, 2);
    assert.equal(summary.categories[1].averageAmount, 50);
    assert.equal(summary.categories[1].percentage, 25);

    assert.equal(summary.categories[2].category, 'Transport');
    assert.equal(summary.categories[2].totalAmount, 50);
    assert.equal(summary.categories[2].percentage, 13);

    assert.equal(summary.topCategory?.category, 'Accommodation');
  });

  it('wires ExpenseCategoryBreakdownCard into TripsView Budget tab with Recharts, dark mode parity, and accessible controls', () => {
    const cardSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ExpenseCategoryBreakdownCard.tsx'),
      'utf8'
    );
    assert.ok(cardSrc.includes('PieChart'));
    assert.ok(cardSrc.includes('BarChart'));
    assert.ok(cardSrc.includes('ResponsiveContainer'));
    assert.ok(cardSrc.includes('buildExpenseCategorySummary'));
    assert.ok(cardSrc.includes('tabular-nums'));
    assert.ok(cardSrc.includes('min-h-[44px]'));
    assert.ok(cardSrc.includes('active:scale-95'));
    assert.ok(cardSrc.includes('dark:'));
    assert.ok(!cardSrc.includes('animate-spin'));
    assert.ok(!cardSrc.includes('border-l-4'));
    assert.ok(cardSrc.includes('Log First Expense'));

    const tripsSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/TripsView.tsx'),
      'utf8'
    );
    assert.ok(tripsSrc.includes('<ExpenseCategoryBreakdownCard'));
    assert.ok(tripsSrc.includes('expenseTitleInputRef'));
  });
});
