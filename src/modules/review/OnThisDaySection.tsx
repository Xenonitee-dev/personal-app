import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  PenLine,
} from 'lucide-react';
import type { AppTab } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { computeOnThisDay } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { MOTION_EASE, TRANSITION_BASE } from '../../design/motion';

interface OnThisDaySectionProps {
  onNavigateTab: (tab: AppTab) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function shiftMonthDay(monthDay: string, deltaDays: number): string {
  const [m, d] = monthDay.split('-').map(Number);
  const dt = new Date(2024, (m || 1) - 1, d || 1, 12, 0, 0, 0);
  dt.setDate(dt.getDate() + deltaDays);
  return `${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function formatMonthDayLabel(monthDay: string): string {
  const [m, d] = monthDay.split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1] ?? 'January'} ${d || 1}`;
}

export function OnThisDaySection({ onNavigateTab }: OnThisDaySectionProps) {
  const { data, saveJournalEntry } = useLifeStore();
  const todayKey = getTodayKey();
  const todayYear = parseInt(todayKey.slice(0, 4), 10) || 2026;
  const todayMonthDay = todayKey.slice(5, 10);

  const [monthDay, setMonthDay] = useState<string>(todayMonthDay);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickContent, setQuickContent] = useState('');
  const [quickTags, setQuickTags] = useState('on-this-day');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const result = useMemo(
    () => computeOnThisDay(data, monthDay, todayYear),
    [data, monthDay, todayYear]
  );

  const [selectedMonth, selectedDay] = monthDay.split('-').map(Number);
  const daysInSelectedMonth = new Date(2024, selectedMonth || 1, 0).getDate();

  const handleSelectMonth = (m: number) => {
    const maxD = new Date(2024, m, 0).getDate();
    setMonthDay(`${pad2(m)}-${pad2(Math.min(selectedDay || 1, maxD))}`);
  };

  const handleSelectDay = (d: number) => {
    setMonthDay(`${pad2(selectedMonth || 1)}-${pad2(d)}`);
  };

