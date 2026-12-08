import React from 'react';
import { motion } from 'motion/react';
import type { BudgetCategory, CurrencyCode, FinanceTransaction } from '../../types/life';
import { formatMoney } from '../../storage/financeStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { TRANSITION_BASE } from '../../design/motion';
import { CATEGORY_STYLES } from '../calendar/calendarHelpers';

interface SpendingByCategoryChartProps {
  transactions: FinanceTransaction[];
  categories: BudgetCategory[];
  currency: CurrencyCode;
  selectedCategoryId: string | 'all';
  onSelectCategory: (categoryId: string | 'all') => void;
}

export function SpendingByCategoryChart({
  transactions,
  categories,
  currency,
  selectedCategoryId,
  onSelectCategory,
}: SpendingByCategoryChartProps) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalSpend = expenses.reduce((sum, t) => sum + t.amount, 0);

  const totalsByCategory = new Map<string, number>();
  for (const tx of expenses) {
    totalsByCategory.set(tx.categoryId, (totalsByCategory.get(tx.categoryId) ?? 0) + tx.amount);
  }

  const rows = categories
    .map((cat) => ({
      cat,
      spent: totalsByCategory.get(cat.id) ?? 0,
    }))
    .filter((r) => r.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  // Include any uncategorized expenses so total always reconciles 100%
  const knownIds = new Set(categories.map((c) => c.id));
  const otherSpent = expenses
    .filter((t) => !knownIds.has(t.categoryId))
    .reduce((sum, t) => sum + t.amount, 0);

  if (otherSpent > 0) {
    rows.push({
      cat: {
        id: 'other',
        name: 'Other Expenses',
        monthlyLimit: 0,
        colorKey: 'personal',
      },
      spent: otherSpent,
    });
  }

  const maxSpent = rows.reduce((m, r) => Math.max(m, r.spent), 1);

  return (
    <TextmodeFrame className="p-5 flex flex-col justify-between gap-4">
      <SectionHeader
        index="01"
        title="Spending by Category"
        meta={totalSpend > 0 ? `${formatMoney(totalSpend, currency)} total` : 'No expenses'}
        action={
          selectedCategoryId !== 'all' ? (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-base text-[var(--accent)] hover:underline cursor-pointer"
            >
              Clear filter
            </button>
          ) : undefined
        }
      />

      {rows.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            No expenses logged for this month yet.
          </p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Add an expense to see the category breakdown chart.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ cat, spent }) => {
            const sharePct = totalSpend > 0 ? Math.round((spent / totalSpend) * 100) : 0;
            const barRatio = Math.max(0.02, Math.min(1, spent / maxSpent));
            const style = CATEGORY_STYLES[cat.colorKey] ?? CATEGORY_STYLES.money;
            const overLimit = cat.monthlyLimit > 0 && spent > cat.monthlyLimit;
            const isSelected = selectedCategoryId === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onSelectCategory(isSelected ? 'all' : cat.id)
                }
                aria-pressed={isSelected}
                className={`w-full text-left p-2 -mx-2 space-y-1.5 cursor-pointer interactive-transition ${
                  isSelected
                    ? 'bg-[var(--bg-subtle)] outline-1 outline-[var(--border-strong)]'
                    : 'hover:bg-[var(--bg-subtle)]/60'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 shrink-0 ${style.swatchBg}`}
                    />
                    <span className="text-lg text-[var(--text-primary)] truncate leading-none">
                      {cat.name}
                    </span>
                    <span className="text-sm text-[var(--text-muted)] tnum shrink-0">
                      {sharePct}%
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 shrink-0 tnum">
                    <span className="text-lg text-[var(--text-primary)] leading-none">
                      {formatMoney(spent, currency)}
                    </span>
                    {cat.monthlyLimit > 0 && (
                      <span
                        className={`text-sm leading-none ${
                          overLimit ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        / {formatMoney(cat.monthlyLimit, currency)}
                        {overLimit ? ' Over' : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Animated horizontal bar */}
                <div className="w-full h-2.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: barRatio }}
                    transition={TRANSITION_BASE}
                    className={`h-full w-full origin-left ${
                      overLimit ? 'bg-[var(--accent)]' : style.swatchBg
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </TextmodeFrame>
  );
}
