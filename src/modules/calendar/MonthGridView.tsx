import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  Check,
  GripVertical,
  Pencil,
  Plus,
  Repeat,
  SkipForward,
} from 'lucide-react';
import {
  HEALTH_RECORD_KINDS,
  PROJECT_STAGES,
  type BlockStatus,
  type CalendarCategory,
  type TimeBlock,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatLongDate,
  getBlocksForDate,
  getMonthGridDateKeys,
  getRecurrenceLabel,
  getTodayKey,
  isHabitDueOnDate,
  parseDateKey,
} from '../../storage/localStore';
import { formatMoney, getFinanceSchedulesForDate } from '../../storage/financeStore';
import { getHealthRecordsForDate } from '../../storage/healthStore';
import { getTakeawaysForDate } from '../../storage/readingStore';
import { getProjectDeadlinesForDate } from '../../storage/projectsStore';
import { getLifeAdminEventsForDate } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { getCategoryStyle, getStatusTag } from './calendarHelpers';

const MON_FIRST_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface MonthGridViewProps {
  selectedDateKey: string;
  showBlocks: boolean;
  showHabits: boolean;
  showGoals: boolean;
  showMoney?: boolean;
  showHealth?: boolean;
  showReading?: boolean;
  showProjects?: boolean;
  showLifeAdmin?: boolean;
  categoryFilter: CalendarCategory | 'all';
  onSelectDate: (dateKey: string) => void;
  onOpenDay: (dateKey: string) => void;
  onCreateOnDate: (dateKey: string) => void;
  onEditBlock: (block: TimeBlock) => void;
  onMoveBlock: (block: TimeBlock, fromDateKey: string) => void;
  onFeedback: (msg: string) => void;
}