  const handleQuickWrite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickContent.trim()) return;
    const targetDate = `${todayYear}-${monthDay}`;
    saveJournalEntry({
      date: targetDate,
      title: quickTitle.trim() || `Reflection on ${formatMonthDayLabel(monthDay)}`,
      prompt: 'Looking back on this day across the years — what stands out right now?',
      content: quickContent,
      tags: quickTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setQuickTitle('');
    setQuickContent('');
    setSavedToast(`Saved entry for ${targetDate}.`);
    window.setTimeout(() => setSavedToast(null), 2600);
  };

  const totalPastEntries = result.exactGroups.reduce((acc, g) => acc + g.entries.length, 0);

  return (
    <div className="space-y-6">
      {/* Date Navigator */}
      <TextmodeFrame className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--text-muted)] tracking-[0.04em] tnum">
              ON THIS DAY · MEMORY TIME CAPSULE
            </p>
            <h2 className="text-3xl sm:text-4xl leading-[0.88] text-[var(--text-primary)] mt-1">
              {formatMonthDayLabel(monthDay)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonthDay((md) => shiftMonthDay(md, -1))}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev Day</span>
            </Button>
            <Button
              variant={monthDay === todayMonthDay ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMonthDay(todayMonthDay)}
            >
              Today
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonthDay((md) => shiftMonthDay(md, 1))}
            >
              <span>Next Day</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Month / Day Picker & Quick Jump to Dates with Memories */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-hairline)]">
          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => handleSelectMonth(Number(e.target.value))}
              aria-label="Choose month"
              className="px-3 py-1.5 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={selectedDay}
              onChange={(e) => handleSelectDay(Number(e.target.value))}
              aria-label="Choose day"
              className="px-3 py-1.5 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum focus:border-[var(--accent)] focus:outline-none"
            >
              {Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {result.availableMonthDays.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-[var(--text-muted)] mr-1">Dates with journal entries:</span>
              {result.availableMonthDays.slice(0, 8).map((md) => {
                const active = md.monthDay === monthDay;
                return (
                  <button
                    key={md.monthDay}
                    type="button"
                    onClick={() => setMonthDay(md.monthDay)}
                    className={`px-2 py-0.5 border text-xs tnum cursor-pointer interactive-transition ${
                      active
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {md.monthDay} ({md.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </TextmodeFrame>

      {/* Past Years Journal Entries */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="01"
          title="Past Years on This Day"
          meta={`${totalPastEntries} ${totalPastEntries === 1 ? 'memory' : 'memories'}`}
          action={
            <Button variant="ghost" size="sm" onClick={() => onNavigateTab('journal')}>
              <span>Open Journal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          }
        />

        {result.exactGroups.length === 0 ? (
          <PatternEmptyState className="p-8 text-center border border-[var(--border-hairline)] space-y-2">
            <p className="text-xl text-[var(--text-primary)]">
              No past-year journal entries found for {formatMonthDayLabel(monthDay)}.
            </p>
            <p className="text-base text-[var(--text-muted)]">
              Write an entry below to plant a memory for your future self, or pick a highlighted date above.
            </p>
          </PatternEmptyState>
        ) : (
          <div className="space-y-6">
            {result.exactGroups.map((group) => (
              <div key={group.year} className="space-y-3">
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl text-[var(--accent)] tnum">
                    {group.yearsAgo === 1 ? '1 Year Ago' : `${group.yearsAgo} Years Ago`}
                  </span>
                  <span className="text-base text-[var(--text-muted)] tnum">({group.year})</span>
                  <div className="flex-1 h-px bg-[var(--border-hairline)]" />
                </div>

                <div className="space-y-3">
                  {group.entries.map((entry) => (
                    <motion.article
                      key={entry.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, ease: MOTION_EASE }}
                      className="p-4 bg-[var(--bg-subtle)] border border-[var(--border-rule)] space-y-2"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-2xl text-[var(--text-primary)]">{entry.title}</h3>
                        <span className="text-sm text-[var(--text-muted)] tnum">{entry.date}</span>
                      </div>
                      {entry.prompt && (
                        <p className="text-sm italic text-[var(--text-muted)]">
                          Prompt: {entry.prompt}
                        </p>
                      )}
                      <p className="text-base text-[var(--text-secondary)] whitespace-pre-line">
                        {entry.content}
                      </p>
                      {entry.tags.length > 0 && (
                        <p className="text-sm text-[var(--text-muted)] pt-1">
                          {entry.tags.map((t) => `#${t}`).join('  ')}
                        </p>
                      )}
                    </motion.article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </TextmodeFrame>

      {/* Also Happened on This Day (Milestones, Decisions, Lessons, or This Year's Entries) */}
      {(result.todayEntries.length > 0 ||
        result.matchingMilestones.length > 0 ||
        result.matchingDecisions.length > 0 ||
        result.matchingLessons.length > 0 ||
        result.sameWeekPastEntries.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {result.todayEntries.length > 0 && (
            <TextmodeFrame className="p-5">
              <SectionHeader
                index="02"
                title={`Journaled in ${todayYear}`}
                meta={`${result.todayEntries.length}`}
              />
              <div className="space-y-3">
                {result.todayEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg text-[var(--text-primary)]">{entry.title}</span>
                      <span className="text-xs text-[var(--text-muted)] tnum">{entry.date}</span>
                    </div>
                    <p className="text-base text-[var(--text-secondary)] whitespace-pre-line">
                      {entry.content}
                    </p>
                  </div>
                ))}
              </div>
            </TextmodeFrame>
          )}

          {(result.matchingMilestones.length > 0 ||
            result.matchingDecisions.length > 0 ||
            result.matchingLessons.length > 0) && (
            <TextmodeFrame className="p-5">
              <SectionHeader index="03" title="Also on This Date" />
              <div className="space-y-3">
                {result.matchingMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
                  >
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--accent)] tnum">
                      Life Milestone · {m.date}
                    </p>
                    <p className="text-lg text-[var(--text-primary)] mt-0.5">{m.title}</p>
                    {m.reflection && (
                      <p className="text-sm italic text-[var(--text-secondary)] mt-1">
                        “{m.reflection}”
                      </p>
                    )}
                  </div>
                ))}
                {result.matchingDecisions.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
                  >
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--text-muted)] tnum">
                      Decision · {d.date}
                    </p>
                    <p className="text-lg text-[var(--text-primary)] mt-0.5">{d.title}</p>
                  </div>
                ))}
                {result.matchingLessons.map((l) => (
                  <div
                    key={l.id}
                    className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
                  >
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--text-muted)] tnum">
                      Lesson Learned · {l.date}
                    </p>
                    <p className="text-lg text-[var(--text-primary)] mt-0.5">{l.title}</p>
                  </div>
                ))}
              </div>
            </TextmodeFrame>
          )}

          {result.sameWeekPastEntries.length > 0 && result.exactGroups.length === 0 && (
            <TextmodeFrame className="p-5 lg:col-span-2">
              <SectionHeader
                index="04"
                title="Around This Week in Past Years"
                meta={`${result.sameWeekPastEntries.length} nearby`}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.sameWeekPastEntries.map(({ entry, yearsAgo }) => (
                  <div
                    key={entry.id}
                    className="p-3.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                      <span>{yearsAgo === 1 ? '1 year ago' : `${yearsAgo} years ago`}</span>
                      <span>{entry.date}</span>
                    </div>
                    <p className="text-lg text-[var(--text-primary)]">{entry.title}</p>
                    <p className="text-sm text-[var(--text-secondary)] line-clamp-3">
                      {entry.content}
                    </p>
                  </div>
                ))}
              </div>
            </TextmodeFrame>
          )}
        </div>
      )}

      {/* Inline Write Entry for Future Self */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="05"
          title={`Add a Journal Entry for ${formatMonthDayLabel(monthDay)}, ${todayYear}`}
          meta="Saves to Journal"
        />
        <form onSubmit={handleQuickWrite} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Entry title (optional)"
              className="px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              type="text"
              value={quickTags}
              onChange={(e) => setQuickTags(e.target.value)}
              placeholder="Tags (comma separated)"
              className="px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <textarea
            rows={3}
            value={quickContent}
            onChange={(e) => setQuickContent(e.target.value)}
            placeholder="Write a note to your future self so it appears here next year..."
            className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Stored directly in your Journal</span>
            </span>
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
              <Button type="submit" variant="primary" disabled={!quickContent.trim()}>
                <PenLine className="w-4 h-4" />
                <span>Save Entry</span>
              </Button>
            </div>
          </div>
        </form>
      </TextmodeFrame>
    </div>
  );
}
