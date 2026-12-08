import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { BodyMeasurement } from '../../types/life';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { TAP_PRESS, TRANSITION_FAST, TRANSITION_SECTION } from '../../design/motion';

export type MeasurementMetricKey =
  | 'weightKg'
  | 'waistCm'
  | 'chestCm'
  | 'armsCm'
  | 'bodyFatPct';

const METRIC_OPTIONS: {
  key: MeasurementMetricKey;
  label: string;
  unit: string;
}[] = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'waistCm', label: 'Waist', unit: 'cm' },
  { key: 'chestCm', label: 'Chest', unit: 'cm' },
  { key: 'armsCm', label: 'Arms', unit: 'cm' },
  { key: 'bodyFatPct', label: 'Body Fat', unit: '%' },
];

interface BodyTrendChartProps {
  measurements: BodyMeasurement[];
}

export function BodyTrendChart({ measurements }: BodyTrendChartProps) {
  const [metric, setMetric] = useState<MeasurementMetricKey>('weightKg');

  const points = useMemo(() => {
    return [...measurements]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({
        id: m.id,
        date: m.date,
        value: m[metric],
      }))
      .filter((p): p is { id: string; date: string; value: number } => p.value !== null)
      .slice(-10);
  }, [measurements, metric]);

  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, points.length - 1));

  useEffect(() => {
    setActiveIndex(Math.max(0, points.length - 1));
  }, [points.length, metric]);

  const meta = METRIC_OPTIONS.find((m) => m.key === metric) ?? METRIC_OPTIONS[0];
  const safeIndex = Math.min(activeIndex, Math.max(0, points.length - 1));
  const activePoint = points[safeIndex];
  const firstPoint = points[0];
  const latestPoint = points[points.length - 1];
  const delta =
    firstPoint && latestPoint
      ? Math.round((latestPoint.value - firstPoint.value) * 10) / 10
      : 0;

  // SVG geometry
  const width = 520;
  const height = 185;
  const padLeft = 18;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = points.map((p) => p.value);
  const rawMax = values.length > 0 ? Math.max(...values) : 1;
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const padVal = Math.max(0.5, (rawMax - rawMin) * 0.2);
  const maxVal = rawMax + padVal;
  const minVal = Math.max(0, rawMin - padVal);
  const range = Math.max(0.1, maxVal - minVal);

  const coords = points.map((pt, i) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (points.length - 1)) * plotW;
    const normalized = (pt.value - minVal) / range;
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
        title="Weight & Measurement Trends"
        meta={
          points.length >= 2
            ? `${delta > 0 ? '+' : ''}${delta} ${meta.unit} across ${points.length} logs`
            : `${meta.label} trend`
        }
      />

      {/* Metric Switcher */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="Select measurement trend"
      >
        {METRIC_OPTIONS.map((opt) => {
          const active = opt.key === metric;
          return (
            <motion.button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => setMetric(opt.key)}
              className={`min-h-[34px] px-2.5 text-base leading-none border cursor-pointer interactive-transition ${
                active
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {opt.label}
            </motion.button>
          );
        })}
      </div>

      {points.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            No {meta.label.toLowerCase()} readings logged yet.
          </p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Add a body measurement entry to see your trend curve.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activePoint && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
              <div>
                <p className="text-sm text-[var(--text-muted)]">
                  {formatShortDate(activePoint.date)} · {meta.label}
                </p>
                <p className="text-3xl leading-[0.9] text-[var(--text-primary)] tnum mt-1">
                  {activePoint.value} {meta.unit}
                </p>
              </div>
              <p className="text-base text-[var(--text-muted)] tnum">
                Range {rawMin}–{rawMax} {meta.unit}
              </p>
            </div>
          )}

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-[185px] block select-none"
              role="img"
              aria-label={`${meta.label} trend chart`}
            >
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

              {areaPath && (
                <motion.path
                  key={`area-${metric}`}
                  d={areaPath}
                  fill="var(--accent-soft)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={TRANSITION_SECTION}
                />
              )}

              {linePath && (
                <motion.path
                  key={`line-${metric}`}
                  d={linePath}
                  fill="none"
                  stroke="var(--cat-health)"
                  strokeWidth={2}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={TRANSITION_SECTION}
                />
              )}

              {coords.map(({ x, y, pt }, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <g
                    key={pt.id}
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className="cursor-pointer"
                  >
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
                      fill={isSelected ? 'var(--cat-health)' : 'var(--bg-surface)'}
                      stroke="var(--border-strong)"
                      strokeWidth={1.5}
                    />
                    <text
                      x={x}
                      y={height - 6}
                      textAnchor="middle"
                      fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
                      fontSize="12"
                    >
                      {formatShortDate(pt.date)}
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
