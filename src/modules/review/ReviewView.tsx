import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  CalendarClock,
  CalendarRange,
  Compass,
  History,
  Milestone,
  PieChart,
  Scale,
} from 'lucide-react';
import type { AppTab, ReviewSubTab } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { computeOnThisDay, computeWeeklySummary, getWeekStartMonday } from '../../storage/reviewStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { WeeklyReviewSection } from './WeeklyReviewSection';
import { MonthlyReviewSection } from './MonthlyReviewSection';
import { YearlyReviewSection } from './YearlyReviewSection';
import { LifeTimelineSection } from './LifeTimelineSection';
import { DecisionsLogSection } from './DecisionsLogSection';
import { ValuesPrinciplesSection } from './ValuesPrinciplesSection';
import { LessonsLearnedSection } from './LessonsLearnedSection';
import { OnThisDaySection } from './OnThisDaySection';
import { pageVariants, TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface ReviewViewProps {
  onNavigateTab: (tab: AppTab) => void;
}

const SUB_TABS: {
  id: ReviewSubTab;
  index: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'weekly', index: '01', label: 'Weekly Review', shortLabel: 'Weekly', icon: CalendarRange },
  { id: 'monthly', index: '02', label: 'Monthly Wheel', shortLabel: 'Monthly', icon: PieChart },
  { id: 'yearly', index: '03', label: 'Yearly Review', shortLabel: 'Yearly', icon: CalendarClock },
  { id: 'timeline', index: '04', label: 'Life Timeline', shortLabel: 'Timeline', icon: Milestone },
  { id: 'decisions', index: '05', label: 'Decisions Log', shortLabel: 'Decisions', icon: Scale },
  { id: 'values', index: '06', label: 'Values & Principles', shortLabel: 'Values', icon: Compass },
  { id: 'lessons', index: '07', label: "What I've Learned", shortLabel: 'Learned', icon: BookMarked },
  { id: 'on-this-day', index: '08', label: 'On This Day', shortLabel: 'On This Day', icon: History },
];

export function ReviewView({ onNavigateTab }: ReviewViewProps) {
  const { data } = useLifeStore();
  const [subTab, setSubTab] = useState<ReviewSubTab>('weekly');

  const today = getTodayKey();
  const todayYear = parseInt(today.slice(0, 4), 10) || 2026;
  const todayMonthDay = today.slice(5, 10);

  const weekSummary = useMemo(
    () => computeWeeklySummary(data, getWeekStartMonday(today)),
    [data, today]
  );

  const dueDecisionsCount = useMemo(
    () =>
      data.review.decisions.filter(
        (d) => !d.reviewed && Boolean(d.reviewDate && d.reviewDate <= today)
      ).length,
    [data.review.decisions, today]
  );

  const onThisDayCount = useMemo(() => {
    const res = computeOnThisDay(data, todayMonthDay, todayYear);
    return res.exactGroups.reduce((acc, g) => acc + g.entries.length, 0);
  }, [data, todayMonthDay, todayYear]);

  const tabMeta = (id: ReviewSubTab): string | null => {
    switch (id) {
      case 'weekly':
        return `${weekSummary.habitCompletionPct}%`;
      case 'monthly':
        return `${Object.keys(data.review.monthlyReviews).length}`;
      case 'yearly':
        return `${todayYear}`;
      case 'timeline':
        return `${data.review.milestones.length}`;
      case 'decisions':
        return dueDecisionsCount > 0
          ? `${dueDecisionsCount} due`
          : `${data.review.decisions.length}`;
      case 'values':
        return `${data.review.values.length}`;
      case 'lessons':
        return `${data.review.lessons.length}`;
      case 'on-this-day':
        return `${onThisDayCount}`;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <AsciiHeroBanner
        kicker="REFLECT & REVIEW // 12"
        title="Review"
        italicSuffix="& Reflect"
        intensity={Math.max(0.25, weekSummary.habitCompletionPct / 100)}
        rightSlot={
          <div className="text-left sm:text-right space-y-1 tnum">
            <p className="text-sm text-[var(--text-muted)]">THIS WEEK HABITS</p>
            <p className="text-3xl leading-none text-[var(--text-primary)]">
              {weekSummary.habitCompletionPct}%
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              {data.review.milestones.length} milestones · {data.review.decisions.length} decisions
            </p>
          </div>
        }
      />

      {/* 8-View Sub-Navigation Grid */}
      <TextmodeFrame>
        <div
          role="tablist"
          aria-label="Review and reflection sections"
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y lg:divide-y-0 divide-[var(--border-hairline)]"
        >
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            const meta = tabMeta(tab.id);
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => setSubTab(tab.id)}
                className={`group min-h-[58px] px-3 py-2.5 flex flex-col justify-between gap-1 text-left cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]'
                    }`}
                  />
                  {meta && (
                    <span
                      className={`text-xs tnum ${
                        active
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]/75'
                      }`}
                    >
                      {meta}
                    </span>
                  )}
                </div>
                <span className="text-base leading-none truncate">{tab.shortLabel}</span>
              </motion.button>
            );
          })}
        </div>
      </TextmodeFrame>

      {/* Active Review View */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={subTab}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {subTab === 'weekly' && <WeeklyReviewSection onNavigateTab={onNavigateTab} />}
          {subTab === 'monthly' && <MonthlyReviewSection />}
          {subTab === 'yearly' && <YearlyReviewSection />}
          {subTab === 'timeline' && <LifeTimelineSection />}
          {subTab === 'decisions' && <DecisionsLogSection />}
          {subTab === 'values' && <ValuesPrinciplesSection />}
          {subTab === 'lessons' && <LessonsLearnedSection />}
          {subTab === 'on-this-day' && <OnThisDaySection onNavigateTab={onNavigateTab} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
