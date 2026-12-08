import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Plus,
  X,
  Zap,
} from 'lucide-react';
import {
  CALENDAR_CATEGORIES,
  type CalendarCategory,
  type CalendarViewMode,
  type TimeBlock,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  getBlocksForDate,
  getTodayKey,
  getWeekDateKeys,
  isHabitDueOnDate,
  shiftDateKey,
  shiftMonthKey,
} from '../../storage/localStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { CATEGORY_STYLES } from './calendarHelpers';
import { DayTimelineView } from './DayTimelineView';
import { WeekScheduleView } from './WeekScheduleView';
import { MonthGridView } from './MonthGridView';
import { TimeBlockModal } from './TimeBlockModal';
import { MoveBlockModal } from './MoveBlockModal';
import { DayTemplatesModal } from './DayTemplatesModal';

const VIEW_MODES: { id: CalendarViewMode; label: string }[] = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
];

export function CalendarView() {
  const { data, selectedDate, setSelectedDate, applyDayTemplate } = useLifeStore();

  const [viewMode, setViewMode] = useState<CalendarViewMode>('day');
  const [showBlocks, setShowBlocks] = useState(true);
  const [showHabits, setShowHabits] = useState(true);
  const [showGoals, setShowGoals] = useState(true);
  const [showMoney, setShowMoney] = useState(true);
  const [showHealth, setShowHealth] = useState(true);
  const [showReading, setShowReading] = useState(true);
  const [showProjects, setShowProjects] = useState(true);
  const [showLifeAdmin, setShowLifeAdmin] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CalendarCategory | 'all'>('all');

  // Modals
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockModalDate, setBlockModalDate] = useState(selectedDate);
  const [blockModalStart, setBlockModalStart] = useState('09:00');
  const [blockModalEnd, setBlockModalEnd] = useState('10:00');
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);

  const [moveTarget, setMoveTarget] = useState<{
    block: TimeBlock;
    fromDateKey: string;
  } | null>(null);

  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(id);
  }, [feedback]);

  // Intensity for ASCII banner based on selected day's completion
  const dayIntensity = useMemo(() => {
    const blocks = getBlocksForDate(data.timeBlocks, selectedDate);
    const habits = data.habits.filter((h) => isHabitDueOnDate(h, selectedDate));
    const goals = data.goals.filter((g) => !g.archived && g.date === selectedDate);
    const total = blocks.length + habits.length + goals.length;
    if (total === 0) return 0.35;
    const done =
      blocks.filter((b) => b.occurrences[selectedDate]?.status === 'done').length +
      habits.filter((h) => h.completedDates.includes(selectedDate)).length +
      goals.filter((g) => g.completed).length;
    return Math.max(0.25, Math.min(1, done / total));
  }, [data.timeBlocks, data.habits, data.goals, selectedDate]);

  const activeRangeLabel = useMemo(() => {
    if (viewMode === 'day') return formatLongDate(selectedDate);
    if (viewMode === 'week') {
      const week = getWeekDateKeys(selectedDate);
      return `${formatShortDate(week[0])} – ${formatShortDate(week[6])}`;
    }
    return formatMonthYear(selectedDate);
  }, [viewMode, selectedDate]);

  const stepDate = (direction: -1 | 1) => {
    if (viewMode === 'day') {
      setSelectedDate(shiftDateKey(selectedDate, direction));
    } else if (viewMode === 'week') {
      setSelectedDate(shiftDateKey(selectedDate, direction * 7));
    } else {
      setSelectedDate(shiftMonthKey(selectedDate, direction));
    }
  };

  const openCreateModal = (dateKey: string, start = '09:00', end = '10:00') => {
    setEditingBlock(null);
    setBlockModalDate(dateKey);
    setBlockModalStart(start);
    setBlockModalEnd(end);
    setBlockModalOpen(true);
  };

  const openEditModal = (block: TimeBlock) => {
    setEditingBlock(block);
    setBlockModalDate(block.date);
    setBlockModalStart(block.startTime);
    setBlockModalEnd(block.endTime);
    setBlockModalOpen(true);
  };

  const handleOneTapTemplate = (templateId: string, name: string) => {
    const added = applyDayTemplate(templateId, selectedDate, 'append');
    if (added > 0) {
      setFeedback(
        `Applied "${name}" (${added} block${added === 1 ? '' : 's'}) to ${formatShortDate(
          selectedDate
        )}.`
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Unified ASCII Hero Banner */}
      <AsciiHeroBanner
        kicker="SCHEDULE // TIME BLOCKS & CADENCE"
        title="Calendar"
        italicSuffix={viewMode === 'day' ? 'Day' : viewMode === 'week' ? 'Week' : 'Month'}
        intensity={dayIntensity}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setTemplatesModalOpen(true)}
            >
              <Layers className="w-4 h-4" />
              <span>Templates</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => openCreateModal(selectedDate)}
            >
              <Plus className="w-4 h-4" />
              <span>Time block</span>
            </Button>
          </div>
        }
      />

      {/* Primary Calendar Controls Rail */}
      <TextmodeFrame className="divide-y divide-[var(--border-hairline)]">
        {/* Row 1: View Mode + Date Navigation + Layer Toggles */}
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
              role="tablist"
              aria-label="Calendar view mode"
            >
              {VIEW_MODES.map((m) => {
                const active = viewMode === m.id;
                return (
                  <motion.button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    whileTap={TAP_PRESS}
                    transition={TRANSITION_FAST}
                    onClick={() => setViewMode(m.id)}
                    className={`min-h-[40px] px-4 text-lg leading-none cursor-pointer interactive-transition ${
                      active
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {m.label}
                  </motion.button>
                );
              })}
            </div>

            {/* Date Navigation */}
            <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
              <button
                type="button"
                onClick={() => stepDate(-1)}
                aria-label={`Previous ${viewMode}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(getTodayKey())}
                className="min-h-[40px] px-3 text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => stepDate(1)}
                aria-label={`Next ${viewMode}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <span className="text-xl text-[var(--text-primary)] tnum">
              {activeRangeLabel}
            </span>
          </div>

          {/* Layer Toggles: Blocks / Habits / Goals */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Visible calendar layers"
          >
            <span className="text-base text-[var(--text-muted)] mr-1">Show:</span>
            {[
              { label: 'Blocks', active: showBlocks, toggle: () => setShowBlocks((v) => !v) },
              { label: 'Habits', active: showHabits, toggle: () => setShowHabits((v) => !v) },
              { label: 'Goals', active: showGoals, toggle: () => setShowGoals((v) => !v) },
              { label: 'Bills & Paydays', active: showMoney, toggle: () => setShowMoney((v) => !v) },
              { label: 'Health', active: showHealth, toggle: () => setShowHealth((v) => !v) },
              { label: 'Reading', active: showReading, toggle: () => setShowReading((v) => !v) },
              { label: 'Projects', active: showProjects, toggle: () => setShowProjects((v) => !v) },
              { label: 'Life Admin', active: showLifeAdmin, toggle: () => setShowLifeAdmin((v) => !v) },
            ].map((layer) => (
              <motion.button
                key={layer.label}
                type="button"
                aria-pressed={layer.active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={layer.toggle}
                className={`min-h-[36px] px-3 text-base leading-none border cursor-pointer interactive-transition ${
                  layer.active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:text-[var(--text-primary)]'
                }`}
              >
                {layer.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Row 2: Category Filter + One-Tap Day Templates Bar */}
        <div className="p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-[var(--bg-subtle)]/40">
          {/* Category Filter */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by category"
          >
            <button
              type="button"
              aria-pressed={categoryFilter === 'all'}
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                categoryFilter === 'all'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              All
            </button>
            {CALENDAR_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              const style = CATEGORY_STYLES[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
                  className={`min-h-[34px] px-2.5 text-base leading-none border inline-flex items-center gap-1.5 cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 shrink-0 ${style.swatchBg}`}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* One-Tap Day Templates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-base text-[var(--text-muted)] mr-1">
              One-tap apply ({formatShortDate(selectedDate)}):
            </span>
            {data.dayTemplates.slice(0, 3).map((tpl) => (
              <motion.button
                key={tpl.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => handleOneTapTemplate(tpl.id, tpl.name)}
                className="min-h-[34px] px-2.5 text-base leading-none border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center gap-1.5 cursor-pointer interactive-transition"
              >
                <Zap className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{tpl.name}</span>
              </motion.button>
            ))}
            <button
              type="button"
              onClick={() => setTemplatesModalOpen(true)}
              className="min-h-[34px] px-2.5 text-base leading-none border border-[var(--border-rule)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              {data.dayTemplates.length > 3
                ? `All (${data.dayTemplates.length})`
                : 'Save / Manage'}
            </button>
          </div>
        </div>
      </TextmodeFrame>

      {/* Live Feedback Strip */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Calendar View with unified view-switch transition */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={viewMode}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {viewMode === 'day' && (
            <DayTimelineView
              dateKey={selectedDate}
              showBlocks={showBlocks}
              showHabits={showHabits}
              showGoals={showGoals}
              showMoney={showMoney}
              showHealth={showHealth}
              showReading={showReading}
              showProjects={showProjects}
              showLifeAdmin={showLifeAdmin}
              categoryFilter={categoryFilter}
              onCreateAtTime={(dk, start, end) => openCreateModal(dk, start, end)}
              onEditBlock={openEditModal}
              onMoveBlock={(block, fromDateKey) => setMoveTarget({ block, fromDateKey })}
              onFeedback={setFeedback}
            />
          )}

          {viewMode === 'week' && (
            <WeekScheduleView
              referenceDateKey={selectedDate}
              showBlocks={showBlocks}
              showHabits={showHabits}
              showGoals={showGoals}
              showMoney={showMoney}
              showHealth={showHealth}
              showReading={showReading}
              showProjects={showProjects}
              showLifeAdmin={showLifeAdmin}
              categoryFilter={categoryFilter}
              onOpenDay={(dk) => {
                setSelectedDate(dk);
                setViewMode('day');
              }}
              onCreateOnDate={(dk) => openCreateModal(dk)}
              onEditBlock={openEditModal}
              onMoveBlock={(block, fromDateKey) => setMoveTarget({ block, fromDateKey })}
              onFeedback={setFeedback}
            />
          )}

          {viewMode === 'month' && (
            <MonthGridView
              selectedDateKey={selectedDate}
              showBlocks={showBlocks}
              showHabits={showHabits}
              showGoals={showGoals}
              showMoney={showMoney}
              showHealth={showHealth}
              showReading={showReading}
              showProjects={showProjects}
              showLifeAdmin={showLifeAdmin}
              categoryFilter={categoryFilter}
              onSelectDate={setSelectedDate}
              onOpenDay={(dk) => {
                setSelectedDate(dk);
                setViewMode('day');
              }}
              onCreateOnDate={(dk) => openCreateModal(dk)}
              onEditBlock={openEditModal}
              onMoveBlock={(block, fromDateKey) => setMoveTarget({ block, fromDateKey })}
              onFeedback={setFeedback}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modals */}
      <TimeBlockModal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        initialDate={blockModalDate}
        initialStartTime={blockModalStart}
        initialEndTime={blockModalEnd}
        editingBlock={editingBlock}
        onSaved={setFeedback}
      />

      <MoveBlockModal
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        block={moveTarget?.block ?? null}
        fromDateKey={moveTarget?.fromDateKey ?? selectedDate}
        onMoved={setFeedback}
      />

      <DayTemplatesModal
        open={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        targetDateKey={selectedDate}
        onApplied={setFeedback}
      />
    </div>
  );
}
