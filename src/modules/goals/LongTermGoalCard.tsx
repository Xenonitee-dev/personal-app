import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { GOAL_HORIZONS, type LongTermGoal } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeLongTermGoalProgress,
  formatShortDate,
  getTodayKey,
} from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface LongTermGoalCardProps {
  goal: LongTermGoal;
  onEdit: (goal: LongTermGoal) => void;
  onArchive: (goal: LongTermGoal) => void;
  onRestore: (goal: LongTermGoal) => void;
  onDelete: (goal: LongTermGoal) => void;
}

export function LongTermGoalCard({
  goal,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: LongTermGoalCardProps) {
  const {
    data,
    addGoalMilestone,
    toggleGoalMilestone,
    removeGoalMilestone,
    addGoalTask,
    toggleGoalTask,
    removeGoalTask,
    toggleGoalLinkedHabit,
    toggleGoalLinkedDailyGoal,
    toggleHabitDate,
    toggleGoal,
  } = useLifeStore();

  const [expanded, setExpanded] = useState(!goal.archived);
  const [newMilestone, setNewMilestone] = useState('');
  const [newTask, setNewTask] = useState('');
  const [selectedHabitToLink, setSelectedHabitToLink] = useState('');
  const [selectedDailyToLink, setSelectedDailyToLink] = useState('');

  const todayKey = getTodayKey();
  const horizonMeta = GOAL_HORIZONS.find((h) => h.id === goal.horizon);

  const progress = useMemo(
    () => computeLongTermGoalProgress(goal, data.habits, data.goals),
    [goal, data.habits, data.goals]
  );

  const linkedHabits = useMemo(
    () => data.habits.filter((h) => goal.linkedHabitIds.includes(h.id)),
    [data.habits, goal.linkedHabitIds]
  );

  const availableHabits = useMemo(
    () => data.habits.filter((h) => !goal.linkedHabitIds.includes(h.id)),
    [data.habits, goal.linkedHabitIds]
  );

  const linkedDailyGoals = useMemo(
    () => data.goals.filter((g) => goal.linkedDailyGoalIds.includes(g.id)),
    [data.goals, goal.linkedDailyGoalIds]
  );

  const availableDailyGoals = useMemo(
    () =>
      data.goals
        .filter((g) => !g.archived && !goal.linkedDailyGoalIds.includes(g.id))
        .slice(0, 15),
    [data.goals, goal.linkedDailyGoalIds]
  );

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestone.trim()) return;
    addGoalMilestone(goal.id, newMilestone);
    setNewMilestone('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    addGoalTask(goal.id, newTask);
    setNewTask('');
  };

  const handleLinkHabit = () => {
    if (!selectedHabitToLink) return;
    toggleGoalLinkedHabit(goal.id, selectedHabitToLink);
    setSelectedHabitToLink('');
  };

  const handleLinkDailyGoal = () => {
    if (!selectedDailyToLink) return;
    toggleGoalLinkedDailyGoal(goal.id, selectedDailyToLink);
    setSelectedDailyToLink('');
  };

  const targetPerHabit = Math.max(1, goal.habitTargetCompletions || 10);

  return (
    <motion.article
      layout
      variants={listItemVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <TextmodeFrame
        as="div"
        className={`p-5 space-y-4 ${goal.archived ? 'opacity-85' : ''}`}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-base leading-none text-[var(--text-muted)]">
              <span className="text-[var(--accent)]">{horizonMeta?.label ?? goal.horizon}</span>
              {goal.targetYear && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tnum">Target {goal.targetYear}</span>
                </>
              )}
              {goal.archived && goal.archivedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tnum">
                    Archived {formatShortDate(goal.archivedAt.slice(0, 10))}
                  </span>
                </>
              )}
            </div>

            <h3 className="text-2xl sm:text-[1.75rem] leading-[0.95] text-[var(--text-primary)] tracking-[-0.02em]">
              {goal.title}
            </h3>

            {goal.description && (
              <p className="text-base text-[var(--text-muted)] leading-snug max-w-2xl">
                {goal.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  <span>Details</span>
                </>
              )}
            </Button>

            <Button
              variant="secondary"
              size="icon"
              onClick={() => onEdit(goal)}
              aria-label={`Edit goal ${goal.title}`}
              title="Edit goal"
            >
              <Pencil className="w-4 h-4" />
            </Button>

            {goal.archived ? (
              <Button variant="primary" size="sm" onClick={() => onRestore(goal)}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore</span>
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onArchive(goal)}
                aria-label={`Archive goal ${goal.title}`}
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Archive</span>
              </Button>
            )}

            <Button
              variant="danger"
              size="sm"
              onClick={() => onDelete(goal)}
              aria-label={`Delete goal ${goal.title}`}
              title="Delete goal"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </Button>
          </div>
        </div>

        {/* Live Progress Bar & Breakdown */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-base">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--text-muted)] tnum">
              <span>
                Milestones {progress.milestonesDone}/{progress.milestonesTotal}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Tasks {progress.tasksDone}/{progress.tasksTotal}
              </span>
              {progress.linkedHabitsCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Habit logs {progress.habitLogsDone}/{progress.habitLogsTarget}
                  </span>
                </>
              )}
            </div>
            <span className="text-xl leading-none text-[var(--text-primary)] tnum">
              {progress.percent}%
            </span>
          </div>

          <ProgressBar
            value={progress.percent}
            label={`${goal.title} progress`}
            accent={progress.percent >= 100}
            showBlocks
            blockCount={16}
          />
        </div>

        {/* Expandable Milestones, Linked Tasks, and Linked Habits */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
              exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
              className="pt-4 border-t border-[var(--border-rule)] grid grid-cols-1 lg:grid-cols-3 gap-5"
            >
              {/* 1. Milestones */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)]">
                  <h4 className="text-lg text-[var(--text-secondary)]">Milestones</h4>
                  <span className="text-base text-[var(--text-muted)] tnum">
                    {progress.milestonesDone}/{progress.milestonesTotal}
                  </span>
                </div>

                {goal.milestones.length === 0 ? (
                  <p className="text-base text-[var(--text-muted)]">
                    No milestones yet. Break this goal into clear checkpoints.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {goal.milestones.map((ms) => (
                      <li
                        key={ms.id}
                        className="py-2 flex items-start justify-between gap-2 group"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Checkbox
                            checked={ms.completed}
                            onChange={() => toggleGoalMilestone(goal.id, ms.id)}
                            ariaLabel={`Toggle milestone ${ms.title}`}
                            accent
                          />
                          <div className="min-w-0 pt-0.5">
                            <p
                              className={`text-lg leading-tight break-words interactive-transition ${
                                ms.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {ms.title}
                            </p>
                            {ms.completed && ms.completedAt && (
                              <p className="text-xs text-[var(--text-muted)] tnum mt-0.5">
                                Completed {formatShortDate(ms.completedAt)}
                              </p>
                            )}
                          </div>
                        </div>
                        {!goal.archived && (
                          <button
                            type="button"
                            onClick={() => removeGoalMilestone(goal.id, ms.id)}
                            aria-label={`Remove milestone ${ms.title}`}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {!goal.archived && (
                  <form onSubmit={handleAddMilestone} className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      value={newMilestone}
                      onChange={(e) => setNewMilestone(e.target.value)}
                      placeholder="Add milestone..."
                      aria-label={`Add milestone to ${goal.title}`}
                      className="flex-1 min-w-0 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={!newMilestone.trim()}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </Button>
                  </form>
                )}
              </div>

              {/* 2. Linked Tasks & Linked Daily Goals */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)]">
                  <h4 className="text-lg text-[var(--text-secondary)]">Linked Tasks</h4>
                  <span className="text-base text-[var(--text-muted)] tnum">
                    {progress.tasksDone}/{progress.tasksTotal}
                  </span>
                </div>

                {goal.tasks.length === 0 && linkedDailyGoals.length === 0 ? (
                  <p className="text-base text-[var(--text-muted)]">
                    Add action tasks or link a daily goal to drive progress.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {goal.tasks.map((task) => (
                      <li
                        key={task.id}
                        className="py-2 flex items-start justify-between gap-2 group"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Checkbox
                            checked={task.completed}
                            onChange={() => toggleGoalTask(goal.id, task.id)}
                            ariaLabel={`Toggle task ${task.title}`}
                          />
                          <span
                            className={`pt-0.5 text-lg leading-tight break-words interactive-transition ${
                              task.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        {!goal.archived && (
                          <button
                            type="button"
                            onClick={() => removeGoalTask(goal.id, task.id)}
                            aria-label={`Remove task ${task.title}`}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </li>
                    ))}

                    {linkedDailyGoals.map((dg) => (
                      <li
                        key={dg.id}
                        className="py-2 flex items-start justify-between gap-2 group"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Checkbox
                            checked={dg.completed}
                            onChange={() => toggleGoal(dg.id)}
                            ariaLabel={`Toggle linked daily goal ${dg.title}`}
                          />
                          <div className="min-w-0 pt-0.5">
                            <p
                              className={`text-lg leading-tight break-words interactive-transition ${
                                dg.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {dg.title}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] tnum mt-0.5">
                              Daily goal · {formatShortDate(dg.date)}
                            </p>
                          </div>
                        </div>
                        {!goal.archived && (
                          <button
                            type="button"
                            onClick={() => toggleGoalLinkedDailyGoal(goal.id, dg.id)}
                            aria-label={`Unlink daily goal ${dg.title}`}
                            title="Unlink daily goal"
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {!goal.archived && (
                  <div className="space-y-1.5 pt-1">
                    <form onSubmit={handleAddTask} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value)}
                        placeholder="Add task..."
                        aria-label={`Add task to ${goal.title}`}
                        className="flex-1 min-w-0 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                      />
                      <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        disabled={!newTask.trim()}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </Button>
                    </form>

                    {availableDailyGoals.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedDailyToLink}
                          onChange={(e) => setSelectedDailyToLink(e.target.value)}
                          aria-label={`Link a daily goal to ${goal.title}`}
                          className="flex-1 min-w-0 min-h-[36px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--text-secondary)]"
                        >
                          <option value="">Link existing daily goal...</option>
                          {availableDailyGoals.map((dg) => (
                            <option key={dg.id} value={dg.id}>
                              {dg.title} ({formatShortDate(dg.date)})
                            </option>
                          ))}
                        </select>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!selectedDailyToLink}
                          onClick={handleLinkDailyGoal}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Link</span>
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Linked Habits (checking off today's habit updates progress immediately) */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)]">
                  <h4 className="text-lg text-[var(--text-secondary)]">Linked Habits</h4>
                  <span className="text-base text-[var(--text-muted)] tnum">
                    {linkedHabits.length} linked
                  </span>
                </div>

                {linkedHabits.length === 0 ? (
                  <p className="text-base text-[var(--text-muted)]">
                    Link a recurring habit so every daily check-in advances this goal.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {linkedHabits.map((habit) => {
                      const doneToday = habit.completedDates.includes(todayKey);
                      const countedLogs = Math.min(habit.completedDates.length, targetPerHabit);
                      return (
                        <li
                          key={habit.id}
                          className="py-2 flex items-start justify-between gap-2 group"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Checkbox
                              checked={doneToday}
                              onChange={() => toggleHabitDate(habit.id, todayKey)}
                              ariaLabel={`Check off linked habit ${habit.name} for today`}
                              accent
                            />
                            <div className="min-w-0 pt-0.5">
                              <p
                                className={`text-lg leading-tight break-words interactive-transition ${
                                  doneToday
                                    ? 'text-[var(--text-primary)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {habit.name}
                              </p>
                              <p className="text-xs text-[var(--text-muted)] tnum mt-0.5">
                                {doneToday ? 'Checked today' : 'Due today'} · {countedLogs}/
                                {targetPerHabit} logs
                              </p>
                            </div>
                          </div>

                          {!goal.archived && (
                            <button
                              type="button"
                              onClick={() => toggleGoalLinkedHabit(goal.id, habit.id)}
                              aria-label={`Unlink habit ${habit.name}`}
                              title="Unlink habit"
                              className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {!goal.archived && availableHabits.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <select
                      value={selectedHabitToLink}
                      onChange={(e) => setSelectedHabitToLink(e.target.value)}
                      aria-label={`Link a habit to ${goal.title}`}
                      className="flex-1 min-w-0 min-h-[38px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-secondary)]"
                    >
                      <option value="">Link a habit...</option>
                      {availableHabits.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.category})
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!selectedHabitToLink}
                      onClick={handleLinkHabit}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Link</span>
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </TextmodeFrame>
    </motion.article>
  );
}
