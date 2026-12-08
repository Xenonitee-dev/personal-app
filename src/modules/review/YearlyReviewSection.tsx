import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { formatMoney } from '../../storage/financeStore';
import { computeYearlySummary } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { MOTION_EASE, TRANSITION_BASE } from '../../design/motion';

type YearlyMetricKey = 'habitsDone' | 'pagesRead' | 'workouts' | 'spent' | 'avgMood';

const METRIC_OPTIONS: { id: YearlyMetricKey; label: string }[] = [
  { id: 'habitsDone', label: 'Habits' },
  { id: 'pagesRead', label: 'Pages' },
  { id: 'workouts', label: 'Workouts' },
  { id: 'spent', label: 'Spending' },
  { id: 'avgMood', label: 'Mood' },
];

export function YearlyReviewSection() {
  const { data, saveYearlyReview } = useLifeStore();
  const currentYear = parseInt(getTodayKey().slice(0, 4), 10) || 2026;

  const [year, setYear] = useState<number>(currentYear);
  const [chartMetric, setChartMetric] = useState<YearlyMetricKey>('habitsDone');
  const [wordOfYear, setWordOfYear] = useState('');
  const [proudMoments, setProudMoments] = useState('');
  const [hardestLesson, setHardestLesson] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [nextYearVision, setNextYearVision] = useState('');
  const [completed, setCompleted] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const summary = useMemo(() => computeYearlySummary(data, year), [data, year]);
  const existing = data.review.yearlyReviews[String(year)];
  const currency = data.finance.currency;

  useEffect(() => {
    if (existing) {
      setWordOfYear(existing.wordOfYear);
      setProudMoments(existing.proudMoments);
      setHardestLesson(existing.hardestLesson);
      setGratitude(existing.gratitude);
      setNextYearVision(existing.nextYearVision);
      setCompleted(existing.completed);
    } else {
      setWordOfYear('');
      setProudMoments('');
      setHardestLesson('');
      setGratitude('');
      setNextYearVision('');
      setCompleted(false);
    }
    setSavedToast(null);
  }, [year, existing]);

  const maxChartVal = useMemo(() => {
    if (chartMetric === 'avgMood') return 5;
    const vals = summary.monthlyBreakdown.map((m) => Number(m[chartMetric] ?? 0));
    return Math.max(1, ...vals);
  }, [summary.monthlyBreakdown, chartMetric]);

  const savedYears = useMemo(() => {
    return Object.values(data.review.yearlyReviews).sort((a, b) => b.year - a.year);
  }, [data.review.yearlyReviews]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveYearlyReview({
      year,
      wordOfYear,
      proudMoments,
      hardestLesson,
      gratitude,
      nextYearVision,
      completed,
    });
    setSavedToast(`${year} yearly review saved.`);
    window.setTimeout(() => setSavedToast(null), 2600);
  };

  const handleToggleComplete = () => {
    const next = !completed;
    setCompleted(next);
    saveYearlyReview({
      year,
      wordOfYear,
      proudMoments,
      hardestLesson,
      gratitude,
      nextYearVision,
      completed: next,
    });
    setSavedToast(next ? `${year} review marked complete.` : `${year} review reopened.`);
    window.setTimeout(() => setSavedToast(null), 2400);
  };

  return (
    <div className="space-y-6">
      {/* Year Selector Header */}
      <TextmodeFrame className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--text-muted)] tracking-[0.04em] tnum">
              YEARLY REVIEW · ANNUAL OPERATING REPORT
            </p>
            <h2 className="text-4xl leading-[0.85] text-[var(--text-primary)] mt-1 tnum">
              {year}
              {wordOfYear.trim() && (
                <span className="italic text-[var(--accent)] ml-3 text-2xl">
                  “{wordOfYear.trim()}”
                </span>
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setYear((y) => y - 1)}>
              <ChevronLeft className="w-4 h-4" />
              <span className="tnum">{year - 1}</span>
            </Button>
            <Button
              variant={year === currentYear ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setYear(currentYear)}
            >
              This Year
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setYear((y) => y + 1)}>
              <span className="tnum">{year + 1}</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </TextmodeFrame>

      {/* Annual Auto-Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Habits Completed</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">
            {summary.habitCompletedCount}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
            {summary.journalCount} journal entries
          </p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Workouts Logged</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">{summary.workoutCount}</p>
          <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
            {Math.round(summary.workoutMinutes / 60)} hrs movement
          </p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Reading</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">{summary.pagesRead} pp</p>
          <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
            {summary.booksFinished} {summary.booksFinished === 1 ? 'book' : 'books'} finished
          </p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Net Cashflow</p>
          <p className="text-2xl text-[var(--text-primary)] mt-1 tnum truncate">
            {formatMoney(summary.netSavings, currency)}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1 tnum truncate">
            Spent {formatMoney(summary.totalSpent, currency)}
          </p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Skill Practice</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">
            {summary.skillPracticeHours}h
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
            {summary.projectsLaunched} launched projects
          </p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Avg Mood</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">
            {summary.avgMood !== null ? `${summary.avgMood}/5` : '—'}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1">Daily check-ins</p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Avg Life Wheel</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">
            {summary.avgLifeWheelScore !== null ? `${summary.avgLifeWheelScore}/10` : '—'}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1">Across monthly reviews</p>
        </TextmodeFrame>

        <TextmodeFrame className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Reflection Artifacts</p>
          <p className="text-3xl text-[var(--text-primary)] mt-1 tnum">
            {summary.milestonesCount + summary.decisionsCount + summary.lessonsCount}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
            {summary.milestonesCount} ms · {summary.decisionsCount} dec · {summary.lessonsCount}{' '}
            lessons
          </p>
        </TextmodeFrame>
      </div>

      {/* 12-Month Breakdown Bar Chart */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="01"
          title={`${year} Month-by-Month`}
          action={
            <div className="flex flex-wrap border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]">
              {METRIC_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChartMetric(opt.id)}
                  className={`px-3 py-1.5 text-sm cursor-pointer interactive-transition ${
                    chartMetric === opt.id
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          }
        />

        <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-48 pt-6">
          {summary.monthlyBreakdown.map((m) => {
            const rawVal = Number(m[chartMetric] ?? 0);
            const pct = rawVal > 0 ? Math.max(6, Math.round((rawVal / maxChartVal) * 100)) : 0;
            const formattedVal =
              chartMetric === 'spent'
                ? formatMoney(rawVal, currency)
                : chartMetric === 'avgMood'
                  ? m.avgMood !== null
                    ? `${m.avgMood}/5`
                    : '—'
                  : String(rawVal);

            return (
              <div key={m.monthKey} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[11px] sm:text-xs text-[var(--text-muted)] tnum truncate max-w-full">
                  {rawVal > 0 ? (chartMetric === 'spent' ? '' : formattedVal) : ''}
                </span>
                <div className="w-full flex-1 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.32, ease: MOTION_EASE }}
                    className="w-full bg-[var(--accent)]"
                    title={`${m.label} ${year}: ${formattedVal}`}
                  />
                </div>
                <span className="text-xs sm:text-sm text-[var(--text-muted)]">{m.label}</span>
              </div>
            );
          })}
        </div>
      </TextmodeFrame>

      {/* Annual Reflection Form */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="02"
          title={`${year} Annual Reflection`}
          meta={completed ? 'Completed' : 'In progress'}
          action={
            <Button
              variant={completed ? 'accent' : 'secondary'}
              size="sm"
              onClick={handleToggleComplete}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{completed ? 'Completed' : 'Mark Complete'}</span>
            </Button>
          }
        />

        <form onSubmit={handleSave} className="space-y-4">
          <label className="block space-y-1.5 max-w-sm">
            <span className="text-base text-[var(--text-primary)]">Word or theme of {year}</span>
            <input
              type="text"
              value={wordOfYear}
              onChange={(e) => setWordOfYear(e.target.value)}
              placeholder="e.g. Craft, Depth, Courage, Steadiness..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                Proudest moments & breakthroughs
              </span>
              <textarea
                rows={4}
                value={proudMoments}
                onChange={(e) => setProudMoments(e.target.value)}
                placeholder="What milestones, relationships, or quiet victories defined this year?"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                Hardest lesson & what you would do differently
              </span>
              <textarea
                rows={4}
                value={hardestLesson}
                onChange={(e) => setHardestLesson(e.target.value)}
                placeholder="Where did reality surprise you or stretch you?"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                People & moments you are grateful for
              </span>
              <textarea
                rows={4}
                value={gratitude}
                onChange={(e) => setGratitude(e.target.value)}
                placeholder="Who showed up for you? What everyday blessings mattered most?"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                Vision for {year + 1}
              </span>
              <textarea
                rows={4}
                value={nextYearVision}
                onChange={(e) => setNextYearVision(e.target.value)}
                placeholder="What kind of year do you want to build next?"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[var(--border-hairline)]">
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
              <span>Save {year} Review</span>
            </Button>
          </div>
        </form>
      </TextmodeFrame>

      {/* Past Yearly Reviews */}
      {savedYears.length > 0 && (
        <TextmodeFrame className="p-5">
          <SectionHeader
            index="03"
            title="Yearly Archive"
            meta={`${savedYears.length} ${savedYears.length === 1 ? 'year' : 'years'}`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedYears.map((yr) => {
              const active = yr.year === year;
              return (
                <button
                  key={yr.year}
                  type="button"
                  onClick={() => setYear(yr.year)}
                  className={`p-3.5 text-left border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl tnum">{yr.year}</span>
                    <span
                      className={`text-sm ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {yr.wordOfYear || (yr.completed ? 'Completed' : 'Draft')}
                    </span>
                  </div>
                  <p
                    className={`text-sm mt-1.5 line-clamp-2 ${
                      active ? 'text-[var(--invert-fg)]/80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {yr.proudMoments || yr.nextYearVision || 'Annual review saved.'}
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
