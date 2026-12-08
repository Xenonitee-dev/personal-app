import React from 'react';
import { ScrambleText } from '../textmode/ScrambleText';

interface SectionHeaderProps {
  index: string;
  title: string;
  meta?: string;
  action?: React.ReactNode;
}

export function SectionHeader({ index, title, meta, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[var(--border-rule)]">
      <div className="flex items-baseline gap-2.5 min-w-0">
        <span className="text-xl leading-none text-[var(--accent)] tnum shrink-0">
          {index}.
        </span>
        <h2 className="text-2xl sm:text-[1.75rem] leading-[0.85] tracking-[-0.02em] text-[var(--text-primary)] truncate">
          <ScrambleText text={title} />
        </h2>
        {meta && (
          <>
            <span className="text-[var(--text-muted)] text-base" aria-hidden="true">
              ·
            </span>
            <span className="text-base leading-none text-[var(--text-muted)] tnum whitespace-nowrap shrink-0">
              {meta}
            </span>
          </>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
