import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { CurrencyCode, SavingsSnapshot } from '../../types/life';
import { formatMoney, formatMonthKeyLabel } from '../../storage/financeStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { TRANSITION_SECTION } from '../../design/motion';

interface SavingsOverTimeChartProps {
  history: SavingsSnapshot[];
  currency: CurrencyCode;
}

export function SavingsOverTimeChart({ history, currency }: SavingsOverTimeChartProps) {
  const sorted = [...history].sort((a, b) => a.month.localeCompare(b.month)).slice(-8);
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, sorted.length - 1));

  useEffect(() => {
    setActiveIndex(Math.max(0, sorted.length - 1));
  }, [sorted.length]);

  const safeIndex = Math.min(activeIndex, Math.max(0, sorted.length - 1));
  const activePoint = sorted[safeIndex];
  const firstPoint = sorted[0];
  const latestPoint = sorted[sorted.length - 1];
  const delta =
    firstPoint && latestPoint ? latestPoint.total - firstPoint.total : 0;

  // SVG geometry
  const width = 520;
  const height = 180;
  const padLeft = 14;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = sorted.map((p) => p.total);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const range = Math.max(1, maxVal - Math.min(minVal, 0));

  const coords = sorted.map((pt, i) => {
    const x =
      sorted.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (sorted.length - 1)) * plotW;
    const normalized = (pt.total - Math.min(minVal, 0)) / range;
    const y = padTop + plotH - normalized * plotH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(
          1
        )} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  return (
    <TextmodeFrame className="p-5 flex flex-col justify-between gap-4">
      <SectionHeader
        index="02"
        title="Savings Over Time"
        meta={
          sorted.length >= 2
            ? `${delta >= 0 ? '+' : ''}${formatMoney(delta, currency)} (${sorted.length} mos)`
            : 'Monthly trend'
        }
      />

      {sorted.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">No savings snapshots yet.</p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Create or deposit into a savings goal to track growth over time.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Interactive Selected Point Readout */}
          {activePoint && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
              <div>
                <p className="text-sm text-[var(--text-muted)]">
                  {formatMonthKeyLabel(activePoint.month)}
                </p>
                <p className="text-3xl leading-[0.9] text-[var(--text-primary)] tnum mt-1">
                  {formatMoney(activePoint.total, currency)}
                </p>
              </div>
              <p className="text-base text-[var(--text-muted)] tnum">
                Peak {formatMoney(maxVal, currency)}
              </p>
            </div>
          )}

          {/* Crisp Architectural SVG Line Chart */}
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-[180px] block select-none"
              role="img"
              aria-label="Savings growth over time chart"
            >
              {/* Horizontal reference lines */}
              {[0, 0.5, 1].map((frac) => {
                const y = padTop + plotH - frac * plotH;
                return (
                  <line
                    key={frac}
                    x1={padLeft}
                    x2={width - padRight}
                    y1={y}
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeWidth={1}
                    strokeDasharray={frac === 0 ? undefined : '3 3'}
                  />
                );
              })}

              {/* Area fill */}
              {areaPath && (
                <motion.path
                  d={areaPath}
                  fill="var(--accent-soft)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={TRANSITION_SECTION}
                />
              )}

              {/* Primary line */}
              {linePath && (
                <motion.path
                  d={linePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={TRANSITION_SECTION}
                />
              )}

              {/* Interactive nodes & month labels */}
              {coords.map(({ x, y, pt }, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <g
                    key={pt.month}
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className="cursor-pointer"
                  >
                    {/* Generous invisible hit area */}
                    <rect
                      x={x - 18}
                      y={padTop}
                      width={36}
                      height={plotH + 22}
                      fill="transparent"
                    />
                    {isSelected && (
                      <line
                        x1={x}
                        x2={x}
                        y1={y}
                        y2={padTop + plotH}
                        stroke="var(--border-rule)"
                        strokeWidth={1}
                        strokeDasharray="2 2"
                      />
                    )}
                    <rect
                      x={x - (isSelected ? 5 : 3.5)}
                      y={y - (isSelected ? 5 : 3.5)}
                      width={isSelected ? 10 : 7}
                      height={isSelected ? 10 : 7}
                      fill={isSelected ? 'var(--accent)' : 'var(--bg-surface)'}
                      stroke="var(--border-strong)"
                      strokeWidth={1.5}
                    />
                    <text
                      x={x}
                      y={height - 6}
                      textAnchor="middle"
                      fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
                      fontSize="13"
                    >
                      {formatMonthKeyLabel(pt.month, true)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </TextmodeFrame>
  );
}
