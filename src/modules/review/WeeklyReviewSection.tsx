import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Save,
  Smile,
  Star,
  Wallet,
} from 'lucide-react';
import type { AppTab } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import {
  computeWeeklySummary,
  formatWeekRangeLabel,
  getWeekStartMonday,
  shiftWeekKey,
} from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { MOTION_EASE, TRANSITION_BASE } from '../../design/motion';

interface WeeklyReviewSectionProps {
  onNavigateTab: (tab: AppTab) => void;
}

const MOOD_LABELS = ['', 'Low', 'Heavy', 'Steady', 'Good', 'Radiant'];

export function WeeklyReviewSection({ onNavigateTab }: WeeklyReviewSectionProps) {
  const { data, saveWeeklyReview } = useLifeStore();
  const todayKey = getTodayKey();
  const currentWeekStart = useMemo(() => getWeekStartMonday(todayKey), [todayKey]);

  const [weekStart, setWeekStart] = useState<string>(currentWeekStart);
  const [wins, setWins] = useState('');
  const [challenges, setChallenges] = useState('');
  const [lessons, setLessons] = useState('');
  const [nextWeekFocus, setNextWeekFocus] = useState('');
  const [rating, setRating] = useState<number>(4);
  const [completed, setCompleted] = useState<boolean>(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [expandedJournalId, setExpandedJournalId] = useState<string | null>(null);

  const summary = useMemo(() => computeWeeklySummary(data, weekStart), [data, weekStart]);
  const existingReview = data.review.weeklyReviews[weekStart];
  const currency = data.finance.currency;

  useEffect(() => {
    if (existingReview) {
      setWins(existingReview.wins);
      setChallenges(existingReview.challenges);
      setLessons(existingReview.lessons);
      setNextWeekFocus(existingReview.nextWeekFocus);
      setRating(existingReview.rating);
      setCompleted(existingReview.completed);
    } else {
      setWins('');
      setChallenges('');
      setLessons('');
      setNextWeekFocus('');
      setRating(4);
      setCompleted(false);
    }
    setSavedToast(null);
  }, [weekStart, existingReview]);

  const pastReviews = useMemo(() => {
    return Object.values(data.review.weeklyReviews).sort((a, b) =>
      b.weekStart.localeCompare(a.weekStart)
    );
  }, [data.review.weeklyReviews]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveWeeklyReview({
      weekStart,
      wins,
      challenges,
      lessons,
      nextWeekFocus,
      rating,
      completed,
    });
    setSavedToast('Weekly review saved.');
    window.setTimeout(() => setSavedToast(null), 2600);
  };

  const handleToggleCompleted = () => {
    const next = !completed;
    setCompleted(next);
    saveWeeklyReview({
      weekStart,
      wins,
      challenges,
      lessons,
      nextWeekFocus,
      rating,
      completed: next,
    });
    setSavedToast(next ? 'Marked week review complete.' : 'Reopened weekly review.');
    window.setTimeout(() => setSavedToast(null), 2400);
  };

  const isCurrentWeek = weekStart === currentWeekStart;

  return (
    <div className="space-y-6">
      {/* Week Selector Rail */}
      <TextmodeFrame className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--text-muted)] tracking-[0.04em] tnum">
              WEEKLY REVIEW · {summary.weekStart} → {summary.weekEnd}
            </p>
            <h2 className="text-3xl leading-[0.9] text-[var(--text-primary)] mt-1">
              {formatWeekRangeLabel(weekStart)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWeekStart((w) => shiftWeekKey(w, -1))}
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </Button>
            <Button
              variant={isCurrentWeek ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setWeekStart(currentWeekStart)}
            >
              This Week
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWeekStart((w) => shiftWeekKey(w, 1))}
              aria-label="Next week"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </TextmodeFrame>

      {/* Auto-Summarized Weekly Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <TextmodeFrame className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Habits</span>
            </span>
            <span className="tnum">
              {summary.habitCompletedCount}/{summary.habitDueCount}
            </span>
          </div>
          <div>
            <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
              {summary.habitCompletionPct}%
            </p>
            <div className="mt-2">
              <ProgressBar
                value={summary.habitCompletionPct}
                label="Weekly habit completion"
                accent
              />
            </div>
          </div>
        </TextmodeFrame>

        <TextmodeFrame className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Spending</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('finance')}
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
            >
              Open
            </button>
          </div>
          <div>
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {formatMoney(summary.totalSpent, currency)}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1.5 truncate tnum">
              {summary.topSpendingCategory
                ? `Top: ${summary.topSpendingCategory.name}`
                : summary.totalIncome > 0
                  ? `Income ${formatMoney(summary.totalIncome, currency)}`
                  : 'No expenses logged'}
            </p>
          </div>
        </TextmodeFrame>

        <TextmodeFrame className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Workouts</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('health')}
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
            >
              Open
            </button>
          </div>
          <div>
            <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
              {summary.workoutCount}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1.5 tnum">
              {summary.workoutMinutes} min total
            </p>
          </div>
        </TextmodeFrame>

        <TextmodeFrame className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Pages Read</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('reading')}
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
            >
              Open
            </button>
          </div>
          <div>
            <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
              {summary.pagesRead}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1.5 tnum">
              {summary.readingDays}/7 active days
            </p>
          </div>
        </TextmodeFrame>

        <TextmodeFrame className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Smile className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Mood & Energy</span>
            </span>
            <span className="tnum">{summary.checkInCount}/7</span>
          </div>
          <div>
            <p className="text-3xl leading-none text-[var(--text-primary)] tnum">
              {summary.avgMood !== null ? `${summary.avgMood}/5` : '—'}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1.5 tnum">
              {summary.avgEnergy !== null ? `Energy ${summary.avgEnergy}/5` : 'No check-ins'}
            </p>
          </div>
        </TextmodeFrame>
      </div>

      {/* Mood Trend & Habit Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TextmodeFrame className="p-5">
          <SectionHeader
            index="01"
            title="Mood & Energy Trend"
            meta={
              summary.avgMood !== null
                ? `Avg ${summary.avgMood}/5 · ${MOOD_LABELS[Math.round(summary.avgMood)] || ''}`
                : 'No check-ins this week'
            }
          />
          <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {summary.dailyMoodSeries.map((day) => {
              const moodPct = day.mood ? (day.mood / 5) * 100 : 0;
              const energyPct = day.energy ? (day.energy / 5) * 100 : 0;
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 flex-1">
                    <div className="w-3 sm:w-4 h-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-end">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${moodPct}%` }}
                        transition={{ duration: 0.3, ease: MOTION_EASE }}
                        className="w-full bg-[var(--accent)]"
                        title={`${day.dayLabel} Mood: ${day.mood ?? 'none'}/5`}
                      />
                    </div>
                    <div className="w-3 sm:w-4 h-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-end">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${energyPct}%` }}
                        transition={{ duration: 0.3, ease: MOTION_EASE }}
                        className="w-full bg-[var(--text-primary)]"
                        title={`${day.dayLabel} Energy: ${day.energy ?? 'none'}/5`}
                      />
                    </div>
                  </div>
                  <span className="text-sm text-[var(--text-muted)] tnum">{day.dayLabel}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-sm text-[var(--text-muted)]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[var(--accent)] inline-block" />
                Mood
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[var(--text-primary)] inline-block" />
                Energy
              </span>
            </div>
            <span className="tnum">
              Goals done: {summary.goalsDone}/{summary.goalsTotal}
            </span>
          </div>
        </TextmodeFrame>

        <TextmodeFrame className="p-5">
          <SectionHeader
            index="02"
            title="Habit Breakdown"
            meta={`${summary.habitCompletionPct}% overall`}
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab('habits')}>
                <span>Habits</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            }
          />
          {summary.habitBreakdown.length === 0 ? (
            <PatternEmptyState className="p-6 text-center border border-[var(--border-hairline)]">
              <p className="text-lg text-[var(--text-secondary)]">No habits tracked yet.</p>
            </PatternEmptyState>
          ) : (
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {summary.habitBreakdown.map((h) => (
                <div key={h.id} className="space-y-1">
                  <div className="flex items-center justify-between text-base">
                    <span className="text-[var(--text-primary)] truncate">{h.name}</span>
                    <span className="text-[var(--text-muted)] tnum shrink-0">
                      {h.done}/{h.due} ({h.pct}%)
                    </span>
                  </div>
                  <ProgressBar value={h.pct} label={h.name} accent={h.pct >= 80} />
                </div>
              ))}
            </div>
          )}
        </TextmodeFrame>
      </div>

      {/* Journal Highlights for the Week */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="03"
          title="Journal Highlights"
          meta={`${summary.journalHighlights.length} ${summary.journalHighlights.length === 1 ? 'entry' : 'entries'}`}
          action={
            <Button variant="secondary" size="sm" onClick={() => onNavigateTab('journal')}>
              <span>Open Journal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          }
        />
        {summary.journalHighlights.length === 0 ? (
          <PatternEmptyState className="p-6 border border-[var(--border-hairline)] text-center">
            <p className="text-lg text-[var(--text-secondary)]">
              No journal entries recorded during this week yet.
            </p>
          </PatternEmptyState>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)]">
            {summary.journalHighlights.map((entry) => {
              const expanded = expandedJournalId === entry.id;
              return (
                <div key={entry.id} className="p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedJournalId((prev) => (prev === entry.id ? null : entry.id))
                      }
                      className="text-left text-xl text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {entry.title}
                    </button>
                    <span className="text-sm text-[var(--text-muted)] tnum">{entry.date}</span>
                  </div>
                  {entry.prompt && (
                    <p className="text-sm italic text-[var(--text-muted)] mt-1">
                      Prompt: {entry.prompt}
                    </p>
                  )}
                  <p
                    className={`text-base text-[var(--text-secondary)] mt-2 whitespace-pre-line ${
                      expanded ? '' : 'line-clamp-2'
                    }`}
                  >
                    {entry.content}
                  </p>
                  {entry.content.length > 140 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedJournalId((prev) => (prev === entry.id ? null : entry.id))
                      }
                      className="mt-1.5 text-sm text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {expanded ? 'Show less' : 'Read full entry'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </TextmodeFrame>

      {/* Guided Weekly Reflection Questions */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="04"
          title="Weekly Reflection"
          meta={completed ? 'Completed' : 'In progress'}
          action={
            <Button
              variant={completed ? 'accent' : 'secondary'}
              size="sm"
              onClick={handleToggleCompleted}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{completed ? 'Completed' : 'Mark Complete'}</span>
            </Button>
          }
        />

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                What went well this week? (Wins & proud moments)
              </span>
              <textarea
                rows={3}
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="Key wins, habits kept, moments of focus..."
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                What got in the way or drained your energy?
              </span>
              <textarea
                rows={3}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="Friction points, distractions, overspending, missed sleep..."
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                What did this week teach you?
              </span>
              <textarea
                rows={3}
                value={lessons}
                onChange={(e) => setLessons(e.target.value)}
                placeholder="One honest insight you want to carry forward..."
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                Top intention for next week
              </span>
              <textarea
                rows={3}
                value={nextWeekFocus}
                onChange={(e) => setNextWeekFocus(e.target.value)}
                placeholder="One or two priorities that make next week a win..."
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[var(--border-hairline)]">
            <div className="flex items-center gap-3">
              <span className="text-base text-[var(--text-secondary)]">Overall week rating:</span>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Week rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate week ${star} out of 5`}
                    aria-checked={rating === star}
                    role="radio"
                    className={`min-h-[38px] min-w-[38px] flex items-center justify-center border cursor-pointer interactive-transition ${
                      star <= rating
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                ))}
              </div>
              <span className="text-base text-[var(--text-muted)] tnum">{rating}/5</span>
            </div>

            <div className="flex items-center gap-3">
              {savedToast && (
                <motion.span
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={TRANSITION_BASE}
                  className="inline-flex items-center gap-1 text-base text-[var(--accent)]"
                >
                  <Check className="w-4 h-4" />
                  {savedToast}
                </motion.span>
              )}
              <Button type="submit" variant="primary">
                <Save className="w-4 h-4" />
                <span>Save Weekly Review</span>
              </Button>
            </div>
          </div>
        </form>
      </TextmodeFrame>

      {/* Saved Weekly Reviews History */}
      {pastReviews.length > 0 && (
        <TextmodeFrame className="p-5">
          <SectionHeader
            index="05"
            title="Saved Weekly Reviews"
            meta={`${pastReviews.length} logged`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pastReviews.map((rev) => {
              const active = rev.weekStart === weekStart;
              return (
                <button
                  key={rev.weekStart}
                  type="button"
                  onClick={() => setWeekStart(rev.weekStart)}
                  className={`p-3.5 text-left border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg leading-none">
                      {formatWeekRangeLabel(rev.weekStart)}
                    </span>
                    <span
                      className={`text-sm tnum ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {rev.rating}/5 {rev.completed ? '· Done' : ''}
                    </span>
                  </div>
                  <p
                    className={`text-sm mt-2 line-clamp-2 ${
                      active ? 'text-[var(--invert-fg)]/80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {rev.wins || rev.nextWeekFocus || 'Reflection saved.'}
                  </p>
                </button>
              );
            })}
          </div>
        </TextmodeFrame>
      )}
    </div>
  );
}
