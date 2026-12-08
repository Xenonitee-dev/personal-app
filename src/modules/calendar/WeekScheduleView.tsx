import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  GripVertical,
  Pencil,
  Plus,
  Repeat,
  SkipForward,
} from 'lucide-react';
import {
  DAY_LABELS,
  HEALTH_RECORD_KINDS,
  PROJECT_STAGES,
  type BlockStatus,
  type CalendarCategory,
  type TimeBlock,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  getBlocksForDate,
  getTodayKey,
  getWeekDateKeys,
  isHabitDueOnDate,
  parseDateKey,
} from '../../storage/localStore';
import { formatMoney, getFinanceSchedulesForDate } from '../../storage/financeStore';
import { getHealthRecordsForDate } from '../../storage/healthStore';
import { getTakeawaysForDate } from '../../storage/readingStore';
import { getProjectDeadlinesForDate } from '../../storage/projectsStore';
import { getLifeAdminEventsForDate } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Checkbox } from '../../components/ui/Checkbox';
import { getCategoryStyle, getStatusTag } from './calendarHelpers';

interface WeekScheduleViewProps {
  referenceDateKey: string;
  showBlocks: boolean;
  showHabits: boolean;
  showGoals: boolean;
  showMoney?: boolean;
  showHealth?: boolean;
  showReading?: boolean;
  showProjects?: boolean;
  showLifeAdmin?: boolean;
  categoryFilter: CalendarCategory | 'all';
  onOpenDay: (dateKey: string) => void;
  onCreateOnDate: (dateKey: string) => void;
  onEditBlock: (block: TimeBlock) => void;
  onMoveBlock: (block: TimeBlock, fromDateKey: string) => void;
  onFeedback: (msg: string) => void;
}

