import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import {
  DAY_LABELS,
  HABIT_CATEGORIES,
  type HabitCategory,
  type HabitItem,
  type HabitSchedule,
  type LifeMode,
} from '../../types/life';
import { LIFE_MODES, getEffectiveHabitModes } from '../../storage/personalizationStore';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  editingHabit: HabitItem | null;
  defaultFreezesPerMonth?: number;
  onSave: (input: {
    name: string;
    category: HabitCategory;
    schedule: HabitSchedule;
    customDays: number[];
    activeModes: LifeMode[];
    freezesPerMonth: number;
  }) => void;
  onDelete?: (id: string) => void;
}

export function HabitFormModal({
  open,
  onClose,
  editingHabit,
  defaultFreezesPerMonth = 3,
  onSave,
  onDelete,
}: HabitFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Focus');
  const [schedule, setSchedule] = useState<HabitSchedule>('daily');
  const [customDays, setCustomDays] = useState<number[]>([1, 3, 5]);
  const [activeModes, setActiveModes] = useState<LifeMode[]>([
    'normal',
    'busy',
    'vacation',
    'recovery',
  ]);
  const [freezesPerMonth, setFreezesPerMonth] = useState<number>(defaultFreezesPerMonth);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setCategory(editingHabit.category);
      setSchedule(editingHabit.schedule);
      setCustomDays(editingHabit.customDays.length > 0 ? editingHabit.customDays : [1, 3, 5]);
      setActiveModes(getEffectiveHabitModes(editingHabit));
      setFreezesPerMonth(
        typeof editingHabit.freezesPerMonth === 'number'
          ? editingHabit.freezesPerMonth
          : defaultFreezesPerMonth
      );
    } else {
      setName('');
      setCategory('Focus');
      setSchedule('daily');
      setCustomDays([1, 3, 5]);
      setActiveModes(['normal', 'busy', 'vacation', 'recovery']);
      setFreezesPerMonth(defaultFreezesPerMonth);
    }
    setConfirmDelete(false);
  }, [open, editingHabit, defaultFreezesPerMonth]);

  const toggleDay = (dayIndex: number) => {
    setCustomDays((prev) =>
      prev.includes(dayIndex)
        ? prev.filter((d) => d !== dayIndex)
        : [...prev, dayIndex].sort((a, b) => a - b)
    );
  };

  const toggleMode = (mode: LifeMode) => {
    setActiveModes((prev) => {
      if (prev.includes(mode)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== mode);
      }
      return [...prev, mode];
    });
  };

  const canSubmit =
    name.trim().length > 0 && (schedule !== 'custom' || customDays.length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      name: name.trim(),
      category,
      schedule,
      customDays: schedule === 'custom' ? customDays : [],
      activeModes,
      freezesPerMonth: Math.max(0, Math.min(10, Math.round(freezesPerMonth))),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingHabit ? 'Edit habit' : 'New habit'}
      subtitle="Define a repeatable rhythm, which Life Modes show it, and monthly streak freezes."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Name */}
        <div className="space-y-1.5">
          <label htmlFor="habit-name" className="block text-lg text-[var(--text-secondary)]">
            Habit name
          </label>
          <input
            id="habit-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Read 20 pages, Walk outdoors, Stretch"
            autoFocus
            className="w-full min-h-[44px] px-3 py-2 text-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
          />
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <span className="block text-lg text-[var(--text-secondary)]">Category</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Habit category">
            {HABIT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={category === cat}
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 text-lg leading-none border whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                  category === cat
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] hover:border-[var(--border-strong)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Schedule */}
        <div className="space-y-2">
          <span className="block text-lg text-[var(--text-secondary)]">Frequency</span>
          <div
            className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Habit schedule"
          >
            {(
              [
                { value: 'daily', label: 'Daily' },
                { value: 'weekdays', label: 'Weekdays' },
                { value: 'custom', label: 'Custom days' },
              ] as { value: HabitSchedule; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={schedule === opt.value}
                onClick={() => setSchedule(opt.value)}
                className={`min-h-[42px] px-3 py-2 text-lg leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                  schedule === opt.value
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {schedule === 'custom' && (
            <div className="pt-2">
              <div className="grid grid-cols-7 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {DAY_LABELS.map((label, idx) => {
                  const selected = customDays.includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleDay(idx)}
                      className={`min-h-[42px] text-base leading-none cursor-pointer interactive-transition ${
                        selected
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {customDays.length === 0 && (
                <p className="text-base text-[var(--accent)] mt-1.5">
                  Select at least one day of the week.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Life Modes & Gentle Streak Freezes */}
        <div className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
          <div className="space-y-1.5">
            <span className="block text-lg text-[var(--text-secondary)]">
              Show in Life Modes
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
              {LIFE_MODES.map((mode) => {
                const selected = activeModes.includes(mode.id);
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleMode(mode.id)}
                    className={`min-h-[38px] px-2 text-base leading-none cursor-pointer interactive-transition ${
                      selected
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <label
                htmlFor="habit-freezes"
                className="block text-base text-[var(--text-secondary)]"
              >
                Monthly rest days / streak freezes
              </label>
              <p className="text-xs text-[var(--text-muted)]">
                Days per month you can rest without breaking this streak.
              </p>
            </div>
            <input
              id="habit-freezes"
              type="number"
              min={0}
              max={10}
              value={freezesPerMonth}
              onChange={(e) =>
                setFreezesPerMonth(Math.max(0, Math.min(10, Number(e.target.value) || 0)))
              }
              className="w-20 min-h-[38px] px-2.5 border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-center text-base text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className="pt-4 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          <div>
            {editingHabit && onDelete && (
              <>
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        onDelete(editingHabit.id);
                        onClose();
                      }}
                    >
                      Confirm delete
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                    Delete habit
                  </Button>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button variant="secondary" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={!canSubmit}>
              {editingHabit ? 'Save changes' : 'Create habit'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
