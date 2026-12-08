import React, { useState } from 'react';
import { ArrowRight, Coffee, ShieldCheck } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { computeHabitStreaks, isHabitDueOnDate } from '../../storage/localStore';
import { LIFE_MODES, isHabitVisibleInMode } from '../../storage/personalizationStore';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';

interface HabitsDueWidgetProps {
  onNavigateToHabits: () => void;
}

export function HabitsDueWidget({ onNavigateToHabits }: HabitsDueWidgetProps) {
  const { data, selectedDate, toggleHabitDate, toggleHabitRestDate } = useLifeStore();
  const [showPaused, setShowPaused] = useState(false);

  const cfg = data.workspaceConfig;
  const activeMode = LIFE_MODES.find((m) => m.id === cfg.lifeMode) ?? LIFE_MODES[0];

  const allDueHabits = data.habits.filter((h) => isHabitDueOnDate(h, selectedDate));
  const modeDueHabits = allDueHabits.filter((h) => isHabitVisibleInMode(h, cfg.lifeMode));
  const pausedCount = allDueHabits.length - modeDueHabits.length;
  const dueHabits = showPaused ? allDueHabits : modeDueHabits;
  const doneCount = dueHabits.filter((h) => h.completedDates.includes(selectedDate)).length;

  return (
    <TextmodeFrame className="p-5 flex flex-col">
      <SectionHeader
        index="03"
        title="Habits Due Today"
        meta={`${doneCount}/${dueHabits.length}${
          cfg.lifeMode !== 'normal' ? ` · ${activeMode.label}` : ''
        }`}
        action={
          <Button variant="ghost" size="sm" onClick={onNavigateToHabits}>
            <span>All habits</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        }
      />

      {pausedCount > 0 && (
        <div className="mb-2 px-2.5 py-1.5 border border-[var(--border-rule)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              {pausedCount} {pausedCount === 1 ? 'habit' : 'habits'} paused in {activeMode.label}{' '}
              mode
            </span>
          </span>
          <button
            type="button"
            onClick={() => setShowPaused((v) => !v)}
            className="text-[var(--accent)] hover:underline cursor-pointer"
          >
            {showPaused ? 'Hide paused' : 'Show all'}
          </button>
        </div>
      )}

      {dueHabits.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            {pausedCount > 0
              ? `All scheduled habits are paused in ${activeMode.label} mode.`
              : 'No habits scheduled for this date.'}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            {pausedCount > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setShowPaused(true)}>
                Show paused ({pausedCount})
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={onNavigateToHabits}>
              Manage habits
            </Button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {dueHabits.map((habit) => {
            const done = habit.completedDates.includes(selectedDate);
            const isRest = (habit.restDates ?? []).includes(selectedDate);
            const isModePaused = !isHabitVisibleInMode(habit, cfg.lifeMode);
            const { current } = computeHabitStreaks(habit, selectedDate, {
              gentleEnabled: cfg.gentleStreaksEnabled,
              defaultFreezesPerMonth: cfg.defaultFreezesPerMonth,
              modePausedDates: cfg.modePausedDates,
            });
            return (
              <li
                key={habit.id}
                className={`py-3 flex items-center gap-3 ${isModePaused ? 'opacity-65' : ''}`}
              >
                <Checkbox
                  checked={done}
                  onChange={() => toggleHabitDate(habit.id, selectedDate)}
                  ariaLabel={`Toggle "${habit.name}" for ${selectedDate}`}
                />
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-xl leading-[1.1] truncate interactive-transition ${
                      done
                        ? 'line-through text-[var(--text-muted)]'
                        : isRest
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {habit.name}
                  </p>
                  <p className="text-base text-[var(--text-muted)] mt-0.5 leading-none">
                    <span>{habit.category}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tnum">
                      {current > 0 ? `${current}d streak` : '0d streak'}
                    </span>
                    {isRest && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[var(--accent)]">Rest</span>
                      </>
                    )}
                  </p>
                </div>
                {cfg.gentleStreaksEnabled && !done && (
                  <button
                    type="button"
                    onClick={() => toggleHabitRestDate(habit.id, selectedDate)}
                    title={isRest ? 'Cancel rest day' : 'Take a streak-safe rest day'}
                    aria-label={isRest ? `Remove rest day for ${habit.name}` : `Mark rest day for ${habit.name}`}
                    className={`min-h-[30px] px-2 border text-xs inline-flex items-center gap-1 cursor-pointer interactive-transition shrink-0 ${
                      isRest
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Coffee className="w-3 h-3" />
                    <span>{isRest ? 'Rest' : 'Freeze'}</span>
                  </button>
                )}
                <span
                  className={`text-lg tnum shrink-0 ${
                    done
                      ? 'text-[var(--success)]'
                      : isRest
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  {done ? '[×]' : isRest ? '[~]' : '[ ]'}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </TextmodeFrame>
  );
}
