import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Plus } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  CAPTURE_KINDS,
  type AppTab,
  type CaptureDestination,
  type CaptureKind,
  type HabitCategory,
} from '../../types/life';
import { getTodayKey } from '../../storage/localStore';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: AppTab) => void;
  initialKind?: CaptureKind;
}

const DESTINATION_OPTIONS: {
  id: CaptureDestination;
  label: string;
  targetTab: AppTab;
}[] = [
  { id: 'inbox', label: 'Inbox (unsure)', targetTab: 'inbox' },
  { id: 'goals', label: "Today's Goals", targetTab: 'dashboard' },
  { id: 'priorities', label: 'Top 3 Focus', targetTab: 'dashboard' },
  { id: 'journal', label: 'Daily Journal', targetTab: 'journal' },
  { id: 'habits', label: 'Habits', targetTab: 'habits' },
];

export function QuickCaptureModal({
  open,
  onClose,
  onNavigateTab,
  initialKind = 'thought',
}: QuickCaptureModalProps) {
  const {
    data,
    selectedDate,
    addInboxItem,
    addGoal,
    addPriority,
    addHabit,
    saveJournalEntry,
  } = useLifeStore();

  const [kind, setKind] = useState<CaptureKind>(initialKind);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [destination, setDestination] = useState<CaptureDestination>('inbox');
  const [feedback, setFeedback] = useState<{
    message: string;
    targetTab: AppTab;
    targetLabel: string;
  } | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);

  const targetDate = selectedDate || getTodayKey();
  const prioritiesCount = (data.prioritiesByDate[targetDate] ?? []).length;
  const prioritiesFull = prioritiesCount >= 3;

  useEffect(() => {
    if (!open) return;
    setKind(initialKind);
    setTitle('');
    setAmountInput('');
    setNote('');
    setDestination('inbox');
    setFeedback(null);
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, initialKind]);

  // If priorities become full while selected, fall back safely to inbox
  useEffect(() => {
    if (destination === 'priorities' && prioritiesFull) {
      setDestination('inbox');
    }
  }, [destination, prioritiesFull]);

  const activeKindMeta = CAPTURE_KINDS.find((k) => k.id === kind) ?? CAPTURE_KINDS[0];

  const parsedAmount = (() => {
    if (kind !== 'expense' || !amountInput.trim()) return null;
    const n = Number(amountInput);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
  })();

  const commitCapture = (keepOpen: boolean) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const formattedLabel =
      kind === 'expense' && parsedAmount !== null
        ? `${trimmedTitle} ($${parsedAmount.toFixed(2)})`
        : trimmedTitle;

    if (destination === 'inbox') {
      addInboxItem({
        kind,
        title: trimmedTitle,
        note,
        amount: parsedAmount,
      });
    } else if (destination === 'goals') {
      addGoal(formattedLabel, targetDate);
    } else if (destination === 'priorities') {
      if (prioritiesFull) {
        addInboxItem({ kind, title: trimmedTitle, note, amount: parsedAmount });
      } else {
        addPriority(formattedLabel, targetDate);
      }
    } else if (destination === 'habits') {
      const catMap: Record<CaptureKind, HabitCategory> = {
        thought: 'Mind',
        expense: 'Routine',
        idea: 'Learning',
        task: 'Focus',
      };
      addHabit({
        name: formattedLabel,
        category: catMap[kind],
        schedule: 'daily',
        customDays: [],
      });
    } else if (destination === 'journal') {
      const bodyParts: string[] = [];
      if (kind === 'expense' && parsedAmount !== null) {
        bodyParts.push(`Amount: $${parsedAmount.toFixed(2)}`);
      }
      if (note.trim()) {
        bodyParts.push(note.trim());
      } else {
        bodyParts.push(trimmedTitle);
      }
      saveJournalEntry({
        date: targetDate,
        title: trimmedTitle,
        prompt: null,
        content: bodyParts.join('\n\n'),
        tags: [kind, 'quick-capture'],
      });
    }

    const destMeta =
      DESTINATION_OPTIONS.find((d) => d.id === destination) ?? DESTINATION_OPTIONS[0];

    if (keepOpen) {
      setTitle('');
      setAmountInput('');
      setNote('');
      setFeedback({
        message: `Saved ${activeKindMeta.label.toLowerCase()} to ${destMeta.label}.`,
        targetTab: destMeta.targetTab,
        targetLabel: `Open ${destMeta.targetTab === 'dashboard' ? 'Dashboard' : destMeta.targetTab === 'habits' ? 'Habits' : destMeta.targetTab === 'journal' ? 'Journal' : 'Inbox'}`,
      });
      titleInputRef.current?.focus();
    } else {
      onClose();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitCapture(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Capture"
      subtitle="Capture now. Unsure where it belongs? Drop it in Inbox and file it later."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Capture Kind Selector */}
        <div className="space-y-1.5">
          <span className="block text-lg text-[var(--text-secondary)]">Type</span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Capture type"
          >
            {CAPTURE_KINDS.map((item) => {
              const selected = kind === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => {
                    setKind(item.id);
                    setFeedback(null);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 flex items-center justify-center gap-1.5 text-lg leading-none cursor-pointer interactive-transition ${
                    selected
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                  }`}
                >
                  <span
                    className={`text-base ${
                      selected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {item.glyph}
                  </span>
                  <span>{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Main Title Input + Conditional Expense Amount */}
        <div className={kind === 'expense' ? 'grid grid-cols-1 sm:grid-cols-3 gap-3' : 'space-y-1.5'}>
          <div className={kind === 'expense' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}>
            <label htmlFor="qc-title" className="block text-lg text-[var(--text-secondary)]">
              {activeKindMeta.label}
            </label>
            <input
              ref={titleInputRef}
              id="qc-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFeedback(null);
              }}
              placeholder={activeKindMeta.placeholder}
              className="w-full min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
            />
          </div>

          {kind === 'expense' && (
            <div className="space-y-1">
              <label htmlFor="qc-amount" className="block text-lg text-[var(--text-secondary)]">
                Amount ($)
              </label>
              <input
                id="qc-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition tnum"
              />
            </div>
          )}
        </div>

        {/* Optional Note */}
        <div className="space-y-1">
          <label htmlFor="qc-note" className="block text-lg text-[var(--text-secondary)]">
            Details (optional)
          </label>
          <textarea
            id="qc-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Extra context, link, or follow-up note..."
            className="w-full p-3 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none resize-none interactive-transition"
          />
        </div>

        {/* Destination Picker */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg text-[var(--text-secondary)]">File to</span>
            <span className="text-base text-[var(--text-muted)]">
              {destination === 'inbox' ? 'Sort later on Inbox page' : `Direct to ${targetDate}`}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Capture destination">
            {DESTINATION_OPTIONS.map((opt) => {
              const isDisabled = opt.id === 'priorities' && prioritiesFull;
              const selected = destination === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isDisabled}
                  onClick={() => setDestination(opt.id)}
                  className={`min-h-[38px] px-3 py-1.5 text-base leading-none border whitespace-nowrap shrink-0 cursor-pointer interactive-transition disabled:opacity-40 disabled:cursor-not-allowed ${
                    selected
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {opt.label}
                  {isDisabled ? ' (3/3 full)' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline confirmation when saving & adding another */}
        {feedback && (
          <div
            role="status"
            className="p-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-base text-[var(--text-primary)]">{feedback.message}</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab(feedback.targetTab);
              }}
              className="inline-flex items-center gap-1 text-base text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>{feedback.targetLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!title.trim()}
            onClick={() => commitCapture(true)}
          >
            <Plus className="w-4 h-4" />
            <span>Save & add another</span>
          </Button>

          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              Close
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={!title.trim()}>
              {destination === 'inbox' ? 'Send to Inbox' : 'Save item'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
