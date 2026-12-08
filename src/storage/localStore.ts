import {
  DayTemplate,
  GoalItem,
  HabitItem,
  LifeData,
  LifeMode,
  LongTermGoal,
  ThemeMode,
  TimeBlock,
} from '../types/life';
import {
  createEmptyFinanceData,
  createSeedFinanceData,
  hydrateFinanceData,
} from './financeStore';
import {
  createEmptyHealthData,
  createSeedHealthData,
  hydrateHealthData,
} from './healthStore';
import {
  createEmptyReadingData,
  createSeedReadingData,
  hydrateReadingData,
} from './readingStore';
import {
  createEmptySkillsData,
  createSeedSkillsData,
  hydrateSkillsData,
} from './skillsStore';
import {
  createEmptyProjectsData,
  createSeedProjectsData,
  hydrateProjectsData,
} from './projectsStore';
import {
  createEmptyReviewData,
  createSeedReviewData,
  hydrateReviewData,
} from './reviewStore';
import {
  createEmptyLifeAdminData,
  createSeedLifeAdminData,
  hydrateLifeAdminData,
} from './lifeAdminStore';
import {
  createDefaultWorkspaceConfig,
  createEmptyLegacyVaultState,
  createSeedCustomTrackers,
  createSeedFutureLetters,
  hydrateCustomTrackers,
  hydrateFutureLetters,
  hydrateLegacyVaultState,
  hydrateWorkspaceConfig,
  isHabitVisibleInMode,
} from './personalizationStore';
import {
  createDefaultAppearanceSettings,
  hydrateAppearanceSettings,
  loadCachedAppearance,
} from './appearanceStore';
import type { MediaAssetRecord } from './idbStore';

const DATA_STORAGE_KEY = 'monograph_life_data_v1';
const THEME_STORAGE_KEY = 'monograph_theme';
const CURRENT_VERSION = 1;

/** Returns YYYY-MM-DD in local time */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

/** Parses YYYY-MM-DD into a local Date at noon to avoid DST edge cases */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toDateKey(d);
}

export function getLastNDays(endDateKey: string, count: number): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(shiftDateKey(endDateKey, -i));
  }
  return days;
}

export function formatLongDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getWeekdayIndex(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function isHabitDueOnDate(habit: HabitItem, dateKey: string): boolean {
  if (habit.schedule === 'daily') return true;
  const dow = getWeekdayIndex(dateKey);
  if (habit.schedule === 'weekdays') return dow >= 1 && dow <= 5;
  return habit.customDays.includes(dow);
}

export function getScheduleLabel(habit: HabitItem): string {
  if (habit.schedule === 'daily') return 'Daily';
  if (habit.schedule === 'weekdays') return 'Weekdays';
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...habit.customDays].sort((a, b) => a - b);
  if (sorted.length === 0) return 'No days set';
  return sorted.map((d) => names[d]).join(', ');
}

/** Converts HH:MM to minutes since midnight */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Converts minutes since midnight (clamped 0..1439) to HH:MM */
export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 55, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Returns Monday..Sunday date keys containing referenceDateKey */
export function getWeekDateKeys(referenceDateKey: string): string[] {
  const d = parseDateKey(referenceDateKey);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = shiftDateKey(referenceDateKey, offsetToMonday);
  return Array.from({ length: 7 }, (_, i) => shiftDateKey(monday, i));
}

/** Returns 35 or 42 date keys (Monday-aligned) covering the month of referenceDateKey */
export function getMonthGridDateKeys(referenceDateKey: string): {
  year: number;
  monthIndex: number;
  days: { dateKey: string; inMonth: boolean }[];
} {
  const ref = parseDateKey(referenceDateKey);
  const year = ref.getFullYear();
  const monthIndex = ref.getMonth();
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const firstDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const leadDays = firstDow === 0 ? 6 : firstDow - 1;
  const gridStart = shiftDateKey(toDateKey(firstOfMonth), -leadDays);

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = leadDays + daysInMonth > 35 ? 42 : 35;

  const days = Array.from({ length: totalCells }, (_, i) => {
    const dk = shiftDateKey(gridStart, i);
    const parsed = parseDateKey(dk);
    return {
      dateKey: dk,
      inMonth: parsed.getMonth() === monthIndex,
    };
  });

  return { year, monthIndex, days };
}

