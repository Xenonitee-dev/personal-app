import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
  HEALTH_RECORD_KINDS,
  PROJECT_STAGES,
  type BlockStatus,
  type CalendarCategory,
  type TimeBlock,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatShortDate,
  getBlocksForDate,
  getRecurrenceLabel,
  isHabitDueOnDate,
  minutesToTime,
  timeToMinutes,
} from '../../storage/localStore';
import { formatMoney, getFinanceSchedulesForDate } from '../../storage/financeStore';
import { getHealthRecordsForDate } from '../../storage/healthStore';
import { getTakeawaysForDate } from '../../storage/readingStore';
import { getProjectDeadlinesForDate } from '../../storage/projectsStore';
import { getLifeAdminEventsForDate } from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';
import {
  formatDurationMinutes,
  formatHourLabel,
  getCategoryStyle,
  getStatusTag,
} from './calendarHelpers';

const TIMELINE_HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 to 23:00

interface DayTimelineViewProps {
  dateKey: string;
  showBlocks: boolean;
  showHabits: boolean;
  showGoals: boolean;
  showMoney?: boolean;
  showHealth?: boolean;
  showReading?: boolean;
  showProjects?: boolean;
  showLifeAdmin?: boolean;
  categoryFilter: CalendarCategory | 'all';
  onCreateAtTime: (dateKey: string, startTime: string, endTime: string) => void;
  onEditBlock: (block: TimeBlock) => void;
  onMoveBlock: (block: TimeBlock, fromDateKey: string) => void;
  onFeedback: (msg: string) => void;
}

