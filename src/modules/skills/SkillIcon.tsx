import React from 'react';
import {
  Camera,
  Code2,
  Compass,
  Cpu,
  Globe,
  Hammer,
  Mic,
  Music,
  Palette,
  PenTool,
} from 'lucide-react';
import type { CalendarCategory, SkillIconKey } from '../../types/life';

const ICON_MAP: Record<SkillIconKey, React.ComponentType<{ className?: string }>> = {
  code: Code2,
  pen: PenTool,
  palette: Palette,
  music: Music,
  camera: Camera,
  cpu: Cpu,
  globe: Globe,
  hammer: Hammer,
  mic: Mic,
  compass: Compass,
};

export const SKILL_COLOR_CLASSES: Record<
  CalendarCategory,
  { text: string; bg: string; label: string }
> = {
  projects: { text: 'text-[var(--cat-projects)]', bg: 'bg-[var(--cat-projects)]', label: 'Crimson' },
  learning: { text: 'text-[var(--cat-learning)]', bg: 'bg-[var(--cat-learning)]', label: 'Cobalt' },
  health: { text: 'text-[var(--cat-health)]', bg: 'bg-[var(--cat-health)]', label: 'Emerald' },
  money: { text: 'text-[var(--cat-money)]', bg: 'bg-[var(--cat-money)]', label: 'Amber' },
  personal: { text: 'text-[var(--cat-personal)]', bg: 'bg-[var(--cat-personal)]', label: 'Violet' },
};

export function SkillIcon({
  iconKey,
  className = 'w-4 h-4',
}: {
  iconKey: SkillIconKey;
  className?: string;
}) {
  const Icon = ICON_MAP[iconKey] ?? Compass;
  return <Icon className={className} />;
}