export function formatMonthYear(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shiftMonthKey(dateKey: string, deltaMonths: number): string {
  const d = parseDateKey(dateKey);
  const targetDay = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1, 12, 0, 0, 0);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(targetDay, maxDay));
  return toDateKey(target);
}

/** Returns true if a TimeBlock occurs on targetDateKey */
export function isTimeBlockOnDate(block: TimeBlock, targetDateKey: string): boolean {
  if (block.recurrence === 'none') {
    return block.date === targetDateKey;
  }
  // Recurring events begin on or after their anchor date
  if (targetDateKey < block.date) return false;
  if (block.recurrence === 'daily') return true;
  const targetDow = getWeekdayIndex(targetDateKey);
  if (block.recurrence === 'weekly') {
    return targetDow === getWeekdayIndex(block.date);
  }
  return block.customDays.includes(targetDow);
}

export function getRecurrenceLabel(block: TimeBlock): string {
  if (block.recurrence === 'none') return 'Once';
  if (block.recurrence === 'daily') return 'Daily';
  if (block.recurrence === 'weekly') return 'Weekly';
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...block.customDays].sort((a, b) => a - b);
  return sorted.length > 0 ? sorted.map((d) => names[d]).join(', ') : 'Custom';
}

export function getBlocksForDate(blocks: TimeBlock[], dateKey: string): TimeBlock[] {
  return blocks
    .filter((b) => isTimeBlockOnDate(b, dateKey))
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
}

export interface LongTermGoalProgress {
  percent: number;
  milestonesDone: number;
  milestonesTotal: number;
  tasksDone: number;
  tasksTotal: number;
  habitLogsDone: number;
  habitLogsTarget: number;
  linkedHabitsCount: number;
  totalUnitsDone: number;
  totalUnits: number;
}

/**
 * Computes live progress for a LongTermGoal from:
 * - Completed milestones
 * - Completed goal tasks + completed linked daily goals
 * - Completed sessions on linked habits (capped per habit by habitTargetCompletions)
 */
export function computeLongTermGoalProgress(
  goal: LongTermGoal,
  habits: HabitItem[],
  dailyGoals: GoalItem[]
): LongTermGoalProgress {
  const milestonesTotal = goal.milestones.length;
  const milestonesDone = goal.milestones.filter((m) => m.completed).length;

  const linkedDaily = dailyGoals.filter((g) => goal.linkedDailyGoalIds.includes(g.id));
  const tasksTotal = goal.tasks.length + linkedDaily.length;
  const tasksDone =
    goal.tasks.filter((t) => t.completed).length +
    linkedDaily.filter((g) => g.completed).length;

  const linkedHabits = habits.filter((h) => goal.linkedHabitIds.includes(h.id));
  const targetPerHabit = Math.max(1, goal.habitTargetCompletions || 10);
  const habitLogsTarget = linkedHabits.length * targetPerHabit;
  const habitLogsDone = linkedHabits.reduce(
    (sum, h) => sum + Math.min(h.completedDates.length, targetPerHabit),
    0
  );

  const totalUnits = milestonesTotal + tasksTotal + habitLogsTarget;
  const totalUnitsDone = milestonesDone + tasksDone + habitLogsDone;
  const percent = totalUnits > 0 ? Math.round((totalUnitsDone / totalUnits) * 100) : 0;

  return {
    percent,
    milestonesDone,
    milestonesTotal,
    tasksDone,
    tasksTotal,
    habitLogsDone,
    habitLogsTarget,
    linkedHabitsCount: linkedHabits.length,
    totalUnitsDone,
    totalUnits,
  };
}

export interface GentleStreakOptions {
  gentleEnabled?: boolean;
  defaultFreezesPerMonth?: number;
  modePausedDates?: Record<string, LifeMode>;
}

export interface HabitStreakResult {
  current: number;
  best: number;
  freezesUsedThisMonth: number;
  freezesAllowance: number;
  freezesRemaining: number;
  isRestDay: boolean;
}

/**
 * Calculates current streak and best streak for a habit relative to referenceDateKey (usually today).
 * Respects schedule and Gentle Streaks: non-scheduled days, explicit rest/freeze days, and
 * Vacation/Recovery paused dates bridge across without breaking an active streak.
 */
