import React from 'react';
import { motion } from 'motion/react';
import { TRANSITION_BASE } from '../../design/motion';

interface ProgressBarProps {
  /** Value between 0 and 100 */
  value: number;
  label?: string;
  accent?: boolean;
  showBlocks?: boolean;
  blockCount?: number;
}

export function ProgressBar({
  value,
  label,
  accent = false,
  showBlocks = false,
  blockCount = 12,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const ratio = clamped / 100;
  const filledBlocks = Math.round(ratio * blockCount);

  return (
    <div
      className="w-full space-y-1.5"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <div className="w-full h-2 overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border-rule)]">
        <motion.div
          initial={false}
          animate={{ scaleX: ratio }}
          transition={TRANSITION_BASE}
          className={`h-full w-full origin-left ${
            accent ? 'bg-[var(--accent)]' : 'bg-[var(--invert-bg)]'
          }`}
        />
      </div>

      {showBlocks && (
        <div
          aria-hidden="true"
          className="flex items-center justify-between gap-2 select-none"
        >
          <span className="font-code text-[10px] leading-none tracking-[0.06em]">
            <span className={accent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}>
              {'█'.repeat(filledBlocks)}
            </span>
            <span className="text-[var(--border-rule)]">
              {'░'.repeat(Math.max(0, blockCount - filledBlocks))}
            </span>
          </span>
          <span className="text-base leading-none text-[var(--text-muted)] tnum">
            {clamped}%
          </span>
        </div>
      )}
    </div>
  );
}
