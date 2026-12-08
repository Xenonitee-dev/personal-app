import React from 'react';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { MOOD_SCALE } from '../../types/life';
import type { DailyCheckIn } from '../../types/life';

interface DailySummaryStripProps {
  goalsDone: number;
  goalsTotal: number;
  prioritiesDone: number;
  prioritiesTotal: number;
  habitsDone: number;
  habitsDue: number;
  checkIn?: DailyCheckIn;
}

export function DailySummaryStrip({
  goalsDone,
  goalsTotal,
  prioritiesDone,
  prioritiesTotal,
  habitsDone,
  habitsDue,
  checkIn,
}: DailySummaryStripProps) {
  const goalsPct = goalsTotal > 0 ? Math.round((goalsDone / goalsTotal) * 100) : 0;
  const prioPct = prioritiesTotal > 0 ? Math.round((prioritiesDone / prioritiesTotal) * 100) : 0;
  const habitsPct = habitsDue > 0 ? Math.round((habitsDone / habitsDue) * 100) : 0;
  const moodInfo = checkIn ? MOOD_SCALE.find((m) => m.level === checkIn.mood) : null;

  return (
    <TextmodeFrame
      ariaLabel="Daily overview metrics"
      className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]"
    >
      {/* Goals */}
      <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Goals</span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {goalsDone}/{goalsTotal}
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {goalsDone}
          </span>
          <span className="text-base text-[var(--text-muted)] tnum">
            of {goalsTotal} done
          </span>
        </div>
        <ProgressBar value={goalsPct} label="Daily goals progress" showBlocks blockCount={10} />
      </div>

      {/* Top 3 Priorities */}
      <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Top 3 Focus</span>
          <span className="text-base text-[var(--accent)] tnum">{prioritiesDone}/3</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {prioritiesDone}
          </span>
          <span className="text-base text-[var(--text-muted)] tnum">
            of {Math.max(prioritiesTotal, 3)} slots
          </span>
        </div>
        <ProgressBar
          value={prioPct}
          label="Top 3 priorities progress"
          accent
          showBlocks
          blockCount={10}
        />
      </div>

      {/* Habits Due */}
      <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Habits Due</span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {habitsDone}/{habitsDue}
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] tnum">
            {habitsDone}
          </span>
          <span className="text-base text-[var(--text-muted)] tnum">
            of {habitsDue} checked
          </span>
        </div>
        <ProgressBar value={habitsPct} label="Habits due progress" showBlocks blockCount={10} />
      </div>

      {/* Check-in */}
      <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base text-[var(--text-muted)]">Check-In</span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {checkIn ? `${checkIn.energy}/5` : 'Pending'}
          </span>
        </div>
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-4xl leading-[0.8] text-[var(--text-primary)] truncate">
            {moodInfo ? moodInfo.label : '—'}
          </span>
          {moodInfo && (
            <span className="text-base text-[var(--accent)] shrink-0">{moodInfo.glyph}</span>
          )}
        </div>
        <ProgressBar
          value={checkIn ? (checkIn.energy / 5) * 100 : 0}
          label="Energy level"
          showBlocks
          blockCount={10}
        />
      </div>
    </TextmodeFrame>
  );
}
