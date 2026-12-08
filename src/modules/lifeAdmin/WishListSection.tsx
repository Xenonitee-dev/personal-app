import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ExternalLink,
  Gift,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  WishListCategory,
  WishListItem,
  WishListPriority,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import { WISHLIST_CATEGORIES, WISHLIST_PRIORITIES } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface WishListSectionProps {
  onNavigateCalendar: () => void;
}

const EMPTY_FORM = {
  title: '',
  category: 'Tech' as WishListCategory,
  price: '',
  priority: 'medium' as WishListPriority,
  link: '',
  targetDate: '',
  notes: '',
  showOnCalendar: true,
};

const PRIORITY_WEIGHT: Record<WishListPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function WishListSection({ onNavigateCalendar }: WishListSectionProps) {
  const {
    data,
    addWishListItem,
    updateWishListItem,
    toggleWishListPurchased,
    deleteWishListItem,
    restoreWishListItem,
  } = useLifeStore();

  const currency = data.finance.currency;

  const [statusFilter, setStatusFilter] = useState<'active' | 'purchased' | 'all'>('active');
  const [priorityFilter, setPriorityFilter] = useState<WishListPriority | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WishListItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletedItem, setDeletedItem] = useState<WishListItem | null>(null);

  const stats = useMemo(() => {
    const active = data.lifeAdmin.wishList.filter((w) => !w.purchased);
    const purchased = data.lifeAdmin.wishList.filter((w) => w.purchased);
    const activeBudget = active.reduce((acc, w) => acc + (w.price ?? 0), 0);
    const highPriority = active.filter((w) => w.priority === 'high').length;
    return {
      activeCount: active.length,
      purchasedCount: purchased.length,
      activeBudget,
      highPriority,
    };
  }, [data.lifeAdmin.wishList]);

  const filtered = useMemo(() => {
    return [...data.lifeAdmin.wishList]
      .filter((w) => {
        if (statusFilter === 'active' && w.purchased) return false;
        if (statusFilter === 'purchased' && !w.purchased) return false;
        if (priorityFilter !== 'all' && w.priority !== priorityFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.purchased !== b.purchased) return a.purchased ? 1 : -1;
        const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        if (pDiff !== 0) return pDiff;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.lifeAdmin.wishList, statusFilter, priorityFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (w: WishListItem) => {
    setEditing(w);
    setForm({
      title: w.title,
      category: w.category,
      price: w.price !== null ? String(w.price) : '',
      priority: w.priority,
      link: w.link,
      targetDate: w.targetDate,
      notes: w.notes,
      showOnCalendar: w.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      title: form.title,
      category: form.category,
      price: form.price.trim() === '' ? null : Math.max(0, Number(form.price) || 0),
      priority: form.priority,
      link: form.link,
      targetDate: form.targetDate,
      notes: form.notes,
      showOnCalendar: form.showOnCalendar,
    };
    if (editing) {
      updateWishListItem(editing.id, payload);
    } else {
      addWishListItem(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Active Wish List
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">{stats.activeCount}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {stats.highPriority} high priority
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Planned Total
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {formatMoney(stats.activeBudget, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Sum of unpurchased items
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Purchased
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {stats.purchasedCount}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Checked off & acquired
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
            <span className="text-base">Removed "{deletedItem.title}" from wish list.</span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  restoreWishListItem(deletedItem);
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

      {/* Main List */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="04"
          title="Wish List"
          meta="Intentional wants with target buy dates shown on Calendar"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add wish</span>
              </Button>
            </div>
          }
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
            {(['active', 'purchased', 'all'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3 text-base leading-none cursor-pointer interactive-transition ${
                  statusFilter === st
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {st === 'active' ? 'Active' : st === 'purchased' ? 'Purchased' : 'All'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'high', 'medium', 'low'] as const).map((p) => (
              <motion.button
                key={p}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setPriorityFilter(p)}
                className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                  priorityFilter === p
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {p === 'all' ? 'All Priorities' : `${p[0].toUpperCase()}${p.slice(1)}`}
              </motion.button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <Gift className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No items in this wish list view</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Park purchases here to avoid impulse buying and plan target dates intentionally.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add wish item</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {filtered.map((item) => {
              const safeHref = sanitizeExternalUrl(item.link);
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
                        checked={item.purchased}
                        onChange={() => toggleWishListPurchased(item.id)}
                        ariaLabel={`Mark ${item.title} as purchased`}
                        accent
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-base leading-none">
                        <span
                          className={`text-xl ${
                            item.purchased
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="text-[var(--text-muted)]">· {item.category}</span>
                        <span
                          className={
                            item.priority === 'high' && !item.purchased
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-secondary)]'
                          }
                        >
                          · {item.priority[0].toUpperCase()}
                          {item.priority.slice(1)} priority
                        </span>
                      </div>

                      <p className="text-base text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 tnum">
                        {item.price !== null && (
                          <span className="text-[var(--text-primary)]">
                            {formatMoney(item.price, currency)}
                          </span>
                        )}
                        {item.targetDate && (
                          <span>· Target: {formatShortDate(item.targetDate)}</span>
                        )}
                        {item.purchased && item.purchasedAt && (
                          <span className="text-[var(--text-muted)]">
                            · Purchased {formatShortDate(item.purchasedAt)}
                          </span>
                        )}
                        {item.showOnCalendar && item.targetDate && !item.purchased && (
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

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-8 sm:pl-0">
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 text-base border border-[var(--border-rule)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] interactive-transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Link</span>
                      </a>
                    )}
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
                      onClick={() => {
                        deleteWishListItem(item.id);
                        setDeletedItem(item);
                      }}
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
        title={editing ? 'Edit Wish List Item' : 'Add to Wish List'}
        subtitle="Save thoughtful future purchases with priority and optional target date."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Item Name *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Ergonomic Chair, Pour-Over Kettle"
              className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value as WishListCategory }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {WISHLIST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm((f) => ({ ...f, priority: e.target.value as WishListPriority }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {WISHLIST_PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Price ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                placeholder="Optional"
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Product / Store Link
              </label>
              <input
                type="text"
                value={form.link}
                onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Target Purchase Date
              </label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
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
              placeholder="Why I want this, color/size, or waiting period note..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={form.showOnCalendar}
              onChange={() => setForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))}
              ariaLabel="Show target purchase date on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show target purchase date on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add to Wish List'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
