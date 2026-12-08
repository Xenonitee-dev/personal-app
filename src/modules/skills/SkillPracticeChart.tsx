import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { SkillItem } from '../../types/life';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import {
  computeSkillStreak,
  formatDurationHrsMins,
  getSkillLast7DaysSeries,
  getSkillWeeklyBuckets,
} from '../../storage/skillsStore';
import { MOTION_EASE } from '../../design/motion';

interface SkillPracticeChartProps {
  skill: SkillItem;
}

export function SkillPracticeChart({ skill }: SkillPracticeChartProps) {
  const today = getTodayKey();
  const [rangeMode, setRangeMode] = useState<'7d' | '6w'>('7d');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const daySeries = useMemo(() => getSkillLast7DaysSeries(skill, today), [skill, today]);
  const weekSeries = useMemo(() => getSkillWeeklyBuckets(skill, today, 6), [skill, today]);
  const streak = useMemo(() => computeSkillStreak(skill, today), [skill, today]);

  const bars = useMemo(() => {
    if (rangeMode === '7d') {
      return daySeries.map((d) => ({
        key: d.dateKey,
        label: formatShortDate(d.dateKey).split(' ')[1] || d.dateKey.slice(8),
        fullLabel: formatShortDate(d.dateKey),
        value: d.minutes,
        display: formatDurationHrsMins(d.minutes),
        isCurrent: d.dateKey === today,
      }));
    }
    return weekSeries.map((w) => ({
      key: w.startDate,
      label: w.label,
      fullLabel: `${formatShortDate(w.startDate)}–${formatShortDate(w.endDate)}`,
      value: w.minutes,
      display: `${w.hours}h`,
      isCurrent: w.label === 'This wk',
    }));
  }, [rangeMode, daySeries, weekSeries, today]);

  const maxVal = Math.max(...bars.map((b) => b.value), 30);
  const totalMinutes = bars.reduce((sum, b) => sum + b.value, 0);

  const chartW = 480;
  const chartH = 140;
  const padTop = 14;
  const padBottom = 26;
  const plotH = chartH - padTop - padBottom;
  const slotW = chartW / bars.length;
  const barW = Math.min(44, Math.max(18, slotW - 16));

  const activeBar = activeIdx !== null ? bars[activeIdx] : null;

  return (
    <div className="border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-lg text-[var(--text-primary)] leading-none">
            Weekly Practice Chart
          </h4>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {activeBar
              ? `${activeBar.fullLabel} · ${activeBar.display}`
              : `${formatDurationHrsMins(totalMinutes)} in view · ${streak}d practice streak`}
          </p>
        </div>

        <div className="inline-flex border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
          <button
            type="button"
            onClick={() => {
              setRangeMode('7d');
              setActiveIdx(null);
            }}
            className={`min-h-[32px] px-2.5 text-sm cursor-pointer interactive-transition ${
              rangeMode === '7d'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            7 Days
          </button>
          <button
            type="button"
            onClick={() => {
              setRangeMode('6w');
              setActiveIdx(null);
            }}
            className={`min-h-[32px] px-2.5 text-sm cursor-pointer interactive-transition ${
              rangeMode === '6w'
                ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            6 Weeks
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        className="w-full h-[140px] block"
        role="img"
        aria-label={`Practice chart for ${skill.name}`}
      >
        <line
          x1={0}
          y1={padTop + plotH}
          x2={chartW}
          y2={padTop + plotH}
          stroke="var(--border-rule)"
          strokeWidth={1}
        />

        {bars.map((bar, idx) => {
          const x = idx * slotW + (slotW - barW) / 2;
          const barH = bar.value > 0 ? Math.max(4, (bar.value / maxVal) * plotH) : 2;
          const y = padTop + plotH - barH;
          const hovered = activeIdx === idx;

          return (
            <g
              key={bar.key}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => setActiveIdx(hovered ? null : idx)}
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
                transition={{ duration: 0.26, delay: idx * 0.025, ease: MOTION_EASE }}
                fill={
                  bar.value === 0
                    ? 'var(--border-hairline)'
                    : bar.isCurrent || hovered
                      ? 'var(--accent)'
                      : 'var(--invert-bg)'
                }
                opacity={bar.value === 0 ? 0.55 : 0.95}
              />
              <text
                x={x + barW / 2}
                y={chartH - 7}
                textAnchor="middle"
                fill={bar.isCurrent ? 'var(--accent)' : 'var(--text-muted)'}
                fontSize="12"
                className="tnum"
              >
                {bar.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