export function computeHabitStreaks(
  habit: HabitItem,
  referenceDateKey: string = getTodayKey(),
  options?: GentleStreakOptions
): HabitStreakResult {
  const completedSet = new Set(habit.completedDates);
  const gentleEnabled = options?.gentleEnabled !== false;
  const restSet = new Set(gentleEnabled ? habit.restDates ?? [] : []);
  const modePausedDates = gentleEnabled ? options?.modePausedDates ?? {} : {};
  const freezesAllowance = habit.freezesPerMonth ?? options?.defaultFreezesPerMonth ?? 3;

  const monthPrefix = referenceDateKey.slice(0, 7);
  const freezesUsedThisMonth = (habit.restDates ?? []).filter((d) =>
    d.startsWith(monthPrefix)
  ).length;
  const freezesRemaining = Math.max(0, freezesAllowance - freezesUsedThisMonth);

  const isDateProtected = (dk: string): boolean => {
    if (!gentleEnabled) return false;
    if (restSet.has(dk)) return true;
    const pausedMode = modePausedDates[dk];
    if (pausedMode && (pausedMode === 'vacation' || pausedMode === 'recovery')) {
      return !isHabitVisibleInMode(habit, pausedMode);
    }
    return false;
  };

  const isRestDay = isDateProtected(referenceDateKey);

  // 1. Current streak: walk backwards up to 365 days from referenceDateKey
  let current = 0;
  let cursor = referenceDateKey;

  // If today is due and NOT completed yet (or is a rest day), start checking from yesterday so active streaks don't vanish before completing today
  if (
    (isHabitDueOnDate(habit, cursor) && !completedSet.has(cursor)) ||
    (isDateProtected(cursor) && !completedSet.has(cursor))
  ) {
    cursor = shiftDateKey(cursor, -1);
  }

  for (let i = 0; i < 365; i += 1) {
    const due = isHabitDueOnDate(habit, cursor);
    if (completedSet.has(cursor)) {
      current += 1;
    } else if (isDateProtected(cursor)) {
      // Gentle rest day / streak freeze bridges streak without incrementing count
    } else if (due) {
      break;
    }
    cursor = shiftDateKey(cursor, -1);
  }

  // 2. Best streak across recorded range
  if (habit.completedDates.length === 0) {
    return {
      current,
      best: 0,
      freezesUsedThisMonth,
      freezesAllowance,
      freezesRemaining,
      isRestDay,
    };
  }

  const sorted = [...completedSet].sort();
  const earliest = sorted[0];
  const latest =
    sorted[sorted.length - 1] > referenceDateKey
      ? sorted[sorted.length - 1]
      : referenceDateKey;

  let best = current;
  let running = 0;
  let scan = earliest;

  // Cap scan at 730 days to guarantee fast execution
  for (let i = 0; i < 730; i += 1) {
    const due = isHabitDueOnDate(habit, scan);
    if (completedSet.has(scan)) {
      running += 1;
      if (running > best) best = running;
    } else if (isDateProtected(scan)) {
      // Gentle rest day / freeze keeps streak alive
    } else if (due) {
      running = 0;
    }
    if (scan === latest) break;
    scan = shiftDateKey(scan, 1);
  }

  return {
    current,
    best,
    freezesUsedThisMonth,
    freezesAllowance,
    freezesRemaining,
    isRestDay,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Generates realistic, immediately useful seed data anchored to today's local date */
export function createSeedData(): LifeData {
  const today = getTodayKey();
  const d1 = shiftDateKey(today, -1);
  const d2 = shiftDateKey(today, -2);
  const d3 = shiftDateKey(today, -3);
  const d4 = shiftDateKey(today, -4);
  const d5 = shiftDateKey(today, -5);
  const d6 = shiftDateKey(today, -6);

  return {
    version: CURRENT_VERSION,
    goals: [
      {
        id: 'goal_1',
        date: today,
        title: 'Complete 90-minute deep work block before noon',
        completed: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'goal_2',
        date: today,
        title: 'Walk 30 minutes outdoors without headphones',
        completed: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'goal_3',
        date: today,
        title: 'Inbox zero and plan tomorrow evening routine',
        completed: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'goal_4',
        date: today,
        title: 'Read 20 pages before sleep',
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ],
    prioritiesByDate: {
      [today]: [
        {
          id: 'prio_1',
          title: 'Ship weekly project milestone draft',
          completed: true,
        },
        {
          id: 'prio_2',
          title: 'Review monthly budget and recurring subscriptions',
          completed: false,
        },
        {
          id: 'prio_3',
          title: 'Prepare meals and desk setup for tomorrow',
          completed: false,
        },
      ],
    },
    habits: [
      {
        id: 'hab_1',
        name: 'Morning hydration & sunlight',
        category: 'Health',
        schedule: 'daily',
        customDays: [],
        completedDates: [d6, d5, d4, d3, d2, d1, today],
        createdAt: d6,
      },
      {
        id: 'hab_2',
        name: 'Focused reading (20 min)',
        category: 'Learning',
        schedule: 'daily',
        customDays: [],
        completedDates: [d5, d4, d3, d2, d1],
        createdAt: d6,
      },
      {
        id: 'hab_3',
        name: 'Strength or mobility session',
        category: 'Health',
        schedule: 'custom',
        customDays: [1, 2, 3, 4, 5, 6],
        completedDates: [d5, d3, d2, d1],
        createdAt: d6,
      },
      {
        id: 'hab_4',
        name: 'Zero screens 45m before bed',
        category: 'Mind',
        schedule: 'daily',
        customDays: [],
        completedDates: [d4, d2, d1],
        createdAt: d6,
      },
      {
        id: 'hab_5',
        name: 'Clear desk & daily shutdown log',
        category: 'Focus',
        schedule: 'weekdays',
        customDays: [],
        completedDates: [d5, d4, d2, d1],
        createdAt: d6,
      },
    ],
    checkInsByDate: {
      [today]: {
        date: today,
        mood: 4,
        energy: 4,
        note: 'Clear morning rhythm. Focused after coffee and quick walk.',
        updatedAt: new Date().toISOString(),
      },
      [d1]: {
        date: d1,
        mood: 3,
        energy: 3,
        note: 'Steady afternoon, kept meetings tight.',
        updatedAt: new Date().toISOString(),
      },
    },
    journalEntries: [
      {
        id: 'jrn_1',
        date: today,
        title: 'Quiet start, sharper cadence',
        prompt: 'What is one small decision today that will make tomorrow noticeably easier?',
        content:
          'Writing down the top three items before opening any messages made the entire morning feel calmer. Leaving twenty minutes at the end of the afternoon to close loops so tomorrow starts clean.',
        tags: ['clarity', 'planning', 'work'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'jrn_2',
        date: d1,
        title: 'Evening reflection on attention',
        prompt: 'What gave you energy in the last 24 hours, and what quietly drained it?',
        content:
          'Long uninterrupted stretches of building gave me genuine momentum. Context-switching mid-afternoon drained energy fast. Tomorrow: group small errands into one 25-minute slot.',
        tags: ['reflection', 'evening', 'clarity'],
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'jrn_otd_1',
        date: `${Number(today.slice(0, 4)) - 1}-${today.slice(5, 10)}`,
        title: 'One year ago: choosing slower mornings',
        prompt: 'What season of life are you entering right now?',
        content:
          'Decided to stop starting the morning with news feeds and spend the first thirty minutes writing, reading, and planning the day intentionally. Already feeling noticeably steadier.',
        tags: ['clarity', 'gratitude', 'reflection'],
        createdAt: new Date(Date.now() - 86400000 * 365).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 365).toISOString(),
      },
      {
        id: 'jrn_otd_2',
        date: `${Number(today.slice(0, 4)) - 2}-${today.slice(5, 10)}`,
        title: 'Two years ago: notes on patience and craft',
        prompt: 'What skill or project deserves your long-term patience?',
        content:
          'Remind myself next year: progress rarely feels dramatic while you are inside it. Keep showing up to the work, keep measuring honestly, and enjoy the process.',
        tags: ['ideas', 'work', 'reflection'],
        createdAt: new Date(Date.now() - 86400000 * 730).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 730).toISOString(),
      },
    ],
    inboxItems: [
      {
        id: 'inb_1',
        kind: 'thought',
        title: 'Keep mornings phone-free until first priority is underway',
        note: 'Noticed how much sharper focus feels before checking notifications.',
        amount: null,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
      {
        id: 'inb_2',
        kind: 'expense',
        title: 'Espresso & oat milk at corner roaster',
        note: 'Morning work session',
        amount: 5.75,
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
      {
        id: 'inb_3',
        kind: 'idea',
        title: 'Sunday 15-minute weekly review checklist',
        note: 'Compare habit consistency against mood check-ins once a week.',
        amount: null,
        createdAt: new Date(Date.now() - 3600000 * 7).toISOString(),
      },
      {
        id: 'inb_4',
        kind: 'task',
        title: 'Book dental cleaning appointment for next month',
        note: 'Call clinic before 4 PM',
        amount: null,
        createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
      },
    ],
    timeBlocks: createSeedTimeBlocks(today),
    dayTemplates: createSeedDayTemplates(),
    longTermGoals: createSeedLongTermGoals(today),
    finance: createSeedFinanceData(today),
    health: createSeedHealthData(today),
    reading: createSeedReadingData(today),
    skills: createSeedSkillsData(today),
    projects: createSeedProjectsData(today),
    review: createSeedReviewData(today),
    lifeAdmin: createSeedLifeAdminData(today),
    workspaceConfig: createDefaultWorkspaceConfig(),
    customTrackers: createSeedCustomTrackers(today),
    futureLetters: createSeedFutureLetters(today),
    legacyVault: createEmptyLegacyVaultState(),
    appearance: loadCachedAppearance() ?? createDefaultAppearanceSettings(),
  };
}

export function createSeedTimeBlocks(today: string): TimeBlock[] {
  const d3 = shiftDateKey(today, -3);
  return [
    {
      id: 'blk_1',
      title: 'Morning run & mobility',
      date: d3,
      startTime: '07:30',
      endTime: '08:15',
      category: 'health',
      recurrence: 'custom',
      customDays: [1, 2, 3, 4, 5, 6],
      note: 'Easy pace outdoors, stretch hips afterward.',
      occurrences: { [today]: { status: 'done' } },
      createdAt: d3,
    },
    {
      id: 'blk_2',
      title: 'Deep work — core project sprint',
      date: d3,
      startTime: '09:00',
      endTime: '11:00',
      category: 'projects',
      recurrence: 'daily',
      customDays: [],
      note: 'Phone in another room. Single deliverable focus.',
      occurrences: {},
      createdAt: d3,
    },
    {
      id: 'blk_3',
      title: 'Budget & cashflow review',
      date: today,
      startTime: '13:00',
      endTime: '13:45',
      category: 'money',
      recurrence: 'weekly',
      customDays: [],
      note: 'Check subscriptions, receipts, and savings transfer.',
      occurrences: {},
      createdAt: today,
    },
    {
      id: 'blk_4',
      title: 'Focused reading & study notes',
      date: d3,
      startTime: '16:00',
      endTime: '17:00',
      category: 'learning',
      recurrence: 'daily',
      customDays: [],
      note: 'Summarize key takeaways into Daily Journal.',
      occurrences: {},
      createdAt: d3,
    },
    {
      id: 'blk_5',
      title: 'Evening walk & shutdown ritual',
      date: today,
      startTime: '19:00',
      endTime: '19:45',
      category: 'personal',
      recurrence: 'none',
      customDays: [],
      note: 'Clear desk and set tomorrow top 3 priorities.',
      occurrences: {},
      createdAt: today,
    },
  ];
}

export function createSeedDayTemplates(): DayTemplate[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'tpl_deep_work',
      name: 'Deep Work Day',
      description: 'Two focused project blocks, midday movement, and evening reading.',
      blocks: [
        {
          title: 'Morning movement & hydration',
          startTime: '07:30',
          endTime: '08:15',
          category: 'health',
          note: 'Sunlight + 30 min movement',
        },
        {
          title: 'Deep Work Block I',
          startTime: '09:00',
          endTime: '11:30',
          category: 'projects',
          note: 'Priority #1 uninterrupted',
        },
        {
          title: 'Deep Work Block II',
          startTime: '13:30',
          endTime: '15:30',
          category: 'projects',
          note: 'Priority #2 execution',
        },
        {
          title: 'Study & Skill Practice',
          startTime: '16:30',
          endTime: '17:30',
          category: 'learning',
          note: 'Active recall and notes',
        },
        {
          title: 'Evening Reset & Shutdown',
          startTime: '20:00',
          endTime: '20:30',
          category: 'personal',
          note: 'Plan next day',
        },
      ],
      createdAt: now,
    },
    {
      id: 'tpl_admin_reset',
      name: 'Reset & Admin Day',
      description: 'Finances, errands, health recovery, and weekly planning.',
      blocks: [
        {
          title: 'Long walk & recovery stretch',
          startTime: '08:30',
          endTime: '09:30',
          category: 'health',
          note: 'Low intensity',
        },
        {
          title: 'Money check-in & bills',
          startTime: '10:30',
          endTime: '11:30',
          category: 'money',
          note: 'Reconcile expenses and budget',
        },
        {
          title: 'Personal errands & home reset',
          startTime: '14:00',
          endTime: '15:30',
          category: 'personal',
          note: 'Groceries, laundry, desk',
        },
        {
          title: 'Reading & weekly reflection',
          startTime: '17:00',
          endTime: '18:00',
          category: 'learning',
          note: 'Review habit streaks and goals',
        },
      ],
      createdAt: now,
    },
  ];
}

export function createSeedLongTermGoals(today: string): LongTermGoal[] {
  const year = parseDateKey(today).getFullYear();
  const now = new Date().toISOString();
  return [
    {
      id: 'ltg_1y_1',
      title: 'Build a durable daily creative & deep-work practice',
      description:
        'Ship meaningful work every week with calm consistency instead of late-night sprints.',
      horizon: '1y',
      targetYear: String(year + 1),
      milestones: [
        { id: 'ms_1', title: 'Establish 90-minute morning deep work ritual', completed: true, completedAt: today },
        { id: 'ms_2', title: 'Complete 12 consecutive weekly project reviews', completed: false },
        { id: 'ms_3', title: 'Publish 4 finished portfolio projects', completed: false },
      ],
      tasks: [
        { id: 'gt_1', title: 'Audit weekly calendar and protect 3 focus blocks', completed: true, completedAt: today },
        { id: 'gt_2', title: 'Draft Q1 project roadmap and milestones', completed: false },
      ],
      linkedHabitIds: ['hab_5'],
      habitTargetCompletions: 12,
      linkedDailyGoalIds: ['goal_1'],
      archived: false,
      createdAt: now,
    },
    {
      id: 'ltg_1y_2',
      title: 'Run a half marathon feeling strong and injury-free',
      description: 'Consistent aerobic base, mobility work, and restorative sleep.',
      horizon: '1y',
      targetYear: String(year + 1),
      milestones: [
        { id: 'ms_4', title: 'Hold 3x weekly movement for 6 weeks straight', completed: true, completedAt: today },
        { id: 'ms_5', title: 'Complete first continuous 10K training run', completed: false },
        { id: 'ms_6', title: 'Finish official 21.1 km race', completed: false },
      ],
      tasks: [
        { id: 'gt_3', title: 'Get gait check and replace running shoes', completed: false },
      ],
      linkedHabitIds: ['hab_1', 'hab_3'],
      habitTargetCompletions: 14,
      linkedDailyGoalIds: ['goal_2'],
      archived: false,
      createdAt: now,
    },
    {
      id: 'ltg_5y_1',
      title: 'Reach financial independence buffer (24 months runway)',
      description: 'Automate monthly savings, eliminate wasteful subscriptions, and grow skill leverage.',
      horizon: '5y',
      targetYear: String(year + 5),
      milestones: [
        { id: 'ms_7', title: 'Build 6-month liquid emergency reserve', completed: true, completedAt: today },
        { id: 'ms_8', title: 'Automate index investing and quarterly rebalancing', completed: false },
        { id: 'ms_9', title: 'Reach 24-month full operating runway', completed: false },
      ],
      tasks: [
        { id: 'gt_4', title: 'Consolidate recurring bills into one monthly review', completed: false },
      ],
      linkedHabitIds: [],
      habitTargetCompletions: 10,
      linkedDailyGoalIds: [],
      archived: false,
      createdAt: now,
    },
    {
      id: 'ltg_10y_1',
      title: 'Master craft & read 250 foundational books',
      description: 'Compounding intellectual depth across engineering, design, history, and philosophy.',
      horizon: '10y',
      targetYear: String(year + 10),
      milestones: [
        { id: 'ms_10', title: 'Read and summarize first 25 core books', completed: true, completedAt: today },
        { id: 'ms_11', title: 'Build personal annotated commonplace library', completed: false },
        { id: 'ms_12', title: 'Reach 100 deep-read books with synthesis notes', completed: false },
      ],
      tasks: [
        { id: 'gt_5', title: 'Curate next 10 books reading shelf', completed: true, completedAt: today },
      ],
      linkedHabitIds: ['hab_2'],
      habitTargetCompletions: 15,
      linkedDailyGoalIds: ['goal_4'],
      archived: false,
      createdAt: now,
    },
    {
      id: 'ltg_life_1',
      title: 'Live an unhurried, healthy, deeply present life',
      description: 'Protect health, nurture close relationships, and build work that outlives trends.',
      horizon: 'lifetime',
      targetYear: 'Lifetime',
      milestones: [
        { id: 'ms_13', title: 'Maintain evening wind-down & screen-free sleep boundary', completed: false },
        { id: 'ms_14', title: 'Take one restorative unplugged retreat each year', completed: false },
        { id: 'ms_15', title: 'Mentor and pass on hard-won craft to others', completed: false },
      ],
      tasks: [
        { id: 'gt_6', title: 'Write personal guiding principles in Journal', completed: false },
      ],
      linkedHabitIds: ['hab_4'],
      habitTargetCompletions: 15,
      linkedDailyGoalIds: [],
      archived: false,
      createdAt: now,
    },
  ];
}

export function createEmptyData(): LifeData {
  return {
    version: CURRENT_VERSION,
    goals: [],
    prioritiesByDate: {},
    habits: [],
    checkInsByDate: {},
    journalEntries: [],
    inboxItems: [],
    timeBlocks: [],
    dayTemplates: [],
    longTermGoals: [],
    finance: createEmptyFinanceData(),
    health: createEmptyHealthData(),
    reading: createEmptyReadingData(),
    skills: createEmptySkillsData(),
    projects: createEmptyProjectsData(),
    review: createEmptyReviewData(),
    lifeAdmin: createEmptyLifeAdminData(),
    workspaceConfig: createDefaultWorkspaceConfig(),
    customTrackers: [],
    futureLetters: [],
    legacyVault: createEmptyLegacyVaultState(),
    appearance: loadCachedAppearance() ?? createDefaultAppearanceSettings(),
  };
}

export function hydrateLifeData(parsed: Partial<LifeData>): LifeData {
  const today = getTodayKey();
  return {
    version: CURRENT_VERSION,
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    prioritiesByDate:
      parsed.prioritiesByDate && typeof parsed.prioritiesByDate === 'object'
        ? parsed.prioritiesByDate
        : {},
    habits: Array.isArray(parsed.habits) ? parsed.habits : [],
    checkInsByDate:
      parsed.checkInsByDate && typeof parsed.checkInsByDate === 'object'
        ? parsed.checkInsByDate
        : {},
    journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
    inboxItems: Array.isArray(parsed.inboxItems) ? parsed.inboxItems : [],
    timeBlocks: Array.isArray(parsed.timeBlocks)
      ? parsed.timeBlocks
      : createSeedTimeBlocks(today),
    dayTemplates: Array.isArray(parsed.dayTemplates)
      ? parsed.dayTemplates
      : createSeedDayTemplates(),
    longTermGoals: Array.isArray(parsed.longTermGoals)
      ? parsed.longTermGoals
      : createSeedLongTermGoals(today),
    finance: hydrateFinanceData(parsed.finance, today),
    health: hydrateHealthData(parsed.health, today),
    reading: hydrateReadingData(parsed.reading, today),
    skills: hydrateSkillsData(parsed.skills, today),
    projects: hydrateProjectsData(parsed.projects, today),
    review: hydrateReviewData(parsed.review, today),
    lifeAdmin: hydrateLifeAdminData(parsed.lifeAdmin, today),
    workspaceConfig: hydrateWorkspaceConfig(parsed.workspaceConfig),
    customTrackers: hydrateCustomTrackers(parsed.customTrackers, today),
    futureLetters: hydrateFutureLetters(parsed.futureLetters, today),
    legacyVault: hydrateLegacyVaultState(parsed.legacyVault),
    appearance: parsed.appearance
      ? hydrateAppearanceSettings(parsed.appearance)
      : loadCachedAppearance() ?? createDefaultAppearanceSettings(),
  };
}

export function loadLifeData(): LifeData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<LifeData>;
    return hydrateLifeData(parsed);
  } catch {
    return createSeedData();
  }
}

