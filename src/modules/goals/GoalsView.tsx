import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  GOAL_HORIZONS,
  type GoalHorizon,
  type GoalItem,
  type LongTermGoal,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeLongTermGoalProgress,
  formatLongDate,
  formatShortDate,
  getTodayKey,
  shiftDateKey,
} from '../../storage/localStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';
import { LongTermGoalCard } from './LongTermGoalCard';
import { LongTermGoalModal } from './LongTermGoalModal';

type HorizonFilter = 'all' | 'daily' | GoalHorizon;

const HORIZON_TABS: { id: HorizonFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'daily', label: 'Daily' },
  { id: '1y', label: '1 Year' },
  { id: '5y', label: '5 Years' },
  { id: '10y', label: '10 Years' },
  { id: 'lifetime', label: 'Lifetime' },
];

export function GoalsView() {
  const {
    data,
    selectedDate,
    setSelectedDate,
    addGoal,
    toggleGoal,
    updateGoal,
    deleteGoal,
    restoreDeletedGoal,
    archiveGoal,
    restoreGoal,
    deleteLongTermGoal,
    restoreDeletedLongTermGoal,
    archiveLongTermGoal,
    restoreLongTermGoal,
  } = useLifeStore();

  const [horizonFilter, setHorizonFilter] = useState<HorizonFilter>('all');
  const [showArchived, setShowArchived] = useState(false);

  // Daily goal inline controls
  const [newDailyTitle, setNewDailyTitle] = useState('');
  const [editingDailyId, setEditingDailyId] = useState<string | null>(null);
  const [editingDailyTitle, setEditingDailyTitle] = useState('');

  // Long-term goal modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalHorizon, setModalHorizon] = useState<GoalHorizon>('1y');
  const [editingGoal, setEditingGoal] = useState<LongTermGoal | null>(null);

  // Feedback banner with undo for archive actions
  const [feedback, setFeedback] = useState<{
    message: string;
    undo?: () => void;
  } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const todayKey = getTodayKey();

  const activeLongTerm = useMemo(
    () => data.longTermGoals.filter((g) => !g.archived),
    [data.longTermGoals]
  );
  const archivedLongTerm = useMemo(
    () => data.longTermGoals.filter((g) => g.archived),
    [data.longTermGoals]
  );

  const activeDailyForDate = useMemo(
    () => data.goals.filter((g) => !g.archived && g.date === selectedDate),
    [data.goals, selectedDate]
  );
  const archivedDailyAll = useMemo(
    () => data.goals.filter((g) => Boolean(g.archived)),
    [data.goals]
  );

  // Compute per-horizon stats for the 4-cell KPI strip
  const horizonStats = useMemo(() => {
    return GOAL_HORIZONS.map((h) => {
      const goals = activeLongTerm.filter((g) => g.horizon === h.id);
      const avgPct =
        goals.length > 0
          ? Math.round(
              goals.reduce(
                (sum, g) =>
                  sum + computeLongTermGoalProgress(g, data.habits, data.goals).percent,
                0
              ) / goals.length
            )
          : 0;
      return { ...h, count: goals.length, avgPct };
    });
  }, [activeLongTerm, data.habits, data.goals]);

  const overallIntensity = useMemo(() => {
    if (activeLongTerm.length === 0) return 0.35;
    const avg =
      activeLongTerm.reduce(
        (sum, g) => sum + computeLongTermGoalProgress(g, data.habits, data.goals).percent,
        0
      ) / activeLongTerm.length;
    return Math.max(0.25, Math.min(1, avg / 100));
  }, [activeLongTerm, data.habits, data.goals]);

  const visibleLongTerm = useMemo(() => {
    const source = showArchived ? archivedLongTerm : activeLongTerm;
    if (horizonFilter === 'daily') return [];
    if (horizonFilter === 'all') return source;
    return source.filter((g) => g.horizon === horizonFilter);
  }, [showArchived, archivedLongTerm, activeLongTerm, horizonFilter]);

  const activeCount = activeLongTerm.length + activeDailyForDate.length;
  const archivedCount = archivedLongTerm.length + archivedDailyAll.length;

  const openCreateModal = (horizon: GoalHorizon = '1y') => {
    setEditingGoal(null);
    setModalHorizon(horizon);
    setModalOpen(true);
  };

  const openEditModal = (goal: LongTermGoal) => {
    setEditingGoal(goal);
    setModalHorizon(goal.horizon);
    setModalOpen(true);
  };

  const handleArchiveLongTerm = (goal: LongTermGoal) => {
    archiveLongTermGoal(goal.id);
    setFeedback({
      message: `Archived "${goal.title}".`,
      undo: () => {
        restoreLongTermGoal(goal.id);
        setFeedback({ message: `Restored "${goal.title}".` });
      },
    });
  };

  const handleRestoreLongTerm = (goal: LongTermGoal) => {
    restoreLongTermGoal(goal.id);
    setFeedback({ message: `Restored "${goal.title}" to active goals.` });
  };

  const handleArchiveDaily = (goal: GoalItem) => {
    archiveGoal(goal.id);
    setFeedback({
      message: `Archived daily goal "${goal.title}".`,
      undo: () => {
        restoreGoal(goal.id);
        setFeedback({ message: `Restored "${goal.title}".` });
      },
    });
  };

  const handleRestoreDaily = (goal: GoalItem) => {
    restoreGoal(goal.id);
    setFeedback({ message: `Restored "${goal.title}".` });
  };

  const handleDeleteLongTerm = (goal: LongTermGoal) => {
    deleteLongTermGoal(goal.id);
    setFeedback({
      message: `Deleted "${goal.title}".`,
      undo: () => {
        restoreDeletedLongTermGoal(goal);
        setFeedback({ message: `Restored "${goal.title}".` });
      },
    });
  };

  const handleDeleteDaily = (goal: GoalItem) => {
    deleteGoal(goal.id);
    setFeedback({
      message: `Deleted daily goal "${goal.title}".`,
      undo: () => {
        restoreDeletedGoal(goal);
        setFeedback({ message: `Restored "${goal.title}".` });
      },
    });
  };

  const handleAddDaily = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDailyTitle.trim()) return;
    addGoal(newDailyTitle, selectedDate);
    setNewDailyTitle('');
  };

  const saveDailyEdit = () => {
    if (editingDailyId && editingDailyTitle.trim()) {
      updateGoal(editingDailyId, editingDailyTitle);
    }
    setEditingDailyId(null);
    setEditingDailyTitle('');
  };

  const getLinkedLongTermNames = (dailyGoalId: string): string[] => {
    return data.longTermGoals
      .filter((ltg) => !ltg.archived && ltg.linkedDailyGoalIds.includes(dailyGoalId))
      .map((ltg) => ltg.title);
  };

  const showDailySection = horizonFilter === 'all' || horizonFilter === 'daily';
  const showLongTermSection = horizonFilter !== 'daily';

  return (
    <div className="space-y-5">
      {/* Live ASCII Hero Banner */}
      <AsciiHeroBanner
        kicker="HORIZONS · DAILY TO LIFETIME"
        title="Goals"
        italicSuffix={showArchived ? 'Archive' : 'Active'}
        intensity={overallIntensity}
        rightSlot={
          <Button
            variant="primary"
            size="md"
            onClick={() =>
              openCreateModal(
                horizonFilter === '1y' ||
                  horizonFilter === '5y' ||
                  horizonFilter === '10y' ||
                  horizonFilter === 'lifetime'
                  ? horizonFilter
                  : '1y'
              )
            }
          >
            <Plus className="w-4 h-4" />
            <span>Long-term goal</span>
          </Button>
        }
      />

      {/* 4-Horizon Progress Overview Strip */}
      <TextmodeFrame
        ariaLabel="Long-term goal horizons overview"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]"
      >
        {horizonStats.map((stat) => {
          const isSelected = !showArchived && horizonFilter === stat.id;
          return (
            <button
              key={stat.id}
              type="button"
              onClick={() => {
                setShowArchived(false);
                setHorizonFilter(isSelected ? 'all' : stat.id);
              }}
              className={`p-4 sm:p-5 text-left flex flex-col justify-between gap-3 cursor-pointer interactive-transition ${
                isSelected
                  ? 'bg-[var(--bg-subtle)]'
                  : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-base ${
                    isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {stat.label}
                </span>
                <span className="text-base text-[var(--text-muted)] tnum">
                  {stat.count} active
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
                  {stat.avgPct}%
                </span>
                <span className="text-base text-[var(--text-muted)]">avg progress</span>
              </div>

              <ProgressBar
                value={stat.avgPct}
                label={`${stat.label} average goal progress`}
                accent={stat.id === '1y'}
                showBlocks
                blockCount={10}
              />
            </button>
          );
        })}
      </TextmodeFrame>

      {/* Filter & Archive Toolbar */}
      <TextmodeFrame className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Horizon Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Filter goals by horizon"
        >
          {HORIZON_TABS.map((tab) => {
            const active = horizonFilter === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setHorizonFilter(tab.id)}
                className={`min-h-[38px] px-3 text-base leading-none whitespace-nowrap shrink-0 border cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {tab.label}
              </motion.button>
            );
          })}
        </div>

        {/* Active vs Archived Switch */}
        <div
          className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] self-start lg:self-auto"
          role="group"
          aria-label="Active or archived goals"
        >
          <button
            type="button"
            aria-pressed={!showArchived}
            onClick={() => setShowArchived(false)}
            className={`min-h-[38px] px-3.5 text-base leading-none whitespace-nowrap tnum cursor-pointer interactive-transition ${
              !showArchived
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            aria-pressed={showArchived}
            onClick={() => setShowArchived(true)}
            className={`min-h-[38px] px-3.5 text-base leading-none whitespace-nowrap tnum inline-flex items-center justify-center gap-1.5 cursor-pointer interactive-transition ${
              showArchived
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Archived ({archivedCount})</span>
          </button>
        </div>
      </TextmodeFrame>

      {/* Feedback Banner with Undo */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">{feedback.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              {feedback.undo && (
                <button
                  type="button"
                  onClick={feedback.undo}
                  className="px-2.5 py-1 border border-[var(--invert-fg)] text-base leading-none hover:bg-[var(--accent)] hover:border-[var(--accent)] cursor-pointer interactive-transition"
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily Goals Section */}
      {showDailySection && (
        <TextmodeFrame className="p-5">
          <SectionHeader
            index="01"
            title={showArchived ? 'Archived Daily Goals' : 'Daily Goals'}
            meta={
              showArchived
                ? `${archivedDailyAll.length} archived`
                : `${activeDailyForDate.filter((g) => g.completed).length}/${activeDailyForDate.length} · ${formatLongDate(selectedDate)}`
            }
            action={
              !showArchived ? (
                <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
                    aria-label="Previous day"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayKey)}
                    className="min-h-[36px] px-3 text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
                    aria-label="Next day"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : undefined
            }
          />

          {!showArchived && (
            <form onSubmit={handleAddDaily} className="flex items-center gap-2 mb-4">
              <input
                type="text"
                value={newDailyTitle}
                onChange={(e) => setNewDailyTitle(e.target.value)}
                placeholder={`Add a daily goal for ${formatShortDate(selectedDate)}...`}
                aria-label="New daily goal title"
                className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
              />
              <Button type="submit" variant="primary" size="md" disabled={!newDailyTitle.trim()}>
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </Button>
            </form>
          )}

          {showArchived ? (
            archivedDailyAll.length === 0 ? (
              <p className="text-base text-[var(--text-muted)] py-3">
                No archived daily goals.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                <AnimatePresence initial={false}>
                  {archivedDailyAll.map((g) => (
                    <motion.li
                      key={g.id}
                      variants={listItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xl text-[var(--text-secondary)] leading-tight">
                          {g.title}
                        </p>
                        <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
                          {formatShortDate(g.date)} · {g.completed ? 'Completed' : 'Open'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleRestoreDaily(g)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDeleteDaily(g)}
                          aria-label={`Delete ${g.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )
          ) : activeDailyForDate.length === 0 ? (
            <div className="py-6 text-center border border-dashed border-[var(--border-rule)]">
              <p className="text-lg text-[var(--text-secondary)]">
                No daily goals for {formatShortDate(selectedDate)}.
              </p>
              <p className="text-base text-[var(--text-muted)] mt-1">
                Add one above and optionally link it to a 1-year or 5-year goal below.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              <AnimatePresence initial={false}>
                {activeDailyForDate.map((goal) => {
                  const isEditing = editingDailyId === goal.id;
                  const linkedParents = getLinkedLongTermNames(goal.id);
                  return (
                    <motion.li
                      key={goal.id}
                      variants={listItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="py-3 flex items-center gap-3 group"
                    >
                      <Checkbox
                        checked={goal.completed}
                        onChange={() => toggleGoal(goal.id)}
                        ariaLabel={`Toggle daily goal ${goal.title}`}
                      />

                      {isEditing ? (
                        <div className="flex-1 flex items-center gap-2 min-w-0">
                          <input
                            type="text"
                            value={editingDailyTitle}
                            onChange={(e) => setEditingDailyTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveDailyEdit();
                              if (e.key === 'Escape') setEditingDailyId(null);
                            }}
                            autoFocus
                            aria-label="Edit daily goal"
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] focus:outline-none"
                          />
                          <Button
                            variant="primary"
                            size="icon"
                            onClick={saveDailyEdit}
                            aria-label="Save daily goal"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingDailyId(null)}
                            aria-label="Cancel edit"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-xl leading-tight break-words interactive-transition ${
                                goal.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {goal.title}
                            </p>
                            {linkedParents.length > 0 && (
                              <p className="text-sm text-[var(--text-muted)] mt-0.5 truncate">
                                Feeds: {linkedParents.join(' · ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingDailyId(goal.id);
                                setEditingDailyTitle(goal.title);
                              }}
                              aria-label={`Edit ${goal.title}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleArchiveDaily(goal)}
                              aria-label={`Archive ${goal.title}`}
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Archive</span>
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDeleteDaily(goal)}
                              aria-label={`Delete ${goal.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Delete</span>
                            </Button>
                          </div>
                        </>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </TextmodeFrame>
      )}

      {/* Long-Term Goals Sections (1 Year, 5 Years, 10 Years, Lifetime) */}
      {showLongTermSection && (
        <div className="space-y-5">
          {visibleLongTerm.length === 0 ? (
            <TextmodeFrame className="p-8 text-center space-y-3">
              <p className="text-2xl text-[var(--text-primary)]">
                {showArchived
                  ? 'No archived long-term goals.'
                  : `No active ${
                      horizonFilter === 'all'
                        ? 'long-term'
                        : GOAL_HORIZONS.find((h) => h.id === horizonFilter)?.label
                    } goals yet.`}
              </p>
              <p className="text-base text-[var(--text-muted)] max-w-md mx-auto">
                {showArchived
                  ? 'Goals you archive stay safely preserved here with their milestones and progress so you can restore them anytime.'
                  : 'Create a goal with milestones, tasks, and linked habits to track compounding progress over time.'}
              </p>
              {!showArchived && (
                <div className="pt-1">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() =>
                      openCreateModal(horizonFilter === 'all' ? '1y' : horizonFilter)
                    }
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create goal</span>
                  </Button>
                </div>
              )}
            </TextmodeFrame>
          ) : (
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {visibleLongTerm.map((goal) => (
                  <LongTermGoalCard
                    key={goal.id}
                    goal={goal}
                    onEdit={openEditModal}
                    onArchive={handleArchiveLongTerm}
                    onRestore={handleRestoreLongTerm}
                    onDelete={handleDeleteLongTerm}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Long-Term Goal Modal */}
      <LongTermGoalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialHorizon={modalHorizon}
        editingGoal={editingGoal}
        onSaved={(msg) => setFeedback({ message: msg })}
        onDeleted={handleDeleteLongTerm}
      />
    </div>
  );
}
