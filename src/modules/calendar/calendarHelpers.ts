import { CALENDAR_CATEGORIES, type BlockStatus, type CalendarCategory } from '../../types/life';

export interface CategoryStyleClasses {
  label: string;
  swatchBg: string;
  text: string;
  border: string;
}

export const CATEGORY_STYLES: Record<CalendarCategory, CategoryStyleClasses> = {
  health: {
    label: 'Health',
    swatchBg: 'bg-[var(--cat-health)]',
    text: 'text-[var(--cat-health)]',
    border: 'border-[var(--cat-health)]',
  },
  money: {
    label: 'Money',
    swatchBg: 'bg-[var(--cat-money)]',
    text: 'text-[var(--cat-money)]',
    border: 'border-[var(--cat-money)]',
  },
  learning: {
    label: 'Learning',
    swatchBg: 'bg-[var(--cat-learning)]',
    text: 'text-[var(--cat-learning)]',
    border: 'border-[var(--cat-learning)]',
  },
  projects: {
    label: 'Projects',
    swatchBg: 'bg-[var(--cat-projects)]',
    text: 'text-[var(--cat-projects)]',
    border: 'border-[var(--cat-projects)]',
  },
  personal: {
    label: 'Personal',
    swatchBg: 'bg-[var(--cat-personal)]',
    text: 'text-[var(--cat-personal)]',
    border: 'border-[var(--cat-personal)]',
  },
};

export function getCategoryStyle(category: CalendarCategory): CategoryStyleClasses {
  return CATEGORY_STYLES[category] ?? CATEGORY_STYLES.personal;
}

export function getCategoryLabel(category: CalendarCategory): string {
  return CALENDAR_CATEGORIES.find((c) => c.id === category)?.label ?? 'Personal';
}

export function getStatusTag(status: BlockStatus): string | null {
  if (status === 'done') return '[DONE]';
  if (status === 'skipped') return '[SKIPPED]';
  if (status === 'moved') return '[MOVED]';
  return null;
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}
