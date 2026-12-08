import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { BookPageLog } from '../../types/life';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { computeReadingStreakFromLogs, getPagesPerDaySeries } from '../../storage/readingStore';
import { MOTION_EASE } from '../../design/motion';

interface PagesBarChartProps {
  logs: Pick<BookPageLog, 'date' | 'pagesRead'>[];
  dailyGoal: number;
  title?: string;
}

export function PagesBarChart({
  logs,
  dailyGoal,
  title = 'Pages per day (14 days)',
}: PagesBarChartProps) {
  const today = getTodayKey();
  const series = useMemo(() => getPagesPerDaySeries(logs, 14, today), [logs, today]);
  const streak = useMemo(() => computeReadingStreakFromLogs(logs, today), [logs, today]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const maxVal = Math.max(dailyGoal || 25, ...series.map((s) => s.pages), 10);
  const total14d = series.reduce((sum, s) => sum + s.pages, 0);

  const chartW = 560;
  const chartH = 148;
  const padTop = 14;
  const padBottom = 26;
  const plotH = chartH - padTop - padBottom;
  const slotW = chartW / series.length;
  const barW = Math.max(12, slotW - 10);

  const goalY =
    dailyGoal > 0 ? padTop + plotH - Math.min(1, dailyGoal / maxVal) * plotH : null;

  const activePoint = activeIndex !== null ? series[activeIndex] : null;

  return (
    <div className="border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="text-lg text-[var(--text-primary)] leading-none">{title}</h4>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {activePoint
              ? `${formatShortDate(activePoint.dateKey)} · ${activePoint.pages} pages`
              : `${total14d} pages in 14d · Goal ${dailyGoal}p/day`}
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl leading-none text-[var(--accent)] tnum">{streak}d</span>
          <span className="text-sm text-[var(--text-muted)] ml-1.5">streak</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="w-full min-w-[340px] h-[148px] block"
          role="img"
          aria-label={`${title}. Total ${total14d} pages logged.`}
        >
          {/* Baseline rule */}
          <line
            x1={0}
            y1={padTop + plotH}
            x2={chartW}
            y2={padTop + plotH}
            stroke="var(--border-rule)"
            strokeWidth={1}
          />

          {/* Daily goal reference line */}
          {goalY !== null && (
            <g>
              <line
                x1={0}
                y1={goalY}
                x2={chartW}
                y2={goalY}
                stroke="var(--accent)"
                strokeWidth={1}
                strokeDasharray="4 3"
                opacity={0.75}
              />
            </g>
          )}

          {series.map((pt, idx) => {
            const x = idx * slotW + (slotW - barW) / 2;
            const barH = pt.pages > 0 ? Math.max(4, (pt.pages / maxVal) * plotH) : 2;
            const y = padTop + plotH - barH;
            const metGoal = pt.pages >= dailyGoal && pt.pages > 0;
            const isHovered = activeIndex === idx;
            const isToday = pt.dateKey === today;

            return (
              <g
                key={pt.dateKey}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onClick={() => setActiveIndex(idx === activeIndex ? null : idx)}
                className="cursor-pointer"
              >
                <rect
                  x={idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={plotH + padBottom}
                  fill="transparent"
                />
                <motion.rect
                  x={x}
                  width={barW}
                  initial={{ y: padTop + plotH, height: 0 }}
                  animate={{ y, height: barH }}
                  transition={{ duration: 0.28, delay: idx * 0.015, ease: MOTION_EASE }}
                  fill={
                    pt.pages === 0
                      ? 'var(--border-hairline)'
                      : metGoal || isHovered
                        ? 'var(--accent)'
                        : 'var(--invert-bg)'
                  }
                  opacity={pt.pages === 0 ? 0.55 : isHovered ? 1 : 0.9}
                />
                {(idx % 2 === 0 || isToday) && (
                  <text
                    x={x + barW / 2}
                    y={chartH - 7}
                    textAnchor="middle"
                    fill={isToday ? 'var(--accent)' : 'var(--text-muted)'}
                    fontSize="11"
                    className="tnum"
                  >
                    {pt.dateKey.slice(8)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
