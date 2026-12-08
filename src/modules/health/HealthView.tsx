import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  SLEEP_QUALITY_SCALE,
  type WorkoutLog,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatLongDate,
  formatShortDate,
  getLastNDays,
  getTodayKey,
  shiftDateKey,
} from '../../storage/localStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { WorkoutModal } from './WorkoutModal';
import { WorkoutLogPanel } from './WorkoutLogPanel';
import { BodyTrendChart } from './BodyTrendChart';
import { BodyMeasurementsPanel } from './BodyMeasurementsPanel';
import { WaterTrackerPanel } from './WaterTrackerPanel';
import { SleepTrackerPanel } from './SleepTrackerPanel';
import { MealNotesPanel } from './MealNotesPanel';
import { FitnessGoalsPanel } from './FitnessGoalsPanel';
import { HealthRecordsPanel } from './HealthRecordsPanel';

type HealthSection =
  | 'all'
  | 'workouts'
  | 'body'
  | 'daily'
  | 'goals'
  | 'records';

const SECTION_TABS: { id: HealthSection; label: string }[] = [
  { id: 'all', label: 'Overview' },
  { id: 'daily', label: 'Water, Sleep & Meals' },
  { id: 'workouts', label: 'Workouts' },
  { id: 'body', label: 'Body & Trends' },
  { id: 'goals', label: 'Fitness Goals' },
  { id: 'records', label: 'Health Records' },
];

interface HealthViewProps {
  onNavigateCalendar: () => void;
}

