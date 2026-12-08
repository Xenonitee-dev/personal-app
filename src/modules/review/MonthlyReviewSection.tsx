import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitCompare,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import {
  formatMoney,
  formatMonthKeyLabel,
  shiftMonthKeyYYYYMM,
} from '../../storage/financeStore';
import { computeMonthlySummary } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { LifeWheelChart } from './LifeWheelChart';
import { TRANSITION_BASE } from '../../design/motion';

export function MonthlyReviewSection() {
  const {
    data,
    saveMonthlyReview,
    addLifeWheelArea,
    removeLifeWheelArea,
    resetLifeWheelAreas,
  } = useLifeStore();

  const todayKey = getTodayKey();
  const currentMonthKey = todayKey.slice(0, 7);

  const [monthKey, setMonthKey] = useState<string>(currentMonthKey);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [highlights, setHighlights] = useState('');
  const [focusAreaNote, setFocusAreaNote] = useState('');
  const [keepStartStop, setKeepStartStop] = useState('');
  const [completed, setCompleted] = useState(false);
  const [showCompare, setShowCompare] = useState(true);
  const [newAreaName, setNewAreaName] = useState('');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const areas = data.review.lifeWheelAreas;
  const existing = data.review.monthlyReviews[monthKey];
  const prevMonthKey = useMemo(() => shiftMonthKeyYYYYMM(monthKey, -1), [monthKey]);
  const prevReview = data.review.monthlyReviews[prevMonthKey];
  const monthlySummary = useMemo(
    () => computeMonthlySummary(data, monthKey),
    [data, monthKey]
  );
  const currency = data.finance.currency;

  useEffect(() => {
    const initialScores: Record<string, number> = {};
    for (const area of areas) {
      initialScores[area.id] = existing?.scores?.[area.id] ?? 6;
    }
    setScores(initialScores);
    setHighlights(existing?.highlights ?? '');
    setFocusAreaNote(existing?.focusAreaNote ?? '');
    setKeepStartStop(existing?.keepStartStop ?? '');
    setCompleted(existing?.completed ?? false);
    setSavedToast(null);
  }, [monthKey, existing, areas]);

  const handleScoreChange = (areaId: string, val: number) => {
    const clamped = Math.min(10, Math.max(1, Math.round(val)));
    setScores((prev) => ({ ...prev, [areaId]: clamped }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMonthlyReview({
      monthKey,
      scores,
      highlights,
      focusAreaNote,
      keepStartStop,
      completed,
    });
    setSavedToast('Monthly review & Life Wheel saved.');
    window.setTimeout(() => setSavedToast(null), 2600);
  };

  const handleToggleComplete = () => {
    const next = !completed;
    setCompleted(next);
    saveMonthlyReview({
      monthKey,
      scores,
      highlights,
      focusAreaNote,
      keepStartStop,
      completed: next,
    });
    setSavedToast(next ? 'Monthly review marked complete.' : 'Monthly review reopened.');
    window.setTimeout(() => setSavedToast(null), 2400);
  };

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAreaName.trim()) return;
    const created = addLifeWheelArea(newAreaName);
    if (created) {
      setScores((prev) => ({ ...prev, [created.id]: 6 }));
      setNewAreaName('');
    }
  };

  const avgScore = useMemo(() => {
    if (areas.length === 0) return 0;
    const sum = areas.reduce((acc, a) => acc + (scores[a.id] ?? 6), 0);
    return Math.round((sum / areas.length) * 10) / 10;
  }, [areas, scores]);

  const lowestArea = useMemo(() => {
    if (areas.length === 0) return null;
    return areas.reduce(
      (min, a) => ((scores[a.id] ?? 6) < (scores[min.id] ?? 6) ? a : min),
      areas[0]
    );
  }, [areas, scores]);

  const highestArea = useMemo(() => {
    if (areas.length === 0) return null;
    return areas.reduce(
      (max, a) => ((scores[a.id] ?? 6) > (scores[max.id] ?? 6) ? a : max),
      areas[0]
    );
  }, [areas, scores]);

  const savedMonths = useMemo(() => {
    return Object.values(data.review.monthlyReviews).sort((a, b) =>
      b.monthKey.localeCompare(a.monthKey)
    );
  }, [data.review.monthlyReviews]);

  return (
    <div className="space-y-6">
      {/* Month Navigator */}
      <TextmodeFrame className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--text-muted)] tracking-[0.04em] tnum">
              MONTHLY REVIEW · LIFE WHEEL ({monthKey})
            </p>
            <h2 className="text-3xl leading-[0.9] text-[var(--text-primary)] mt-1">
              {formatMonthKeyLabel(monthKey)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonthKey((m) => shiftMonthKeyYYYYMM(m, -1))}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </Button>
            <Button
              variant={monthKey === currentMonthKey ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMonthKey(currentMonthKey)}
            >
              This Month
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonthKey((m) => shiftMonthKeyYYYYMM(m, 1))}
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </TextmodeFrame>

      {/* Auto-Summarized Monthly Snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <TextmodeFrame className="p-3.5">
          <p className="text-sm text-[var(--text-muted)]">Habits</p>
          <p className="text-2xl text-[var(--text-primary)] mt-1 tnum">
            {monthlySummary.habitCompletionPct}%
          </p>
        </TextmodeFrame>
        <TextmodeFrame className="p-3.5">
          <p className="text-sm text-[var(--text-muted)]">Spent</p>
          <p className="text-xl text-[var(--text-primary)] mt-1 tnum truncate">
            {formatMoney(monthlySummary.totalSpent, currency)}
          </p>
        </TextmodeFrame>
        <TextmodeFrame className="p-3.5">
          <p className="text-sm text-[var(--text-muted)]">Workouts</p>
          <p className="text-2xl text-[var(--text-primary)] mt-1 tnum">
            {monthlySummary.workoutCount}
          </p>
        </TextmodeFrame>
        <TextmodeFrame className="p-3.5">
          <p className="text-sm text-[var(--text-muted)]">Pages Read</p>
          <p className="text-2xl text-[var(--text-primary)] mt-1 tnum">
            {monthlySummary.pagesRead}
          </p>
        </TextmodeFrame>
        <TextmodeFrame className="p-3.5">
          <p className="text-sm text-[var(--text-muted)]">Avg Mood</p>
          <p className="text-2xl text-[var(--text-primary)] mt-1 tnum">
            {monthlySummary.avgMood !== null ? `${monthlySummary.avgMood}/5` : '—'}
          </p>
        </TextmodeFrame>
        <TextmodeFrame className="p-3.5">
          <p className="text-sm text-[var(--text-muted)]">Journal</p>
          <p className="text-2xl text-[var(--text-primary)] mt-1 tnum">
            {monthlySummary.journalCount}
          </p>
        </TextmodeFrame>
      </div>

      {/* Interactive Life Wheel + Area Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <TextmodeFrame className="p-5 lg:col-span-6 flex flex-col justify-between">
          <SectionHeader
            index="01"
            title="Life Wheel"
            meta={`Avg ${avgScore.toFixed(1)}/10`}
            action={
              prevReview ? (
                <Button
                  variant={showCompare ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setShowCompare((v) => !v)}
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>Compare {formatMonthKeyLabel(prevMonthKey).split(' ')[0]}</span>
                </Button>
              ) : undefined
            }
          />

          <LifeWheelChart
            areas={areas}
            scores={scores}
            compareScores={showCompare && prevReview ? prevReview.scores : null}
            compareLabel={formatMonthKeyLabel(prevMonthKey)}
            onChangeScore={handleScoreChange}
          />

          <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-[var(--text-muted)] block">Strongest area</span>
              <span className="text-base text-[var(--text-primary)] tnum">
                {highestArea ? `${highestArea.label} (${scores[highestArea.id] ?? 6}/10)` : '—'}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Needs care next month</span>
              <span className="text-base text-[var(--accent)] tnum">
                {lowestArea ? `${lowestArea.label} (${scores[lowestArea.id] ?? 6}/10)` : '—'}
              </span>
            </div>
          </div>
        </TextmodeFrame>

        <TextmodeFrame className="p-5 lg:col-span-6 flex flex-col justify-between gap-4">
          <div>
            <SectionHeader
              index="02"
              title="Score Each Life Area"
              meta={`${areas.length} areas`}
              action={
                <Button variant="ghost" size="sm" onClick={resetLifeWheelAreas}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Defaults</span>
                </Button>
              }
            />

            <div className="space-y-3">
              {areas.map((area) => {
                const val = scores[area.id] ?? 6;
                const prevVal = prevReview?.scores?.[area.id];
                const delta = prevVal !== undefined ? val - prevVal : null;
                return (
                  <div
                    key={area.id}
                    className="p-2.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base text-[var(--text-primary)]">{area.label}</span>
                      <div className="flex items-center gap-2">
                        {delta !== null && delta !== 0 && (
                          <span
                            className={`text-sm tnum ${
                              delta > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                        <span className="text-base text-[var(--text-primary)] tnum w-10 text-right">
                          {val}/10
                        </span>
                        {areas.length > 3 && (
                          <button
                            type="button"
                            onClick={() => removeLifeWheelArea(area.id)}
                            aria-label={`Remove ${area.label}`}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={val}
                      aria-label={`${area.label} score`}
                      onChange={(e) => handleScoreChange(area.id, Number(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Custom Life Wheel Area */}
          <form
            onSubmit={handleAddArea}
            className="pt-3 border-t border-[var(--border-hairline)] flex gap-2"
          >
            <input
              type="text"
              value={newAreaName}
              onChange={(e) => setNewAreaName(e.target.value)}
              placeholder="Add custom area (e.g. Creativity, Spirituality)..."
              maxLength={28}
              disabled={areas.length >= 12}
              className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={!newAreaName.trim() || areas.length >= 12}
            >
              <Plus className="w-4 h-4" />
              <span>Add Area</span>
            </Button>
          </form>
        </TextmodeFrame>
      </div>

      {/* Monthly Reflection Prompts */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="03"
          title="Monthly Reflection"
          meta={completed ? 'Completed' : 'Draft'}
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                Month highlights & milestones
              </span>
              <textarea
                rows={4}
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                placeholder="What stood out this month?"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">
                How will you lift {lowestArea ? lowestArea.label : 'your lowest area'}?
              </span>
              <textarea
                rows={4}
                value={focusAreaNote}
                onChange={(e) => setFocusAreaNote(e.target.value)}
                placeholder="One concrete adjustment for next month..."
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Keep · Start · Stop</span>
              <textarea
                rows={4}
                value={keepStartStop}
                onChange={(e) => setKeepStartStop(e.target.value)}
                placeholder={'Keep:\nStart:\nStop:'}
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
              <span>Save Monthly Review</span>
            </Button>
          </div>
        </form>
      </TextmodeFrame>

      {/* Saved Monthly History */}
      {savedMonths.length > 0 && (
        <TextmodeFrame className="p-5">
          <SectionHeader
            index="04"
            title="Monthly Wheel History"
            meta={`${savedMonths.length} saved`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {savedMonths.map((mr) => {
              const vals = Object.values(mr.scores);
              const avg =
                vals.length > 0
                  ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
                  : '—';
              const active = mr.monthKey === monthKey;
              return (
                <button
                  key={mr.monthKey}
                  type="button"
                  onClick={() => setMonthKey(mr.monthKey)}
                  className={`p-3.5 text-left border cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg">{formatMonthKeyLabel(mr.monthKey)}</span>
                    <span
                      className={`text-sm tnum ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {avg}/10
                    </span>
                  </div>
                  <p
                    className={`text-sm mt-1.5 line-clamp-2 ${
                      active ? 'text-[var(--invert-fg)]/80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {mr.highlights || 'Life Wheel scored.'}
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
