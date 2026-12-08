import React, { useEffect, useState } from 'react';
import type {
  FinanceTransaction,
  FinanceTransactionType,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getCurrencySymbol } from '../../storage/financeStore';
import { getTodayKey } from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

export const INCOME_CATEGORIES = [
  { id: 'income_salary', label: 'Salary & Payroll' },
  { id: 'income_freelance', label: 'Freelance & Consulting' },
  { id: 'income_business', label: 'Business' },
  { id: 'income_investments', label: 'Dividends & Interest' },
  { id: 'income_other', label: 'Other Income' },
];

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  initialType?: FinanceTransactionType;
  editingTx?: FinanceTransaction | null;
  onSaved?: (msg: string) => void;
}

export function TransactionModal({
  open,
  onClose,
  initialType = 'expense',
  editingTx = null,
  onSaved,
}: TransactionModalProps) {
  const { data, addTransaction, updateTransaction } = useLifeStore();
  const currency = data.finance.currency;
  const symbol = getCurrencySymbol(currency);

  const [type, setType] = useState<FinanceTransactionType>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTx) {
      setType(editingTx.type);
      setTitle(editingTx.title);
      setAmount(String(editingTx.amount));
      setCategoryId(editingTx.categoryId);
      setDate(editingTx.date);
      setNote(editingTx.note);
    } else {
      setType(initialType);
      setTitle('');
      setAmount('');
      setCategoryId(
        initialType === 'income'
          ? INCOME_CATEGORIES[0].id
          : data.finance.budgetCategories[0]?.id ?? 'cat_food'
      );
      setDate(getTodayKey());
      setNote('');
    }
  }, [open, editingTx, initialType, data.finance.budgetCategories]);

  const handleTypeSwitch = (next: FinanceTransactionType) => {
    setType(next);
    if (next === 'income') {
      if (!INCOME_CATEGORIES.some((c) => c.id === categoryId)) {
        setCategoryId(INCOME_CATEGORIES[0].id);
      }
    } else {
      if (!data.finance.budgetCategories.some((c) => c.id === categoryId)) {
        setCategoryId(data.finance.budgetCategories[0]?.id ?? 'cat_food');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const parsedAmount = Number.parseFloat(amount);
    if (!trimmed) {
      setError('Enter a description for this entry.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Select a date.');
      return;
    }

    if (editingTx) {
      updateTransaction(editingTx.id, {
        type,
        title: trimmed,
        amount: parsedAmount,
        categoryId,
        date,
        note,
      });
      onSaved?.(`Updated "${trimmed}".`);
    } else {
      addTransaction({
        type,
        title: trimmed,
        amount: parsedAmount,
        categoryId,
        date,
        note,
      });
      onSaved?.(
        `Logged ${type === 'income' ? 'income' : 'expense'}: "${trimmed}".`
      );
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTx ? 'Edit Transaction' : 'Log Income or Expense'}
      subtitle="Recorded privately in local storage and reflected in monthly budgets."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type Switcher */}
        <div
          className="grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Transaction type"
        >
          <button
            type="button"
            role="radio"
            aria-checked={type === 'expense'}
            onClick={() => handleTypeSwitch('expense')}
            className={`min-h-[42px] text-lg leading-none cursor-pointer interactive-transition ${
              type === 'expense'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Expense (-)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={type === 'income'}
            onClick={() => handleTypeSwitch('income')}
            className={`min-h-[42px] text-lg leading-none cursor-pointer interactive-transition ${
              type === 'income'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Income (+)
          </button>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="tx-title" className="block text-lg text-[var(--text-secondary)]">
            Description
          </label>
          <input
            id="tx-title"
            type="text"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              type === 'income'
                ? 'e.g., Salary payout, Client invoice'
                : 'e.g., Weekly groceries, Meralco bill'
            }
            className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        {/* Amount + Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="tx-amount" className="block text-lg text-[var(--text-secondary)]">
              Amount ({symbol})
            </label>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (error) setError(null);
              }}
              placeholder="0.00"
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-date" className="block text-lg text-[var(--text-secondary)]">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <label htmlFor="tx-cat" className="block text-lg text-[var(--text-secondary)]">
            Category
          </label>
          <select
            id="tx-cat"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)]"
          >
            {type === 'income'
              ? INCOME_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))
              : data.finance.budgetCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
          </select>
        </div>

        {/* Note */}
        <div className="space-y-1.5">
          <label htmlFor="tx-note" className="block text-lg text-[var(--text-secondary)]">
            Note <span className="text-base text-[var(--text-muted)]">(optional)</span>
          </label>
          <input
            id="tx-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Merchant, account, or reference..."
            className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-base text-[var(--accent-fg)] bg-[var(--accent)] px-3 py-2"
          >
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" type="submit">
            {editingTx ? 'Save changes' : type === 'income' ? 'Add income' : 'Add expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
