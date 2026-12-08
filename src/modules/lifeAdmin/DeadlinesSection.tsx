import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  AdminDeadlineItem,
  AdminDeadlineKind,
  AdminRecurrence,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import {
  ADMIN_DEADLINE_KINDS,
  ADMIN_RECURRENCES,
  daysBetweenDates,
  getNextDeadlineOccurrence,
} from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface DeadlinesSectionProps {
  onNavigateCalendar: () => void;
}

const EMPTY_FORM = {
  title: '',
  kind: 'insurance' as AdminDeadlineKind,
  provider: '',
  policyOrRef: '',
  dueDate: getTodayKey(),
  amount: '',
  recurrence: 'annual' as AdminRecurrence,
  notes: '',
  showOnCalendar: true,
};

export function DeadlinesSection({ onNavigateCalendar }: DeadlinesSectionProps) {
  const {
    data,
    addAdminDeadline,
    updateAdminDeadline,
    toggleAdminDeadlineDate,
    deleteAdminDeadline,
    restoreAdminDeadline,
  } = useLifeStore();

  const today = getTodayKey();
  const currency = data.finance.currency;

  const [kindFilter, setKindFilter] = useState<AdminDeadlineKind | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDeadlineItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedItem, setDeletedItem] = useState<AdminDeadlineItem | null>(null);

  const enriched = useMemo(() => {
    return data.lifeAdmin.deadlines
      .map((item) => {
        const nextDate = getNextDeadlineOccurrence(item, today);
        const daysLeft = daysBetweenDates(today, nextDate);
        const doneForOccurrence = item.completedDates.includes(nextDate);
        return { item, nextDate, daysLeft, doneForOccurrence };
      })
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  }, [data.lifeAdmin.deadlines, today]);

  const filtered = useMemo(() => {
    if (kindFilter === 'all') return enriched;
    return enriched.filter((e) => e.item.kind === kindFilter);
  }, [enriched, kindFilter]);

  const stats = useMemo(() => {
    let dueSoon = 0;
    let annualEstimate = 0;
    for (const entry of enriched) {
      if (!entry.doneForOccurrence && entry.daysLeft <= 30) dueSoon += 1;
      const amt = entry.item.amount ?? 0;
      if (amt > 0) {
        if (entry.item.recurrence === 'monthly') annualEstimate += amt * 12;
        else if (entry.item.recurrence === 'quarterly') annualEstimate += amt * 4;
        else annualEstimate += amt;
      }
    }
    return { total: enriched.length, dueSoon, annualEstimate };
  }, [enriched]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, dueDate: today });
    setModalOpen(true);
  };

  const openEdit = (dl: AdminDeadlineItem) => {
    setEditing(dl);
    setForm({
      title: dl.title,
      kind: dl.kind,
      provider: dl.provider,
      policyOrRef: dl.policyOrRef,
      dueDate: dl.dueDate,
      amount: dl.amount !== null ? String(dl.amount) : '',
      recurrence: dl.recurrence,
      notes: dl.notes,
      showOnCalendar: dl.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.dueDate) return;
    const parsedAmt = form.amount.trim() === '' ? null : Math.max(0, Number(form.amount) || 0);
    const payload = {
      title: form.title,
      kind: form.kind,
      provider: form.provider,
      policyOrRef: form.policyOrRef,
      dueDate: form.dueDate,
      amount: parsedAmt,
      recurrence: form.recurrence,
      notes: form.notes,
      showOnCalendar: form.showOnCalendar,
    };
    if (editing) {
      updateAdminDeadline(editing.id, payload);
    } else {
      addAdminDeadline(payload);
    }
    setModalOpen(false);
  };

  const handleDelete = (dl: AdminDeadlineItem) => {
    deleteAdminDeadline(dl.id);
    setDeletedItem(dl);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Tracked Deadlines
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.total}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Insurance policies, taxes & filings
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Due Within 30 Days
          </p>
          <p
            className={`text-3xl tnum mt-1 ${
              stats.dueSoon > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.dueSoon}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Open items needing payment or filing
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Estimated Annual Outlay
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {formatMoney(stats.annualEstimate, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Annualized premiums & obligations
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
            <span className="text-base">Deleted "{deletedItem.title}".</span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  restoreAdminDeadline(deletedItem);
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

      {/* Deadlines List */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="02"
          title="Insurance & Tax Deadlines"
          meta="Recurring due dates show directly on Calendar with 1-click completion"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add deadline</span>
              </Button>
            </div>
          }
        />

        {/* Kind Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={TAP_PRESS}
            transition={TRANSITION_FAST}
            onClick={() => setKindFilter('all')}
            className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
              kindFilter === 'all'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            All ({enriched.length})
          </motion.button>
          {ADMIN_DEADLINE_KINDS.map((k) => {
            const active = kindFilter === k.id;
            return (
              <motion.button
                key={k.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setKindFilter(k.id)}
                className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {k.label}
              </motion.button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <ShieldAlert className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No deadlines tracked here yet</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Add health/auto insurance renewals, quarterly taxes, and permit filings.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add deadline</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {filtered.map(({ item, nextDate, daysLeft, doneForOccurrence }) => {
              const kindLabel =
                ADMIN_DEADLINE_KINDS.find((k) => k.id === item.kind)?.label ?? item.kind;
              const recLabel =
                ADMIN_RECURRENCES.find((r) => r.id === item.recurrence)?.label ??
                item.recurrence;
              const urgent = !doneForOccurrence && daysLeft <= 14;
              const countdown =
                daysLeft < 0
                  ? `${Math.abs(daysLeft)}d overdue`
                  : daysLeft === 0
                  ? 'Due today'
                  : `In ${daysLeft}d`;

              return (
                <motion.li
                  key={item.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="pt-0.5">
                      <Checkbox
                        checked={doneForOccurrence}
                        onChange={() => toggleAdminDeadlineDate(item.id, nextDate)}
                        ariaLabel={`Mark ${item.title} for ${nextDate} as paid or filed`}
                        accent
                      />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-base leading-none">
                        <span
                          className={`text-xl ${
                            doneForOccurrence
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="text-[var(--text-muted)]">· {kindLabel}</span>
                        <span
                          className={`tnum ${
                            urgent ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          · {formatShortDate(nextDate)} ({countdown})
                        </span>
                      </div>

                      <p className="text-base text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2">
                        {item.amount !== null && (
                          <span className="text-[var(--text-primary)] tnum">
                            {formatMoney(item.amount, currency)}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                          <Repeat className="w-3 h-3" />
                          <span>{recLabel}</span>
                        </span>
                        {item.provider && <span>· {item.provider}</span>}
                        {item.policyOrRef && (
                          <span className="tnum text-[var(--text-muted)]">
                            · Ref: {item.policyOrRef}
                          </span>
                        )}
                        {item.showOnCalendar && (
                          <span className="text-[var(--text-muted)]">· On Calendar</span>
                        )}
                      </p>

                      {item.notes && (
                        <p className="text-base text-[var(--text-muted)] leading-snug">
                          {item.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pl-8 sm:pl-0">
                    <Button
                      variant={doneForOccurrence ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => toggleAdminDeadlineDate(item.id, nextDate)}
                    >
                      <span>{doneForOccurrence ? 'Reopen' : 'Mark Filed'}</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.title}`}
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Insurance / Tax Deadline' : 'Add Insurance or Tax Deadline'}
        subtitle="Track policy renewals, tax filings, and recurring compliance dates."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Quarterly Income Tax Filing, Auto Insurance Renewal"
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">Type</label>
              <select
                value={form.kind}
                onChange={(e) =>
                  setForm((f) => ({ ...f, kind: e.target.value as AdminDeadlineKind }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {ADMIN_DEADLINE_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Recurrence
              </label>
              <select
                value={form.recurrence}
                onChange={(e) =>
                  setForm((f) => ({ ...f, recurrence: e.target.value as AdminRecurrence }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {ADMIN_RECURRENCES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Due Date *
              </label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Amount ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="Optional"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Provider / Agency
              </label>
              <input
                type="text"
                value={form.provider}
                onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                placeholder="e.g., BIR, Pacific Cross, AXA"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Policy / Form Reference
              </label>
              <input
                type="text"
                value={form.policyOrRef}
                onChange={(e) => setForm((f) => ({ ...f, policyOrRef: e.target.value }))}
                placeholder="e.g., Form 1701Q, POL-4490"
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
              placeholder="Filing portal, coverage details, or payment instructions..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show deadline on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show deadline & recurrences on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Deadline'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
