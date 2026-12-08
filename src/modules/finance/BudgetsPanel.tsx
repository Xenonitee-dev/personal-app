import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  CALENDAR_CATEGORIES,
  type CalendarCategory,
  type FinanceTransaction,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatMoney, getCurrencySymbol } from '../../storage/financeStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';
import { CATEGORY_STYLES } from '../calendar/calendarHelpers';

interface BudgetsPanelProps {
  monthTransactions: FinanceTransaction[];
  onFeedback: (msg: string) => void;
}

export function BudgetsPanel({ monthTransactions, onFeedback }: BudgetsPanelProps) {
  const { data, addBudgetCategory, updateBudgetCategory, deleteBudgetCategory } =
    useLifeStore();
  const { currency, budgetCategories } = data.finance;
  const symbol = getCurrencySymbol(currency);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLimit, setNewLimit] = useState('');
  const [newColor, setNewColor] = useState<CalendarCategory>('money');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editLimit, setEditLimit] = useState('');
  const [editColor, setEditColor] = useState<CalendarCategory>('money');

  const spentByCategory = new Map<string, number>();
  for (const tx of monthTransactions) {
    if (tx.type === 'expense') {
      spentByCategory.set(
        tx.categoryId,
        (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount
      );
    }
  }

  const totalBudget = budgetCategories.reduce((s, c) => s + c.monthlyLimit, 0);
  const totalBudgetedSpend = budgetCategories.reduce(
    (s, c) => s + (spentByCategory.get(c.id) ?? 0),
    0
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    const limit = Number.parseFloat(newLimit);
    if (!trimmed || !Number.isFinite(limit) || limit <= 0) return;
    addBudgetCategory({ name: trimmed, monthlyLimit: limit, colorKey: newColor });
    setNewName('');
    setNewLimit('');
    setShowAdd(false);
    onFeedback(`Added budget category "${trimmed}" (${formatMoney(limit, currency)}/mo).`);
  };

  const saveEdit = (id: string) => {
    const trimmed = editName.trim();
    const limit = Number.parseFloat(editLimit);
    if (!trimmed || !Number.isFinite(limit) || limit <= 0) return;
    updateBudgetCategory(id, { name: trimmed, monthlyLimit: limit, colorKey: editColor });
    setEditingId(null);
    onFeedback(`Updated budget "${trimmed}".`);
  };

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="03"
        title="Monthly Budget Limits"
        meta={`${formatMoney(totalBudgetedSpend, currency)} / ${formatMoney(totalBudget, currency)}`}
        action={
          <Button
            variant={showAdd ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'Add category'}</span>
          </Button>
        }
      />

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="p-4 surface-subtle grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-5 space-y-1">
            <label htmlFor="bud-name" className="block text-sm text-[var(--text-muted)]">
              Category Name
            </label>
            <input
              id="bud-name"
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Dining Out, Pets"
              className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="bud-limit" className="block text-sm text-[var(--text-muted)]">
              Monthly Limit ({symbol})
            </label>
            <input
              id="bud-limit"
              type="number"
              min="1"
              step="100"
              value={newLimit}
              onChange={(e) => setNewLimit(e.target.value)}
              placeholder="5000"
              className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="bud-color" className="block text-sm text-[var(--text-muted)]">
              Accent
            </label>
            <select
              id="bud-color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value as CalendarCategory)}
              className="w-full min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            >
              {CALENDAR_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="w-full min-h-[40px]"
              disabled={!newName.trim() || !newLimit}
            >
              Save
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {budgetCategories.map((cat) => {
          const spent = spentByCategory.get(cat.id) ?? 0;
          const pct =
            cat.monthlyLimit > 0 ? Math.round((spent / cat.monthlyLimit) * 100) : 0;
          const remaining = cat.monthlyLimit - spent;
          const over = remaining < 0;
          const style = CATEGORY_STYLES[cat.colorKey] ?? CATEGORY_STYLES.money;
          const isEditing = editingId === cat.id;

          return (
            <div
              key={cat.id}
              className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-2.5"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Edit budget category name"
                      className="min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
                    />
                    <input
                      type="number"
                      min="1"
                      step="100"
                      value={editLimit}
                      onChange={(e) => setEditLimit(e.target.value)}
                      aria-label="Edit monthly limit"
                      className="min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value as CalendarCategory)}
                      aria-label="Edit category color"
                      className="min-h-[36px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)]"
                    >
                      {CALENDAR_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <Button variant="primary" size="sm" onClick={() => saveEdit(cat.id)}>
                        <Check className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 shrink-0 ${style.swatchBg}`}
                        />
                        <h3 className="text-xl leading-none text-[var(--text-primary)] truncate">
                          {cat.name}
                        </h3>
                      </div>
                      <p className="text-sm text-[var(--text-muted)] tnum mt-1">
                        {formatMoney(spent, currency)} spent of{' '}
                        {formatMoney(cat.monthlyLimit, currency)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${cat.name} budget`}
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditName(cat.name);
                          setEditLimit(String(cat.monthlyLimit));
                          setEditColor(cat.colorKey);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      {budgetCategories.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${cat.name} budget`}
                          onClick={() => {
                            deleteBudgetCategory(cat.id);
                            onFeedback(`Removed budget "${cat.name}".`);
                          }}
                          className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <ProgressBar
                    value={Math.min(100, pct)}
                    label={`${cat.name} monthly budget usage`}
                    accent={over || pct >= 85}
                    showBlocks
                    blockCount={12}
                  />

                  <div className="flex items-center justify-between text-sm tnum">
                    <span className={over ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                      {over
                        ? `Over budget by ${formatMoney(Math.abs(remaining), currency)}`
                        : `${formatMoney(remaining, currency)} left`}
                    </span>
                    <span className={over ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}>
                      {pct}%
                    </span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </TextmodeFrame>
  );
}
