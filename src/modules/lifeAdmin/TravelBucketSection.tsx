import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Compass,
  MapPin,
  Pencil,
  Plane,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  TravelBucketItem,
  TravelBucketKind,
  TravelBucketStatus,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import { TRAVEL_STATUSES } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface TravelBucketSectionProps {
  onNavigateCalendar: () => void;
}

const EMPTY_FORM = {
  title: '',
  kind: 'travel' as TravelBucketKind,
  location: '',
  status: 'dreaming' as TravelBucketStatus,
  targetDate: '',
  endDate: '',
  estimatedBudget: '',
  savedBudget: '',
  notes: '',
  showOnCalendar: true,
};

export function TravelBucketSection({ onNavigateCalendar }: TravelBucketSectionProps) {
  const {
    data,
    addTravelBucketItem,
    updateTravelBucketItem,
    setTravelBucketStatus,
    addTravelChecklistItem,
    toggleTravelChecklistItem,
    deleteTravelChecklistItem,
    deleteTravelBucketItem,
    restoreTravelBucketItem,
  } = useLifeStore();

  const currency = data.finance.currency;

  const [kindFilter, setKindFilter] = useState<'all' | TravelBucketKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TravelBucketStatus>('all');
  const [checkDrafts, setCheckDrafts] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TravelBucketItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedItem, setDeletedItem] = useState<TravelBucketItem | null>(null);

  const stats = useMemo(() => {
    const items = data.lifeAdmin.travelBucket;
    const trips = items.filter((t) => t.kind === 'travel').length;
    const bookedOrPlanning = items.filter(
      (t) => t.status === 'booked' || t.status === 'planning'
    ).length;
    const completed = items.filter((t) => t.status === 'completed').length;
    const savedTotal = items
      .filter((t) => t.status !== 'completed')
      .reduce((sum, t) => sum + (t.savedBudget ?? 0), 0);
    return { total: items.length, trips, bookedOrPlanning, completed, savedTotal };
  }, [data.lifeAdmin.travelBucket]);

  const filtered = useMemo(() => {
    const statusOrder: Record<TravelBucketStatus, number> = {
      booked: 0,
      planning: 1,
      dreaming: 2,
      completed: 3,
    };
    return [...data.lifeAdmin.travelBucket]
      .filter((t) => {
        if (kindFilter !== 'all' && t.kind !== kindFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const sDiff = statusOrder[a.status] - statusOrder[b.status];
        if (sDiff !== 0) return sDiff;
        if (a.targetDate && b.targetDate) return a.targetDate.localeCompare(b.targetDate);
        return a.title.localeCompare(b.title);
      });
  }, [data.lifeAdmin.travelBucket, kindFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item: TravelBucketItem) => {
    setEditing(item);
    setForm({
      title: item.title,
      kind: item.kind,
      location: item.location,
      status: item.status,
      targetDate: item.targetDate,
      endDate: item.endDate,
      estimatedBudget:
        item.estimatedBudget !== null ? String(item.estimatedBudget) : '',
      savedBudget: item.savedBudget !== null ? String(item.savedBudget) : '',
      notes: item.notes,
      showOnCalendar: item.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      title: form.title,
      kind: form.kind,
      location: form.location,
      status: form.status,
      targetDate: form.targetDate,
      endDate: form.endDate,
      estimatedBudget:
        form.estimatedBudget.trim() === ''
          ? null
          : Math.max(0, Number(form.estimatedBudget) || 0),
      savedBudget:
        form.savedBudget.trim() === ''
          ? null
          : Math.max(0, Number(form.savedBudget) || 0),
      notes: form.notes,
      showOnCalendar: form.showOnCalendar,
    };
    if (editing) {
      updateTravelBucketItem(editing.id, payload);
    } else {
      addTravelBucketItem(payload);
    }
    setModalOpen(false);
  };

  const handleAddCheck = (e: React.FormEvent, itemId: string) => {
    e.preventDefault();
    const text = (checkDrafts[itemId] ?? '').trim();
    if (!text) return;
    addTravelChecklistItem(itemId, text);
    setCheckDrafts((prev) => ({ ...prev, [itemId]: '' }));
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Total Entries
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.total}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {stats.trips} trips · {stats.total - stats.trips} bucket items
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Planning & Booked
          </p>
          <p className="text-3xl text-[var(--accent)] tnum mt-1">
            {stats.bookedOrPlanning}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Active adventures ahead
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Travel Fund Saved
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {formatMoney(stats.savedTotal, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Across upcoming items
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Completed
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.completed}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Checked off the life list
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
                  restoreTravelBucketItem(deletedItem);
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

      {/* Main Frame */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="06"
          title="Travel & Bucket List"
          meta="Planned trips and milestone dates appear on your Calendar"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add item</span>
              </Button>
            </div>
          }
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
            {(['all', 'travel', 'bucket'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`min-h-[36px] px-3 text-base leading-none cursor-pointer interactive-transition ${
                  kindFilter === k
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {k === 'all' ? 'All' : k === 'travel' ? 'Travel' : 'Bucket List'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => setStatusFilter('all')}
              className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                statusFilter === 'all'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              All Stages
            </motion.button>
            {TRAVEL_STATUSES.map((s) => (
              <motion.button
                key={s.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setStatusFilter(s.id)}
                className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                  statusFilter === s.id
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {s.label}
              </motion.button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <Compass className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No trips or bucket list items here</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Map dream trips, life milestones, savings progress, and packing/prep checklists.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add travel or bucket item</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((item) => {
              const budgetPct =
                item.estimatedBudget && item.estimatedBudget > 0
                  ? Math.min(
                      100,
                      Math.round(((item.savedBudget ?? 0) / item.estimatedBudget) * 100)
                    )
                  : null;
              const doneCheck = item.checklist.filter((c) => c.done).length;

              return (
                <motion.div
                  key={item.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-sm text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1">
                            {item.kind === 'travel' ? (
                              <Plane className="w-3.5 h-3.5" />
                            ) : (
                              <Compass className="w-3.5 h-3.5" />
                            )}
                            <span>{item.kind === 'travel' ? 'Travel' : 'Bucket List'}</span>
                          </span>
                          {item.location && (
                            <span className="inline-flex items-center gap-1">
                              · <MapPin className="w-3 h-3" /> {item.location}
                            </span>
                          )}
                        </div>
                        <h3
                          className={`text-2xl leading-tight mt-0.5 ${
                            item.status === 'completed'
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.title}
                        </h3>
                        {item.targetDate && (
                          <p className="text-sm text-[var(--text-secondary)] tnum mt-0.5">
                            {formatShortDate(item.targetDate)}
                            {item.endDate ? ` – ${formatShortDate(item.endDate)}` : ''}
                            {item.showOnCalendar ? ' · On Calendar' : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            deleteTravelBucketItem(item.id);
                            setDeletedItem(item);
                          }}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Quick Stage Switcher */}
                    <div className="grid grid-cols-4 border border-[var(--border-rule)] divide-x divide-[var(--border-rule)]">
                      {TRAVEL_STATUSES.map((st) => {
                        const active = item.status === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setTravelBucketStatus(item.id, st.id)}
                            className={`min-h-[30px] px-1.5 text-sm leading-none cursor-pointer interactive-transition ${
                              active
                                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Budget Progress */}
                    {item.estimatedBudget !== null && item.estimatedBudget > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm tnum">
                          <span className="text-[var(--text-muted)]">Saved Budget</span>
                          <span className="text-[var(--text-primary)]">
                            {formatMoney(item.savedBudget ?? 0, currency)} /{' '}
                            {formatMoney(item.estimatedBudget, currency)} ({budgetPct}%)
                          </span>
                        </div>
                        <ProgressBar
                          value={budgetPct ?? 0}
                          label={`Budget progress for ${item.title}`}
                          accent
                        />
                      </div>
                    )}

                    {item.notes && (
                      <p className="text-base text-[var(--text-muted)] leading-snug">
                        {item.notes}
                      </p>
                    )}

                    {/* Prep Checklist */}
                    <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
                      <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em] tnum">
                        Prep Checklist ({doneCheck}/{item.checklist.length})
                      </p>
                      {item.checklist.length > 0 && (
                        <ul className="space-y-1.5">
                          {item.checklist.map((c) => (
                            <li
                              key={c.id}
                              className="flex items-center justify-between gap-2 text-base"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Checkbox
                                  checked={c.done}
                                  onChange={() => toggleTravelChecklistItem(item.id, c.id)}
                                  ariaLabel={`Toggle checklist item ${c.text}`}
                                  accent
                                />
                                <span
                                  className={`truncate ${
                                    c.done
                                      ? 'line-through text-[var(--text-muted)]'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {c.text}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => deleteTravelChecklistItem(item.id, c.id)}
                                aria-label={`Delete checklist item ${c.text}`}
                                className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <form
                        onSubmit={(e) => handleAddCheck(e, item.id)}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={checkDrafts[item.id] ?? ''}
                          onChange={(e) =>
                            setCheckDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Add booking or packing step..."
                          aria-label={`Add checklist item for ${item.title}`}
                          className="flex-1 min-h-[34px] px-2.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                        <Button type="submit" variant="secondary" size="sm">
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </Button>
                      </form>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </TextmodeFrame>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Travel / Bucket Item' : 'Add Travel or Bucket List Item'}
        subtitle="Plan destinations, dates, savings budgets, and milestone adventures."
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
              placeholder="e.g., Kyoto Autumn Trip, Run a Half Marathon"
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">Kind</label>
              <select
                value={form.kind}
                onChange={(e) =>
                  setForm((f) => ({ ...f, kind: e.target.value as TravelBucketKind }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                <option value="travel">Travel</option>
                <option value="bucket">Bucket List</option>
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as TravelBucketStatus }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {TRAVEL_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g., Japan, Cebu, Local"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Start / Target Date
              </label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Estimated Budget ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.estimatedBudget}
                onChange={(e) => setForm((f) => ({ ...f, estimatedBudget: e.target.value }))}
                placeholder="Optional"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Saved So Far ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.savedBudget}
                onChange={(e) => setForm((f) => ({ ...f, savedBudget: e.target.value }))}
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
              placeholder="Itinerary ideas, travel companions, visa notes..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show target date on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show trip / target date on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Item'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
