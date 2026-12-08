import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (next: number) => void;
  size?: 'sm' | 'md';
  label?: string;
}

export function StarRating({
  value,
  onChange,
  size = 'sm',
  label = 'Book rating',
}: StarRatingProps) {
  const iconClass = size === 'md' ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5';

  if (!onChange) {
    return (
      <span
        className="inline-flex items-center gap-0.5"
        aria-label={value > 0 ? `Rated ${value} out of 5 stars` : 'Unrated'}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`${iconClass} ${
              n <= value
                ? 'fill-[var(--accent)] text-[var(--accent)]'
                : 'text-[var(--border-rule)]'
            }`}
          />
        ))}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-0.5" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= value;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`Rate ${n} star${n === 1 ? '' : 's'}`}
            onClick={() => onChange(value === n ? 0 : n)}
            className="min-w-[30px] min-h-[30px] flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer interactive-transition"
          >
            <Star
              className={`${iconClass} ${
                active
                  ? 'fill-[var(--accent)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
