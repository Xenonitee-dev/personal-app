import React, { useEffect, useState } from 'react';
import {
  WORKOUT_CATEGORIES,
  type WorkoutCategory,
  type WorkoutLog,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface WorkoutModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
  editingWorkout?: WorkoutLog | null;
  onSaved?: (msg: string) => void;
}

export function WorkoutModal({
  open,
  onClose,
  defaultDate,
  editingWorkout = null,
  onSaved,
}: WorkoutModalProps) {
  const { addWorkout, updateWorkout } = useLifeStore();

  const [exercise, setExercise] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('Strength');
  const [date, setDate] = useState(defaultDate || getTodayKey());
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [weightKg, setWeightKg] = useState('0');
  const [durationMin, setDurationMin] = useState('20');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingWorkout) {
      setExercise(editingWorkout.exercise);
      setCategory(editingWorkout.category);
      setDate(editingWorkout.date);
      setSets(String(editingWorkout.sets));
      setReps(String(editingWorkout.reps));
      setWeightKg(String(editingWorkout.weightKg));
      setDurationMin(String(editingWorkout.durationMin));
      setNote(editingWorkout.note);
    } else {
      setExercise('');
      setCategory('Strength');
      setDate(defaultDate || getTodayKey());
      setSets('3');
      setReps('10');
      setWeightKg('0');
      setDurationMin('25');
      setNote('');
    }
  }, [open, editingWorkout, defaultDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = exercise.trim();
    if (!trimmed) {
      setError('Enter an exercise or activity name.');
      return;
    }
    const parsedSets = Math.max(0, Number.parseInt(sets, 10) || 0);
    const parsedReps = Math.max(0, Number.parseInt(reps, 10) || 0);
    const parsedWeight = Math.max(0, Number.parseFloat(weightKg) || 0);
    const parsedDuration = Math.max(0, Number.parseInt(durationMin, 10) || 0);

    if (editingWorkout) {
      updateWorkout(editingWorkout.id, {
        date,
        exercise: trimmed,
        category,
        sets: parsedSets,
        reps: parsedReps,
        weightKg: parsedWeight,
        durationMin: parsedDuration,
        note,
      });
      onSaved?.(`Updated workout "${trimmed}".`);
    } else {
      addWorkout({
        date,
        exercise: trimmed,
        category,
        sets: parsedSets,
        reps: parsedReps,
        weightKg: parsedWeight,
        durationMin: parsedDuration,
        note,
      });
      onSaved?.(`Logged workout "${trimmed}".`);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingWorkout ? 'Edit Workout Entry' : 'Log Workout'}
      subtitle="Track exercise sets, reps, load, and duration privately in local storage."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category Switcher */}
        <div
          className="grid grid-cols-4 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Workout category"
        >
          {WORKOUT_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] px-1 text-base leading-none cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Exercise + Date */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 space-y-1.5">
            <label htmlFor="wrk-name" className="block text-lg text-[var(--text-secondary)]">
              Exercise / Activity
            </label>
            <input
              id="wrk-name"
              type="text"
              autoFocus
              value={exercise}
              onChange={(e) => {
                setExercise(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Barbell Squat, 5K Run, Pull-Ups"
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="wrk-date" className="block text-lg text-[var(--text-secondary)]">
              Date
            </label>
            <input
              id="wrk-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Sets / Reps / Weight / Duration */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="wrk-sets" className="block text-base text-[var(--text-secondary)]">
              Sets
            </label>
            <input
              id="wrk-sets"
              type="number"
              min="0"
              step="1"
              value={sets}
              onChange={(e) => setSets(e.target.value)}
              className="w-full min-h-[42px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wrk-reps" className="block text-base text-[var(--text-secondary)]">
              Reps
            </label>
            <input
              id="wrk-reps"
              type="number"
              min="0"
              step="1"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              className="w-full min-h-[42px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wrk-weight" className="block text-base text-[var(--text-secondary)]">
              Weight (kg)
            </label>
            <input
              id="wrk-weight"
              type="number"
              min="0"
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full min-h-[42px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wrk-dur" className="block text-base text-[var(--text-secondary)]">
              Duration (min)
            </label>
            <input
              id="wrk-dur"
              type="number"
              min="0"
              step="1"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              className="w-full min-h-[42px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Note */}
        <div className="space-y-1.5">
          <label htmlFor="wrk-note" className="block text-lg text-[var(--text-secondary)]">
            Note <span className="text-base text-[var(--text-muted)]">(optional)</span>
          </label>
          <input
            id="wrk-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="RPE, pace, form cues, or rest intervals..."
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
            {editingWorkout ? 'Save changes' : 'Log workout'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