export function HealthView({ onNavigateCalendar }: HealthViewProps) {
  const { data, deleteWorkout, restoreDeletedWorkout } = useLifeStore();
  const { health } = data;

  const todayKey = getTodayKey();
  const [activeDate, setActiveDate] = useState<string>(todayKey);
  const [activeSection, setActiveSection] = useState<HealthSection>('all');

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutLog | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [deletedWorkout, setDeletedWorkout] = useState<WorkoutLog | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const ms = deletedWorkout ? 6500 : 4000;
    const id = window.setTimeout(() => {
      setFeedback(null);
      setDeletedWorkout(null);
    }, ms);
    return () => window.clearTimeout(id);
  }, [feedback, deletedWorkout]);

  // KPI metrics
  const waterMl = health.waterByDate[activeDate] ?? 0;
  const waterPct =
    health.waterGoalMl > 0 ? Math.min(100, Math.round((waterMl / health.waterGoalMl) * 100)) : 0;

  const sleepLog = health.sleepByDate[activeDate];
  const sleepQualityLabel = sleepLog
    ? SLEEP_QUALITY_SCALE.find((q) => q.level === sleepLog.quality)?.label ?? ''
    : '';

  const sortedMeasurements = useMemo(
    () => [...health.measurements].sort((a, b) => a.date.localeCompare(b.date)),
    [health.measurements]
  );
  const firstMeas = sortedMeasurements[0];
  const latestMeas = sortedMeasurements[sortedMeasurements.length - 1];
  const weightDelta =
    firstMeas && latestMeas && sortedMeasurements.length >= 2
      ? Math.round((latestMeas.weightKg - firstMeas.weightKg) * 10) / 10
      : null;

  const last7Keys = useMemo(() => new Set(getLastNDays(activeDate, 7)), [activeDate]);
  const weeklyWorkouts = useMemo(
    () => health.workouts.filter((w) => last7Keys.has(w.date)),
    [health.workouts, last7Keys]
  );
  const weeklyMinutes = weeklyWorkouts.reduce((s, w) => s + w.durationMin, 0);

  const heroIntensity = useMemo(() => {
    const waterScore = waterPct / 100;
    const sleepScore = sleepLog ? Math.min(1, sleepLog.hours / 8) : 0.4;
    const workoutScore = Math.min(1, weeklyWorkouts.length / 4);
    return Math.max(0.25, Math.min(1, (waterScore + sleepScore + workoutScore) / 3));
  }, [waterPct, sleepLog, weeklyWorkouts.length]);

  const showFeedback = (msg: string) => {
    setDeletedWorkout(null);
    setFeedback(msg);
  };

  const handleDeleteWorkout = (workout: WorkoutLog) => {
    deleteWorkout(workout.id);
    setDeletedWorkout(workout);
    setFeedback(`Deleted workout "${workout.exercise}".`);
  };

  const handleUndoDelete = () => {
    if (!deletedWorkout) return;
    restoreDeletedWorkout(deletedWorkout);
    setFeedback(`Restored workout "${deletedWorkout.exercise}".`);
    setDeletedWorkout(null);
  };

  return (
    <div className="space-y-5">
      {/* Unified ASCII Hero Banner */}
      <AsciiHeroBanner
        kicker="BODY & VITALITY // TRAINING, RECOVERY & RECORDS"
        title="Fitness & Health"
        italicSuffix={formatShortDate(activeDate)}
        intensity={heroIntensity}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="md" onClick={onNavigateCalendar}>
              <CalendarDays className="w-4 h-4" />
              <span>Reminders</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setEditingWorkout(null);
                setWorkoutModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Log workout</span>
            </Button>
          </div>
        }
      />

      {/* 4-Column Health Snapshot Strip */}
      <TextmodeFrame className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]">
        <div className="p-4 sm:p-5 space-y-1.5">
          <p className="text-base text-[var(--text-muted)]">Water Intake</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
            {(waterMl / 1000).toFixed(2)} L
          </p>
          <ProgressBar
            value={waterPct}
            label="Daily hydration progress"
            accent={waterPct >= 100}
          />
          <p className="text-sm text-[var(--text-muted)] tnum">
            {waterPct}% of {(health.waterGoalMl / 1000).toFixed(1)} L goal
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-base text-[var(--text-muted)]">Sleep</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
            {sleepLog ? `${sleepLog.hours} hrs` : '—'}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum">
            {sleepLog
              ? `${sleepLog.bedtime}–${sleepLog.wakeTime} · ${sleepQualityLabel}`
              : 'Not logged for this day'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-base text-[var(--text-muted)]">Body Weight</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
            {latestMeas ? `${latestMeas.weightKg} kg` : '—'}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum">
            {weightDelta !== null
              ? `${weightDelta > 0 ? '+' : ''}${weightDelta} kg since ${formatShortDate(
                  firstMeas.date
                )}`
              : latestMeas
                ? `Logged ${formatShortDate(latestMeas.date)}`
                : 'No measurements yet'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1 bg-[var(--bg-subtle)]/40">
          <p className="text-base text-[var(--text-muted)]">7-Day Workouts</p>
          <p className="text-3xl leading-none text-[var(--cat-health)] tnum">
            {weeklyWorkouts.length}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum">
            {weeklyMinutes} active min · {health.records.filter((r) => r.showOnCalendar).length}{' '}
            reminders
          </p>
        </div>
      </TextmodeFrame>

      {/* Date Navigation & Section Tabs */}
      <TextmodeFrame className="p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
            <button
              type="button"
              onClick={() => setActiveDate((d) => shiftDateKey(d, -1))}
              aria-label="Previous day"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveDate(todayKey)}
              className="min-h-[40px] px-3 text-base leading-none text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setActiveDate((d) => shiftDateKey(d, 1))}
              aria-label="Next day"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="text-xl text-[var(--text-primary)] tnum">
            {formatLongDate(activeDate)}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Fitness and Health sections"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setActiveSection(tab.id)}
                className={`min-h-[38px] px-3 text-base leading-none border cursor-pointer interactive-transition ${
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
      </TextmodeFrame>

      {/* Live Feedback Strip with Undo for Deleted Workouts */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-base">{feedback}</span>
            <div className="flex items-center gap-2">
              {deletedWorkout && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="min-h-[32px] px-2.5 border border-[var(--invert-fg)]/40 text-sm inline-flex items-center gap-1.5 hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer interactive-transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setDeletedWorkout(null);
                }}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Section Content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSection}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-5"
        >
          {/* Daily Care: Water + Sleep + Meals */}
          {(activeSection === 'all' || activeSection === 'daily') && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <WaterTrackerPanel dateKey={activeDate} onFeedback={showFeedback} />
                <SleepTrackerPanel
                  dateKey={activeDate}
                  onSelectDate={setActiveDate}
                  onFeedback={showFeedback}
                />
              </div>
              <MealNotesPanel dateKey={activeDate} onFeedback={showFeedback} />
            </>
          )}

          {/* Workouts */}
          {(activeSection === 'all' || activeSection === 'workouts') && (
            <WorkoutLogPanel
              onOpenNew={() => {
                setEditingWorkout(null);
                setWorkoutModalOpen(true);
              }}
              onEdit={(w) => {
                setEditingWorkout(w);
                setWorkoutModalOpen(true);
              }}
              onDelete={handleDeleteWorkout}
            />
          )}

          {/* Body Measurements & Trend Chart */}
          {(activeSection === 'all' || activeSection === 'body') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <BodyTrendChart measurements={health.measurements} />
              <BodyMeasurementsPanel onFeedback={showFeedback} />
            </div>
          )}

          {/* Fitness Goals */}
          {(activeSection === 'all' || activeSection === 'goals') && (
            <FitnessGoalsPanel onFeedback={showFeedback} />
          )}

          {/* Health Records & Calendar Reminders */}
          {(activeSection === 'all' || activeSection === 'records') && (
            <HealthRecordsPanel
              dateKey={activeDate}
              onNavigateCalendar={onNavigateCalendar}
              onFeedback={showFeedback}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Log / Edit Workout Modal */}
      <WorkoutModal
        open={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        defaultDate={activeDate}
        editingWorkout={editingWorkout}
        onSaved={showFeedback}
      />
    </div>
  );
}
