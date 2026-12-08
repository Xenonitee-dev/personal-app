import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Plus } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeReadingStats,
  getBookProgressPercent,
} from '../../storage/readingStore';
import {
  computeSkillProgress,
  computeSkillStreak,
  getSkillTotalHours,
} from '../../storage/skillsStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { QuickLogPagesModal } from '../reading/QuickLogPagesModal';
import { SKILL_COLOR_CLASSES, SkillIcon } from '../skills/SkillIcon';

interface ReadingAndSkillsWidgetProps {
  onNavigateToReading: () => void;
  onNavigateToSkills: () => void;
}

export function ReadingAndSkillsWidget({
  onNavigateToReading,
  onNavigateToSkills,
}: ReadingAndSkillsWidgetProps) {
  const { data, selectedDate } = useLifeStore();
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logNotice, setLogNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!logNotice) return;
    const t = window.setTimeout(() => setLogNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [logNotice]);

  const readingStats = useMemo(
    () => computeReadingStats(data.reading.books, selectedDate),
    [data.reading.books, selectedDate]
  );

  const dailyGoal = Math.max(1, data.reading.dailyPageGoal || 25);
  const readingGoalPct = Math.min(
    100,
    Math.round((readingStats.todayPagesRead / dailyGoal) * 100)
  );

  const currentlyReading = useMemo(
    () => data.reading.books.filter((b) => b.status === 'reading').slice(0, 2),
    [data.reading.books]
  );

  const activeSkills = useMemo(
    () => data.skills.skills.filter((s) => !s.archived),
    [data.skills.skills]
  );

  const totalSkillHours = useMemo(
    () =>
      Math.round(
        activeSkills.reduce((sum, s) => sum + getSkillTotalHours(s), 0) * 10
      ) / 10,
    [activeSkills]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
      {/* 06. Daily Reading Goal & Quick Log */}
      <TextmodeFrame className="p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SectionHeader
            index="06"
            title="Daily Reading"
            meta={`${readingStats.currentStreak}d streak · ${readingStats.finishedThisYear} finished this year`}
            action={
              <div className="flex items-center gap-1.5">
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => setLogModalOpen(true)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log pages</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onNavigateToReading}
                >
                  <span>Library</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            }
          />

          {logNotice && (
            <p
              role="status"
              className="px-3 py-2 bg-[var(--invert-bg)] text-[var(--invert-fg)] text-sm"
            >
              {logNotice}
            </p>
          )}

          {/* Daily Page Goal Progress */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-lg text-[var(--text-primary)] tnum">
                {readingStats.todayPagesRead} / {dailyGoal} pages
              </span>
              <span
                className={`text-base tnum ${
                  readingGoalPct >= 100
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {readingGoalPct}% of daily goal
              </span>
            </div>
            <ProgressBar
              value={readingGoalPct}
              label="Daily reading goal progress"
              accent
              showBlocks
              blockCount={16}
            />
          </div>

          {/* Currently Reading Preview */}
          {currentlyReading.length === 0 ? (
            <div className="py-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[var(--text-muted)]">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="text-base">No book currently on your Reading shelf.</span>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
              {currentlyReading.map((book) => {
                const pct = getBookProgressPercent(book);
                return (
                  <li key={book.id} className="py-2.5 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={onNavigateToReading}
                        className="text-left text-lg leading-tight text-[var(--text-primary)] hover:underline truncate cursor-pointer"
                      >
                        {book.title}
                      </button>
                      <span className="text-sm text-[var(--text-muted)] tnum shrink-0">
                        {book.pagesRead}/{book.totalPages}p ({pct}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      label={`${book.title} reading progress`}
                      showBlocks={false}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-sm text-[var(--text-muted)] tnum">
          <span>{readingStats.totalBooks} books in library</span>
          <span>{readingStats.pagesReadThisYear} pages this year</span>
        </div>
      </TextmodeFrame>

      {/* 07. Skills Progress Overview */}
      <TextmodeFrame className="p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <SectionHeader
            index="07"
            title="Skills Progress"
            meta={`${activeSkills.length} active · ${totalSkillHours}h logged`}
            action={
              <Button variant="secondary" size="sm" onClick={onNavigateToSkills}>
                <span>Skills</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            }
          />

          {activeSkills.length === 0 ? (
            <p className="text-base text-[var(--text-muted)] py-3">
              No active skills yet. Open Skills to track hours, milestones, and portfolio work.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
              {activeSkills.slice(0, 3).map((skill) => {
                const prog = computeSkillProgress(skill);
                const streak = computeSkillStreak(skill);
                const style =
                  SKILL_COLOR_CLASSES[skill.colorKey] ?? SKILL_COLOR_CLASSES.projects;
                return (
                  <li key={skill.id} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 border border-[var(--border-rule)] bg-[var(--bg-subtle)] flex items-center justify-center shrink-0 ${style.text}`}
                        >
                          <SkillIcon iconKey={skill.iconKey} className="w-3.5 h-3.5" />
                        </span>
                        <button
                          type="button"
                          onClick={onNavigateToSkills}
                          className="text-left text-lg leading-tight text-[var(--text-primary)] hover:underline truncate cursor-pointer"
                        >
                          {skill.name}
                        </button>
                      </div>
                      <span className="text-sm text-[var(--text-muted)] tnum shrink-0">
                        {prog.totalHours}h · {prog.percent}%
                      </span>
                    </div>
                    <ProgressBar
                      value={prog.percent}
                      label={`${skill.name} progress`}
                      accent={prog.percent >= 100}
                      showBlocks={false}
                    />
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tnum">
                      <span>
                        {skill.level} · {prog.milestonesDone}/{prog.milestonesTotal} milestones
                      </span>
                      <span className="text-[var(--accent)]">{streak}d streak</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-sm text-[var(--text-muted)] tnum">
          <span>{data.reading.knowledgeItems.length} knowledge items saved</span>
          <span>
            {activeSkills.reduce((sum, s) => sum + s.portfolio.length, 0)} portfolio works
          </span>
        </div>
      </TextmodeFrame>

      {/* Dashboard Quick Log Pages Modal */}
      <QuickLogPagesModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        onLogged={(msg) => setLogNotice(msg)}
      />
    </div>
  );
}
