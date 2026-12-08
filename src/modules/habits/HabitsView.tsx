import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Coffee, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeHabitStreaks,
  getLastNDays,
  getScheduleLabel,
  getTodayKey,
  getWeekdayIndex,
  isHabitDueOnDate,
  parseDateKey,
} from '../../storage/localStore';
import { LIFE_MODES, isHabitVisibleInMode } from '../../storage/personalizationStore';
import {
  DAY_SHORT,
  HABIT_CATEGORIES,
  type HabitCategory,
  type HabitItem,
} from '../../types/life';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { LifeModeBar } from '../../components/ui/LifeModeBar';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { HabitFormModal } from './HabitFormModal';
import { listItemVariants, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

type HabitFilter = 'all' | 'due' | HabitCategory;

export function HabitsView() {
  const {
    data,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitDate,
    toggleHabitRestDate,
    setGentleStreaksSettings,
  } = useLifeStore();
  const [filter, setFilter] = useState<HabitFilter>('all');
  const [cellMode, setCellMode] = useState<'done' | 'rest'>('done');
  const [showPausedModes, setShowPausedModes] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitItem | null>(null);

  const cfg = data.workspaceConfig;
  const activeMode = LIFE_MODES.find((m) => m.id === cfg.lifeMode) ?? LIFE_MODES[0];
  const today = getTodayKey();
  const last7Days = useMemo(() => getLastNDays(today, 7), [today]);

  const gentleOptions = useMemo(
    () => ({
      gentleEnabled: cfg.gentleStreaksEnabled,
      defaultFreezesPerMonth: cfg.defaultFreezesPerMonth,
      modePausedDates: cfg.modePausedDates,
    }),
    [cfg.gentleStreaksEnabled, cfg.defaultFreezesPerMonth, cfg.modePausedDates]
  );

  const metrics = useMemo(() => {
    const activeForMode = data.habits.filter((h) => isHabitVisibleInMode(h, cfg.lifeMode));
    const dueToday = activeForMode.filter((h) => isHabitDueOnDate(h, today));
    const doneToday = dueToday.filter((h) => h.completedDates.includes(today)).length;
    const pausedCount = data.habits.length - activeForMode.length;

    let bestActiveStreak = 0;
    let totalDue7d = 0;
    let totalDone7d = 0;

    data.habits.forEach((h) => {
      const { current } = computeHabitStreaks(h, today, gentleOptions);
      if (current > bestActiveStreak) bestActiveStreak = current;

      last7Days.forEach((dayKey) => {
        if (isHabitDueOnDate(h, dayKey)) {
          const isRest =
            cfg.gentleStreaksEnabled &&
            ((h.restDates ?? []).includes(dayKey) || Boolean(cfg.modePausedDates[dayKey]));
          if (!isRest) {
            totalDue7d += 1;
            if (h.completedDates.includes(dayKey)) totalDone7d += 1;
          }
        }
      });
    });

    const consistency7d = totalDue7d > 0 ? Math.round((totalDone7d / totalDue7d) * 100) : 0;

    return {
      total: data.habits.length,
      activeForModeCount: activeForMode.length,
      pausedCount,
      dueTodayCount: dueToday.length,
      doneTodayCount: doneToday,
      bestActiveStreak,
      consistency7d,
    };
  }, [data.habits, last7Days, today, cfg.lifeMode, cfg.gentleStreaksEnabled, cfg.modePausedDates, gentleOptions]);

  const filteredHabits = useMemo(() => {
    return data.habits.filter((h) => {
      if (!showPausedModes && !isHabitVisibleInMode(h, cfg.lifeMode)) return false;
      if (filter === 'all') return true;
      if (filter === 'due') return isHabitDueOnDate(h, today);
      return h.category === filter;
    });
  }, [data.habits, filter, today, showPausedModes, cfg.lifeMode]);

  const openCreateModal = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const openEditModal = (habit: HabitItem) => {
    setEditingHabit(habit);
    setModalOpen(true);
  };

  const todayPct =
    metrics.dueTodayCount > 0
      ? Math.round((metrics.doneTodayCount / metrics.dueTodayCount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Live ASCII Hero Stage */}
      <AsciiHeroBanner
        kicker={`Consistency Ledger · ${metrics.activeForModeCount}/${metrics.total} active in ${activeMode.label} mode`}
        title="Habits"
        italicSuffix="& Gentle Streaks"
        intensity={metrics.consistency7d / 100}
        rightSlot={
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            <span>New habit</span>
          </Button>
        }
      />

      {/* Life Mode Switcher */}
      <LifeModeBar />

      {/* Top Metrics Strip */}
      <TextmodeFrame
        ariaLabel="Habit statistics"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]"
      >
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Active Habits</span>
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {metrics.activeForModeCount}
          </span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {metrics.dueTodayCount} scheduled today
            {metrics.pausedCount > 0 ? ` · ${metrics.pausedCount} paused` : ''}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-base text-[var(--text-muted)]">Done Today</span>
            <span className="text-base text-[var(--accent)] tnum">
              {metrics.doneTodayCount}/{metrics.dueTodayCount}
            </span>
          </div>
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {todayPct}%
          </span>
          <ProgressBar
            value={todayPct}
            label="Today's habit completion"
            accent
            showBlocks
            blockCount={10}
          />
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Top Streak</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-4xl leading-[0.8] text-[var(--accent)] tnum">
              {metrics.bestActiveStreak}
            </span>
            <span className="text-lg text-[var(--text-muted)]">days</span>
          </div>
          <span className="text-base text-[var(--text-muted)]">
            {cfg.gentleStreaksEnabled ? 'Gentle streaks active' : 'Strict streak tracking'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-base text-[var(--text-muted)]">7-Day Rate</span>
            <span className="text-base text-[var(--text-muted)] tnum">
              {metrics.consistency7d}%
            </span>
          </div>
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {metrics.consistency7d}%
          </span>
          <ProgressBar
            value={metrics.consistency7d}
            label="7 day habit consistency"
            showBlocks
            blockCount={10}
          />
        </div>
      </TextmodeFrame>

      {/* Filter & Gentle Streaks Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center overflow-x-auto border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] max-w-full bg-[var(--bg-surface)]"
          role="tablist"
          aria-label="Filter habits"
        >
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'due', label: 'Due Today' },
              ...HABIT_CATEGORIES.map((c) => ({ key: c, label: c })),
            ] as { key: HabitFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              onClick={() => setFilter(tab.key)}
              className={`min-h-[40px] px-3.5 py-1.5 text-lg leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                filter === tab.key
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Gentle Streaks Cell Mode & Paused Mode Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {metrics.pausedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowPausedModes((v) => !v)}
              className={`min-h-[38px] px-3 border text-sm inline-flex items-center gap-1.5 cursor-pointer interactive-transition ${
                showPausedModes
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {showPausedModes
                  ? `Showing paused (${metrics.pausedCount})`
                  : `Show paused (${metrics.pausedCount})`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setGentleStreaksSettings({ enabled: !cfg.gentleStreaksEnabled })
            }
            className={`min-h-[38px] px-3 border text-sm inline-flex items-center gap-1.5 cursor-pointer interactive-transition ${
              cfg.gentleStreaksEnabled
                ? 'bg-[var(--bg-surface)] text-[var(--accent)] border-[var(--accent)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)]'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Gentle Streaks: {cfg.gentleStreaksEnabled ? 'On' : 'Off'}</span>
          </button>

          {cfg.gentleStreaksEnabled && (
            <div
              className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)]"
              role="group"
              aria-label="Matrix cell click mode"
            >
              <button
                type="button"
                onClick={() => setCellMode('done')}
                aria-pressed={cellMode === 'done'}
                className={`min-h-[38px] px-2.5 text-sm inline-flex items-center gap-1 cursor-pointer interactive-transition ${
                  cellMode === 'done'
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Log Done</span>
              </button>
              <button
                type="button"
                onClick={() => setCellMode('rest')}
                aria-pressed={cellMode === 'rest'}
                className={`min-h-[38px] px-2.5 text-sm inline-flex items-center gap-1 cursor-pointer interactive-transition ${
                  cellMode === 'rest'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>Mark Rest</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Habits Matrix */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="01"
          title="7-Day Habit Matrix"
          meta={
            cellMode === 'rest' && cfg.gentleStreaksEnabled
              ? `${filteredHabits.length} shown · click any cell to mark a Rest / Freeze day (~)`
              : `${filteredHabits.length} shown · click any cell to log completion (█)`
          }
        />

        {filteredHabits.length === 0 ? (
          <PatternEmptyState className="py-10 text-center border border-dashed border-[var(--border-rule)]">
            <p className="text-lg text-[var(--text-secondary)]">
              {data.habits.length === 0
                ? 'No habits tracked yet.'
                : metrics.pausedCount > 0 && !showPausedModes
                  ? `Habits are paused in ${activeMode.label} mode.`
                  : 'No habits match this filter.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {metrics.pausedCount > 0 && !showPausedModes && (
                <Button variant="secondary" size="sm" onClick={() => setShowPausedModes(true)}>
                  Show paused habits ({metrics.pausedCount})
                </Button>
              )}
              {filter !== 'all' && (
                <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
                  Show all
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="w-4 h-4" />
                <span>Create habit</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {/* Desktop column header */}
            <div className="hidden md:grid md:grid-cols-12 items-center gap-4 pb-3 text-base text-[var(--text-muted)]">
              <div className="col-span-5">Habit</div>
              <div className="col-span-4 grid grid-cols-7 text-center">
                {last7Days.map((dayKey) => {
                  const dow = getWeekdayIndex(dayKey);
                  const dayNum = parseDateKey(dayKey).getDate();
                  const isToday = dayKey === today;
                  return (
                    <div
                      key={dayKey}
                      className={`flex flex-col items-center leading-none gap-0.5 ${
                        isToday ? 'text-[var(--accent)]' : ''
                      }`}
                    >
                      <span>{DAY_SHORT[dow]}</span>
                      <span className="text-sm tnum">{dayNum}</span>
                    </div>
                  );
                })}
              </div>
              <div className="col-span-2 text-right">Streak</div>
              <div className="col-span-1 text-right">Edit</div>
            </div>

            <AnimatePresence initial={false}>
              {filteredHabits.map((habit) => {
                const streak = computeHabitStreaks(habit, today, gentleOptions);
                const doneToday = habit.completedDates.includes(today);
                const restToday = (habit.restDates ?? []).includes(today);
                const dueToday = isHabitDueOnDate(habit, today);
                const pausedByMode = !isHabitVisibleInMode(habit, cfg.lifeMode);

                return (
                  <motion.div
                    key={habit.id}
                    variants={listItemVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className={`py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-4 ${
                      pausedByMode ? 'opacity-65' : ''
                    }`}
                  >
                    {/* Left: Today check + Title & Metadata */}
                    <div className="md:col-span-5 flex items-center gap-3 min-w-0">
                      <Checkbox
                        checked={doneToday}
                        onChange={() => toggleHabitDate(habit.id, today)}
                        ariaLabel={`Toggle "${habit.name}" for today`}
                        accent
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            className={`text-xl leading-[1.1] truncate ${
                              doneToday
                                ? 'text-[var(--text-muted)] line-through'
                                : restToday
                                  ? 'text-[var(--accent)]'
                                  : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {habit.name}
                          </h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(habit)}
                            aria-label={`Edit "${habit.name}"`}
                            className="md:hidden -mr-2"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <p className="text-base text-[var(--text-muted)] mt-0.5 leading-none truncate">
                          <span>{habit.category}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{getScheduleLabel(habit)}</span>
                          {pausedByMode && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[var(--accent)]">
                                Paused in {activeMode.label}
                              </span>
                            </>
                          )}
                          {!pausedByMode && restToday && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[var(--accent)]">Rest day</span>
                            </>
                          )}
                          {!pausedByMode && !restToday && !dueToday && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span>Off schedule</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Middle: Interactive 7-day cells */}
                    <div className="md:col-span-4 grid grid-cols-7 gap-1.5">
                      {last7Days.map((dayKey) => {
                        const completed = habit.completedDates.includes(dayKey);
                        const explicitRest = (habit.restDates ?? []).includes(dayKey);
                        const modeProtected =
                          cfg.gentleStreaksEnabled && Boolean(cfg.modePausedDates[dayKey]);
                        const isProtectedRest =
                          !completed && cfg.gentleStreaksEnabled && (explicitRest || modeProtected);
                        const scheduled = isHabitDueOnDate(habit, dayKey);
                        const dow = getWeekdayIndex(dayKey);
                        const isToday = dayKey === today;

                        return (
                          <motion.button
                            key={dayKey}
                            type="button"
                            whileTap={TAP_PRESS}
                            transition={TRANSITION_FAST}
                            onClick={() => {
                              if (cellMode === 'rest' && cfg.gentleStreaksEnabled) {
                                toggleHabitRestDate(habit.id, dayKey);
                              } else {
                                toggleHabitDate(habit.id, dayKey);
                              }
                            }}
                            aria-pressed={completed || explicitRest}
                            title={
                              completed
                                ? `${dayKey}: Completed`
                                : isProtectedRest
                                  ? `${dayKey}: Protected rest / freeze day`
                                  : scheduled
                                    ? `${dayKey}: Click to ${cellMode === 'rest' ? 'mark rest day' : 'log done'}`
                                    : `${dayKey}: Off schedule`
                            }
                            aria-label={`${habit.name} on ${dayKey}: ${
                              completed
                                ? 'completed'
                                : isProtectedRest
                                  ? 'rest day protected'
                                  : scheduled
                                    ? 'not completed'
                                    : 'off schedule'
                            }`}
                            className={`min-h-[40px] border flex flex-col items-center justify-center cursor-pointer interactive-transition ${
                              completed
                                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                                : isProtectedRest
                                  ? 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]'
                                  : isToday
                                    ? 'bg-[var(--bg-subtle)] text-[var(--accent)] border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]'
                                    : scheduled
                                      ? 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] hover:border-[var(--border-strong)]'
                                      : 'bg-transparent text-[var(--text-muted)] border-dashed border-[var(--border-hairline)] opacity-60 hover:opacity-100'
                            }`}
                          >
                            <span className="md:hidden text-xs leading-none mb-0.5">
                              {DAY_SHORT[dow]}
                            </span>
                            <span className="font-code text-xs leading-none">
                              {completed ? '█' : isProtectedRest ? '~' : scheduled ? '░' : '·'}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Right: Streaks + Rest Today shortcut */}
                    <div className="md:col-span-2 flex items-center justify-between md:flex-col md:items-end gap-1">
                      <span
                        className={`text-xl leading-none tnum ${
                          streak.current > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {streak.current}d streak
                      </span>
                      <span className="text-sm leading-none text-[var(--text-muted)] tnum">
                        Best {streak.best}d
                        {cfg.gentleStreaksEnabled && ` · ${streak.freezesRemaining}/${streak.freezesAllowance}❄`}
                      </span>
                      {cfg.gentleStreaksEnabled && !doneToday && (
                        <button
                          type="button"
                          onClick={() => toggleHabitRestDate(habit.id, today)}
                          className={`mt-0.5 px-2 py-0.5 border text-xs inline-flex items-center gap-1 cursor-pointer interactive-transition ${
                            restToday
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--border-strong)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <Coffee className="w-3 h-3" />
                          <span>{restToday ? 'Rested today' : 'Rest today'}</span>
                        </button>
                      )}
                    </div>

                    {/* Desktop Edit Button */}
                    <div className="hidden md:flex md:col-span-1 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditModal(habit)}
                        aria-label={`Edit "${habit.name}"`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </TextmodeFrame>

      <HabitFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingHabit={editingHabit}
        defaultFreezesPerMonth={cfg.defaultFreezesPerMonth}
        onSave={(input) => {
          if (editingHabit) {
            updateHabit(editingHabit.id, input);
          } else {
            addHabit(input);
          }
        }}
        onDelete={(id) => deleteHabit(id)}
      />
    </div>
  );
}
