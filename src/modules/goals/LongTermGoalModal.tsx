import React, { useEffect, useState } from 'react';
import { Archive, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  GOAL_HORIZONS,
  type GoalHorizon,
  type LongTermGoal,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';

interface LongTermGoalModalProps {
  open: boolean;
  onClose: () => void;
  initialHorizon?: GoalHorizon;
  editingGoal?: LongTermGoal | null;
  onSaved?: (message: string) => void;
  onDeleted?: (goal: LongTermGoal) => void;
}

const TARGET_SESSION_PRESETS = [10, 15, 20, 30, 50];

function defaultTargetYearFor(horizon: GoalHorizon): string {
  const year = new Date().getFullYear();
  if (horizon === '1y') return String(year + 1);
  if (horizon === '5y') return String(year + 5);
  if (horizon === '10y') return String(year + 10);
  return 'Lifetime';
}

export function LongTermGoalModal({
  open,
  onClose,
  initialHorizon = '1y',
  editingGoal = null,
  onSaved,
  onDeleted,
}: LongTermGoalModalProps) {
  const {
    data,
    addLongTermGoal,
    updateLongTermGoal,
    archiveLongTermGoal,
    restoreLongTermGoal,
  } = useLifeStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>(initialHorizon);
  const [targetYear, setTargetYear] = useState(defaultTargetYearFor(initialHorizon));
  const [milestones, setMilestones] = useState<string[]>([]);
  const [milestoneDraft, setMilestoneDraft] = useState('');
  const [tasks, setTasks] = useState<string[]>([]);
  const [taskDraft, setTaskDraft] = useState('');
  const [linkedHabitIds, setLinkedHabitIds] = useState<string[]>([]);
  const [habitTargetCompletions, setHabitTargetCompletions] = useState<number>(12);
  const [linkedDailyGoalIds, setLinkedDailyGoalIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setMilestoneDraft('');
    setTaskDraft('');
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description);
      setHorizon(editingGoal.horizon);
      setTargetYear(editingGoal.targetYear || defaultTargetYearFor(editingGoal.horizon));
      setMilestones([]);
      setTasks([]);
      setLinkedHabitIds(editingGoal.linkedHabitIds);
      setHabitTargetCompletions(editingGoal.habitTargetCompletions || 12);
      setLinkedDailyGoalIds(editingGoal.linkedDailyGoalIds);
    } else {
      setTitle('');
      setDescription('');
      setHorizon(initialHorizon);
      setTargetYear(defaultTargetYearFor(initialHorizon));
      setMilestones([]);
      setTasks([]);
      setLinkedHabitIds([]);
      setHabitTargetCompletions(12);
      setLinkedDailyGoalIds([]);
    }
  }, [open, editingGoal, initialHorizon]);

  const activeDailyGoals = data.goals.filter((g) => !g.archived).slice(0, 12);

  const handleHorizonChange = (next: GoalHorizon) => {
    setHorizon(next);
    if (!editingGoal) {
      setTargetYear(defaultTargetYearFor(next));
    }
  };

  const addDraftMilestone = () => {
    const trimmed = milestoneDraft.trim();
    if (!trimmed) return;
    setMilestones((prev) => [...prev, trimmed]);
    setMilestoneDraft('');
  };

  const addDraftTask = () => {
    const trimmed = taskDraft.trim();
    if (!trimmed) return;
    setTasks((prev) => [...prev, trimmed]);
    setTaskDraft('');
  };

  const toggleHabitSelection = (habitId: string) => {
    setLinkedHabitIds((prev) =>
      prev.includes(habitId) ? prev.filter((id) => id !== habitId) : [...prev, habitId]
    );
  };

  const toggleDailyGoalSelection = (goalId: string) => {
    setLinkedDailyGoalIds((prev) =>
      prev.includes(goalId) ? prev.filter((id) => id !== goalId) : [...prev, goalId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a clear title for this goal.');
      return;
    }

    if (editingGoal) {
      updateLongTermGoal(editingGoal.id, {
        title: trimmed,
        description,
        horizon,
        targetYear: targetYear.trim() || defaultTargetYearFor(horizon),
        linkedHabitIds,
        habitTargetCompletions,
        linkedDailyGoalIds,
      });
      onSaved?.(`Updated "${trimmed}".`);
    } else {
      const pendingMilestones = milestoneDraft.trim()
        ? [...milestones, milestoneDraft.trim()]
        : milestones;
      const pendingTasks = taskDraft.trim() ? [...tasks, taskDraft.trim()] : tasks;

      addLongTermGoal({
        title: trimmed,
        description,
        horizon,
        targetYear: targetYear.trim() || defaultTargetYearFor(horizon),
        milestones: pendingMilestones,
        tasks: pendingTasks,
        linkedHabitIds,
        habitTargetCompletions,
        linkedDailyGoalIds,
      });
      onSaved?.(`Added ${GOAL_HORIZONS.find((h) => h.id === horizon)?.label ?? ''} goal "${trimmed}".`);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGoal ? 'Edit Long-Term Goal' : 'New Long-Term Goal'}
      subtitle={
        editingGoal
          ? 'Update horizon, target timeframe, or linked habits and daily goals.'
          : 'Define a 1-year, 5-year, 10-year, or lifetime direction with milestones and links.'
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="ltg-title" className="block text-lg text-[var(--text-secondary)]">
            Goal Title
          </label>
          <input
            id="ltg-title"
            type="text"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., Launch independent product, Speak conversational Japanese"
            className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        {/* Horizon + Target Year */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 space-y-1.5">
            <span className="block text-lg text-[var(--text-secondary)]">Horizon</span>
            <div
              className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
              role="radiogroup"
              aria-label="Goal horizon"
            >
              {GOAL_HORIZONS.map((h) => {
                const active = horizon === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleHorizonChange(h.id)}
                    className={`min-h-[42px] px-2 text-base leading-none whitespace-nowrap cursor-pointer interactive-transition ${
                      active
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="ltg-year" className="block text-lg text-[var(--text-secondary)]">
              Target
            </label>
            <input
              id="ltg-year"
              type="text"
              value={targetYear}
              onChange={(e) => setTargetYear(e.target.value)}
              placeholder="e.g., 2027"
              className="w-full min-h-[42px] px-3 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label htmlFor="ltg-desc" className="block text-lg text-[var(--text-secondary)]">
            Why it matters <span className="text-base text-[var(--text-muted)]">(optional)</span>
          </label>
          <textarea
            id="ltg-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what success looks like when you look back..."
            className="w-full px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-y"
          />
        </div>

        {/* Initial Milestones & Tasks (only during creation — inline editing handles them on existing cards) */}
        {!editingGoal && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Milestones */}
            <div className="space-y-2">
              <span className="block text-lg text-[var(--text-secondary)]">
                Milestones ({milestones.length})
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={milestoneDraft}
                  onChange={(e) => setMilestoneDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDraftMilestone();
                    }
                  }}
                  placeholder="Add milestone..."
                  aria-label="New milestone"
                  className="flex-1 min-w-0 min-h-[40px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <Button variant="secondary" size="sm" onClick={addDraftMilestone}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </Button>
              </div>
              {milestones.length > 0 && (
                <ul className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {milestones.map((m, i) => (
                    <li
                      key={`${m}-${i}`}
                      className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-base"
                    >
                      <span className="truncate text-[var(--text-primary)]">{m}</span>
                      <button
                        type="button"
                        onClick={() => setMilestones((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Remove milestone ${m}`}
                        className="text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Tasks */}
            <div className="space-y-2">
              <span className="block text-lg text-[var(--text-secondary)]">
                Action Tasks ({tasks.length})
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={taskDraft}
                  onChange={(e) => setTaskDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDraftTask();
                    }
                  }}
                  placeholder="Add linked task..."
                  aria-label="New linked task"
                  className="flex-1 min-w-0 min-h-[40px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <Button variant="secondary" size="sm" onClick={addDraftTask}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </Button>
              </div>
              {tasks.length > 0 && (
                <ul className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {tasks.map((t, i) => (
                    <li
                      key={`${t}-${i}`}
                      className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-base"
                    >
                      <span className="truncate text-[var(--text-primary)]">{t}</span>
                      <button
                        type="button"
                        onClick={() => setTasks((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Remove task ${t}`}
                        className="text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Linked Habits */}
        <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-lg text-[var(--text-secondary)]">
              Linked Habits ({linkedHabitIds.length})
            </span>
            {linkedHabitIds.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-[var(--text-muted)]">Target check-ins / habit:</span>
                <div className="inline-flex border border-[var(--border-rule)] divide-x divide-[var(--border-rule)]">
                  {TARGET_SESSION_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setHabitTargetCompletions(n)}
                      className={`px-2 py-1 text-sm leading-none tnum cursor-pointer interactive-transition ${
                        habitTargetCompletions === n
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {data.habits.length === 0 ? (
            <p className="text-base text-[var(--text-muted)]">
              No habits created yet. Habits you add can be linked here to feed goal progress automatically.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 border border-[var(--border-rule)] bg-[var(--bg-canvas)]">
              {data.habits.map((habit) => {
                const checked = linkedHabitIds.includes(habit.id);
                return (
                  <div
                    key={habit.id}
                    className="flex items-center gap-2 px-1.5 py-1 min-w-0"
                  >
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleHabitSelection(habit.id)}
                      ariaLabel={`Link habit ${habit.name}`}
                      accent
                    />
                    <div className="min-w-0">
                      <p className="text-base text-[var(--text-primary)] truncate leading-tight">
                        {habit.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] tnum">
                        {habit.category} · {habit.completedDates.length} logs
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Linked Daily Goals */}
        {activeDailyGoals.length > 0 && (
          <div className="space-y-2">
            <span className="block text-lg text-[var(--text-secondary)]">
              Linked Daily Goals ({linkedDailyGoalIds.length})
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-2 border border-[var(--border-rule)] bg-[var(--bg-canvas)]">
              {activeDailyGoals.map((dg) => {
                const checked = linkedDailyGoalIds.includes(dg.id);
                return (
                  <div key={dg.id} className="flex items-center gap-2 px-1.5 py-1 min-w-0">
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleDailyGoalSelection(dg.id)}
                      ariaLabel={`Link daily goal ${dg.title}`}
                    />
                    <div className="min-w-0">
                      <p className="text-base text-[var(--text-primary)] truncate leading-tight">
                        {dg.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] tnum">
                        {formatShortDate(dg.date)} · {dg.completed ? 'Done' : 'Open'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="text-base text-[var(--accent-fg)] bg-[var(--accent)] px-3 py-2"
          >
            {error}
          </p>
        )}

        {/* Footer — Archive, Restore, or Delete (with Undo) */}
        <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          {editingGoal ? (
            <div className="flex items-center gap-2">
              {editingGoal.archived ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    restoreLongTermGoal(editingGoal.id);
                    onSaved?.(`Restored "${editingGoal.title}" to active goals.`);
                    onClose();
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restore</span>
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    archiveLongTermGoal(editingGoal.id);
                    onSaved?.(`Archived "${editingGoal.title}".`);
                    onClose();
                  }}
                >
                  <Archive className="w-4 h-4" />
                  <span>Archive</span>
                </Button>
              )}

              {onDeleted && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    onDeleted(editingGoal);
                    onClose();
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </Button>
              )}
            </div>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit">
              {editingGoal ? 'Save changes' : 'Create goal'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
