import React, { useState } from 'react';
import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { computeFitnessGoalProgress } from '../../storage/healthStore';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';

interface FitnessGoalsPanelProps {
  onFeedback: (msg: string) => void;
}

export function FitnessGoalsPanel({ onFeedback }: FitnessGoalsPanelProps) {
  const {
    data,
    addFitnessGoal,
    updateFitnessGoalCurrent,
    deleteFitnessGoal,
  } = useLifeStore();
  const goals = data.health.fitnessGoals;

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [unit, setUnit] = useState('kg');
  const [startValue, setStartValue] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');

  const [draftValues, setDraftValues] = useState<Record<string, string>>({});

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const start = Number.parseFloat(startValue);
    const target = Number.parseFloat(targetValue);
    const current = currentValue ? Number.parseFloat(currentValue) : start;
    if (!trimmed || !Number.isFinite(start) || !Number.isFinite(target)) return;

    addFitnessGoal({
      title: trimmed,
      unit: unit.trim() || 'pts',
      startValue: start,
      currentValue: Number.isFinite(current) ? current : start,
      targetValue: target,
      targetDate,
      note,
    });
    setTitle('');
    setStartValue('');
    setCurrentValue('');
    setTargetValue('');
    setTargetDate('');
    setNote('');
    setShowAdd(false);
    onFeedback(`Created fitness goal "${trimmed}".`);
  };

  const handleUpdateCurrent = (id: string, goalTitle: string, nextVal: number, goalUnit: string) => {
    if (!Number.isFinite(nextVal)) return;
    updateFitnessGoalCurrent(id, nextVal);
    onFeedback(`Updated "${goalTitle}" to ${nextVal} ${goalUnit}.`);
  };

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="07"
        title="Fitness Goals"
        meta={`${goals.length} active target${goals.length === 1 ? '' : 's'}`}
        action={
          <Button
            variant={showAdd ? 'ghost' : 'primary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'Set goal'}</span>
          </Button>
        }
      />

      {showAdd && (
        <form onSubmit={handleCreate} className="p-4 surface-subtle space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 space-y-1">
              <label htmlFor="fg-title" className="block text-sm text-[var(--text-muted)]">
                Goal Title
              </label>
              <input
                id="fg-title"
                type="text"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Run 10 km, Reach 69 kg, 100 kg Squat"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="fg-unit" className="block text-sm text-[var(--text-muted)]">
                Unit
              </label>
              <input
                id="fg-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg / cm / km"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="sm:col-span-4 space-y-1">
              <label htmlFor="fg-date" className="block text-sm text-[var(--text-muted)]">
                Target Date
              </label>
              <input
                id="fg-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="fg-start" className="block text-sm text-[var(--text-muted)]">
                Start Value*
              </label>
              <input
                id="fg-start"
                type="number"
                step="0.1"
                value={startValue}
                onChange={(e) => setStartValue(e.target.value)}
                placeholder="74.5"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="fg-curr" className="block text-sm text-[var(--text-muted)]">
                Current Value
              </label>
              <input
                id="fg-curr"
                type="number"
                step="0.1"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                placeholder="Defaults to start"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="fg-target" className="block text-sm text-[var(--text-muted)]">
                Target Value*
              </label>
              <input
                id="fg-target"
                type="number"
                step="0.1"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="69.5"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional plan or strategy note..."
              aria-label="Fitness goal note"
              className="flex-1 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!title.trim() || !startValue || !targetValue}
            >
              Save goal
            </Button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">No fitness goals set yet.</p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Set targets for weight, strength, running distance, or body measurements above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {goals.map((goal) => {
            const pct = computeFitnessGoalProgress(goal);
            const isDecreasing = goal.targetValue < goal.startValue;
            const remaining = isDecreasing
              ? Math.max(0, Math.round((goal.currentValue - goal.targetValue) * 10) / 10)
              : Math.max(0, Math.round((goal.targetValue - goal.currentValue) * 10) / 10);
            const step = goal.unit === 'kg' || goal.unit === 'cm' ? 0.5 : 1;

            return (
              <div
                key={goal.id}
                className="p-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-xl leading-tight text-[var(--text-primary)]">
                      {goal.title}
                    </h3>
                    <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
                      {goal.targetDate ? `By ${formatShortDate(goal.targetDate)} · ` : ''}
                      {remaining === 0
                        ? 'Target reached'
                        : `${remaining} ${goal.unit} to go`}
                    </p>
                    {goal.note && (
                      <p className="text-sm text-[var(--text-muted)] mt-0.5">{goal.note}</p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete fitness goal ${goal.title}`}
                    onClick={() => {
                      deleteFitnessGoal(goal.id);
                      onFeedback(`Removed fitness goal "${goal.title}".`);
                    }}
                    className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 tnum">
                    <span className="text-2xl leading-none text-[var(--text-primary)]">
                      {goal.currentValue} {goal.unit}
                    </span>
                    <span className="text-sm text-[var(--text-muted)]">
                      {goal.startValue} → {goal.targetValue} {goal.unit}
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    label={`${goal.title} progress`}
                    accent={pct >= 100}
                    showBlocks
                    blockCount={12}
                  />
                </div>

                {/* Quick Step + Direct Value Update */}
                <div className="pt-2.5 border-t border-[var(--border-hairline)] flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Decrease ${goal.title} by ${step} ${goal.unit}`}
                    onClick={() =>
                      handleUpdateCurrent(
                        goal.id,
                        goal.title,
                        Math.round((goal.currentValue - step) * 10) / 10,
                        goal.unit
                      )
                    }
                    className="min-h-[36px] min-w-[36px]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`Increase ${goal.title} by ${step} ${goal.unit}`}
                    onClick={() =>
                      handleUpdateCurrent(
                        goal.id,
                        goal.title,
                        Math.round((goal.currentValue + step) * 10) / 10,
                        goal.unit
                      )
                    }
                    className="min-h-[36px] min-w-[36px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </Button>

                  <input
                    type="number"
                    step="0.1"
                    value={draftValues[goal.id] ?? ''}
                    onChange={(e) =>
                      setDraftValues((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    placeholder={`Set (${goal.unit})`}
                    aria-label={`Update current value for ${goal.title}`}
                    className="flex-1 min-w-0 min-h-[36px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                  />
                  <Button
                    variant="primary"
                    size="icon"
                    aria-label={`Save updated value for ${goal.title}`}
                    onClick={() => {
                      const raw = draftValues[goal.id];
                      const val = Number.parseFloat(raw ?? '');
                      if (!Number.isFinite(val)) return;
                      handleUpdateCurrent(goal.id, goal.title, val, goal.unit);
                      setDraftValues((prev) => ({ ...prev, [goal.id]: '' }));
                    }}
                    className="min-h-[36px] min-w-[36px]"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </TextmodeFrame>
  );
}