export function DayTimelineView({
  dateKey,
  showBlocks,
  showHabits,
  showGoals,
  showMoney = true,
  showHealth = true,
  showReading = true,
  showProjects = true,
  showLifeAdmin = true,
  categoryFilter,
  onCreateAtTime,
  onEditBlock,
  onMoveBlock,
  onFeedback,
}: DayTimelineViewProps) {
  const {
    data,
    setTimeBlockStatus,
    moveTimeBlockOccurrence,
    toggleHabitDate,
    toggleGoal,
    addGoal,
    toggleFinanceSchedulePaid,
    toggleHealthRecordDate,
    toggleBookTakeaway,
    toggleProjectTask,
    toggleAdminDeadlineDate,
    toggleSpiritualPracticeDate,
    logRelationshipCheckIn,
  } = useLifeStore();

  const [dragOverHour, setDragOverHour] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [newGoalTitle, setNewGoalTitle] = useState('');

  const dayBlocks = useMemo(() => {
    const all = getBlocksForDate(data.timeBlocks, dateKey);
    if (categoryFilter === 'all') return all;
    return all.filter((b) => b.category === categoryFilter);
  }, [data.timeBlocks, dateKey, categoryFilter]);

  const earlyBlocks = useMemo(
    () => dayBlocks.filter((b) => Math.floor(timeToMinutes(b.startTime) / 60) < 6),
    [dayBlocks]
  );

  const blocksByHour = useMemo(() => {
    const map = new Map<number, TimeBlock[]>();
    for (const block of dayBlocks) {
      const hour = Math.floor(timeToMinutes(block.startTime) / 60);
      if (hour >= 6 && hour <= 23) {
        const list = map.get(hour) ?? [];
        list.push(block);
        map.set(hour, list);
      }
    }
    return map;
  }, [dayBlocks]);

  const dueHabits = useMemo(
    () => data.habits.filter((h) => isHabitDueOnDate(h, dateKey)),
    [data.habits, dateKey]
  );

  const dayGoals = useMemo(
    () => data.goals.filter((g) => !g.archived && g.date === dateKey),
    [data.goals, dateKey]
  );

  const dayMoneyItems = useMemo(
    () => getFinanceSchedulesForDate(data.finance.schedules, dateKey),
    [data.finance.schedules, dateKey]
  );

  const dayHealthItems = useMemo(
    () => getHealthRecordsForDate(data.health.records, dateKey),
    [data.health.records, dateKey]
  );

  const dayReadingItems = useMemo(
    () => getTakeawaysForDate(data.reading.books, dateKey),
    [data.reading.books, dateKey]
  );

  const dayProjectItems = useMemo(
    () => getProjectDeadlinesForDate(data.projects.items, dateKey),
    [data.projects.items, dateKey]
  );

  const dayLifeAdminItems = useMemo(
    () => getLifeAdminEventsForDate(data.lifeAdmin, dateKey),
    [data.lifeAdmin, dateKey]
  );

  const completedHabitsCount = dueHabits.filter((h) =>
    h.completedDates.includes(dateKey)
  ).length;
  const completedGoalsCount = dayGoals.filter((g) => g.completed).length;

  const doneBlocksCount = dayBlocks.filter(
    (b) => b.occurrences[dateKey]?.status === 'done'
  ).length;

  const showSidebar =
    showHabits ||
    showGoals ||
    showMoney ||
    showHealth ||
    showReading ||
    showProjects ||
    showLifeAdmin;

  const handleToggleStatus = (block: TimeBlock, target: BlockStatus) => {
    const current = block.occurrences[dateKey]?.status ?? 'pending';
    const next: BlockStatus = current === target ? 'pending' : target;
    setTimeBlockStatus(block.id, dateKey, next);
  };

  const handleDragStart = (e: React.DragEvent, block: TimeBlock) => {
    e.dataTransfer.setData(
      'application/json',
      JSON.stringify({ blockId: block.id, fromDate: dateKey })
    );
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(block.id);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverHour(null);
  };

  const handleDropOnHour = (e: React.DragEvent, targetHour: number) => {
    e.preventDefault();
    setDragOverHour(null);
    setDraggingId(null);
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { blockId: string; fromDate: string };
      const source = data.timeBlocks.find((b) => b.id === parsed.blockId);
      if (!source) return;

      const duration = Math.max(
        15,
        timeToMinutes(source.endTime) - timeToMinutes(source.startTime)
      );
      const nextStartMins = targetHour * 60;
      const nextStart = minutesToTime(nextStartMins);
      const nextEnd = minutesToTime(nextStartMins + duration);

      if (parsed.fromDate === dateKey && source.startTime === nextStart) return;

      moveTimeBlockOccurrence(source.id, parsed.fromDate, dateKey, nextStart, nextEnd);
      onFeedback(`Moved "${source.title}" to ${nextStart}–${nextEnd}.`);
    } catch {
      // ignore malformed drop payload
    }
  };

  const handleAddGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newGoalTitle.trim();
    if (!trimmed) return;
    addGoal(trimmed, dateKey);
    setNewGoalTitle('');
  };

  const renderBlockCard = (block: TimeBlock) => {
    const record = block.occurrences[dateKey];
    const status: BlockStatus = record?.status ?? 'pending';
    const statusTag = getStatusTag(status);
    const catStyle = getCategoryStyle(block.category);
    const durationMins = timeToMinutes(block.endTime) - timeToMinutes(block.startTime);
    const isMuted = status === 'done' || status === 'skipped' || status === 'moved';
    const isDragging = draggingId === block.id;

    return (
      <motion.article
        key={block.id}
        layout
        variants={listItemVariants}
        initial="initial"
        animate="animate"
        draggable
        onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, block)}
        onDragEnd={handleDragEnd}
        className={`border bg-[var(--bg-surface)] p-3 interactive-transition ${
          status === 'done'
            ? 'border-[var(--border-rule)] bg-[var(--bg-subtle)]'
            : status === 'skipped' || status === 'moved'
              ? 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60'
              : 'border-[var(--border-strong)]'
        } ${isDragging ? 'opacity-45' : 'opacity-100'}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <span
              className="mt-1 text-[var(--text-muted)] cursor-grab active:cursor-grabbing shrink-0"
              title="Drag to another hour to reschedule"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </span>

            <div className="min-w-0 space-y-1">
              {/* Top metadata line — unboxed typography + crisp color swatch */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-base leading-none">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 shrink-0 ${catStyle.swatchBg}`}
                  />
                  <span className={catStyle.text}>{catStyle.label}</span>
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[var(--text-secondary)] tnum">
                  {block.startTime}–{block.endTime}
                </span>
                <span className="text-[var(--text-muted)] tnum">
                  ({formatDurationMinutes(durationMins)})
                </span>
                {block.recurrence !== 'none' && (
                  <>
                    <span className="text-[var(--text-muted)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                      <Repeat className="w-3 h-3" />
                      <span>{getRecurrenceLabel(block)}</span>
                    </span>
                  </>
                )}
                {statusTag && (
                  <>
                    <span className="text-[var(--text-muted)]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`tnum ${
                        status === 'done'
                          ? 'text-[var(--success)]'
                          : status === 'moved'
                            ? 'text-[var(--warning)]'
                            : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {statusTag}
                    </span>
                  </>
                )}
              </div>

              {/* Block title */}
              <h3
                className={`text-xl leading-tight ${
                  isMuted
                    ? 'line-through text-[var(--text-muted)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {block.title}
              </h3>

              {/* Moved target hint */}
              {status === 'moved' && record?.movedToDate && (
                <p className="text-sm text-[var(--text-muted)] tnum">
                  Rescheduled → {formatShortDate(record.movedToDate)} · {record.movedToStart}–
                  {record.movedToEnd}
                </p>
              )}

              {/* Optional note */}
              {block.note && (
                <p className="text-base text-[var(--text-muted)] leading-snug">{block.note}</p>
              )}
            </div>
          </div>

          {/* Action buttons: Done / Skip / Move / Edit */}
          <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => handleToggleStatus(block, 'done')}
              aria-pressed={status === 'done'}
              aria-label={`Mark ${block.title} done`}
              className={`min-h-[34px] px-2.5 text-sm leading-none inline-flex items-center gap-1 border cursor-pointer interactive-transition ${
                status === 'done'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => handleToggleStatus(block, 'skipped')}
              aria-pressed={status === 'skipped'}
              aria-label={`Mark ${block.title} skipped`}
              className={`min-h-[34px] px-2.5 text-sm leading-none inline-flex items-center gap-1 border cursor-pointer interactive-transition ${
                status === 'skipped'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Skip</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => onMoveBlock(block, dateKey)}
              aria-label={`Move ${block.title}`}
              className="min-h-[34px] px-2.5 text-sm leading-none inline-flex items-center gap-1 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Move</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => onEditBlock(block)}
              aria-label={`Edit ${block.title}`}
              className="min-h-[34px] min-w-[34px] px-2 inline-flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <Pencil className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Main Hourly Timeline */}
      {showBlocks && (
        <TextmodeFrame
          className={`p-4 sm:p-5 ${showSidebar ? 'lg:col-span-8' : 'lg:col-span-12'}`}
        >
          <SectionHeader
            index="01"
            title="Day Timeline"
            meta={`${doneBlocksCount}/${dayBlocks.length} done · Drag blocks onto any hour`}
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onCreateAtTime(dateKey, '09:00', '10:00')}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add block</span>
              </Button>
            }
          />

          {/* Pre-06:00 early blocks if present */}
          {earlyBlocks.length > 0 && (
            <div className="mb-3 pb-3 border-b border-[var(--border-rule)] space-y-2">
              <p className="text-base text-[var(--text-muted)] tnum">Before 06:00</p>
              <div className="space-y-2">{earlyBlocks.map(renderBlockCard)}</div>
            </div>
          )}

          {/* Hourly rows 06:00 - 23:00 */}
          <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {TIMELINE_HOURS.map((hour) => {
              const slotBlocks = blocksByHour.get(hour) ?? [];
              const isDropTarget = dragOverHour === hour;
              const startStr = formatHourLabel(hour);
              const endStr = formatHourLabel(Math.min(23, hour + 1));

              return (
                <div
                  key={hour}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverHour !== hour) setDragOverHour(hour);
                  }}
                  onDragLeave={() => {
                    if (dragOverHour === hour) setDragOverHour(null);
                  }}
                  onDrop={(e) => handleDropOnHour(e, hour)}
                  className={`grid grid-cols-12 gap-2 sm:gap-3 py-2 px-1 interactive-transition ${
                    isDropTarget
                      ? 'bg-[var(--accent-soft)] outline-1 outline-[var(--accent)]'
                      : ''
                  }`}
                >
                  {/* Hour Label */}
                  <div className="col-span-3 sm:col-span-2 flex items-start justify-between pt-1">
                    <span className="text-base text-[var(--text-muted)] tnum leading-none">
                      {startStr}
                    </span>
                  </div>

                  {/* Slot Content */}
                  <div className="col-span-9 sm:col-span-10 min-h-[38px]">
                    {slotBlocks.length > 0 ? (
                      <div className="space-y-2">
                        {slotBlocks.map(renderBlockCard)}
                        <button
                          type="button"
                          onClick={() => onCreateAtTime(dateKey, startStr, endStr)}
                          className="text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 pt-0.5 cursor-pointer interactive-transition"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add another at {startStr}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCreateAtTime(dateKey, startStr, endStr)}
                        aria-label={`Add time block at ${startStr}`}
                        className="group w-full min-h-[36px] px-2.5 flex items-center justify-between text-left text-base text-transparent hover:text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer interactive-transition"
                      >
                        <span>
                          {isDropTarget
                            ? `Drop here to move to ${startStr}`
                            : `+ Schedule ${startStr}–${endStr}`}
                        </span>
                        <Plus className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 interactive-transition" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </TextmodeFrame>
      )}

      {/* Companion Column: Scheduled Habits & Day's Goals */}
      {showSidebar && (
        <div
          className={`space-y-5 ${
            showBlocks ? 'lg:col-span-4' : 'lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-5 space-y-0'
          }`}
        >
          {showHabits && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="02"
                title="Scheduled Habits"
                meta={`${completedHabitsCount}/${dueHabits.length}`}
              />
              {dueHabits.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No habits scheduled for this day.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {dueHabits.map((habit) => {
                    const done = habit.completedDates.includes(dateKey);
                    return (
                      <li
                        key={habit.id}
                        className="py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Checkbox
                            checked={done}
                            onChange={() => toggleHabitDate(habit.id, dateKey)}
                            ariaLabel={`Toggle habit ${habit.name}`}
                            accent
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-lg leading-tight truncate ${
                                done
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {habit.name}
                            </p>
                            <p className="text-sm text-[var(--text-muted)]">
                              {habit.category}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TextmodeFrame>
          )}

          {showGoals && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="03"
                title="Day's Goals"
                meta={`${completedGoalsCount}/${dayGoals.length}`}
              />
              {dayGoals.length === 0 ? (
                <p className="text-base text-[var(--text-muted)] mb-3">
                  No goals set for this date yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)] mb-3">
                  {dayGoals.map((goal) => (
                    <li
                      key={goal.id}
                      className="py-2.5 flex items-center gap-2.5 min-w-0"
                    >
                      <Checkbox
                        checked={goal.completed}
                        onChange={() => toggleGoal(goal.id)}
                        ariaLabel={`Toggle goal ${goal.title}`}
                      />
                      <span
                        className={`text-lg leading-tight ${
                          goal.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {goal.title}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddGoalSubmit} className="flex items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <input
                  type="text"
                  value={newGoalTitle}
                  onChange={(e) => setNewGoalTitle(e.target.value)}
                  placeholder="Add goal for this day..."
                  aria-label="Add goal for selected day"
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <Button variant="secondary" size="sm" type="submit">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </Button>
              </form>
            </TextmodeFrame>
          )}

          {showMoney && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="04"
                title="Bills & Paydays"
                meta={
                  dayMoneyItems.length > 0
                    ? `${dayMoneyItems.filter((m) => m.paidDates.includes(dateKey)).length}/${dayMoneyItems.length}`
                    : 'None due'
                }
              />
              {dayMoneyItems.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No bills or paydays scheduled on this date.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {dayMoneyItems.map((item) => {
                    const paid = item.paidDates.includes(dateKey);
                    return (
                      <li
                        key={item.id}
                        className="py-2.5 flex items-start justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Checkbox
                            checked={paid}
                            onChange={() => {
                              toggleFinanceSchedulePaid(item.id, dateKey, !paid);
                              onFeedback(
                                paid
                                  ? `Marked "${item.title}" unpaid.`
                                  : `Marked "${item.title}" ${
                                      item.kind === 'payday' ? 'received' : 'paid'
                                    } and logged entry.`
                              );
                            }}
                            ariaLabel={`Mark ${item.title} ${
                              item.kind === 'payday' ? 'received' : 'paid'
                            }`}
                            accent={item.kind === 'payday'}
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-lg leading-tight ${
                                paid
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="text-sm text-[var(--text-muted)]">
                              <span
                                className={
                                  item.kind === 'payday'
                                    ? 'text-[var(--success)]'
                                    : 'text-[var(--accent)]'
                                }
                              >
                                {item.kind === 'payday' ? 'Payday' : 'Bill'}
                              </span>
                              {paid
                                ? item.kind === 'payday'
                                  ? ' · Received'
                                  : ' · Paid'
                                : ''}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-lg tnum shrink-0 ${
                            item.kind === 'payday'
                              ? 'text-[var(--success)]'
                              : 'text-[var(--text-primary)]'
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
            </TextmodeFrame>
          )}

          {showHealth && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="05"
                title="Health Reminders"
                meta={
                  dayHealthItems.length > 0
                    ? `${dayHealthItems.filter((r) => r.completedDates.includes(dateKey)).length}/${dayHealthItems.length}`
                    : 'None due'
                }
              />
              {dayHealthItems.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No appointments, meds, checkups, or vaccinations on this date.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {dayHealthItems.map((rec) => {
                    const done = rec.completedDates.includes(dateKey);
                    const kindLabel =
                      HEALTH_RECORD_KINDS.find((k) => k.id === rec.kind)?.shortLabel ??
                      'Health';
                    return (
                      <li
                        key={rec.id}
                        className="py-2.5 flex items-start justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Checkbox
                            checked={done}
                            onChange={() => {
                              toggleHealthRecordDate(rec.id, dateKey);
                              onFeedback(
                                done
                                  ? `Marked "${rec.title}" pending.`
                                  : `Marked "${rec.title}" ${
                                      rec.kind === 'medication' ? 'taken' : 'done'
                                    }.`
                              );
                            }}
                            ariaLabel={`Mark ${rec.title} ${
                              rec.kind === 'medication' ? 'taken' : 'done'
                            }`}
                            accent
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-lg leading-tight ${
                                done
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {rec.title}
                            </p>
                            <p className="text-sm text-[var(--text-muted)] tnum">
                              <span className="text-[var(--cat-health)]">{kindLabel}</span>
                              {rec.time ? ` · ${rec.time}` : ''}
                              {rec.provider ? ` · ${rec.provider}` : ''}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TextmodeFrame>
          )}

          {showReading && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="06"
                title="Reading Actions"
                meta={
                  dayReadingItems.length > 0
                    ? `${dayReadingItems.filter((item) => item.takeaway.completed).length}/${dayReadingItems.length}`
                    : 'None due'
                }
              />
              {dayReadingItems.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No book takeaways due on this date.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {dayReadingItems.map(({ bookId, bookTitle, takeaway }) => (
                    <li
                      key={`${bookId}_${takeaway.id}`}
                      className="py-2.5 flex items-start gap-2.5"
                    >
                      <Checkbox
                        checked={takeaway.completed}
                        onChange={() => {
                          toggleBookTakeaway(bookId, takeaway.id);
                          onFeedback(
                            takeaway.completed
                              ? `Marked takeaway from "${bookTitle}" open.`
                              : `Applied takeaway from "${bookTitle}".`
                          );
                        }}
                        ariaLabel={`Toggle takeaway ${takeaway.text}`}
                        accent
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-lg leading-tight ${
                            takeaway.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {takeaway.text}
                        </p>
                        <p className="text-sm text-[var(--cat-learning)] truncate">
                          {bookTitle}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </TextmodeFrame>
          )}

          {showProjects && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="07"
                title="Project Deadlines"
                meta={
                  dayProjectItems.length > 0
                    ? `${dayProjectItems.length} item${dayProjectItems.length === 1 ? '' : 's'}`
                    : 'None due'
                }
              />
              {dayProjectItems.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No project deadlines or project tasks due on this date.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {dayProjectItems.map((entry) => {
                    const stageLabel =
                      PROJECT_STAGES.find((s) => s.id === entry.stage)?.label ?? entry.stage;
                    if (entry.kind === 'task' && entry.task) {
                      const task = entry.task;
                      return (
                        <li
                          key={`${entry.projectId}_task_${task.id}`}
                          className="py-2.5 flex items-start gap-2.5"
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
                              className={`text-lg leading-tight ${
                                task.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-sm text-[var(--text-muted)] truncate">
                              <span className="text-[var(--cat-projects)]">
                                {entry.projectTitle}
                              </span>
                              {' · Task'}
                            </p>
                          </div>
                        </li>
                      );
                    }

                    return (
                      <li
                        key={`${entry.projectId}_deadline`}
                        className="py-2.5 flex items-start gap-2.5"
                      >
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 mt-2 shrink-0 bg-[var(--cat-projects)]"
                        />
                        <div className="min-w-0">
                          <p className="text-lg leading-tight text-[var(--text-primary)]">
                            {entry.projectTitle}
                          </p>
                          <p className="text-sm text-[var(--text-muted)]">
                            <span className="text-[var(--cat-projects)]">Deadline</span>
                            {` · ${stageLabel}`}
                            {entry.projectKind === 'business' ? ' · Business Idea' : ''}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TextmodeFrame>
          )}

          {showLifeAdmin && (
            <TextmodeFrame className="p-4 sm:p-5">
              <SectionHeader
                index="08"
                title="Life Admin"
                meta={`${dayLifeAdminItems.length} reminder${dayLifeAdminItems.length === 1 ? '' : 's'}`}
              />
              {dayLifeAdminItems.length === 0 ? (
                <p className="text-base text-[var(--text-muted)]">
                  No documents, deadlines, birthdays, trips, or practices on this date.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {dayLifeAdminItems.map((ev) => {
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
                      <li key={ev.id} className="py-2.5 flex items-start gap-2.5">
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
                            className="w-2.5 h-2.5 mt-2 shrink-0 bg-[var(--accent)]"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-lg leading-tight ${
                              ev.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {ev.title}
                          </p>
                          <p className="text-sm text-[var(--text-muted)] truncate">
                            {ev.subtitle}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TextmodeFrame>
          )}
        </div>
      )}
    </div>
  );
}
