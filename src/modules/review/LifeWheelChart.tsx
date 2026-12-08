import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { LifeWheelArea } from '../../types/life';
import { MOTION_EASE } from '../../design/motion';

interface LifeWheelChartProps {
  areas: LifeWheelArea[];
  scores: Record<string, number>;
  compareScores?: Record<string, number> | null;
  compareLabel?: string;
  onChangeScore?: (areaId: string, nextScore: number) => void;
}

const RINGS = [2, 4, 6, 8, 10];

export function LifeWheelChart({
  areas,
  scores,
  compareScores,
  compareLabel,
  onChangeScore,
}: LifeWheelChartProps) {
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);

  const size = 400;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 132;
  const labelRadius = 166;

  const count = Math.max(areas.length, 3);

  const getPoint = (index: number, value: number, radiusScale = maxRadius) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(10, value)) / 10) * radiusScale;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      angle,
    };
  };

  const currentPoints = useMemo(() => {
    return areas.map((area, idx) => {
      const score = scores[area.id] ?? 5;
      return {
        area,
        score,
        ...getPoint(idx, score),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areas, scores, count]);

  const comparePoints = useMemo(() => {
    if (!compareScores) return null;
    return areas.map((area, idx) => {
      const score = compareScores[area.id] ?? 5;
      return getPoint(idx, score);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areas, compareScores, count]);

  const polygonPath = currentPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const comparePath = comparePoints
    ? comparePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    : null;

  const avgScore = useMemo(() => {
    if (areas.length === 0) return 0;
    const sum = areas.reduce((acc, a) => acc + (scores[a.id] ?? 5), 0);
    return Math.round((sum / areas.length) * 10) / 10;
  }, [areas, scores]);

  const hoveredArea = hoveredAreaId
    ? currentPoints.find((p) => p.area.id === hoveredAreaId) ?? null
    : null;

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-[420px] aspect-square relative select-none">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`Life Wheel chart with average score ${avgScore} out of 10`}
        >
          {/* Concentric guide polygons & rings */}
          {RINGS.map((ring) => {
            const pts = areas
              .map((_, idx) => {
                const p = getPoint(idx, ring);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            const isOuter = ring === 10;
            return (
              <g key={ring}>
                <polygon
                  points={pts}
                  fill="none"
                  stroke={isOuter ? 'var(--border-strong)' : 'var(--border-hairline)'}
                  strokeWidth={isOuter ? 1.25 : 1}
                  strokeDasharray={isOuter ? undefined : '2 3'}
                />
                <text
                  x={cx + 4}
                  y={cy - (ring / 10) * maxRadius - 2}
                  fill="var(--text-muted)"
                  fontSize="11"
                  className="tnum"
                >
                  {ring}
                </text>
              </g>
            );
          })}

          {/* Radial spoke axes & clickable step ticks */}
          {areas.map((area, idx) => {
            const outer = getPoint(idx, 10);
            const labelPos = getPoint(idx, 10, labelRadius);
            const score = scores[area.id] ?? 5;
            const isHovered = hoveredAreaId === area.id;

            let textAnchor: 'start' | 'middle' | 'end' = 'middle';
            if (Math.cos(outer.angle) > 0.25) textAnchor = 'start';
            else if (Math.cos(outer.angle) < -0.25) textAnchor = 'end';

            const labelYOffset =
              Math.sin(outer.angle) > 0.55 ? 12 : Math.sin(outer.angle) < -0.55 ? -6 : 4;

            return (
              <g
                key={area.id}
                onMouseEnter={() => setHoveredAreaId(area.id)}
                onMouseLeave={() => setHoveredAreaId((prev) => (prev === area.id ? null : prev))}
              >
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isHovered ? 'var(--accent)' : 'var(--border-rule)'}
                  strokeWidth={isHovered ? 1.5 : 1}
                />

                {/* Clickable score hotpoints along the spoke (2, 4, 6, 8, 10) */}
                {onChangeScore &&
                  [2, 4, 6, 8, 10].map((step) => {
                    const pt = getPoint(idx, step);
                    return (
                      <circle
                        key={step}
                        cx={pt.x}
                        cy={pt.y}
                        r={8}
                        fill="transparent"
                        className="cursor-pointer"
                        onClick={() => onChangeScore(area.id, step)}
                      >
                        <title>{`Set ${area.label} to ${step}/10`}</title>
                      </circle>
                    );
                  })}

                <text
                  x={labelPos.x}
                  y={labelPos.y + labelYOffset}
                  textAnchor={textAnchor}
                  fill={isHovered ? 'var(--accent)' : 'var(--text-primary)'}
                  fontSize="14"
                  className="cursor-pointer"
                  onClick={() => {
                    if (!onChangeScore) return;
                    const next = score >= 10 ? 1 : score + 1;
                    onChangeScore(area.id, next);
                  }}
                >
                  {area.label}
                </text>
                <text
                  x={labelPos.x}
                  y={labelPos.y + labelYOffset + 14}
                  textAnchor={textAnchor}
                  fill="var(--text-muted)"
                  fontSize="12"
                  className="tnum"
                >
                  {score}/10
                </text>
              </g>
            );
          })}

          {/* Optional Previous Month Comparison Polygon */}
          {comparePath && (
            <polygon
              points={comparePath}
              fill="var(--text-muted)"
              fillOpacity={0.12}
              stroke="var(--text-muted)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}

          {/* Active Current Month Polygon */}
          <motion.polygon
            points={polygonPath}
            fill="var(--accent)"
            fillOpacity={0.2}
            stroke="var(--accent)"
            strokeWidth={2}
            animate={{ points: polygonPath }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
          />

          {/* Interactive Score Vertex Nodes */}
          {currentPoints.map((pt) => {
            const isHovered = hoveredAreaId === pt.area.id;
            return (
              <motion.circle
                key={pt.area.id}
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6.5 : 4.5}
                fill="var(--bg-surface)"
                stroke="var(--accent)"
                strokeWidth={2}
                animate={{ cx: pt.x, cy: pt.y }}
                transition={{ duration: 0.28, ease: MOTION_EASE }}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredAreaId(pt.area.id)}
                onMouseLeave={() => setHoveredAreaId(null)}
                onClick={() => {
                  if (!onChangeScore) return;
                  const next = pt.score >= 10 ? 1 : pt.score + 1;
                  onChangeScore(pt.area.id, next);
                }}
              >
                <title>{`${pt.area.label}: ${pt.score}/10 (click to cycle)`}</title>
              </motion.circle>
            );
          })}

          {/* Center Score Emblem */}
          <rect
            x={cx - 26}
            y={cy - 18}
            width={52}
            height={36}
            fill="var(--bg-surface)"
            stroke="var(--border-strong)"
            strokeWidth={1}
          />
          <text
            x={cx}
            y={cy - 1}
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="16"
            className="tnum"
          >
            {hoveredArea ? hoveredArea.score : avgScore.toFixed(1)}
          </text>
          <text
            x={cx}
            y={cy + 12}
            textAnchor="middle"
            fill="var(--text-muted)"
            fontSize="10"
          >
            {hoveredArea ? hoveredArea.area.label.slice(0, 8) : 'AVG / 10'}
          </text>
        </svg>
      </div>

      {/* Legend & Hint */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block w-3 h-0.5 bg-[var(--accent)]" aria-hidden="true" />
          <span>Current month</span>
        </span>
        {comparePath && (
          <span className="inline-flex items-center gap-2">
            <span
              className="inline-block w-3 border-t border-dashed border-[var(--text-muted)]"
              aria-hidden="true"
            />
            <span>{compareLabel || 'Previous month'}</span>
          </span>
        )}
        {onChangeScore && <span>Click rings or adjust sliders below</span>}
      </div>
    </div>
  );
}