export function saveLifeData(data: LifeData): void {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota errors; IndexedDB is the primary persistent store
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // fallback
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

export interface ParsedBackupPayload {
  data: LifeData;
  mediaBundle?: Record<string, MediaAssetRecord>;
}

/** Parses a backup JSON payload (including optional IndexedDB __mediaBundle) */
export function parseImportedBackup(jsonText: string): ParsedBackupPayload | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<LifeData> & {
      __mediaBundle?: Record<string, MediaAssetRecord>;
    };
    if (!parsed || typeof parsed !== 'object') return null;
    if (
      !Array.isArray(parsed.goals) ||
      !Array.isArray(parsed.habits) ||
      !Array.isArray(parsed.journalEntries)
    ) {
      return null;
    }
    const today = getTodayKey();
    const data: LifeData = {
      version: CURRENT_VERSION,
      goals: parsed.goals,
      prioritiesByDate:
        parsed.prioritiesByDate && typeof parsed.prioritiesByDate === 'object'
          ? parsed.prioritiesByDate
          : {},
      habits: parsed.habits,
      checkInsByDate:
        parsed.checkInsByDate && typeof parsed.checkInsByDate === 'object'
          ? parsed.checkInsByDate
          : {},
      journalEntries: parsed.journalEntries,
      inboxItems: Array.isArray(parsed.inboxItems) ? parsed.inboxItems : [],
      timeBlocks: Array.isArray(parsed.timeBlocks) ? parsed.timeBlocks : [],
      dayTemplates: Array.isArray(parsed.dayTemplates) ? parsed.dayTemplates : [],
      longTermGoals: Array.isArray(parsed.longTermGoals) ? parsed.longTermGoals : [],
      finance: parsed.finance
        ? hydrateFinanceData(parsed.finance, today)
        : createEmptyFinanceData(),
      health: parsed.health
        ? hydrateHealthData(parsed.health, today)
        : createEmptyHealthData(),
      reading: parsed.reading
        ? hydrateReadingData(parsed.reading, today)
        : createEmptyReadingData(),
      skills: parsed.skills
        ? hydrateSkillsData(parsed.skills, today)
        : createEmptySkillsData(),
      projects: parsed.projects
        ? hydrateProjectsData(parsed.projects, today)
        : createEmptyProjectsData(),
      review: parsed.review
        ? hydrateReviewData(parsed.review, today)
        : createEmptyReviewData(),
      lifeAdmin: parsed.lifeAdmin
        ? hydrateLifeAdminData(parsed.lifeAdmin, today)
        : createEmptyLifeAdminData(),
      workspaceConfig: hydrateWorkspaceConfig(parsed.workspaceConfig),
      customTrackers: Array.isArray(parsed.customTrackers)
        ? hydrateCustomTrackers(parsed.customTrackers, today)
        : [],
      futureLetters: Array.isArray(parsed.futureLetters)
        ? hydrateFutureLetters(parsed.futureLetters, today)
        : [],
      legacyVault: hydrateLegacyVaultState(parsed.legacyVault),
      appearance: parsed.appearance
        ? hydrateAppearanceSettings(parsed.appearance)
        : createDefaultAppearanceSettings(),
    };
    return {
      data,
      mediaBundle:
        parsed.__mediaBundle && typeof parsed.__mediaBundle === 'object'
          ? parsed.__mediaBundle
          : undefined,
    };
  } catch {
    return null;
  }
}

/** Validates an imported JSON payload before hydrating state */
export function parseImportedLifeData(jsonText: string): LifeData | null {
  const result = parseImportedBackup(jsonText);
  return result ? result.data : null;
}
