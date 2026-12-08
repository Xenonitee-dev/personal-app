import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GOAL_HORIZONS, type GoalHorizon } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { computeLongTermGoalProgress } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';

interface LongTermGoalsWidgetProps {
  onNavigateToGoals: () => void;
}

export function LongTermGoalsWidget({ onNavigateToGoals }: LongTermGoalsWidgetProps) {
  const { data, toggleGoalMilestone, toggleGoalTask } = useLifeStore();
  const [horizonFilter, setHorizonFilter] = useState<'all' | GoalHorizon>('all');

  const activeGoals = useMemo(
    () => data.longTermGoals.filter((g) => !g.archived),
    [data.longTermGoals]
  );

  const visibleGoals = useMemo(() => {
    if (horizonFilter === 'all') return activeGoals;
    return activeGoals.filter((g) => g.horizon === horizonFilter);
  }, [activeGoals, horizonFilter]);

  const avgProgress = useMemo(() => {
    if (activeGoals.length === 0) return 0;
    const sum = activeGoals.reduce(
      (acc, g) => acc + computeLongTermGoalProgress(g, data.habits, data.goals).percent,
      0
    );
    return Math.round(sum / activeGoals.length);
  }, [activeGoals, data.habits, data.goals]);

  return (
    <TextmodeFrame className="p-5">
      <SectionHeader
        index="05"
        title="Long-Term Goal Progress"
        meta={`${activeGoals.length} active · ${avgProgress}% avg`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
              role="tablist"
              aria-label="Filter dashboard goals by horizon"
            >
              <button
                type="button"
                role="tab"
                aria-selected={horizonFilter === 'all'}
                onClick={() => setHorizonFilter('all')}
                className={`px-2.5 py-1.5 text-sm leading-none whitespace-nowrap cursor-pointer interactive-transition ${
                  horizonFilter === 'all'
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                All
              </button>
              {GOAL_HORIZONS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  role="tab"
                  aria-selected={horizonFilter === h.id}
                  onClick={() => setHorizonFilter(h.id)}
                  className={`px-2.5 py-1.5 text-sm leading-none whitespace-nowrap cursor-pointer interactive-transition ${
                    horizonFilter === h.id
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {h.shortLabel}
                </button>
              ))}
            </div>

            <Button variant="secondary" size="sm" onClick={onNavigateToGoals}>
              <span>Goals</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        }
      />

      {visibleGoals.length === 0 ? (
        <div className="py-6 text-center border border-dashed border-[var(--border-rule)] space-y-2">
          <p className="text-lg text-[var(--text-secondary)]">
            No active long-term goals in this horizon yet.
          </p>
          <Button variant="secondary" size="sm" onClick={onNavigateToGoals}>
            <span>Open Goals</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleGoals.map((goal) => {
            const progress = computeLongTermGoalProgress(goal, data.habits, data.goals);
            const horizonLabel =
              GOAL_HORIZONS.find((h) => h.id === goal.horizon)?.label ?? goal.horizon;
            const nextMilestone = goal.milestones.find((m) => !m.completed);
            const nextTask = !nextMilestone
              ? goal.tasks.find((t) => !t.completed)
              : undefined;

            return (
              <div
                key={goal.id}
                className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
                    <span className="text-[var(--accent)]">
                      {horizonLabel}
                      {goal.targetYear ? ` · ${goal.targetYear}` : ''}
                    </span>
                    <span className="tnum text-[var(--text-primary)]">
                      {progress.percent}%
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onNavigateToGoals}
                    className="text-left text-xl leading-tight text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    {goal.title}
                  </button>

                  <p className="text-sm text-[var(--text-muted)] tnum">
                    Milestones {progress.milestonesDone}/{progress.milestonesTotal} · Tasks{' '}
                    {progress.tasksDone}/{progress.tasksTotal}
                    {progress.linkedHabitsCount > 0
                      ? ` · Habits ${progress.habitLogsDone}/${progress.habitLogsTarget}`
                      : ''}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <ProgressBar
                    value={progress.percent}
                    label={`${goal.title} progress`}
                    accent={goal.horizon === '1y' || progress.percent >= 100}
                    showBlocks
                    blockCount={12}
                  />

                  {/* Interactive next open milestone or task */}
                  {nextMilestone ? (
                    <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center gap-2 min-w-0">
                      <Checkbox
                        checked={nextMilestone.completed}
                        onChange={() => toggleGoalMilestone(goal.id, nextMilestone.id)}
                        ariaLabel={`Complete milestone ${nextMilestone.title}`}
                        accent
                      />
                      <span className="text-base text-[var(--text-secondary)] truncate">
                        Next: {nextMilestone.title}
                      </span>
                    </div>
                  ) : nextTask ? (
                    <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center gap-2 min-w-0">
                      <Checkbox
                        checked={nextTask.completed}
                        onChange={() => toggleGoalTask(goal.id, nextTask.id)}
                        ariaLabel={`Complete task ${nextTask.title}`}
                      />
                      <span className="text-base text-[var(--text-secondary)] truncate">
                        Next: {nextTask.title}
                      </span>
                    </div>
                  ) : (
                    <p className="pt-2 border-t border-[var(--border-hairline)] text-sm text-[var(--success)]">
                      All milestones and tasks checked off.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </TextmodeFrame>
  );
}
