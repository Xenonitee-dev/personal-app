import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  FinanceTransaction,
  FinanceTransactionType,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeNetWorthSummary,
  formatMoney,
  formatMonthKeyLabel,
  getCurrencySymbol,
  getMonthKey,
  shiftMonthKeyYYYYMM,
} from '../../storage/financeStore';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { CATEGORY_STYLES } from '../calendar/calendarHelpers';
import { SpendingByCategoryChart } from './SpendingByCategoryChart';
import { SavingsOverTimeChart } from './SavingsOverTimeChart';
import { INCOME_CATEGORIES, TransactionModal } from './TransactionModal';
import { BudgetsPanel } from './BudgetsPanel';
import { SavingsGoalsPanel } from './SavingsGoalsPanel';
import { DebtTrackerPanel } from './DebtTrackerPanel';
import { BillsSubscriptionsPanel } from './BillsSubscriptionsPanel';
import { NetWorthPanel } from './NetWorthPanel';

type FinanceSection = 'all' | 'cashflow' | 'budgets' | 'savings' | 'bills' | 'networth';

const SECTION_TABS: { id: FinanceSection; label: string }[] = [
  { id: 'all', label: 'Overview' },
  { id: 'cashflow', label: 'Cashflow' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'savings', label: 'Savings & Debt' },
  { id: 'bills', label: 'Bills & Subs' },
  { id: 'networth', label: 'Net Worth' },
];

interface FinanceViewProps {
  onNavigateCalendar: () => void;
  onOpenSettings: () => void;
}

