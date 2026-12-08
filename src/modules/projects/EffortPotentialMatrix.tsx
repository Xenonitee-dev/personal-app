import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  EFFORT_LABELS,
  POTENTIAL_LABELS,
  PROJECT_STAGES,
  type ProjectItem,
} from '../../types/life';
import {
  evaluateEffortPotential,
  type EffortPotentialQuadrant,
} from '../../storage/projectsStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';

interface EffortPotentialMatrixProps {
  items: ProjectItem[];
  onOpenItem: (item: ProjectItem) => void;
}

const QUADRANT_ORDER: {
  id: EffortPotentialQuadrant;
  title: string;
  rule: string;
}[] = [
  { id: 'Quick Win', title: 'Quick Wins', rule: 'High potential (4–5) · Low effort (1–2)' },
  { id: 'Major Bet', title: 'Major Bets', rule: 'High potential (4–5) · Higher effort (3–5)' },
  { id: 'Fill-In', title: 'Fill-Ins', rule: 'Moderate potential (1–3) · Low effort (1–2)' },
  { id: 'Reconsider', title: 'Reconsider', rule: 'Moderate potential (1–3) · Higher effort (3–5)' },
];

export function EffortPotentialMatrix({ items, onOpenItem }: EffortPotentialMatrixProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<'all' | 'project' | 'business'>('all');

  const visibleItems = useMemo(
    () =>
      items.filter((item) => {
        if (item.archived) return false;
        if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
        return true;
      }),
    [items, kindFilter]
  );

  // Distribute overlapping points slightly so every item is clickable
  const plotted = useMemo(() => {
    const buckets = new Map<string, ProjectItem[]>();
    for (const item of visibleItems) {
      const key = `${item.effort}_${item.potential}`;
      const list = buckets.get(key) ?? [];
      list.push(item);
      buckets.set(key, list);
    }

    const points: {
      item: ProjectItem;
      cx: number;
      cy: number;
      evalScore: ReturnType<typeof evaluateEffortPotential>;
    }[] = [];

    for (const [, group] of buckets) {
      group.forEach((item, idx) => {
        // Plot area x: 64..536 (effort 1..5), y: 276..36 (potential 1..5)
        const baseX = 64 + ((item.effort - 1) / 4) * 472;
        const baseY = 276 - ((item.potential - 1) / 4) * 240;
        const angle = (idx / Math.max(1, group.length)) * Math.PI * 2;
        const radius = group.length > 1 ? 14 : 0;
        const cx = Math.max(48, Math.min(552, baseX + Math.cos(angle) * radius));
        const cy = Math.max(24, Math.min(288, baseY + Math.sin(angle) * radius));
        points.push({
          item,
          cx,
          cy,
          evalScore: evaluateEffortPotential(item.effort, item.potential),
        });
      });
    }
    return points;
  }, [visibleItems]);

  const byQuadrant = useMemo(() => {
    const map: Record<EffortPotentialQuadrant, ProjectItem[]> = {
      'Quick Win': [],
      'Major Bet': [],
      'Fill-In': [],
      Reconsider: [],
    };
    const sorted = [...visibleItems].sort(
      (a, b) =>
        evaluateEffortPotential(b.effort, b.potential).priorityScore -
        evaluateEffortPotential(a.effort, a.potential).priorityScore
    );
    for (const item of sorted) {
      const { quadrant } = evaluateEffortPotential(item.effort, item.potential);
      map[quadrant].push(item);
    }
    return map;
  }, [visibleItems]);

  const activeHover = plotted.find((p) => p.item.id === hoveredId) ?? null;

  return (
    <div className="space-y-5">
      <TextmodeFrame className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          index="01"
          title="Effort vs. Potential Matrix"
          meta="Click any point to open its notes, tasks, and scores"
          action={
            <div
              className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
              role="group"
              aria-label="Filter matrix by item type"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'project', label: 'Projects' },
                  { id: 'business', label: 'Business' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={kindFilter === opt.id}
                  onClick={() => setKindFilter(opt.id)}
                  className={`min-h-[34px] px-2.5 text-sm leading-none cursor-pointer interactive-transition ${
                    kindFilter === opt.id
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          }
        />

        {/* Responsive SVG Matrix */}
        <div className="border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-3">
          <svg
            viewBox="0 0 600 320"
            className="w-full h-auto max-h-[360px] select-none"
            role="img"
            aria-label="Effort versus Potential matrix plotting active ideas and projects"
          >
            {/* Quick Win highlight zone (Effort 1..2.5, Potential 3.5..5) */}
            <rect
              x="44"
              y="18"
              width="226"
              height="120"
              fill="var(--accent)"
              fillOpacity="0.08"
            />

            {/* Outer frame */}
            <rect
              x="44"
              y="18"
              width="516"
              height="274"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="1"
            />

            {/* Quadrant crosshairs */}
            <line
              x1="270"
              y1="18"
              x2="270"
              y2="292"
              stroke="var(--border-rule)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1="44"
              y1="138"
              x2="560"
              y2="138"
              stroke="var(--border-rule)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />

            {/* Quadrant corner labels */}
            <text x="54" y="34" fill="var(--accent)" fontSize="11">
              QUICK WINS
            </text>
            <text x="550" y="34" textAnchor="end" fill="var(--text-muted)" fontSize="11">
              MAJOR BETS
            </text>
            <text x="54" y="284" fill="var(--text-muted)" fontSize="11">
              FILL-INS
            </text>
            <text x="550" y="284" textAnchor="end" fill="var(--text-muted)" fontSize="11">
              RECONSIDER
            </text>

            {/* Axis captions */}
            <text
              x="302"
              y="312"
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="12"
            >
              EFFORT (1 Tiny → 5 Major)
            </text>
            <text
              x="16"
              y="156"
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="12"
              transform="rotate(-90 16 156)"
            >
              POTENTIAL (1 → 5)
            </text>

            {/* Plotted Items */}
            {plotted.map(({ item, cx, cy, evalScore }) => {
              const isBusiness = item.kind === 'business';
              const isHovered = hoveredId === item.id;
              return (
                <g
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => onOpenItem(item)}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  {isBusiness ? (
                    <rect
                      x={cx - (isHovered ? 8 : 6.5)}
                      y={cy - (isHovered ? 8 : 6.5)}
                      width={isHovered ? 16 : 13}
                      height={isHovered ? 16 : 13}
                      fill="var(--accent)"
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                  ) : (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 8.5 : 7}
                      fill="var(--invert-bg)"
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                  )}
                  <text
                    x={cx}
                    y={cy - 11}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11"
                  >
                    {item.title.length > 22 ? `${item.title.slice(0, 21)}…` : item.title}
                  </text>
                  <title>
                    {item.title} — Effort {item.effort}/5 ({EFFORT_LABELS[item.effort]}), Potential{' '}
                    {item.potential}/5 ({POTENTIAL_LABELS[item.potential]}) · {evalScore.quadrant}
                  </title>
                </g>
              );
            })}
          </svg>

          {/* Legend + Active Hover Readout */}
          <div className="pt-2.5 mt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-4 text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--invert-bg)] inline-block" />
                <span>Project / Idea</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[var(--accent)] inline-block" />
                <span>Business Idea</span>
              </span>
            </div>

            {activeHover ? (
              <span className="text-[var(--text-primary)] tnum">
                {activeHover.item.title} · E{activeHover.item.effort}/P{activeHover.item.potential}{' '}
                · Score {activeHover.evalScore.priorityScore} ({activeHover.evalScore.quadrant})
              </span>
            ) : (
              <span className="text-[var(--text-muted)] tnum">
                {visibleItems.length} active item{visibleItems.length === 1 ? '' : 's'} plotted
              </span>
            )}
          </div>
        </div>
      </TextmodeFrame>

      {/* Ranked Quadrant Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {QUADRANT_ORDER.map((q) => {
          const list = byQuadrant[q.id];
          return (
            <TextmodeFrame key={q.id} className="p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                <div>
                  <h3
                    className={`text-xl leading-none ${
                      q.id === 'Quick Win'
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {q.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{q.rule}</p>
                </div>
                <span className="text-base text-[var(--text-muted)] tnum">{list.length}</span>
              </div>

              {list.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-2">
                  No active items in this quadrant.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {list.map((item) => {
                    const score = evaluateEffortPotential(item.effort, item.potential);
                    const stageLabel =
                      PROJECT_STAGES.find((s) => s.id === item.stage)?.label ?? item.stage;
                    return (
                      <li key={item.id} className="py-2">
                        <button
                          type="button"
                          onClick={() => onOpenItem(item)}
                          className="w-full text-left flex items-center justify-between gap-2 group cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-base text-[var(--text-primary)] group-hover:underline truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] tnum">
                              {item.kind === 'business' ? 'Business' : item.category} · {stageLabel}{' '}
                              · E{item.effort}/5 · P{item.potential}/5
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-sm text-[var(--text-secondary)] tnum">
                              {score.priorityScore}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TextmodeFrame>
          );
        })}
      </div>
    </div>
  );
}