export function WeekScheduleView({
  referenceDateKey,
  showBlocks,
  showHabits,
  showGoals,
  showMoney = true,
  showHealth = true,
  showReading = true,
  showProjects = true,
  showLifeAdmin = true,
  categoryFilter,
  onOpenDay,
  onCreateOnDate,
  onEditBlock,
  onMoveBlock,
  onFeedback,
}: WeekScheduleViewProps) {
  const {
    data,
    setTimeBlockStatus,
    moveTimeBlockOccurrence,
    toggleHabitDate,
    toggleGoal,
    toggleFinanceSchedulePaid,
    toggleHealthRecordDate,
    toggleBookTakeaway,
    toggleProjectTask,
    toggleAdminDeadlineDate,
    toggleSpiritualPracticeDate,
    logRelationshipCheckIn,
  } = useLifeStore();

  const today = getTodayKey();
  const weekDates = useMemo(() => getWeekDateKeys(referenceDateKey), [referenceDateKey]);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);

  const handleToggleStatus = (
    block: TimeBlock,
    dateKey: string,
    target: BlockStatus
  ) => {
    const current = block.occurrences[dateKey]?.status ?? 'pending';
    setTimeBlockStatus(block.id, dateKey, current === target ? 'pending' : target);
  };

  const handleDropOnDay = (e: React.DragEvent, targetDateKey: string) => {
    e.preventDefault();
    setDragOverDate(null);
    setDraggingKey(null);
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { blockId: string; fromDate: string };
      if (parsed.fromDate === targetDateKey) return;
      const source = data.timeBlocks.find((b) => b.id === parsed.blockId);
      if (!source) return;
      moveTimeBlockOccurrence(
        source.id,
        parsed.fromDate,
        targetDateKey,
        source.startTime,
        source.endTime
      );
      onFeedback(`Moved "${source.title}" to ${targetDateKey}.`);
    } catch {
      // ignore invalid payload
    }
  };

  return (
    <TextmodeFrame className="overflow-x-auto">
      <div className="min-w-[920px] grid grid-cols-7 divide-x divide-[var(--border-rule)]">
        {weekDates.map((dk) => {
          const parsed = parseDateKey(dk);
          const dayLabel = DAY_LABELS[parsed.getDay()];
          const dayNum = parsed.getDate();
          const isToday = dk === today;
          const isSelected = dk === referenceDateKey;
          const isDropTarget = dragOverDate === dk;

          const blocks = getBlocksForDate(data.timeBlocks, dk).filter(
            (b) => categoryFilter === 'all' || b.category === categoryFilter
          );
          const dueHabits = data.habits.filter((h) => isHabitDueOnDate(h, dk));
          const dayGoals = data.goals.filter((g) => !g.archived && g.date === dk);
          const dayMoney = getFinanceSchedulesForDate(data.finance.schedules, dk);
          const dayHealth = getHealthRecordsForDate(data.health.records, dk);
          const dayReading = getTakeawaysForDate(data.reading.books, dk);
          const dayProjects = getProjectDeadlinesForDate(data.projects.items, dk);
          const dayLifeAdmin = getLifeAdminEventsForDate(data.lifeAdmin, dk);

          return (
            <div
              key={dk}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverDate !== dk) setDragOverDate(dk);
              }}
              onDragLeave={() => {
                if (dragOverDate === dk) setDragOverDate(null);
              }}
              onDrop={(e) => handleDropOnDay(e, dk)}
              className={`flex flex-col min-h-[420px] interactive-transition ${
                isDropTarget ? 'bg-[var(--accent-soft)]' : 'bg-[var(--bg-surface)]'
              }`}
            >
              {/* Column Header */}
              <div
                className={`p-3 border-b border-[var(--border-strong)] flex items-center justify-between gap-1 ${
                  isSelected
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenDay(dk)}
                  className="text-left cursor-pointer group min-w-0"
                  title="Open Day view"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-sm leading-none ${
                        isSelected
                          ? 'text-[var(--invert-fg)]/75'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {dayLabel}
                    </span>
                    {isToday && (
                      <span
                        className="w-2 h-2 bg-[var(--accent)] inline-block"
                        aria-label="Today"
                      />
                    )}
                  </div>
                  <p className="text-2xl leading-none tnum mt-1 group-hover:underline">
                    {dayNum}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onCreateOnDate(dk)}
                  aria-label={`Add time block on ${dayLabel} ${dayNum}`}
                  className={`min-h-[32px] min-w-[32px] flex items-center justify-center border cursor-pointer interactive-transition ${
                    isSelected
                      ? 'border-[var(--invert-fg)]/40 text-[var(--invert-fg)] hover:bg-[var(--accent)] hover:border-[var(--accent)]'
                      : 'border-[var(--border-rule)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Column Body */}
              <div className="p-2.5 flex-1 flex flex-col gap-3">
                {/* Time Blocks */}
                {showBlocks && (
                  <div className="space-y-2">
                    {blocks.length === 0 ? (
                      <p className="text-sm text-[var(--text-muted)] py-1">
                        {isDropTarget ? 'Drop block here' : 'No blocks'}
                      </p>
                    ) : (
                      blocks.map((block) => {
                        const status: BlockStatus =
                          block.occurrences[dk]?.status ?? 'pending';
                        const statusTag = getStatusTag(status);
                        const catStyle = getCategoryStyle(block.category);
                        const isMuted = status !== 'pending';
                        const dragId = `${block.id}_${dk}`;

                        return (
                          <article
                            key={dragId}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/json',
                                JSON.stringify({ blockId: block.id, fromDate: dk })
                              );
                              e.dataTransfer.effectAllowed = 'move';
                              setDraggingKey(dragId);
                            }}
                            onDragEnd={() => {
                              setDraggingKey(null);
                              setDragOverDate(null);
                            }}
                            className={`p-2 border bg-[var(--bg-surface)] space-y-1.5 interactive-transition ${
                              isMuted
                                ? 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70'
                                : 'border-[var(--border-strong)]'
                            } ${draggingKey === dragId ? 'opacity-40' : 'opacity-100'}`}
                          >
                            <div className="flex items-center justify-between gap-1 text-sm leading-none">
                              <span className="inline-flex items-center gap-1 min-w-0">
                                <GripVertical
                                  className="w-3 h-3 text-[var(--text-muted)] shrink-0 cursor-grab"
                                  aria-hidden="true"
                                />
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 shrink-0 ${catStyle.swatchBg}`}
                                />
                                <span className="text-[var(--text-muted)] tnum truncate">
                                  {block.startTime}
                                </span>
                              </span>
                              {block.recurrence !== 'none' && (
                                <Repeat
                                  className="w-3 h-3 text-[var(--text-muted)] shrink-0"
                                  aria-label="Recurring block"
                                />
                              )}
                            </div>

                            <p
                              className={`text-base leading-tight ${
                                isMuted
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {block.title}
                            </p>

                            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                              <span className={catStyle.text}>{catStyle.label}</span>
                              {statusTag && <span className="tnum">{statusTag}</span>}
                            </div>

                            {/* Compact actions */}
                            <div className="pt-1 border-t border-[var(--border-hairline)] grid grid-cols-4 gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(block, dk, 'done')}
                                aria-label={`Mark ${block.title} done`}
                                title="Done"
                                className={`h-7 flex items-center justify-center border cursor-pointer interactive-transition ${
                                  status === 'done'
                                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(block, dk, 'skipped')}
                                aria-label={`Mark ${block.title} skipped`}
                                title="Skip"
                                className={`h-7 flex items-center justify-center border cursor-pointer interactive-transition ${
                                  status === 'skipped'
                                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                                }`}
                              >
                                <SkipForward className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveBlock(block, dk)}
                                aria-label={`Move ${block.title}`}
                                title="Move"
                                className="h-7 flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                              >
                                <ArrowRightLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditBlock(block)}
                                aria-label={`Edit ${block.title}`}
                                title="Edit"
                                className="h-7 flex items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Scheduled Habits */}
                {showHabits && dueHabits.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Habits ·{' '}
                      {dueHabits.filter((h) => h.completedDates.includes(dk)).length}/
                      {dueHabits.length}
                    </p>
                    <ul className="space-y-1">
                      {dueHabits.map((habit) => {
                        const done = habit.completedDates.includes(dk);
                        return (
                          <li key={habit.id} className="flex items-center gap-1.5 min-w-0">
                            <Checkbox
                              checked={done}
                              onChange={() => toggleHabitDate(habit.id, dk)}
                              ariaLabel={`Toggle ${habit.name} on ${dk}`}
                              accent
                            />
                            <span
                              className={`text-sm leading-tight truncate ${
                                done
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {habit.name}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Day Goals */}
                {showGoals && dayGoals.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Goals · {dayGoals.filter((g) => g.completed).length}/{dayGoals.length}
                    </p>
                    <ul className="space-y-1">
                      {dayGoals.map((goal) => (
                        <li key={goal.id} className="flex items-center gap-1.5 min-w-0">
                          <Checkbox
                            checked={goal.completed}
                            onChange={() => toggleGoal(goal.id)}
                            ariaLabel={`Toggle goal ${goal.title}`}
                          />
                          <span
                            className={`text-sm leading-tight truncate ${
                              goal.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {goal.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Bills & Paydays */}
                {showMoney && dayMoney.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Money · {dayMoney.filter((m) => m.paidDates.includes(dk)).length}/
                      {dayMoney.length}
                    </p>
                    <ul className="space-y-1.5">
                      {dayMoney.map((item) => {
                        const paid = item.paidDates.includes(dk);
                        return (
                          <li key={item.id} className="flex items-start gap-1.5 min-w-0">
                            <Checkbox
                              checked={paid}
                              onChange={() => {
                                toggleFinanceSchedulePaid(item.id, dk, !paid);
                                onFeedback(
                                  paid
                                    ? `Marked "${item.title}" unpaid.`
                                    : `Marked "${item.title}" ${
                                        item.kind === 'payday' ? 'received' : 'paid'
                                      }.`
                                );
                              }}
                              ariaLabel={`Mark ${item.title} ${
                                item.kind === 'payday' ? 'received' : 'paid'
                              } on ${dk}`}
                              accent={item.kind === 'payday'}
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-sm leading-tight truncate ${
                                  paid
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.title}
                              </p>
                              <p
                                className={`text-xs tnum ${
                                  item.kind === 'payday'
                                    ? 'text-[var(--success)]'
                                    : 'text-[var(--accent)]'
                                }`}
                              >
                                {item.kind === 'payday' ? '+' : '-'}
                                {formatMoney(item.amount, data.finance.currency, {
                                  compact: true,
                                })}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Health Reminders */}
                {showHealth && dayHealth.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Health · {dayHealth.filter((r) => r.completedDates.includes(dk)).length}/
                      {dayHealth.length}
                    </p>
                    <ul className="space-y-1.5">
                      {dayHealth.map((rec) => {
                        const done = rec.completedDates.includes(dk);
                        const shortLabel =
                          HEALTH_RECORD_KINDS.find((k) => k.id === rec.kind)?.shortLabel ??
                          'Health';
                        return (
                          <li key={rec.id} className="flex items-start gap-1.5 min-w-0">
                            <Checkbox
                              checked={done}
                              onChange={() => {
                                toggleHealthRecordDate(rec.id, dk);
                                onFeedback(
                                  done
                                    ? `Marked "${rec.title}" pending.`
                                    : `Marked "${rec.title}" ${
                                        rec.kind === 'medication' ? 'taken' : 'done'
                                      }.`
                                );
                              }}
                              ariaLabel={`Mark ${rec.title} done on ${dk}`}
                              accent
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-sm leading-tight truncate ${
                                  done
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {rec.title}
                              </p>
                              <p className="text-xs text-[var(--cat-health)] tnum">
                                {shortLabel}
                                {rec.time ? ` · ${rec.time}` : ''}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Reading To-Apply Takeaways */}
                {showReading && dayReading.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Reading · {dayReading.filter((i) => i.takeaway.completed).length}/
                      {dayReading.length}
                    </p>
                    <ul className="space-y-1.5">
                      {dayReading.map(({ bookId, bookTitle, takeaway }) => (
                        <li
                          key={`${bookId}_${takeaway.id}`}
                          className="flex items-start gap-1.5 min-w-0"
                        >
                          <Checkbox
                            checked={takeaway.completed}
                            onChange={() => {
                              toggleBookTakeaway(bookId, takeaway.id);
                              onFeedback(
                                takeaway.completed
                                  ? `Reopened takeaway from "${bookTitle}".`
                                  : `Applied takeaway from "${bookTitle}".`
                              );
                            }}
                            ariaLabel={`Toggle takeaway ${takeaway.text}`}
                            accent
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm leading-tight truncate ${
                                takeaway.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {takeaway.text}
                            </p>
                            <p className="text-xs text-[var(--cat-learning)] truncate">
                              {bookTitle}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {/* Project Deadlines & Due Tasks */}
                {showProjects && dayProjects.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Projects · {dayProjects.length}
                    </p>
                    <ul className="space-y-1.5">
                      {dayProjects.map((entry) => {
                        const stageLabel =
                          PROJECT_STAGES.find((s) => s.id === entry.stage)?.label ?? entry.stage;
                        if (entry.kind === 'task' && entry.task) {
                          const task = entry.task;
                          return (
                            <li
                              key={`${entry.projectId}_task_${task.id}`}
                              className="flex items-start gap-1.5 min-w-0"
                            >
                              <Checkbox
                                checked={task.completed}
                                onChange={() => {
                                  toggleProjectTask(entry.projectId, task.id);
                                  onFeedback(
                                    task.completed
                                      ? `Reopened task "${task.title}".`
                                      : `Completed task "${task.title}".`
                                  );
                                }}
                                ariaLabel={`Toggle project task ${task.title}`}
                                accent
                              />
                              <div className="min-w-0">
                                <p
                                  className={`text-sm leading-tight truncate ${
                                    task.completed
                                      ? 'line-through text-[var(--text-muted)]'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {task.title}
                                </p>
                                <p className="text-xs text-[var(--cat-projects)] truncate">
                                  {entry.projectTitle}
                                </p>
                              </div>
                            </li>
                          );
                        }

                        return (
                          <li
                            key={`${entry.projectId}_deadline`}
                            className="flex items-start gap-1.5 min-w-0"
                          >
                            <span
                              aria-hidden="true"
                              className="w-2 h-2 mt-1.5 shrink-0 bg-[var(--cat-projects)]"
                            />
                            <div className="min-w-0">
                              <p className="text-sm leading-tight truncate text-[var(--text-primary)]">
                                {entry.projectTitle}
                              </p>
                              <p className="text-xs text-[var(--cat-projects)] truncate">
                                Deadline · {stageLabel}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {showLifeAdmin && dayLifeAdmin.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                    <p className="text-sm text-[var(--text-muted)] tnum">
                      Life Admin · {dayLifeAdmin.length}
                    </p>
                    <ul className="space-y-1.5">
                      {dayLifeAdmin.map((ev) => {
                        const actionable = ev.actionType && ev.actionType !== 'none';
                        const handleAction = () => {
                          if (ev.actionType === 'toggle-deadline') {
                            toggleAdminDeadlineDate(ev.sourceItemId, ev.dateKey);
                            onFeedback(
                              ev.completed
                                ? `Reopened "${ev.title}".`
                                : `Marked "${ev.title}" done.`
                            );
                          } else if (ev.actionType === 'toggle-spiritual') {
                            toggleSpiritualPracticeDate(ev.sourceItemId, ev.dateKey);
                            onFeedback(
                              ev.completed
                                ? `Unchecked "${ev.title}".`
                                : `Completed "${ev.title}".`
                            );
                          } else if (ev.actionType === 'checkin-person') {
                            logRelationshipCheckIn(ev.sourceItemId, ev.dateKey);
                            onFeedback(`Logged check-in: ${ev.title}.`);
                          }
                        };
                        return (
                          <li key={ev.id} className="flex items-start gap-1.5 min-w-0">
                            {actionable ? (
                              <Checkbox
                                checked={Boolean(ev.completed)}
                                onChange={handleAction}
                                ariaLabel={`Complete ${ev.title}`}
                                accent
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="w-2 h-2 mt-1.5 shrink-0 bg-[var(--accent)]"
                              />
                            )}
                            <div className="min-w-0">
                              <p
                                className={`text-sm leading-tight truncate ${
                                  ev.completed
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {ev.title}
                              </p>
                              <p className="text-xs text-[var(--accent)] truncate">
                                {ev.subtitle}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </TextmodeFrame>
  );
}