export function MonthGridView({
  selectedDateKey,
  showBlocks,
  showHabits,
  showGoals,
  showMoney = true,
  showHealth = true,
  showReading = true,
  showProjects = true,
  showLifeAdmin = true,
  categoryFilter,
  onSelectDate,
  onOpenDay,
  onCreateOnDate,
  onEditBlock,
  onMoveBlock,
  onFeedback,
}: MonthGridViewProps) {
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
  const grid = useMemo(() => getMonthGridDateKeys(selectedDateKey), [selectedDateKey]);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const selectedBlocks = useMemo(
    () =>
      getBlocksForDate(data.timeBlocks, selectedDateKey).filter(
        (b) => categoryFilter === 'all' || b.category === categoryFilter
      ),
    [data.timeBlocks, selectedDateKey, categoryFilter]
  );

  const selectedHabits = useMemo(
    () => data.habits.filter((h) => isHabitDueOnDate(h, selectedDateKey)),
    [data.habits, selectedDateKey]
  );

  const selectedGoals = useMemo(
    () => data.goals.filter((g) => !g.archived && g.date === selectedDateKey),
    [data.goals, selectedDateKey]
  );

  const selectedMoneyItems = useMemo(
    () => getFinanceSchedulesForDate(data.finance.schedules, selectedDateKey),
    [data.finance.schedules, selectedDateKey]
  );

  const selectedHealthItems = useMemo(
    () => getHealthRecordsForDate(data.health.records, selectedDateKey),
    [data.health.records, selectedDateKey]
  );

  const selectedReadingItems = useMemo(
    () => getTakeawaysForDate(data.reading.books, selectedDateKey),
    [data.reading.books, selectedDateKey]
  );

  const selectedProjectItems = useMemo(
    () => getProjectDeadlinesForDate(data.projects.items, selectedDateKey),
    [data.projects.items, selectedDateKey]
  );

  const selectedLifeAdminItems = useMemo(
    () => getLifeAdminEventsForDate(data.lifeAdmin, selectedDateKey),
    [data.lifeAdmin, selectedDateKey]
  );

  const handleToggleStatus = (block: TimeBlock, target: BlockStatus) => {
    const current = block.occurrences[selectedDateKey]?.status ?? 'pending';
    setTimeBlockStatus(block.id, selectedDateKey, current === target ? 'pending' : target);
  };

  const handleDropOnCell = (e: React.DragEvent, targetDateKey: string) => {
    e.preventDefault();
    setDragOverDate(null);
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
      onSelectDate(targetDateKey);
      onFeedback(`Moved "${source.title}" to ${formatLongDate(targetDateKey)}.`);
    } catch {
      // ignore invalid payload
    }
  };

  return (
    <div className="space-y-5">
      {/* Month Calendar Grid */}
      <TextmodeFrame className="overflow-x-auto">
        <div className="min-w-[640px]">
          {/* Weekday header */}
          <div className="grid grid-cols-7 border-b border-[var(--border-strong)] divide-x divide-[var(--border-rule)] bg-[var(--bg-subtle)]">
            {MON_FIRST_DAYS.map((day) => (
              <div
                key={day}
                className="px-2.5 py-2 text-base text-[var(--text-secondary)] text-center"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-hairline)]">
            {grid.days.map(({ dateKey, inMonth }) => {
              const dayNum = parseDateKey(dateKey).getDate();
              const isToday = dateKey === today;
              const isSelected = dateKey === selectedDateKey;
              const isDropTarget = dragOverDate === dateKey;

              const blocks = showBlocks
                ? getBlocksForDate(data.timeBlocks, dateKey).filter(
                    (b) => categoryFilter === 'all' || b.category === categoryFilter
                  )
                : [];
              const dueHabits = showHabits
                ? data.habits.filter((h) => isHabitDueOnDate(h, dateKey))
                : [];
              const doneHabits = dueHabits.filter((h) =>
                h.completedDates.includes(dateKey)
              ).length;
              const dayGoals = showGoals
                ? data.goals.filter((g) => !g.archived && g.date === dateKey)
                : [];
              const doneGoals = dayGoals.filter((g) => g.completed).length;
              const dayMoney = showMoney
                ? getFinanceSchedulesForDate(data.finance.schedules, dateKey)
                : [];
              const dayHealth = showHealth
                ? getHealthRecordsForDate(data.health.records, dateKey)
                : [];
              const dayReading = showReading
                ? getTakeawaysForDate(data.reading.books, dateKey)
                : [];
              const dayProjects = showProjects
                ? getProjectDeadlinesForDate(data.projects.items, dateKey)
                : [];
              const dayLifeAdmin = showLifeAdmin
                ? getLifeAdminEventsForDate(data.lifeAdmin, dateKey)
                : [];

              return (
                <div
                  key={dateKey}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectDate(dateKey)}
                  onDoubleClick={() => onOpenDay(dateKey)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectDate(dateKey);
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverDate !== dateKey) setDragOverDate(dateKey);
                  }}
                  onDragLeave={() => {
                    if (dragOverDate === dateKey) setDragOverDate(null);
                  }}
                  onDrop={(e) => handleDropOnCell(e, dateKey)}
                  aria-current={isSelected ? 'date' : undefined}
                  className={`min-h-[112px] p-2 flex flex-col justify-between gap-1.5 text-left cursor-pointer interactive-transition ${
                    isDropTarget
                      ? 'bg-[var(--accent-soft)] outline-1 outline-[var(--accent)]'
                      : isSelected
                        ? 'bg-[var(--bg-subtle)] outline-1 outline-[var(--border-strong)] -outline-offset-1'
                        : inMonth
                          ? 'bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/60'
                          : 'bg-[var(--bg-canvas)] opacity-55 hover:opacity-80'
                  }`}
                >
                  {/* Cell Header */}
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-lg leading-none tnum inline-flex items-center justify-center min-w-[24px] h-6 px-1 ${
                        isSelected
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                          : isToday
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {dayNum}
                    </span>

                    {(dueHabits.length > 0 || dayGoals.length > 0) && (
                      <span className="text-xs text-[var(--text-muted)] tnum">
                        {[
                          dueHabits.length > 0 ? `${doneHabits}/${dueHabits.length}h` : null,
                          dayGoals.length > 0 ? `${doneGoals}/${dayGoals.length}g` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </div>

                  {/* Compact Block Rows */}
                  {showBlocks && blocks.length > 0 && (
                    <div className="space-y-1 flex-1">
                      {blocks.slice(0, 3).map((block) => {
                        const status = block.occurrences[dateKey]?.status ?? 'pending';
                        const catStyle = getCategoryStyle(block.category);
                        return (
                          <div
                            key={block.id}
                            className="flex items-center gap-1.5 text-sm leading-tight min-w-0"
                          >
                            <span
                              aria-hidden="true"
                              className={`w-2 h-2 shrink-0 ${catStyle.swatchBg}`}
                            />
                            <span
                              className={`truncate ${
                                status !== 'pending'
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {block.title}
                            </span>
                          </div>
                        );
                      })}
                      {blocks.length > 3 && (
                        <p className="text-xs text-[var(--text-muted)] tnum">
                          +{blocks.length - 3} more
                        </p>
                      )}
                    </div>
                  )}

                  {/* Bills & Paydays markers */}
                  {showMoney && dayMoney.length > 0 && (
                    <div className="space-y-0.5 pt-1 border-t border-[var(--border-hairline)]">
                      {dayMoney.slice(0, 2).map((item) => {
                        const paid = item.paidDates.includes(dateKey);
                        return (
                          <div
                            key={item.id}
                            className={`text-xs leading-tight truncate tnum ${
                              paid
                                ? 'line-through text-[var(--text-muted)]'
                                : item.kind === 'payday'
                                  ? 'text-[var(--success)]'
                                  : 'text-[var(--accent)]'
                            }`}
                          >
                            {item.kind === 'payday' ? '+' : '-'}
                            {formatMoney(item.amount, data.finance.currency, {
                              compact: true,
                            })}{' '}
                            {item.title}
                          </div>
                        );
                      })}
                      {dayMoney.length > 2 && (
                        <p className="text-xs text-[var(--text-muted)] tnum">
                          +{dayMoney.length - 2} finance
                        </p>
                      )}
                    </div>
                  )}

                  {/* Health Reminder markers */}
                  {showHealth && dayHealth.length > 0 && (
                    <div className="space-y-0.5 pt-1 border-t border-[var(--border-hairline)]">
                      {dayHealth.slice(0, 2).map((rec) => {
                        const done = rec.completedDates.includes(dateKey);
                        const shortLabel =
                          HEALTH_RECORD_KINDS.find((k) => k.id === rec.kind)?.shortLabel ??
                          'Health';
                        return (
                          <div
                            key={rec.id}
                            className={`text-xs leading-tight truncate tnum ${
                              done
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--cat-health)]'
                            }`}
                          >
                            {shortLabel}: {rec.title}
                          </div>
                        );
                      })}
                      {dayHealth.length > 2 && (
                        <p className="text-xs text-[var(--text-muted)] tnum">
                          +{dayHealth.length - 2} health
                        </p>
                      )}
                    </div>
                  )}

                  {/* Reading To-Apply markers */}
                  {showReading && dayReading.length > 0 && (
                    <div className="space-y-0.5 pt-1 border-t border-[var(--border-hairline)]">
                      {dayReading.slice(0, 2).map(({ bookId, takeaway }) => (
                        <div
                          key={`${bookId}_${takeaway.id}`}
                          className={`text-xs leading-tight truncate ${
                            takeaway.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--cat-learning)]'
                          }`}
                        >
                          Apply: {takeaway.text}
                        </div>
                      ))}
                      {dayReading.length > 2 && (
                        <p className="text-xs text-[var(--text-muted)] tnum">
                          +{dayReading.length - 2} reading
                        </p>
                      )}
                    </div>
                  )}

                  {/* Project Deadline & Task markers */}
                  {showProjects && dayProjects.length > 0 && (
                    <div className="space-y-0.5 pt-1 border-t border-[var(--border-hairline)]">
                      {dayProjects.slice(0, 2).map((entry) => {
                        if (entry.kind === 'task' && entry.task) {
                          return (
                            <div
                              key={`${entry.projectId}_t_${entry.task.id}`}
                              className={`text-xs leading-tight truncate ${
                                entry.task.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--cat-projects)]'
                              }`}
                            >
                              Task: {entry.task.title}
                            </div>
                          );
                        }
                        return (
                          <div
                            key={`${entry.projectId}_d`}
                            className="text-xs leading-tight truncate text-[var(--cat-projects)]"
                          >
                            Due: {entry.projectTitle}
                          </div>
                        );
                      })}
                      {dayProjects.length > 2 && (
                        <p className="text-xs text-[var(--text-muted)] tnum">
                          +{dayProjects.length - 2} projects
                        </p>
                      )}
                    </div>
                  )}

                  {/* Life Admin markers */}
                  {showLifeAdmin && dayLifeAdmin.length > 0 && (
                    <div className="space-y-0.5 pt-1 border-t border-[var(--border-hairline)]">
                      {dayLifeAdmin.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-xs leading-tight truncate ${
                            ev.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--accent)]'
                          }`}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayLifeAdmin.length > 2 && (
                        <p className="text-xs text-[var(--text-muted)] tnum">
                          +{dayLifeAdmin.length - 2} admin
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </TextmodeFrame>

      {/* Selected Day Agenda Inspector (supports dragging blocks onto Month grid cells above) */}
      <TextmodeFrame className="p-4 sm:p-5">
        <SectionHeader
          index="02"
          title={formatLongDate(selectedDateKey)}
          meta={`${selectedBlocks.length} block${selectedBlocks.length === 1 ? '' : 's'} · Drag any block onto a month date above to move`}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => onOpenDay(selectedDateKey)}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Open Day</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => onCreateOnDate(selectedDateKey)}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add block</span>
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Selected Day Blocks */}
          {showBlocks && (
            <div
              className={
                showHabits ||
                showGoals ||
                showMoney ||
                showHealth ||
                showReading ||
                showProjects ||
                showLifeAdmin
                  ? 'lg:col-span-7 space-y-2'
                  : 'lg:col-span-12 space-y-2'
              }
            >
              {selectedBlocks.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No time blocks scheduled for this date.
                </p>
              ) : (
                selectedBlocks.map((block) => {
                  const status: BlockStatus =
                    block.occurrences[selectedDateKey]?.status ?? 'pending';
                  const statusTag = getStatusTag(status);
                  const catStyle = getCategoryStyle(block.category);
                  const isMuted = status !== 'pending';

                  return (
                    <div
                      key={block.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          'application/json',
                          JSON.stringify({ blockId: block.id, fromDate: selectedDateKey })
                        );
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      className={`p-3 border flex flex-wrap items-center justify-between gap-2 ${
                        isMuted
                          ? 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70'
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <GripVertical
                          className="w-4 h-4 mt-1 text-[var(--text-muted)] cursor-grab shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-base leading-none">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                aria-hidden="true"
                                className={`w-2.5 h-2.5 ${catStyle.swatchBg}`}
                              />
                              <span className={catStyle.text}>{catStyle.label}</span>
                            </span>
                            <span className="text-[var(--text-muted)] tnum">
                              · {block.startTime}–{block.endTime}
                            </span>
                            {block.recurrence !== 'none' && (
                              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                                <Repeat className="w-3 h-3" />
                                <span>{getRecurrenceLabel(block)}</span>
                              </span>
                            )}
                            {statusTag && (
                              <span className="text-[var(--text-muted)] tnum">{statusTag}</span>
                            )}
                          </div>
                          <p
                            className={`text-xl mt-1 leading-tight ${
                              isMuted
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {block.title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant={status === 'done' ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => handleToggleStatus(block, 'done')}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Done</span>
                        </Button>
                        <Button
                          variant={status === 'skipped' ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => handleToggleStatus(block, 'skipped')}
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Skip</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onMoveBlock(block, selectedDateKey)}
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Move</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${block.title}`}
                          onClick={() => onEditBlock(block)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Selected Day Habits, Goals, Bills/Paydays, Health, Reading & Projects */}
          {(showHabits ||
            showGoals ||
            showMoney ||
            showHealth ||
            showReading ||
            showProjects ||
            showLifeAdmin) && (
            <div
              className={`space-y-4 ${showBlocks ? 'lg:col-span-5' : 'lg:col-span-12'}`}
            >
              {showHabits && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Scheduled Habits ({selectedHabits.length})
                  </h3>
                  {selectedHabits.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      None scheduled on this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedHabits.map((h) => {
                        const done = h.completedDates.includes(selectedDateKey);
                        return (
                          <li key={h.id} className="py-2 flex items-center gap-2.5">
                            <Checkbox
                              checked={done}
                              onChange={() => toggleHabitDate(h.id, selectedDateKey)}
                              ariaLabel={`Toggle habit ${h.name}`}
                              accent
                            />
                            <span
                              className={`text-lg leading-tight ${
                                done
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {h.name}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {showGoals && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Goals ({selectedGoals.length})
                  </h3>
                  {selectedGoals.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      No goals recorded for this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedGoals.map((g) => (
                        <li key={g.id} className="py-2 flex items-center gap-2.5">
                          <Checkbox
                            checked={g.completed}
                            onChange={() => toggleGoal(g.id)}
                            ariaLabel={`Toggle goal ${g.title}`}
                          />
                          <span
                            className={`text-lg leading-tight ${
                              g.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {g.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {showMoney && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Bills & Paydays ({selectedMoneyItems.length})
                  </h3>
                  {selectedMoneyItems.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      No bills or paydays due on this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedMoneyItems.map((item) => {
                        const paid = item.paidDates.includes(selectedDateKey);
                        return (
                          <li
                            key={item.id}
                            className="py-2 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Checkbox
                                checked={paid}
                                onChange={() => {
                                  toggleFinanceSchedulePaid(
                                    item.id,
                                    selectedDateKey,
                                    !paid
                                  );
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
                                }`}
                                accent={item.kind === 'payday'}
                              />
                              <span
                                className={`text-lg leading-tight truncate ${
                                  paid
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {item.title}
                              </span>
                            </div>
                            <span
                              className={`text-base tnum shrink-0 ${
                                item.kind === 'payday'
                                  ? 'text-[var(--success)]'
                                  : 'text-[var(--accent)]'
                              }`}
                            >
                              {item.kind === 'payday' ? '+' : '-'}
                              {formatMoney(item.amount, data.finance.currency)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {showHealth && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Health Reminders ({selectedHealthItems.length})
                  </h3>
                  {selectedHealthItems.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      No health reminders scheduled for this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedHealthItems.map((rec) => {
                        const done = rec.completedDates.includes(selectedDateKey);
                        const shortLabel =
                          HEALTH_RECORD_KINDS.find((k) => k.id === rec.kind)?.shortLabel ??
                          'Health';
                        return (
                          <li
                            key={rec.id}
                            className="py-2 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Checkbox
                                checked={done}
                                onChange={() => {
                                  toggleHealthRecordDate(rec.id, selectedDateKey);
                                  onFeedback(
                                    done
                                      ? `Marked "${rec.title}" pending.`
                                      : `Marked "${rec.title}" ${
                                          rec.kind === 'medication' ? 'taken' : 'done'
                                        }.`
                                  );
                                }}
                                ariaLabel={`Mark ${rec.title} done`}
                                accent
                              />
                              <span
                                className={`text-lg leading-tight truncate ${
                                  done
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {rec.title}
                              </span>
                            </div>
                            <span className="text-sm text-[var(--cat-health)] tnum shrink-0">
                              {shortLabel}
                              {rec.time ? ` · ${rec.time}` : ''}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {showReading && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Reading Actions ({selectedReadingItems.length})
                  </h3>
                  {selectedReadingItems.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      No book takeaways due on this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedReadingItems.map(({ bookId, bookTitle, takeaway }) => (
                        <li
                          key={`${bookId}_${takeaway.id}`}
                          className="py-2 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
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
                            <span
                              className={`text-lg leading-tight truncate ${
                                takeaway.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {takeaway.text}
                            </span>
                          </div>
                          <span className="text-sm text-[var(--cat-learning)] truncate max-w-[140px] shrink-0">
                            {bookTitle}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {showProjects && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Project Deadlines ({selectedProjectItems.length})
                  </h3>
                  {selectedProjectItems.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      No project deadlines or tasks due on this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedProjectItems.map((entry) => {
                        const stageLabel =
                          PROJECT_STAGES.find((s) => s.id === entry.stage)?.label ?? entry.stage;
                        if (entry.kind === 'task' && entry.task) {
                          const task = entry.task;
                          return (
                            <li
                              key={`${entry.projectId}_task_${task.id}`}
                              className="py-2 flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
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
                                <span
                                  className={`text-lg leading-tight truncate ${
                                    task.completed
                                      ? 'line-through text-[var(--text-muted)]'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {task.title}
                                </span>
                              </div>
                              <span className="text-sm text-[var(--cat-projects)] truncate max-w-[140px] shrink-0">
                                {entry.projectTitle}
                              </span>
                            </li>
                          );
                        }

                        return (
                          <li
                            key={`${entry.projectId}_deadline`}
                            className="py-2 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                aria-hidden="true"
                                className="w-2.5 h-2.5 shrink-0 bg-[var(--cat-projects)]"
                              />
                              <span className="text-lg leading-tight truncate text-[var(--text-primary)]">
                                {entry.projectTitle}
                              </span>
                            </div>
                            <span className="text-sm text-[var(--cat-projects)] shrink-0">
                              Deadline · {stageLabel}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
              {showLifeAdmin && (
                <div className="space-y-2">
                  <h3 className="text-lg text-[var(--text-secondary)]">
                    Life Admin ({selectedLifeAdminItems.length})
                  </h3>
                  {selectedLifeAdminItems.length === 0 ? (
                    <p className="text-base text-[var(--text-muted)]">
                      No Life Admin dates or reminders on this day.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                      {selectedLifeAdminItems.map((ev) => {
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
                          <li
                            key={ev.id}
                            className="py-2 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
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
                                  className="w-2.5 h-2.5 shrink-0 bg-[var(--accent)]"
                                />
                              )}
                              <span
                                className={`text-lg leading-tight truncate ${
                                  ev.completed
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {ev.title}
                              </span>
                            </div>
                            <span className="text-sm text-[var(--accent)] truncate max-w-[160px] shrink-0">
                              {ev.subtitle}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </TextmodeFrame>
    </div>
  );
}
