import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CALENDAR_CATEGORIES,
  DAY_LABELS,
  type BlockRecurrence,
  type CalendarCategory,
  type TimeBlock,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { timeToMinutes } from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { CATEGORY_STYLES } from './calendarHelpers';

interface TimeBlockModalProps {
  open: boolean;
  onClose: () => void;
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  editingBlock?: TimeBlock | null;
  onSaved?: (message: string) => void;
}

const RECURRENCE_OPTIONS: { id: BlockRecurrence; label: string }[] = [
  { id: 'none', label: 'Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'custom', label: 'Custom days' },
];

export function TimeBlockModal({
  open,
  onClose,
  initialDate,
  initialStartTime = '09:00',
  initialEndTime = '10:00',
  editingBlock = null,
  onSaved,
}: TimeBlockModalProps) {
  const { addTimeBlock, updateTimeBlock, deleteTimeBlock } = useLifeStore();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [endTime, setEndTime] = useState(initialEndTime);
  const [category, setCategory] = useState<CalendarCategory>('projects');
  const [recurrence, setRecurrence] = useState<BlockRecurrence>('none');
  const [customDays, setCustomDays] = useState<number[]>([1, 3, 5]);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingBlock) {
      setTitle(editingBlock.title);
      setDate(editingBlock.date);
      setStartTime(editingBlock.startTime);
      setEndTime(editingBlock.endTime);
      setCategory(editingBlock.category);
      setRecurrence(editingBlock.recurrence);
      setCustomDays(
        editingBlock.customDays.length > 0 ? editingBlock.customDays : [1, 3, 5]
      );
      setNote(editingBlock.note);
    } else {
      setTitle('');
      setDate(initialDate);
      setStartTime(initialStartTime);
      setEndTime(initialEndTime);
      setCategory('projects');
      setRecurrence('none');
      setCustomDays([1, 3, 5]);
      setNote('');
    }
  }, [open, editingBlock, initialDate, initialStartTime, initialEndTime]);

  const toggleCustomDay = (dayIdx: number) => {
    setCustomDays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a title for this time block.');
      return;
    }
    if (!date) {
      setError('Select a date.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be later than start time.');
      return;
    }
    if (recurrence === 'custom' && customDays.length === 0) {
      setError('Pick at least one weekday for custom recurrence.');
      return;
    }

    if (editingBlock) {
      updateTimeBlock(editingBlock.id, {
        title: trimmed,
        date,
        startTime,
        endTime,
        category,
        recurrence,
        customDays,
        note,
      });
      onSaved?.(`Updated "${trimmed}".`);
    } else {
      addTimeBlock({
        title: trimmed,
        date,
        startTime,
        endTime,
        category,
        recurrence,
        customDays,
        note,
      });
      onSaved?.(`Scheduled "${trimmed}" (${startTime}–${endTime}).`);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingBlock) return;
    deleteTimeBlock(editingBlock.id);
    onSaved?.(`Removed "${editingBlock.title}".`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingBlock ? 'Edit Time Block' : 'New Time Block'}
      subtitle={
        editingBlock
          ? 'Update time slot, category color, or recurring cadence.'
          : 'Schedule a focused block with a category and optional recurrence.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="tb-title" className="block text-lg text-[var(--text-secondary)]">
            Title
          </label>
          <input
            id="tb-title"
            type="text"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., Deep work sprint, Strength training, Budget review"
            className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        {/* Date + Start / End */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="tb-date" className="block text-lg text-[var(--text-secondary)]">
              {recurrence === 'none' ? 'Date' : 'Start Date'}
            </label>
            <input
              id="tb-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tb-start" className="block text-lg text-[var(--text-secondary)]">
              Start
            </label>
            <input
              id="tb-start"
              type="time"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                if (error) setError(null);
              }}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tb-end" className="block text-lg text-[var(--text-secondary)]">
              End
            </label>
            <input
              id="tb-end"
              type="time"
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                if (error) setError(null);
              }}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Category Selector */}
        <div className="space-y-1.5">
          <span className="block text-lg text-[var(--text-secondary)]">Category</span>
          <div
            className="grid grid-cols-2 sm:grid-cols-5 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Category"
          >
            {CALENDAR_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              const style = CATEGORY_STYLES[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[44px] px-2.5 py-2 flex items-center justify-center gap-2 text-base leading-none cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 shrink-0 ${style.swatchBg}`}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recurrence Selector */}
        <div className="space-y-2">
          <span className="block text-lg text-[var(--text-secondary)]">Recurrence</span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Recurrence"
          >
            {RECURRENCE_OPTIONS.map((opt) => {
              const active = recurrence === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setRecurrence(opt.id);
                    if (error) setError(null);
                  }}
                  className={`min-h-[42px] px-2.5 py-1.5 text-base leading-none cursor-pointer interactive-transition ${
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

          {recurrence === 'custom' && (
            <div className="pt-1">
              <p className="text-base text-[var(--text-muted)] mb-1.5">Repeat on days</p>
              <div className="grid grid-cols-7 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {DAY_LABELS.map((day, idx) => {
                  const selected = customDays.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCustomDay(idx)}
                      className={`min-h-[42px] text-base leading-none cursor-pointer interactive-transition ${
                        selected
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Note */}
        <div className="space-y-1.5">
          <label htmlFor="tb-note" className="block text-lg text-[var(--text-secondary)]">
            Note <span className="text-base text-[var(--text-muted)]">(optional)</span>
          </label>
          <textarea
            id="tb-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Preparation, deliverable, or reminder..."
            className="w-full px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-y"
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

        {/* Footer */}
        <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          {editingBlock ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <Button variant="danger" size="sm" onClick={handleDelete}>
                  Confirm delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Keep
                </Button>
              </div>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </Button>
            )
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit">
              {editingBlock ? 'Save changes' : 'Add time block'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
