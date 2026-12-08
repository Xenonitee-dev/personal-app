import type { SkillItem, SkillsData } from '../types/life';
import { getTodayKey, shiftDateKey } from './localStore';

export function getSkillTotalMinutes(skill: Pick<SkillItem, 'practiceLogs'>): number {
  return skill.practiceLogs.reduce((sum, log) => sum + Math.max(0, log.durationMinutes), 0);
}

export function getSkillTotalHours(skill: Pick<SkillItem, 'practiceLogs'>): number {
  return Math.round((getSkillTotalMinutes(skill) / 60) * 10) / 10;
}

export function formatDurationHrsMins(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function computeSkillStreak(
  skill: Pick<SkillItem, 'practiceLogs'>,
  referenceDateKey: string = getTodayKey()
): number {
  const dates = new Set<string>();
  for (const log of skill.practiceLogs) {
    if (log.durationMinutes > 0) dates.add(log.date);
  }
  if (dates.size === 0) return 0;

  let cursor = referenceDateKey;
  if (!dates.has(cursor)) {
    const yesterday = shiftDateKey(cursor, -1);
    if (!dates.has(yesterday)) return 0;
    cursor = yesterday;
  }

  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    if (dates.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Computes progress percent (0..100) for a skill combining completed milestones and hours logged toward targetHours.
 */
export function computeSkillProgress(skill: Pick<SkillItem, 'milestones' | 'practiceLogs' | 'targetHours'>): {
  percent: number;
  milestonesDone: number;
  milestonesTotal: number;
  totalHours: number;
  targetHours: number;
} {
  const milestonesTotal = skill.milestones.length;
  const milestonesDone = skill.milestones.filter((m) => m.completed).length;
  const totalHours = getSkillTotalHours(skill);
  const targetHours = Math.max(1, skill.targetHours || 20);

  const hoursRatio = Math.min(1, totalHours / targetHours);
  if (milestonesTotal === 0) {
    return {
      percent: Math.round(hoursRatio * 100),
      milestonesDone,
      milestonesTotal,
      totalHours,
      targetHours,
    };
  }
  const milestoneRatio = milestonesDone / milestonesTotal;
  // Balanced 60% milestones + 40% practice hours toward target
  const percent = Math.round((milestoneRatio * 0.6 + hoursRatio * 0.4) * 100);
  return {
    percent: Math.max(0, Math.min(100, percent)),
    milestonesDone,
    milestonesTotal,
    totalHours,
    targetHours,
  };
}

/** Returns daily practice minutes over the last 7 days ending at referenceDateKey */
export function getSkillLast7DaysSeries(
  skill: Pick<SkillItem, 'practiceLogs'>,
  referenceDateKey: string = getTodayKey()
): { dateKey: string; minutes: number }[] {
  const map = new Map<string, number>();
  for (const log of skill.practiceLogs) {
    map.set(log.date, (map.get(log.date) ?? 0) + Math.max(0, log.durationMinutes));
  }
  const series: { dateKey: string; minutes: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dk = shiftDateKey(referenceDateKey, -i);
    series.push({ dateKey: dk, minutes: map.get(dk) ?? 0 });
  }
  return series;
}

/** Returns 6 weekly buckets (hours per week) ending on the current week */
export function getSkillWeeklyBuckets(
  skill: Pick<SkillItem, 'practiceLogs'>,
  referenceDateKey: string = getTodayKey(),
  weeks = 6
): { label: string; startDate: string; endDate: string; hours: number; minutes: number }[] {
  const buckets: { label: string; startDate: string; endDate: string; hours: number; minutes: number }[] = [];
  for (let w = weeks - 1; w >= 0; w -= 1) {
    const endDate = shiftDateKey(referenceDateKey, -w * 7);
    const startDate = shiftDateKey(endDate, -6);
    let minutes = 0;
    for (const log of skill.practiceLogs) {
      if (log.date >= startDate && log.date <= endDate) {
        minutes += Math.max(0, log.durationMinutes);
      }
    }
    buckets.push({
      label: w === 0 ? 'This wk' : `-${w}w`,
      startDate,
      endDate,
      minutes,
      hours: Math.round((minutes / 60) * 10) / 10,
    });
  }
  return buckets;
}

export function createEmptySkillsData(): SkillsData {
  return { skills: [] };
}

export function createSeedSkillsData(today: string = getTodayKey()): SkillsData {
  const d1 = shiftDateKey(today, -1);
  const d2 = shiftDateKey(today, -2);
  const d3 = shiftDateKey(today, -3);
  const d5 = shiftDateKey(today, -5);
  const d9 = shiftDateKey(today, -9);
  const d15 = shiftDateKey(today, -15);
  const now = new Date().toISOString();

  const skills: SkillItem[] = [
    {
      id: 'sk_1',
      name: 'TypeScript & UI Architecture',
      category: 'Engineering',
      iconKey: 'code',
      colorKey: 'projects',
      level: 'Intermediate',
      goal: 'Build resilient, fluid local-first applications with crisp design systems.',
      targetHours: 40,
      milestones: [
        { id: 'sm_1', title: 'Master generic utility types & discriminated unions', completed: true, completedAt: d15 },
        { id: 'sm_2', title: 'Ship an IndexedDB-backed offline persistence layer', completed: true, completedAt: d5 },
        { id: 'sm_3', title: 'Build shared-element motion transitions under 500ms', completed: false },
        { id: 'sm_4', title: 'Publish a reusable component library with zero a11y warnings', completed: false },
      ],
      practiceLogs: [
        { id: 'spl_1', date: d9, durationMinutes: 90, note: 'Refactored state store and reducer tests', createdAt: now },
        { id: 'spl_2', date: d5, durationMinutes: 75, note: 'Built IndexedDB binary cache prototype', createdAt: now },
        { id: 'spl_3', date: d2, durationMinutes: 60, note: 'Studied compositor-only FLIP animations', createdAt: now },
        { id: 'spl_4', date: d1, durationMinutes: 50, note: 'Accessible keyboard navigation polish', createdAt: now },
        { id: 'spl_5', date: today, durationMinutes: 45, note: 'Morning deep practice sprint', createdAt: now },
      ],
      portfolio: [
        {
          id: 'sp_1',
          title: 'Minimalist Textmode Design System',
          description: 'Zero-radius high-contrast UI tokens, light/dark parity, and reduced-motion compliant transitions.',
          date: d5,
          link: 'https://extension.textmode.art/',
          attachments: [],
          createdAt: now,
        },
      ],
      archived: false,
      createdAt: now,
    },
    {
      id: 'sk_2',
      name: 'Editorial Typography & Layout',
      category: 'Design',
      iconKey: 'palette',
      colorKey: 'learning',
      level: 'Developing',
      goal: 'Design print-inspired grids, optical hierarchy, and clean data visualizations.',
      targetHours: 25,
      milestones: [
        { id: 'sm_5', title: 'Complete 10 Swiss grid layout studies', completed: true, completedAt: d9 },
        { id: 'sm_6', title: 'Design a custom SVG chart kit with tabular numerals', completed: true, completedAt: d3 },
        { id: 'sm_7', title: 'Create a 12-page digital monograph booklet', completed: false },
      ],
      practiceLogs: [
        { id: 'spl_6', date: d9, durationMinutes: 60, note: 'Baseline grid spacing study', createdAt: now },
        { id: 'spl_7', date: d3, durationMinutes: 55, note: 'SVG line and bar chart proportions', createdAt: now },
        { id: 'spl_8', date: d1, durationMinutes: 40, note: 'Light mode contrast calibration', createdAt: now },
      ],
      portfolio: [
        {
          id: 'sp_2',
          title: 'Monochrome Broadsheet Grid Study',
          description: 'Three-column editorial hierarchy built with strict 1px hairlines and tabular figures.',
          date: d3,
          link: '',
          attachments: [],
          createdAt: now,
        },
      ],
      archived: false,
      createdAt: now,
    },
    {
      id: 'sk_3',
      name: 'Fingerstyle Acoustic Guitar',
      category: 'Music',
      iconKey: 'music',
      colorKey: 'personal',
      level: 'Beginner',
      goal: 'Play three complete fingerstyle arrangements cleanly at tempo.',
      targetHours: 30,
      milestones: [
        { id: 'sm_8', title: 'Travis picking steady thumb independence at 80 BPM', completed: true, completedAt: d5 },
        { id: 'sm_9', title: 'Memorize first full arrangement cleanly', completed: false },
        { id: 'sm_10', title: 'Record a clean 2-minute live acoustic take', completed: false },
      ],
      practiceLogs: [
        { id: 'spl_9', date: d5, durationMinutes: 35, note: 'Metronome thumb alternation drills', createdAt: now },
        { id: 'spl_10', date: d2, durationMinutes: 30, note: 'Bar 1–16 melody phrasing', createdAt: now },
        { id: 'spl_11', date: today, durationMinutes: 25, note: 'Smooth chord transitions', createdAt: now },
      ],
      portfolio: [],
      archived: false,
      createdAt: now,
    },
  ];

  return { skills };
}

export function hydrateSkillsData(
  raw: Partial<SkillsData> | undefined,
  today: string = getTodayKey()
): SkillsData {
  if (!raw || typeof raw !== 'object') {
    return createSeedSkillsData(today);
  }
  const skills = Array.isArray(raw.skills)
    ? raw.skills.map((s) => ({
        ...s,
        targetHours: Math.max(1, Number(s.targetHours) || 20),
        milestones: Array.isArray(s.milestones) ? s.milestones : [],
        practiceLogs: Array.isArray(s.practiceLogs) ? s.practiceLogs : [],
        portfolio: Array.isArray(s.portfolio)
          ? s.portfolio.map((p) => ({
              ...p,
              attachments: Array.isArray(p.attachments) ? p.attachments : [],
            }))
          : [],
        archived: Boolean(s.archived),
      }))
    : [];
  return { skills };
}
