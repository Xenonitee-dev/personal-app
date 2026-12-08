import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  CAPTURE_KINDS,
  type AppTab,
  type CaptureDestination,
  type CaptureKind,
  type InboxItem,
} from '../../types/life';
import { getTodayKey } from '../../storage/localStore';
import { Button } from '../../components/ui/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { listItemVariants } from '../../design/motion';

type InboxFilter = 'all' | CaptureKind;

interface InboxViewProps {
  onOpenQuickCapture: (kind?: CaptureKind) => void;
  onNavigateTab: (tab: AppTab) => void;
}

function formatCapturedAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function InboxView({ onOpenQuickCapture, onNavigateTab }: InboxViewProps) {
  const { data, selectedDate, updateInboxItem, deleteInboxItem, moveInboxItem } =
    useLifeStore();

  const [filter, setFilter] = useState<InboxFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    targetTab?: AppTab;
    targetLabel?: string;
    isError?: boolean;
  } | null>(null);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKind, setEditKind] = useState<CaptureKind>('thought');
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const targetDate = selectedDate || getTodayKey();
  const prioritiesFull = (data.prioritiesByDate[targetDate] ?? []).length >= 3;

  const stats = useMemo(() => {
    let thoughts = 0;
    let ideas = 0;
    let tasks = 0;
    let expensesCount = 0;
    let expensesTotal = 0;

    data.inboxItems.forEach((item) => {
      if (item.kind === 'thought') thoughts += 1;
      else if (item.kind === 'idea') ideas += 1;
      else if (item.kind === 'task') tasks += 1;
      else if (item.kind === 'expense') {
        expensesCount += 1;
        if (item.amount !== null) expensesTotal += item.amount;
      }
    });

    return {
      total: data.inboxItems.length,
      thoughts,
      ideas,
      tasks,
      expensesCount,
      expensesTotal,
    };
  }, [data.inboxItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.inboxItems.filter((item) => {
      if (filter !== 'all' && item.kind !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.kind.includes(q)
      );
    });
  }, [data.inboxItems, filter, searchQuery]);

  const startEdit = (item: InboxItem) => {
    setEditingId(item.id);
    setEditKind(item.kind);
    setEditTitle(item.title);
    setEditNote(item.note);
    setEditAmount(item.amount !== null ? String(item.amount) : '');
    setConfirmDeleteId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditNote('');
    setEditAmount('');
  };

  const saveEdit = () => {
    if (!editingId || !editTitle.trim()) return;
    const parsed =
      editKind === 'expense' && editAmount.trim() !== '' && Number.isFinite(Number(editAmount))
        ? Number(editAmount)
        : null;
    updateInboxItem(editingId, {
      kind: editKind,
      title: editTitle,
      note: editNote,
      amount: parsed,
    });
    setNotice({ text: 'Inbox item updated.' });
    cancelEdit();
  };

  const handleMove = (
    item: InboxItem,
    destination: Exclude<CaptureDestination, 'inbox'>
  ) => {
    const result = moveInboxItem(item.id, destination);
    if (!result.ok) {
      setNotice({
        text: result.reason || 'Could not move item.',
        isError: true,
      });
      return;
    }

    const destMap: Record<
      Exclude<CaptureDestination, 'inbox'>,
      { label: string; tab: AppTab; tabLabel: string }
    > = {
      goals: { label: "Today's Goals", tab: 'dashboard', tabLabel: 'View Dashboard' },
      priorities: { label: 'Top 3 Priorities', tab: 'dashboard', tabLabel: 'View Dashboard' },
      journal: { label: 'Daily Journal', tab: 'journal', tabLabel: 'View Journal' },
      habits: { label: 'Habits Tracker', tab: 'habits', tabLabel: 'View Habits' },
    };

    const meta = destMap[destination];
    setNotice({
      text: `Moved "${item.title}" to ${meta.label}.`,
      targetTab: meta.tab,
      targetLabel: meta.tabLabel,
    });
    if (editingId === item.id) cancelEdit();
  };

  return (
    <div className="space-y-6">
      {/* Live ASCII Hero Stage */}
      <AsciiHeroBanner
        kicker={`Triage Queue · ${stats.total} unfiled`}
        title="Capture"
        italicSuffix="Inbox"
        intensity={stats.total === 0 ? 0.9 : Math.max(0.25, 1 - stats.total * 0.1)}
        rightSlot={
          <Button
            variant="primary"
            size="md"
            onClick={() => onOpenQuickCapture(filter === 'all' ? 'thought' : filter)}
          >
            <Plus className="w-4 h-4" />
            <span>Quick capture</span>
          </Button>
        }
      />

      {/* Top Breakdown Strip */}
      <TextmodeFrame
        ariaLabel="Inbox breakdown"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]"
      >
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Unfiled Queue</span>
          <span
            className={`text-4xl leading-[0.8] tnum ${
              stats.total > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.total}
          </span>
          <span className="text-base text-[var(--text-muted)]">
            {stats.total === 0 ? 'Inbox zero' : 'Waiting to file'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Tasks</span>
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {stats.tasks}
          </span>
          <span className="text-base text-[var(--text-muted)]">Ready for goals or focus</span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Thoughts & Ideas</span>
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {stats.thoughts + stats.ideas}
          </span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {stats.thoughts} thoughts · {stats.ideas} ideas
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Unfiled Expenses</span>
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            ${stats.expensesTotal.toFixed(2)}
          </span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {stats.expensesCount} {stats.expensesCount === 1 ? 'item' : 'items'}
          </span>
        </div>
      </TextmodeFrame>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex items-center overflow-x-auto border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] w-fit max-w-full bg-[var(--bg-surface)]"
          role="tablist"
          aria-label="Filter inbox by capture type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`min-h-[40px] px-3.5 py-1.5 text-lg leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
              filter === 'all'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
            }`}
          >
            All ({stats.total})
          </button>
          {CAPTURE_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              role="tab"
              aria-selected={filter === k.id}
              onClick={() => setFilter(k.id)}
              className={`min-h-[40px] px-3.5 py-1.5 text-lg leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                filter === k.id
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search inbox..."
            aria-label="Search inbox items"
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-lg bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-strong)] focus:outline-none interactive-transition"
          />
        </div>
      </div>

      {/* Action Feedback Banner */}
      <AnimatePresence>
        {notice && (
          <motion.div
            variants={listItemVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="status"
            className={`p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
              notice.isError
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <span className="text-lg leading-tight">{notice.text}</span>
            <div className="flex items-center gap-2 shrink-0">
              {notice.targetTab && notice.targetLabel && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onNavigateTab(notice.targetTab!)}
                >
                  <span>{notice.targetLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inbox Items List */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="01"
          title="Unfiled Captures"
          meta={`${filteredItems.length} shown · move each item where it belongs`}
        />

        {filteredItems.length === 0 ? (
          <PatternEmptyState className="py-12 text-center border border-dashed border-[var(--border-rule)] space-y-3">
            <p className="text-2xl text-[var(--text-primary)]">
              {data.inboxItems.length === 0
                ? 'Inbox is clear.'
                : 'No captures match this filter.'}
            </p>
            <p className="text-lg text-[var(--text-muted)]">
              {data.inboxItems.length === 0
                ? 'Use the floating "+" button anywhere to capture a thought, expense, idea, or task.'
                : 'Switch filters or clear your search query.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {(filter !== 'all' || searchQuery) && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Clear filters
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => onOpenQuickCapture()}>
                <Plus className="w-4 h-4" />
                <span>Quick capture</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            <AnimatePresence initial={false}>
              {filteredItems.map((item) => {
                const kindMeta =
                  CAPTURE_KINDS.find((k) => k.id === item.kind) ?? CAPTURE_KINDS[0];
                const isEditing = editingId === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;

                return (
                  <motion.li
                    key={item.id}
                    variants={listItemVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="py-4 first:pt-1 space-y-3"
                  >
                    {isEditing ? (
                      <div className="space-y-3 p-4 surface-subtle">
                        <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]">
                          {CAPTURE_KINDS.map((k) => (
                            <button
                              key={k.id}
                              type="button"
                              onClick={() => setEditKind(k.id)}
                              className={`min-h-[38px] px-2 py-1 text-base leading-none cursor-pointer interactive-transition ${
                                editKind === k.id
                                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                              }`}
                            >
                              {k.glyph} {k.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            aria-label="Edit item title"
                            className={`${
                              editKind === 'expense' ? 'sm:col-span-2' : 'sm:col-span-3'
                            } min-h-[42px] px-3 py-1.5 text-lg bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] focus:outline-none`}
                          />
                          {editKind === 'expense' && (
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={editAmount}
                              onChange={(e) => setEditAmount(e.target.value)}
                              placeholder="0.00"
                              aria-label="Edit expense amount"
                              className="min-h-[42px] px-3 py-1.5 text-lg bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] focus:outline-none tnum"
                            />
                          )}
                        </div>

                        <textarea
                          rows={2}
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Details..."
                          aria-label="Edit item details"
                          className="w-full p-2.5 text-lg leading-tight bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none resize-none"
                        />

                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={cancelEdit}>
                            Cancel
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={saveEdit}
                            disabled={!editTitle.trim()}
                          >
                            <Check className="w-4 h-4" />
                            <span>Save</span>
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Top Content Row */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-base text-[var(--text-muted)] leading-none flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-[var(--accent)]">{kindMeta.glyph}</span>
                              <span className="text-[var(--text-primary)]">{kindMeta.label}</span>
                              {item.kind === 'expense' && item.amount !== null && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[var(--text-primary)] tnum">
                                    ${item.amount.toFixed(2)}
                                  </span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="tnum">{formatCapturedAgo(item.createdAt)}</span>
                            </p>

                            <h3 className="text-2xl leading-[1.05] text-[var(--text-primary)] mt-1.5 break-words">
                              {item.title}
                            </h3>

                            {item.note && (
                              <p className="text-lg text-[var(--text-secondary)] mt-1 leading-[1.2] break-words">
                                {item.note}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isConfirmingDelete ? (
                              <>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() => {
                                    deleteInboxItem(item.id);
                                    setConfirmDeleteId(null);
                                    setNotice({ text: 'Item deleted from Inbox.' });
                                  }}
                                >
                                  Delete
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => startEdit(item)}
                                  aria-label={`Edit "${item.title}"`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={`Delete "${item.title}"`}
                                  className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] hover:border-[var(--accent)]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Move-To Filing Action Rail */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-base text-[var(--text-muted)] mr-1">
                            Move to:
                          </span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleMove(item, 'goals')}
                          >
                            <span>Today's Goals</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={prioritiesFull}
                            onClick={() => handleMove(item, 'priorities')}
                            title={
                              prioritiesFull
                                ? 'Top 3 Priorities is full for the selected date'
                                : 'Move to Top 3 Priorities'
                            }
                          >
                            <span>Top 3{prioritiesFull ? ' (Full)' : ''}</span>
                            {!prioritiesFull && <ArrowRight className="w-3.5 h-3.5" />}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleMove(item, 'journal')}
                          >
                            <span>Journal</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleMove(item, 'habits')}
                          >
                            <span>Habits</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </TextmodeFrame>
    </div>
  );
}
