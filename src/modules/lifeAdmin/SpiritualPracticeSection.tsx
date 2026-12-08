import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DAY_SHORT,
  type HabitSchedule,
  type SpiritualPracticeItem,
  type SpiritualPracticeKind,
  type SpiritualReflectionItem,
  type SpiritualReflectionKind,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import {
  SPIRITUAL_PRACTICE_KINDS,
  SPIRITUAL_REFLECTION_KINDS,
  computePracticeStreak,
  isSpiritualPracticeOnDate,
  shiftAdminDate,
} from '../../storage/lifeAdminStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, listItemVariants } from '../../design/motion';

interface SpiritualPracticeSectionProps {
  onNavigateCalendar: () => void;
}

const EMPTY_PRACTICE_FORM = {
  title: '',
  kind: 'Prayer' as SpiritualPracticeKind,
  cadence: 'daily' as HabitSchedule,
  customDays: [0, 1, 2, 3, 4, 5, 6] as number[],
  durationMin: 15,
  reminderTime: '06:30',
  notes: '',
  showOnCalendar: true,
};

export function SpiritualPracticeSection({
  onNavigateCalendar,
}: SpiritualPracticeSectionProps) {
  const {
    data,
    addSpiritualPractice,
    updateSpiritualPractice,
    toggleSpiritualPracticeDate,
    deleteSpiritualPractice,
    restoreSpiritualPractice,
    addSpiritualReflection,
    toggleSpiritualReflectionAnswered,
    deleteSpiritualReflection,
    restoreSpiritualReflection,
  } = useLifeStore();

  const today = getTodayKey();
  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => shiftAdminDate(today, i - 6)),
    [today]
  );

  // Practices modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SpiritualPracticeItem | null>(null);
  const [practiceForm, setPracticeForm] = useState(EMPTY_PRACTICE_FORM);
  const [deletedPractice, setDeletedPractice] = useState<SpiritualPracticeItem | null>(null);

  // Reflections quick-add & filter state
  const [reflectionFilter, setReflectionFilter] = useState<
    SpiritualReflectionKind | 'all' | 'answered'
  >('all');
  const [refKind, setRefKind] = useState<SpiritualReflectionKind>('gratitude');
  const [refTitle, setRefTitle] = useState('');
  const [refContent, setRefContent] = useState('');
  const [deletedReflection, setDeletedReflection] =
    useState<SpiritualReflectionItem | null>(null);

  const stats = useMemo(() => {
    const practices = data.lifeAdmin.spiritualPractices;
    const dueToday = practices.filter((p) => isSpiritualPracticeOnDate(p, today));
    const doneToday = dueToday.filter((p) => p.completedDates.includes(today)).length;
    const bestStreak = practices.reduce(
      (max, p) => Math.max(max, computePracticeStreak(p, today)),
      0
    );
    const answeredCount = data.lifeAdmin.spiritualReflections.filter(
      (r) => r.answered
    ).length;
    return {
      dueCount: dueToday.length,
      doneToday,
      bestStreak,
      reflectionsCount: data.lifeAdmin.spiritualReflections.length,
      answeredCount,
    };
  }, [data.lifeAdmin.spiritualPractices, data.lifeAdmin.spiritualReflections, today]);

  const filteredReflections = useMemo(() => {
    return [...data.lifeAdmin.spiritualReflections]
      .filter((r) => {
        if (reflectionFilter === 'all') return true;
        if (reflectionFilter === 'answered') return r.answered;
        return r.kind === reflectionFilter;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [data.lifeAdmin.spiritualReflections, reflectionFilter]);

  const openAddPractice = () => {
    setEditing(null);
    setPracticeForm(EMPTY_PRACTICE_FORM);
    setModalOpen(true);
  };

  const openEditPractice = (p: SpiritualPracticeItem) => {
    setEditing(p);
    setPracticeForm({
      title: p.title,
      kind: p.kind,
      cadence: p.cadence,
      customDays: p.customDays.length > 0 ? p.customDays : [0, 1, 2, 3, 4, 5, 6],
      durationMin: p.durationMin,
      reminderTime: p.reminderTime,
      notes: p.notes,
      showOnCalendar: p.showOnCalendar,
    });
    setModalOpen(true);
  };

  const handleSavePractice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!practiceForm.title.trim()) return;
    if (editing) {
      updateSpiritualPractice(editing.id, practiceForm);
    } else {
      addSpiritualPractice(practiceForm);
    }
    setModalOpen(false);
  };

  const toggleCustomDay = (dayIndex: number) => {
    setPracticeForm((f) => {
      const exists = f.customDays.includes(dayIndex);
      const next = exists
        ? f.customDays.filter((d) => d !== dayIndex)
        : [...f.customDays, dayIndex].sort((a, b) => a - b);
      return { ...f, customDays: next.length > 0 ? next : [dayIndex] };
    });
  };

  const handleAddReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refTitle.trim() && !refContent.trim()) return;
    addSpiritualReflection({
      date: today,
      kind: refKind,
      title: refTitle.trim() || `${refKind[0].toUpperCase()}${refKind.slice(1)} Note`,
      content: refContent.trim(),
    });
    setRefTitle('');
    setRefContent('');
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <TextmodeFrame className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Today's Rhythm
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {stats.doneToday} / {stats.dueCount}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Practices completed today
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Active Streak
          </p>
          <p className="text-3xl text-[var(--accent)] tnum mt-1">{stats.bestStreak}d</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Longest current practice cadence
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.06em]">
            Reflections & Prayers
          </p>
          <p className="text-3xl text-[var(--text-primary)] tnum mt-1">
            {stats.reflectionsCount}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
            {stats.answeredCount} answered / fulfilled
          </p>
        </div>
      </TextmodeFrame>

      {/* Undo Banner */}
      <AnimatePresence>
        {(deletedPractice || deletedReflection) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-3"
          >
            <span className="text-base">
              {deletedPractice
                ? `Deleted practice "${deletedPractice.title}".`
                : `Deleted entry "${deletedReflection?.title}".`}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (deletedPractice) {
                    restoreSpiritualPractice(deletedPractice);
                    setDeletedPractice(null);
                  } else if (deletedReflection) {
                    restoreSpiritualReflection(deletedReflection);
                    setDeletedReflection(null);
                  }
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </Button>
              <button
                type="button"
                onClick={() => {
                  setDeletedPractice(null);
                  setDeletedReflection(null);
                }}
                className="text-sm underline cursor-pointer px-1"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Part 1: Scheduled Practices */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="08A"
          title="Spiritual & Reflective Practices"
          meta="Scheduled rhythms sync to Calendar with daily check-off"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </Button>
              <Button variant="primary" size="sm" onClick={openAddPractice}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add practice</span>
              </Button>
            </div>
          }
        />

        {data.lifeAdmin.spiritualPractices.length === 0 ? (
          <PatternEmptyState className="border border-dashed border-[var(--border-rule)] p-8 text-center">
            <Sparkles className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-xl text-[var(--text-primary)]">No practices scheduled yet</p>
            <p className="text-base text-[var(--text-muted)] mt-1">
              Build a quiet rhythm for prayer, meditation, scripture study, gratitude, or stillness.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={openAddPractice}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add practice</span>
              </Button>
            </div>
          </PatternEmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {data.lifeAdmin.spiritualPractices.map((practice) => {
              const doneToday = practice.completedDates.includes(today);
              const streak = computePracticeStreak(practice, today);

              return (
                <motion.li
                  key={practice.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="pt-0.5">
                      <Checkbox
                        checked={doneToday}
                        onChange={() => toggleSpiritualPracticeDate(practice.id, today)}
                        ariaLabel={`Complete ${practice.title} today`}
                        accent
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <span
                          className={`text-xl ${
                            doneToday
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {practice.title}
                        </span>
                        <span className="text-base text-[var(--text-muted)]">
                          · {practice.kind}
                        </span>
                        <span className="inline-flex items-center gap-1 text-base text-[var(--accent)] tnum">
                          · <Flame className="w-3.5 h-3.5" /> {streak}d streak
                        </span>
                      </div>

                      <p className="text-sm text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 tnum">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {practice.durationMin} min
                        </span>
                        {practice.reminderTime && <span>· {practice.reminderTime}</span>}
                        <span className="capitalize">· {practice.cadence}</span>
                        {practice.showOnCalendar && (
                          <span className="text-[var(--text-muted)]">· On Calendar</span>
                        )}
                      </p>

                      {practice.notes && (
                        <p className="text-base text-[var(--text-muted)] leading-snug">
                          {practice.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 7-Day Interactive Strip + Edit/Delete */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 lg:pl-0">
                    <div
                      className="inline-flex items-center gap-1"
                      role="group"
                      aria-label={`Last 7 days for ${practice.title}`}
                    >
                      {last7Days.map((dk) => {
                        const completed = practice.completedDates.includes(dk);
                        const isToday = dk === today;
                        return (
                          <button
                            key={dk}
                            type="button"
                            onClick={() => toggleSpiritualPracticeDate(practice.id, dk)}
                            title={`${dk}: ${completed ? 'Completed' : 'Not completed'}`}
                            className={`w-7 h-7 text-xs tnum border cursor-pointer interactive-transition ${
                              completed
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                                : isToday
                                ? 'border-[var(--border-strong)] text-[var(--text-primary)] bg-[var(--bg-surface)]'
                                : 'border-[var(--border-rule)] text-[var(--text-muted)] bg-[var(--bg-subtle)]/40 hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {dk.slice(8)}
                          </button>
                        );
                      })}
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditPractice(practice)}
                      aria-label={`Edit ${practice.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        deleteSpiritualPractice(practice.id);
                        setDeletedPractice(practice);
                      }}
                      aria-label={`Delete ${practice.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </TextmodeFrame>

      {/* Part 2: Prayers, Gratitude, Intentions & Study Notes */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="08B"
          title="Gratitude, Prayers & Intentions"
          meta="Capture quiet reflections and mark prayers or intentions fulfilled"
        />

        {/* Quick Capture Form */}
        <form
          onSubmit={handleAddReflection}
          className="border border-[var(--border-rule)] bg-[var(--bg-subtle)]/30 p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {SPIRITUAL_REFLECTION_KINDS.map((k) => {
              const active = refKind === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setRefKind(k.id)}
                  className={`min-h-[32px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)]'
                  }`}
                >
                  {k.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={refTitle}
              onChange={(e) => setRefTitle(e.target.value)}
              placeholder="Title (e.g., Gratitude for family, Wisdom on career step)"
              className="md:col-span-5 min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={refContent}
              onChange={(e) => setRefContent(e.target.value)}
              placeholder="Reflection, verse, prayer, or intention..."
              className="md:col-span-5 min-h-[40px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <div className="md:col-span-2 flex">
              <Button type="submit" variant="primary" size="md" className="w-full">
                <Plus className="w-4 h-4" />
                <span>Log</span>
              </Button>
            </div>
          </div>
        </form>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            ...SPIRITUAL_REFLECTION_KINDS,
            { id: 'answered', label: 'Answered / Fulfilled' },
          ].map((f) => {
            const active = reflectionFilter === f.id;
            return (
              <motion.button
                key={f.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() =>
                  setReflectionFilter(
                    f.id as SpiritualReflectionKind | 'all' | 'answered'
                  )
                }
                className={`min-h-[32px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {f.label}
              </motion.button>
            );
          })}
        </div>

        {/* Reflections List */}
        {filteredReflections.length === 0 ? (
          <p className="text-base text-[var(--text-muted)] py-4 text-center">
            No reflections in this filter yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {filteredReflections.map((r) => {
              const kindLabel =
                SPIRITUAL_REFLECTION_KINDS.find((k) => k.id === r.kind)?.label ?? r.kind;
              return (
                <motion.li
                  key={r.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="text-xl text-[var(--text-primary)]">{r.title}</span>
                      <span className="text-sm text-[var(--text-muted)]">· {kindLabel}</span>
                      <span className="text-sm text-[var(--text-muted)] tnum">
                        · {formatShortDate(r.date)}
                      </span>
                      {r.answered && (
                        <span className="inline-flex items-center gap-1 text-sm text-[var(--cat-health)]">
                          · <CheckCircle2 className="w-3.5 h-3.5" /> Answered / Fulfilled
                        </span>
                      )}
                    </div>
                    {r.content && (
                      <p className="text-base text-[var(--text-secondary)] leading-snug">
                        {r.content}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant={r.answered ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => toggleSpiritualReflectionAnswered(r.id)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{r.answered ? 'Fulfilled' : 'Mark Answered'}</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        deleteSpiritualReflection(r.id);
                        setDeletedReflection(r);
                      }}
                      aria-label={`Delete reflection ${r.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </TextmodeFrame>

      {/* Add / Edit Practice Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Practice' : 'Add Spiritual or Reflective Practice'}
        subtitle="Set a peaceful cadence and optional Calendar reminder."
      >
        <form onSubmit={handleSavePractice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Practice Title *
              </label>
              <input
                type="text"
                required
                value={practiceForm.title}
                onChange={(e) =>
                  setPracticeForm((f) => ({ ...f, title: e.target.value }))
                }
                placeholder="e.g., Morning Quiet Time, Evening Examen"
                className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Practice Type
              </label>
              <select
                value={practiceForm.kind}
                onChange={(e) =>
                  setPracticeForm((f) => ({
                    ...f,
                    kind: e.target.value as SpiritualPracticeKind,
                  }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                {SPIRITUAL_PRACTICE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Cadence
              </label>
              <select
                value={practiceForm.cadence}
                onChange={(e) =>
                  setPracticeForm((f) => ({
                    ...f,
                    cadence: e.target.value as HabitSchedule,
                  }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="custom">Custom Days</option>
              </select>
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Duration (Min)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={practiceForm.durationMin}
                onChange={(e) =>
                  setPracticeForm((f) => ({
                    ...f,
                    durationMin: Math.max(1, Number(e.target.value) || 10),
                  }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1">
                Reminder Time
              </label>
              <input
                type="time"
                value={practiceForm.reminderTime}
                onChange={(e) =>
                  setPracticeForm((f) => ({ ...f, reminderTime: e.target.value }))
                }
                className="w-full min-h-[42px] px-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          {practiceForm.cadence === 'custom' && (
            <div>
              <label className="block text-base text-[var(--text-secondary)] mb-1.5">
                Days of Week
              </label>
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_SHORT.map((lbl, idx) => {
                  const selected = practiceForm.customDays.includes(idx);
                  return (
                    <button
                      key={`${lbl}_${idx}`}
                      type="button"
                      onClick={() => toggleCustomDay(idx)}
                      className={`min-h-[38px] text-base border cursor-pointer interactive-transition ${
                        selected
                          ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={practiceForm.notes}
              onChange={(e) =>
                setPracticeForm((f) => ({ ...f, notes: e.target.value }))
              }
              placeholder="Reading plan, liturgy, prompts, or posture..."
              className="w-full p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              checked={practiceForm.showOnCalendar}
              onChange={() =>
                setPracticeForm((f) => ({ ...f, showOnCalendar: !f.showOnCalendar }))
              }
              ariaLabel="Show practice on Calendar"
              accent
            />
            <span className="text-base text-[var(--text-primary)]">
              Show scheduled practice on Calendar
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Practice'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
