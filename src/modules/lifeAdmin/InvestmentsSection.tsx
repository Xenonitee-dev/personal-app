import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { InvestmentAccountItem, InvestmentAssetClass } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import {
  INVESTMENT_ASSET_CLASSES,
  computePortfolioSummary,
} from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Modal } from '../../components/ui/Modal';
import { TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface InvestmentsSectionProps {
  onNavigateCalendar: () => void;
}

const ALLOCATION_SWATCHES = [
  'bg-[var(--accent)]',
  'bg-[var(--cat-learning)]',
  'bg-[var(--cat-health)]',
  'bg-[var(--cat-money)]',
  'bg-[var(--cat-personal)]',
  'bg-[var(--invert-bg)]',
];

const EMPTY_FORM = {
  name: '',
  assetClass: 'Index Funds / ETFs' as InvestmentAssetClass,
  institution: '',
  investedAmount: '',
  currentValue: '',
  monthlyContribution: '',
  targetAllocationPct: '',
  rebalanceDate: '',
  notes: '',
  showOnCalendar: true,
};

export function InvestmentsSection({ onNavigateCalendar }: InvestmentsSectionProps) {
  const {
    data,
    addInvestmentAccount,
    updateInvestmentAccount,
    deleteInvestmentAccount,
    restoreInvestmentAccount,
    updateRetirementPlan,
  } = useLifeStore();

  const currency = data.finance.currency;
  const plan = data.lifeAdmin.retirementPlan;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InvestmentAccountItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedItem, setDeletedItem] = useState<InvestmentAccountItem | null>(null);

  // Editable Retirement Plan local state
  const [planDraft, setPlanDraft] = useState({
    targetAmount: String(plan.targetAmount),
    currentAge: String(plan.currentAge),
    targetAge: String(plan.targetAge),
    expectedAnnualReturnPct: String(plan.expectedAnnualReturnPct),
    monthlyContributionGoal: String(plan.monthlyContributionGoal),
    notes: plan.notes,
  });
  const [planSavedToast, setPlanSavedToast] = useState(false);

  useEffect(() => {
    setPlanDraft({
      targetAmount: String(plan.targetAmount),
      currentAge: String(plan.currentAge),
      targetAge: String(plan.targetAge),
      expectedAnnualReturnPct: String(plan.expectedAnnualReturnPct),
      monthlyContributionGoal: String(plan.monthlyContributionGoal),
      notes: plan.notes,
    });
  }, [plan]);

  const summary = useMemo(
    () => computePortfolioSummary(data.lifeAdmin.investments, plan),
    [data.lifeAdmin.investments, plan]
  );

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (inv: InvestmentAccountItem) => {
    setEditing(inv);
    setForm({
      name: inv.name,
      assetClass: inv.assetClass,
      institution: inv.institution,
      investedAmount: String(inv.investedAmount),
      currentValue: String(inv.currentValue),
      monthlyContribution: String(inv.monthlyContribution),
      targetAllocationPct:
        inv.targetAllocationPct !== null ? String(inv.targetAllocationPct) : '',
      rebalanceDate: inv.rebalanceDate,
      notes: inv.notes,
      showOnCalendar: inv.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmitHolding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name,
      assetClass: form.assetClass,
      institution: form.institution,
      investedAmount: Math.max(0, Number(form.investedAmount) || 0),
      currentValue: Math.max(0, Number(form.currentValue) || 0),
      monthlyContribution: Math.max(0, Number(form.monthlyContribution) || 0),
      targetAllocationPct:
        form.targetAllocationPct.trim() === ''
          ? null
          : Math.min(100, Math.max(0, Number(form.targetAllocationPct) || 0)),
      rebalanceDate: form.rebalanceDate,
      notes: form.notes,
      showOnCalendar: form.showOnCalendar,
    };
    if (editing) {
      updateInvestmentAccount(editing.id, payload);
    } else {
      addInvestmentAccount(payload);
    }
    setModalOpen(false);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    updateRetirementPlan({
      targetAmount: Math.max(0, Number(planDraft.targetAmount) || 0),
      currentAge: Math.max(1, Math.min(100, Number(planDraft.currentAge) || 28)),
      targetAge: Math.max(1, Math.min(110, Number(planDraft.targetAge) || 60)),
      expectedAnnualReturnPct: Math.max(
        0,
        Math.min(30, Number(planDraft.expectedAnnualReturnPct) || 0)
      ),
      monthlyContributionGoal: Math.max(
        0,
        Number(planDraft.monthlyContributionGoal) || 0
      ),
      notes: planDraft.notes,
    });
    setPlanSavedToast(true);
    window.setTimeout(() => setPlanSavedToast(false), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Portfolio KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Portfolio Value
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {formatMoney(summary.totalValue, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
            Cost basis: {formatMoney(summary.totalInvested, currency)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Total Gain / Loss
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              summary.totalGain >= 0 ? 'text-[var(--cat-health)]' : 'text-[var(--accent)]'
            }`}
          >
            {summary.totalGain >= 0 ? '+' : ''}
            {formatMoney(summary.totalGain, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
            {summary.gainPct >= 0 ? '+' : ''}
            {summary.gainPct}% cumulative return
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Monthly Contribution
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {formatMoney(summary.totalMonthlyContribution, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
            Plan target: {formatMoney(plan.monthlyContributionGoal, currency)}/mo
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Projected at Age {plan.targetAge}
          </p>
          <p className="text-3xl text-[var(--accent)] tnum mt-1">
            {formatMoney(summary.projectedAtRetirement, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
            {summary.yearsToRetirement} yrs @ {plan.expectedAnnualReturnPct}%/yr
          </p>
        </div>
      </TextmodeFrame>

      {/* Undo Banner */}
      <AnimatePresence>
        {deletedItem && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">Removed "{deletedItem.name}".</span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  restoreInvestmentAccount(deletedItem);
                  setDeletedItem(null);
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </Button>
              <button
                type="button"
                onClick={() => setDeletedItem(null)}
                className="text-sm underline cursor-pointer px-1"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Asset Allocation Bar + Breakdown */}
      {summary.byAssetClass.length > 0 && (
        <TextmodeFrame className="p-4 sm:p-5 space-y-3">
          <SectionHeader
            index="07A"
            title="Asset Allocation"
            meta={`${summary.byAssetClass.length} asset class${
              summary.byAssetClass.length === 1 ? '' : 'es'
            }`}
          />
          <div className="w-full h-3.5 flex overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-subtle)]">
            {summary.byAssetClass.map((slice, idx) => (
              <div
                key={slice.assetClass}
                style={{ width: `${Math.max(1, slice.pct)}%` }}
                title={`${slice.assetClass}: ${slice.pct}%`}
                className={`h-full ${ALLOCATION_SWATCHES[idx % ALLOCATION_SWATCHES.length]}`}
              />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {summary.byAssetClass.map((slice, idx) => (
              <div
                key={slice.assetClass}
                className="flex items-center justify-between gap-2 text-base border-b border-[var(--border-hairline)] pb-1.5"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 shrink-0 ${
                      ALLOCATION_SWATCHES[idx % ALLOCATION_SWATCHES.length]
                    }`}
                  />
                  <span className="truncate text-[var(--text-primary)]">
                    {slice.assetClass}
                  </span>
                </span>
                <span className="text-[var(--text-secondary)] tnum shrink-0">
                  {slice.pct}% · {formatMoney(slice.value, currency)}
                </span>
              </div>
            ))}
          </div>
        </TextmodeFrame>
      )}

      {/* Main 2-Column Layout: Holdings + Retirement Plan */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Holdings List */}
        <TextmodeFrame className="xl:col-span-7 p-4 sm:p-5 space-y-4">
          <SectionHeader
            index="07B"
            title="Holdings & Accounts"
            meta="Rebalance review dates show on Calendar"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Calendar</span>
                </Button>
                <Button variant="primary" size="sm" onClick={openAdd}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add holding</span>
                </Button>
              </div>
            }
          />

          {data.lifeAdmin.investments.length === 0 ? (
            <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
              <TrendingUp className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
              <p className="text-xl text-[var(--text-primary)]">No investment accounts yet</p>
              <p className="text-base text-[var(--text-muted)] mt-1">
                Track index funds, MP2/bonds, retirement funds, stocks, and rebalance dates.
              </p>
              <div className="mt-4">
                <Button variant="primary" size="sm" onClick={openAdd}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add first holding</span>
                </Button>
              </div>
            </PatternEmptyState>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
              {data.lifeAdmin.investments.map((inv) => {
                const gain = inv.currentValue - inv.investedAmount;
                const gainPct =
                  inv.investedAmount > 0
                    ? Math.round((gain / inv.investedAmount) * 1000) / 10
                    : 0;
                const actualAlloc =
                  summary.totalValue > 0
                    ? Math.round((inv.currentValue / summary.totalValue) * 1000) / 10
                    : 0;

                return (
                  <motion.li
                    key={inv.id}
                    variants={listItemVariants}
                    initial="initial"
                    animate="animate"
                    className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <span className="text-xl text-[var(--text-primary)]">{inv.name}</span>
                        <span className="text-base text-[var(--text-muted)]">
                          · {inv.assetClass}
                        </span>
                        {inv.institution && (
                          <span className="text-base text-[var(--text-secondary)]">
                            · {inv.institution}
                          </span>
                        )}
                      </div>

                      <p className="text-base text-[var(--text-primary)] flex flex-wrap items-center gap-x-2 tnum">
                        <span>{formatMoney(inv.currentValue, currency)}</span>
                        <span
                          className={
                            gain >= 0 ? 'text-[var(--cat-health)]' : 'text-[var(--accent)]'
                          }
                        >
                          · {gain >= 0 ? '+' : ''}
                          {formatMoney(gain, currency)} ({gainPct >= 0 ? '+' : ''}
                          {gainPct}%)
                        </span>
                        <span className="text-[var(--text-muted)]">
                          · {actualAlloc}% weight
                          {inv.targetAllocationPct !== null
                            ? ` (target ${inv.targetAllocationPct}%)`
                            : ''}
                        </span>
                      </p>

                      <p className="text-sm text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 tnum">
                        <span>
                          Monthly: {formatMoney(inv.monthlyContribution, currency)}
                        </span>
                        {inv.rebalanceDate && (
                          <span>
                            · Rebalance: {formatShortDate(inv.rebalanceDate)}
                            {inv.showOnCalendar ? ' (Calendar)' : ''}
                          </span>
                        )}
                      </p>

                      {inv.notes && (
                        <p className="text-base text-[var(--text-muted)] leading-snug">
                          {inv.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEdit(inv)}
                        aria-label={`Edit ${inv.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          deleteInvestmentAccount(inv.id);
                          setDeletedItem(inv);
                        }}
                        aria-label={`Delete ${inv.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </TextmodeFrame>

        {/* Retirement Plan Editor */}
        <TextmodeFrame className="xl:col-span-5 p-4 sm:p-5 space-y-4">
          <SectionHeader
            index="07C"
            title="Retirement Plan"
            meta={`${summary.retirementProgressPct}% of target funded today`}
          />

          <div className="space-y-2 pb-2 border-b border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-base tnum">
              <span className="text-[var(--text-muted)]">Current vs Target Nest Egg</span>
              <span className="text-[var(--text-primary)]">
                {formatMoney(summary.totalValue, currency)} /{' '}
                {formatMoney(plan.targetAmount, currency)}
              </span>
            </div>
            <ProgressBar
              value={summary.retirementProgressPct}
              label="Retirement readiness"
              accent
              showBlocks
            />
            <p className="text-sm text-[var(--text-secondary)] tnum">
              At age {plan.targetAge}, projected value is{' '}
              <span className="text-[var(--text-primary)]">
                {formatMoney(summary.projectedAtRetirement, currency)}
              </span>{' '}
              (
              {summary.projectedAtRetirement >= plan.targetAmount
                ? 'on track to exceed target'
                : `${formatMoney(
                    plan.targetAmount - summary.projectedAtRetirement,
                    currency
                  )} gap to target`}
              ).
            </p>
          </div>

          <form onSubmit={handleSavePlan} className="space-y-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Retirement Target ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={planDraft.targetAmount}
                onChange={(e) =>
                  setPlanDraft((p) => ({ ...p, targetAmount: e.target.value }))
                }
                className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-base text-[var(--text-secondary)] mb-1">
                  Current Age
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={planDraft.currentAge}
                  onChange={(e) =>
                    setPlanDraft((p) => ({ ...p, currentAge: e.target.value }))
                  }
                  className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
                />
              </div>
              <div>
                <label className="block text-base text-[var(--text-secondary)] mb-1">
                  Target Retirement Age
                </label>
                <input
                  type="number"
                  min={1}
                  max={110}
                  value={planDraft.targetAge}
                  onChange={(e) =>
                    setPlanDraft((p) => ({ ...p, targetAge: e.target.value }))
                  }
                  className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-base text-[var(--text-secondary)] mb-1">
                  Expected Return (% / yr)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step="0.1"
                  value={planDraft.expectedAnnualReturnPct}
                  onChange={(e) =>
                    setPlanDraft((p) => ({
                      ...p,
                      expectedAnnualReturnPct: e.target.value,
                    }))
                  }
                  className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
                />
              </div>
              <div>
                <label className="block text-base text-[var(--text-secondary)] mb-1">
                  Monthly Goal ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={planDraft.monthlyContributionGoal}
                  onChange={(e) =>
                    setPlanDraft((p) => ({
                      ...p,
                      monthlyContributionGoal: e.target.value,
                    }))
                  }
                  className="w-full min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
                />
              </div>
            </div>

            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Strategy Notes
              </label>
              <textarea
                rows={2}
                value={planDraft.notes}
                onChange={(e) => setPlanDraft((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Rebalancing cadence, tax-advantaged priority, risk profile..."
                className="w-full p-2.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-sm text-[var(--cat-health)]">
                {planSavedToast ? 'Retirement plan updated.' : ''}
              </span>
              <Button type="submit" variant="primary" size="sm">
                <Save className="w-3.5 h-3.5" />
                <span>Save Plan</span>
              </Button>
            </div>
          </form>
        </TextmodeFrame>
      </div>

      {/* Add / Edit Holding Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Investment Holding' : 'Add Investment / Retirement Account'}
        subtitle="Track balances, contributions, target allocation, and rebalance reviews."
      >
        <form onSubmit={handleSubmitHolding} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Account / Fund Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g., Global Index ETF, Pag-IBIG MP2"
                className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Asset Class
              </label>
              <select
                value={form.assetClass}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    assetClass: e.target.value as InvestmentAssetClass,
                  }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {INVESTMENT_ASSET_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Institution / Broker
              </label>
              <input
                type="text"
                value={form.institution}
                onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
                placeholder="e.g., Interactive Brokers, BPI, Vanguard"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Rebalance Review Date
              </label>
              <input
                type="date"
                value={form.rebalanceDate}
                onChange={(e) => setForm((f) => ({ ...f, rebalanceDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Total Invested ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={form.investedAmount}
                onChange={(e) => setForm((f) => ({ ...f, investedAmount: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Current Value ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={form.currentValue}
                onChange={(e) => setForm((f) => ({ ...f, currentValue: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Monthly Contribution ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.monthlyContribution}
                onChange={(e) =>
                  setForm((f) => ({ ...f, monthlyContribution: e.target.value }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Target Allocation (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={form.targetAllocationPct}
                onChange={(e) =>
                  setForm((f) => ({ ...f, targetAllocationPct: e.target.value }))
                }
                placeholder="Optional"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Ticker symbol, maturity date, beneficiary details..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show rebalance review date on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show rebalance review date on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Holding'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