export function FinanceView({
  onNavigateCalendar,
  onOpenSettings,
}: FinanceViewProps) {
  const { data, deleteTransaction, restoreDeletedTransaction } = useLifeStore();
  const { finance } = data;
  const { currency, transactions, budgetCategories, savingsHistory } = finance;
  const symbol = getCurrencySymbol(currency);

  const currentMonthKey = getMonthKey(getTodayKey());
  const [activeMonth, setActiveMonth] = useState<string>(currentMonthKey);
  const [activeSection, setActiveSection] = useState<FinanceSection>('all');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | FinanceTransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | 'all'>('all');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<FinanceTransactionType>('expense');
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [deletedTx, setDeletedTx] = useState<FinanceTransaction | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const ms = deletedTx ? 6500 : 4000;
    const id = window.setTimeout(() => {
      setFeedback(null);
      setDeletedTx(null);
    }, ms);
    return () => window.clearTimeout(id);
  }, [feedback, deletedTx]);

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((tx) => getMonthKey(tx.date) === activeMonth)
        .sort((a, b) => {
          const cmp = b.date.localeCompare(a.date);
          if (cmp !== 0) return cmp;
          return b.createdAt.localeCompare(a.createdAt);
        }),
    [transactions, activeMonth]
  );

  const monthIncome = useMemo(
    () =>
      monthTransactions
        .filter((tx) => tx.type === 'income')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions]
  );

  const monthExpenses = useMemo(
    () =>
      monthTransactions
        .filter((tx) => tx.type === 'expense')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions]
  );

  const monthNet = monthIncome - monthExpenses;
  const savingsRatePct =
    monthIncome > 0 ? Math.round((monthNet / monthIncome) * 100) : 0;

  const totalMonthlyBudget = useMemo(
    () => budgetCategories.reduce((sum, c) => sum + c.monthlyLimit, 0),
    [budgetCategories]
  );
  const budgetUsagePct =
    totalMonthlyBudget > 0 ? Math.round((monthExpenses / totalMonthlyBudget) * 100) : 0;

  const netWorthSummary = useMemo(() => computeNetWorthSummary(finance), [finance]);

  const heroIntensity = useMemo(() => {
    if (monthIncome <= 0) return 0.35;
    return Math.max(0.25, Math.min(1, 0.35 + Math.max(0, savingsRatePct) / 100));
  }, [monthIncome, savingsRatePct]);

  const categoryLookup = useMemo(() => {
    const map = new Map<string, { label: string; swatchBg: string }>();
    for (const c of budgetCategories) {
      const style = CATEGORY_STYLES[c.colorKey] ?? CATEGORY_STYLES.money;
      map.set(c.id, { label: c.name, swatchBg: style.swatchBg });
    }
    for (const inc of INCOME_CATEGORIES) {
      map.set(inc.id, { label: inc.label, swatchBg: 'bg-[var(--success)]' });
    }
    return map;
  }, [budgetCategories]);

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((tx) => {
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'other') {
          if (tx.type !== 'expense') return false;
          if (budgetCategories.some((c) => c.id === tx.categoryId)) return false;
        } else if (tx.categoryId !== categoryFilter) {
          return false;
        }
      }
      return true;
    });
  }, [monthTransactions, txTypeFilter, categoryFilter, budgetCategories]);

  const openLogModal = (type: FinanceTransactionType) => {
    setEditingTx(null);
    setTxModalType(type);
    setTxModalOpen(true);
  };

  const openEditModal = (tx: FinanceTransaction) => {
    setEditingTx(tx);
    setTxModalType(tx.type);
    setTxModalOpen(true);
  };

  const handleDeleteTx = (tx: FinanceTransaction) => {
    deleteTransaction(tx.id);
    setDeletedTx(tx);
    setFeedback(`Deleted "${tx.title}" (${formatMoney(tx.amount, currency)}).`);
  };

  const handleUndoDelete = () => {
    if (!deletedTx) return;
    restoreDeletedTransaction(deletedTx);
    setFeedback(`Restored "${deletedTx.title}".`);
    setDeletedTx(null);
  };

  const showFeedback = (msg: string) => {
    setDeletedTx(null);
    setFeedback(msg);
  };

  const activeCategoryName =
    categoryFilter === 'all'
      ? null
      : categoryFilter === 'other'
        ? 'Other Expenses'
        : categoryLookup.get(categoryFilter)?.label ?? 'Category';

  return (
    <div className="space-y-5">
      {/* Unified ASCII Hero Banner */}
      <AsciiHeroBanner
        kicker="MONEY // CASHFLOW, BUDGETS & NET WORTH"
        title="Finance"
        italicSuffix={`${symbol} ${currency}`}
        intensity={heroIntensity}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={onOpenSettings}
              aria-label={`Change currency (currently ${currency})`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>
                {symbol} {currency}
              </span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => openLogModal('expense')}
            >
              <Plus className="w-4 h-4" />
              <span>Log entry</span>
            </Button>
          </div>
        }
      />

      {/* 4-Column Financial Snapshot Strip */}
      <TextmodeFrame className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]">
        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-base text-[var(--text-muted)]">Monthly Income</p>
          <p className="text-3xl leading-none text-[var(--success)] tnum">
            +{formatMoney(monthIncome, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum">
            {monthTransactions.filter((t) => t.type === 'income').length} entries ·{' '}
            {formatMonthKeyLabel(activeMonth, true)}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <p className="text-base text-[var(--text-muted)]">Monthly Expenses</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
            -{formatMoney(monthExpenses, currency)}
          </p>
          <ProgressBar
            value={Math.min(100, budgetUsagePct)}
            label="Overall monthly budget usage"
            accent={budgetUsagePct >= 85}
          />
          <p className="text-sm text-[var(--text-muted)] tnum">
            {budgetUsagePct}% of {formatMoney(totalMonthlyBudget, currency)} budget
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-base text-[var(--text-muted)]">Net Cashflow</p>
          <p
            className={`text-3xl leading-none tnum ${
              monthNet >= 0 ? 'text-[var(--text-primary)]' : 'text-[var(--accent)]'
            }`}
          >
            {monthNet >= 0 ? '+' : ''}
            {formatMoney(monthNet, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum">
            {monthIncome > 0 ? `${savingsRatePct}% savings rate` : 'Log income to calculate rate'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1 bg-[var(--bg-subtle)]/40">
          <p className="text-base text-[var(--text-muted)]">Net Worth</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
            {formatMoney(netWorthSummary.netWorth, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum">
            {formatMoney(netWorthSummary.totalAssets, currency, { compact: true })} assets ·{' '}
            {formatMoney(netWorthSummary.totalLiabilities, currency, { compact: true })} debt
          </p>
        </div>
      </TextmodeFrame>

      {/* Month Switcher & Section Tabs */}
      <TextmodeFrame className="p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Month Navigation */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
            <button
              type="button"
              onClick={() => setActiveMonth((m) => shiftMonthKeyYYYYMM(m, -1))}
              aria-label="Previous month"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveMonth(currentMonthKey)}
              className="min-h-[40px] px-3 text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              This month
            </button>
            <button
              type="button"
              onClick={() => setActiveMonth((m) => shiftMonthKeyYYYYMM(m, 1))}
              aria-label="Next month"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="text-xl text-[var(--text-primary)] tnum">
            {formatMonthKeyLabel(activeMonth)}
          </span>
        </div>

        {/* Section Sub-Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Finance sections"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setActiveSection(tab.id)}
                className={`min-h-[38px] px-3 text-base leading-none border cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {tab.label}
              </motion.button>
            );
          })}
        </div>
      </TextmodeFrame>

      {/* Live Feedback Strip with Undo for Deleted Transactions */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-base">{feedback}</span>
            <div className="flex items-center gap-2">
              {deletedTx && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="min-h-[32px] px-2.5 border border-[var(--invert-fg)]/40 text-sm inline-flex items-center gap-1.5 hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer interactive-transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setDeletedTx(null);
                }}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Finance Content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSection}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-5"
        >
          {/* Charts & Transaction Ledger */}
          {(activeSection === 'all' || activeSection === 'cashflow') && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <SpendingByCategoryChart
                  transactions={monthTransactions}
                  categories={budgetCategories}
                  currency={currency}
                  selectedCategoryId={categoryFilter}
                  onSelectCategory={(catId) => {
                    setCategoryFilter(catId);
                    if (catId !== 'all') setTxTypeFilter('expense');
                  }}
                />
                <SavingsOverTimeChart history={savingsHistory} currency={currency} />
              </div>

              {/* Income & Expense Ledger */}
              <TextmodeFrame className="p-5 space-y-4">
                <SectionHeader
                  index="TX"
                  title="Income & Expense Ledger"
                  meta={`${filteredTransactions.length} of ${monthTransactions.length} entries in ${formatMonthKeyLabel(
                    activeMonth
                  )}`}
                  action={
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openLogModal('income')}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Income</span>
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openLogModal('expense')}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Expense</span>
                      </Button>
                    </div>
                  }
                />

                {/* Filter Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                  <div
                    className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                    role="group"
                    aria-label="Filter transactions by type"
                  >
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'income', label: 'Income' },
                        { id: 'expense', label: 'Expenses' },
                      ] as const
                    ).map((opt) => {
                      const active = txTypeFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setTxTypeFilter(opt.id);
                            if (opt.id === 'income') setCategoryFilter('all');
                          }}
                          className={`min-h-[36px] px-3 text-base leading-none cursor-pointer interactive-transition ${
                            active
                              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {activeCategoryName && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="min-h-[34px] px-2.5 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                    >
                      <span>Category: {activeCategoryName}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {filteredTransactions.length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
                    <p className="text-lg text-[var(--text-secondary)]">
                      No matching entries for {formatMonthKeyLabel(activeMonth)}.
                    </p>
                    <p className="text-base text-[var(--text-muted)] mt-1">
                      Log an income or expense above, or switch months to inspect earlier history.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {filteredTransactions.map((tx) => {
                      const catInfo = categoryLookup.get(tx.categoryId) ?? {
                        label: tx.type === 'income' ? 'Income' : 'Other',
                        swatchBg:
                          tx.type === 'income'
                            ? 'bg-[var(--success)]'
                            : 'bg-[var(--text-muted)]',
                      };
                      return (
                        <li
                          key={tx.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 text-sm text-[var(--text-muted)]">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 shrink-0 ${catInfo.swatchBg}`}
                                />
                                <span className="text-[var(--text-secondary)]">
                                  {catInfo.label}
                                </span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tnum">{formatShortDate(tx.date)}</span>
                            </div>
                            <p className="text-xl leading-tight text-[var(--text-primary)]">
                              {tx.title}
                            </p>
                            {tx.note && (
                              <p className="text-sm text-[var(--text-muted)]">{tx.note}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-2xl leading-none tnum mr-2 ${
                                tx.type === 'income'
                                  ? 'text-[var(--success)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {tx.type === 'income' ? '+' : '-'}
                              {formatMoney(tx.amount, currency)}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${tx.title}`}
                              onClick={() => openEditModal(tx)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${tx.title}`}
                              onClick={() => handleDeleteTx(tx)}
                              className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </TextmodeFrame>
            </>
          )}

          {/* Monthly Budgets */}
          {(activeSection === 'all' || activeSection === 'budgets') && (
            <BudgetsPanel
              monthTransactions={monthTransactions}
              onFeedback={showFeedback}
            />
          )}

          {/* Savings Goals & Debt Tracker */}
          {(activeSection === 'all' || activeSection === 'savings') && (
            <div className="space-y-5">
              <SavingsGoalsPanel onFeedback={showFeedback} />
              <DebtTrackerPanel onFeedback={showFeedback} />
            </div>
          )}

          {/* Bills, Paydays & Subscriptions */}
          {(activeSection === 'all' || activeSection === 'bills') && (
            <BillsSubscriptionsPanel
              onNavigateCalendar={onNavigateCalendar}
              onFeedback={showFeedback}
            />
          )}

          {/* Net Worth Snapshot */}
          {(activeSection === 'all' || activeSection === 'networth') && (
            <NetWorthPanel onFeedback={showFeedback} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Log / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        initialType={txModalType}
        editingTx={editingTx}
        onSaved={showFeedback}
      />
    </div>
  );
}
