import type {
  CoreValueItem,
  DecisionCategory,
  DecisionLogEntry,
  DecisionVerdict,
  JournalEntry,
  LearnedLessonItem,
  LessonCategory,
  LifeData,
  LifeMilestone,
  LifeWheelArea,
  MonthlyReviewEntry,
  PrincipleItem,
  ReviewData,
  TimelineCategory,
  WeeklyReviewEntry,
  YearlyReviewEntry,
} from '../types/life';
import { getMonthKey } from './financeStore';

export const DEFAULT_LIFE_WHEEL_AREAS: LifeWheelArea[] = [
  { id: 'health', label: 'Health' },
  { id: 'money', label: 'Money' },
  { id: 'career', label: 'Career' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'learning', label: 'Learning' },
  { id: 'fun', label: 'Fun & Rest' },
  { id: 'environment', label: 'Environment' },
  { id: 'purpose', label: 'Purpose' },
];

export const TIMELINE_CATEGORIES: TimelineCategory[] = [
  'Career',
  'Health',
  'Personal',
  'Relationships',
  'Learning',
  'Finance',
  'Travel',
  'Creative',
];

export const DECISION_CATEGORIES: DecisionCategory[] = [
  'Career',
  'Finance',
  'Health',
  'Relationships',
  'Projects',
  'Personal',
];

export const DECISION_VERDICTS: { id: DecisionVerdict; label: string }[] = [
  { id: 'pending', label: 'Pending Review' },
  { id: 'right-call', label: 'Right Call' },
  { id: 'mixed', label: 'Mixed Outcome' },
  { id: 'would-change', label: 'Would Change' },
];

export const LESSON_CATEGORIES: LessonCategory[] = [
  'Life',
  'Work',
  'Money',
  'Health',
  'Relationships',
  'Mindset',
  'Craft',
];

export const PRINCIPLE_CATEGORIES: string[] = [
  'Focus',
  'Decisions',
  'Relationships',
  'Money',
  'Health',
  'Craft',
  'Character',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function shiftKey(dateKey: string, deltaDays: number): string {
  const d = parseKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toDateKey(d);
}

function habitDueOnDate(
  habit: { schedule: string; customDays: number[] },
  dateKey: string
): boolean {
  const dow = parseKey(dateKey).getDay();
  if (habit.schedule === 'daily') return true;
  if (habit.schedule === 'weekdays') return dow >= 1 && dow <= 5;
  return Array.isArray(habit.customDays) && habit.customDays.includes(dow);
}

/** Returns Monday YYYY-MM-DD for the ISO week containing dateKey */
export function getWeekStartMonday(dateKey: string): string {
  const d = parseKey(dateKey);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diffToMonday);
  return toDateKey(d);
}

export function getWeekDateKeys(weekStartMonday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => shiftKey(weekStartMonday, i));
}

export function shiftWeekKey(weekStartMonday: string, deltaWeeks: number): string {
  return shiftKey(weekStartMonday, deltaWeeks * 7);
}

export function formatWeekRangeLabel(weekStartMonday: string): string {
  const start = parseKey(weekStartMonday);
  const end = parseKey(shiftKey(weekStartMonday, 6));
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  if (sameMonth) {
    return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

export function getMonthDateKeys(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const year = y || 2026;
  const monthIdx = (m || 1) - 1;
  const days = new Date(year, monthIdx + 1, 0).getDate();
  return Array.from({ length: days }, (_, i) => `${year}-${pad2(monthIdx + 1)}-${pad2(i + 1)}`);
}

export interface WeeklySummaryMetrics {
  weekStart: string;
  weekEnd: string;
  days: string[];
  habitDueCount: number;
  habitCompletedCount: number;
  habitCompletionPct: number;
  habitBreakdown: { id: string; name: string; done: number; due: number; pct: number }[];
  totalSpent: number;
  totalIncome: number;
  netCashflow: number;
  topSpendingCategory: { name: string; amount: number } | null;
  workoutCount: number;
  workoutMinutes: number;
  workoutCategories: Record<string, number>;
  pagesRead: number;
  readingDays: number;
  booksTouched: string[];
  avgMood: number | null;
  avgEnergy: number | null;
  checkInCount: number;
  dailyMoodSeries: {
    date: string;
    dayLabel: string;
    mood: number | null;
    energy: number | null;
  }[];
  journalHighlights: JournalEntry[];
  goalsDone: number;
  goalsTotal: number;
}

const SHORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function computeWeeklySummary(
  data: LifeData,
  weekStartMonday: string
): WeeklySummaryMetrics {
  const days = getWeekDateKeys(weekStartMonday);
  const daySet = new Set(days);
  const weekEnd = days[6];

  // Habits
  let habitDueCount = 0;
  let habitCompletedCount = 0;
  const habitBreakdown = data.habits.map((h) => {
    let due = 0;
    let done = 0;
    for (const d of days) {
      if (habitDueOnDate(h, d)) {
        due += 1;
        if (h.completedDates.includes(d)) done += 1;
      }
    }
    habitDueCount += due;
    habitCompletedCount += done;
    return {
      id: h.id,
      name: h.name,
      done,
      due,
      pct: due > 0 ? Math.round((done / due) * 100) : 0,
    };
  });
  const habitCompletionPct =
    habitDueCount > 0 ? Math.round((habitCompletedCount / habitDueCount) * 100) : 0;

  // Finance
  let totalSpent = 0;
  let totalIncome = 0;
  const spentByCategory: Record<string, number> = {};
  for (const tx of data.finance.transactions) {
    if (!daySet.has(tx.date)) continue;
    if (tx.type === 'expense') {
      totalSpent += tx.amount;
      spentByCategory[tx.categoryId] = (spentByCategory[tx.categoryId] ?? 0) + tx.amount;
    } else {
      totalIncome += tx.amount;
    }
  }
  let topSpendingCategory: { name: string; amount: number } | null = null;
  for (const [catId, amount] of Object.entries(spentByCategory)) {
    if (!topSpendingCategory || amount > topSpendingCategory.amount) {
      const cat = data.finance.budgetCategories.find((c) => c.id === catId);
      topSpendingCategory = { name: cat?.name ?? 'Other', amount };
    }
  }

  // Workouts
  let workoutCount = 0;
  let workoutMinutes = 0;
  const workoutCategories: Record<string, number> = {};
  for (const w of data.health.workouts) {
    if (!daySet.has(w.date)) continue;
    workoutCount += 1;
    workoutMinutes += w.durationMin;
    workoutCategories[w.category] = (workoutCategories[w.category] ?? 0) + 1;
  }

  // Reading
  let pagesRead = 0;
  const readingDaySet = new Set<string>();
  const bookTitles = new Set<string>();
  for (const book of data.reading.books) {
    for (const log of book.pagesLog) {
      if (!daySet.has(log.date)) continue;
      pagesRead += log.pagesRead;
      if (log.pagesRead > 0) {
        readingDaySet.add(log.date);
        bookTitles.add(book.title);
      }
    }
  }

  // Mood & Energy
  let moodSum = 0;
  let energySum = 0;
  let checkInCount = 0;
  const dailyMoodSeries = days.map((date, idx) => {
    const ci = data.checkInsByDate[date];
    if (ci) {
      moodSum += ci.mood;
      energySum += ci.energy;
      checkInCount += 1;
    }
    return {
      date,
      dayLabel: SHORT_WEEKDAYS[idx] ?? '',
      mood: ci ? ci.mood : null,
      energy: ci ? ci.energy : null,
    };
  });

  // Journal highlights
  const journalHighlights = data.journalEntries
    .filter((e) => daySet.has(e.date))
    .sort((a, b) => b.date.localeCompare(a.date));

  // Goals
  const weekGoals = data.goals.filter((g) => !g.archived && daySet.has(g.date));
  const goalsDone = weekGoals.filter((g) => g.completed).length;

  return {
    weekStart: weekStartMonday,
    weekEnd,
    days,
    habitDueCount,
    habitCompletedCount,
    habitCompletionPct,
    habitBreakdown,
    totalSpent,
    totalIncome,
    netCashflow: totalIncome - totalSpent,
    topSpendingCategory,
    workoutCount,
    workoutMinutes,
    workoutCategories,
    pagesRead,
    readingDays: readingDaySet.size,
    booksTouched: Array.from(bookTitles),
    avgMood: checkInCount > 0 ? Math.round((moodSum / checkInCount) * 10) / 10 : null,
    avgEnergy: checkInCount > 0 ? Math.round((energySum / checkInCount) * 10) / 10 : null,
    checkInCount,
    dailyMoodSeries,
    journalHighlights,
    goalsDone,
    goalsTotal: weekGoals.length,
  };
}

export interface MonthlySummaryMetrics {
  monthKey: string;
  habitCompletedCount: number;
  habitDueCount: number;
  habitCompletionPct: number;
  totalSpent: number;
  totalIncome: number;
  netCashflow: number;
  workoutCount: number;
  workoutMinutes: number;
  pagesRead: number;
  booksFinished: number;
  avgMood: number | null;
  journalCount: number;
  skillPracticeMinutes: number;
  goalsDone: number;
}

export function computeMonthlySummary(
  data: LifeData,
  monthKey: string
): MonthlySummaryMetrics {
  const days = getMonthDateKeys(monthKey);
  const todayKey = toDateKey(new Date());
  // Don't count future days in the current month against habit due count
  const elapsedDays = days.filter((d) => d <= todayKey);
  const evalDays = elapsedDays.length > 0 ? elapsedDays : days;

  let habitDueCount = 0;
  let habitCompletedCount = 0;
  for (const h of data.habits) {
    for (const d of evalDays) {
      if (habitDueOnDate(h, d)) {
        habitDueCount += 1;
        if (h.completedDates.includes(d)) habitCompletedCount += 1;
      }
    }
  }

  let totalSpent = 0;
  let totalIncome = 0;
  for (const tx of data.finance.transactions) {
    if (getMonthKey(tx.date) !== monthKey) continue;
    if (tx.type === 'expense') totalSpent += tx.amount;
    else totalIncome += tx.amount;
  }

  let workoutCount = 0;
  let workoutMinutes = 0;
  for (const w of data.health.workouts) {
    if (getMonthKey(w.date) !== monthKey) continue;
    workoutCount += 1;
    workoutMinutes += w.durationMin;
  }

  let pagesRead = 0;
  let booksFinished = 0;
  for (const b of data.reading.books) {
    if (b.dateFinished && getMonthKey(b.dateFinished) === monthKey) {
      booksFinished += 1;
    }
    for (const log of b.pagesLog) {
      if (getMonthKey(log.date) === monthKey) pagesRead += log.pagesRead;
    }
  }

  let moodSum = 0;
  let moodCount = 0;
  for (const [date, ci] of Object.entries(data.checkInsByDate)) {
    if (getMonthKey(date) === monthKey) {
      moodSum += ci.mood;
      moodCount += 1;
    }
  }

  const journalCount = data.journalEntries.filter(
    (e) => getMonthKey(e.date) === monthKey
  ).length;

  let skillPracticeMinutes = 0;
  for (const sk of data.skills.skills) {
    for (const log of sk.practiceLogs) {
      if (getMonthKey(log.date) === monthKey) skillPracticeMinutes += log.durationMinutes;
    }
  }

  const goalsDone = data.goals.filter(
    (g) => !g.archived && g.completed && getMonthKey(g.date) === monthKey
  ).length;

  return {
    monthKey,
    habitCompletedCount,
    habitDueCount,
    habitCompletionPct:
      habitDueCount > 0 ? Math.round((habitCompletedCount / habitDueCount) * 100) : 0,
    totalSpent,
    totalIncome,
    netCashflow: totalIncome - totalSpent,
    workoutCount,
    workoutMinutes,
    pagesRead,
    booksFinished,
    avgMood: moodCount > 0 ? Math.round((moodSum / moodCount) * 10) / 10 : null,
    journalCount,
    skillPracticeMinutes,
    goalsDone,
  };
}

export interface YearlyMonthDatum {
  monthIndex: number; // 0..11
  monthKey: string;
  label: string;
  habitsDone: number;
  pagesRead: number;
  workouts: number;
  spent: number;
  avgMood: number | null;
}

export interface YearlySummaryMetrics {
  year: number;
  habitCompletedCount: number;
  workoutCount: number;
  workoutMinutes: number;
  pagesRead: number;
  booksFinished: number;
  totalIncome: number;
  totalSpent: number;
  netSavings: number;
  skillPracticeHours: number;
  projectsLaunched: number;
  journalCount: number;
  avgMood: number | null;
  avgLifeWheelScore: number | null;
  milestonesCount: number;
  decisionsCount: number;
  lessonsCount: number;
  monthlyBreakdown: YearlyMonthDatum[];
}

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function computeYearlySummary(data: LifeData, year: number): YearlySummaryMetrics {
  const yearPrefix = `${year}-`;
  const monthlyBreakdown: YearlyMonthDatum[] = MONTH_SHORT_NAMES.map((label, idx) => ({
    monthIndex: idx,
    monthKey: `${year}-${pad2(idx + 1)}`,
    label,
    habitsDone: 0,
    pagesRead: 0,
    workouts: 0,
    spent: 0,
    avgMood: null,
  }));

  const monthMoodSums = new Array(12).fill(0);
  const monthMoodCounts = new Array(12).fill(0);

  let habitCompletedCount = 0;
  for (const h of data.habits) {
    for (const d of h.completedDates) {
      if (!d.startsWith(yearPrefix)) continue;
      habitCompletedCount += 1;
      const mIdx = parseInt(d.slice(5, 7), 10) - 1;
      if (mIdx >= 0 && mIdx < 12) monthlyBreakdown[mIdx].habitsDone += 1;
    }
  }

  let workoutCount = 0;
  let workoutMinutes = 0;
  for (const w of data.health.workouts) {
    if (!w.date.startsWith(yearPrefix)) continue;
    workoutCount += 1;
    workoutMinutes += w.durationMin;
    const mIdx = parseInt(w.date.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) monthlyBreakdown[mIdx].workouts += 1;
  }

  let pagesRead = 0;
  let booksFinished = 0;
  for (const b of data.reading.books) {
    if (b.dateFinished && b.dateFinished.startsWith(yearPrefix)) booksFinished += 1;
    for (const log of b.pagesLog) {
      if (!log.date.startsWith(yearPrefix)) continue;
      pagesRead += log.pagesRead;
      const mIdx = parseInt(log.date.slice(5, 7), 10) - 1;
      if (mIdx >= 0 && mIdx < 12) monthlyBreakdown[mIdx].pagesRead += log.pagesRead;
    }
  }

  let totalIncome = 0;
  let totalSpent = 0;
  for (const tx of data.finance.transactions) {
    if (!tx.date.startsWith(yearPrefix)) continue;
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalSpent += tx.amount;
      const mIdx = parseInt(tx.date.slice(5, 7), 10) - 1;
      if (mIdx >= 0 && mIdx < 12) monthlyBreakdown[mIdx].spent += tx.amount;
    }
  }

  let totalSkillMins = 0;
  for (const sk of data.skills.skills) {
    for (const log of sk.practiceLogs) {
      if (log.date.startsWith(yearPrefix)) totalSkillMins += log.durationMinutes;
    }
  }

  let moodSum = 0;
  let moodCount = 0;
  for (const [date, ci] of Object.entries(data.checkInsByDate)) {
    if (!date.startsWith(yearPrefix)) continue;
    moodSum += ci.mood;
    moodCount += 1;
    const mIdx = parseInt(date.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      monthMoodSums[mIdx] += ci.mood;
      monthMoodCounts[mIdx] += 1;
    }
  }
  for (let i = 0; i < 12; i += 1) {
    if (monthMoodCounts[i] > 0) {
      monthlyBreakdown[i].avgMood =
        Math.round((monthMoodSums[i] / monthMoodCounts[i]) * 10) / 10;
    }
  }

  const projectsLaunched = data.projects.items.filter(
    (p) => !p.archived && p.stage === 'launched' && p.updatedAt.startsWith(yearPrefix)
  ).length;

  const journalCount = data.journalEntries.filter((e) => e.date.startsWith(yearPrefix)).length;

  // Average Life Wheel score across all Monthly Reviews logged in this year
  let wheelSum = 0;
  let wheelCount = 0;
  for (const mr of Object.values(data.review.monthlyReviews)) {
    if (!mr.monthKey.startsWith(yearPrefix)) continue;
    const vals = Object.values(mr.scores).filter((v) => typeof v === 'number' && v > 0);
    if (vals.length > 0) {
      wheelSum += vals.reduce((a, b) => a + b, 0) / vals.length;
      wheelCount += 1;
    }
  }

  const milestonesCount = data.review.milestones.filter((m) =>
    m.date.startsWith(yearPrefix)
  ).length;
  const decisionsCount = data.review.decisions.filter((d) =>
    d.date.startsWith(yearPrefix)
  ).length;
  const lessonsCount = data.review.lessons.filter((l) => l.date.startsWith(yearPrefix)).length;

  return {
    year,
    habitCompletedCount,
    workoutCount,
    workoutMinutes,
    pagesRead,
    booksFinished,
    totalIncome,
    totalSpent,
    netSavings: totalIncome - totalSpent,
    skillPracticeHours: Math.round((totalSkillMins / 60) * 10) / 10,
    projectsLaunched,
    journalCount,
    avgMood: moodCount > 0 ? Math.round((moodSum / moodCount) * 10) / 10 : null,
    avgLifeWheelScore: wheelCount > 0 ? Math.round((wheelSum / wheelCount) * 10) / 10 : null,
    milestonesCount,
    decisionsCount,
    lessonsCount,
    monthlyBreakdown,
  };
}

export interface OnThisDayMemoryGroup {
  year: number;
  yearsAgo: number;
  entries: JournalEntry[];
}

export interface OnThisDayResult {
  monthDay: string; // MM-DD
  exactGroups: OnThisDayMemoryGroup[];
  todayEntries: JournalEntry[];
  sameWeekPastEntries: { entry: JournalEntry; yearsAgo: number }[];
  matchingMilestones: LifeMilestone[];
  matchingDecisions: DecisionLogEntry[];
  matchingLessons: LearnedLessonItem[];
  availableMonthDays: { monthDay: string; count: number; latestDate: string }[];
}

function dayOfYearApprox(month: number, day: number): number {
  const d = new Date(2024, month - 1, day, 12, 0, 0, 0);
  const start = new Date(2024, 0, 1, 12, 0, 0, 0);
  return Math.round((d.getTime() - start.getTime()) / 86400000);
}

export function computeOnThisDay(
  data: LifeData,
  monthDay: string,
  referenceYear: number
): OnThisDayResult {
  const [targetM, targetD] = monthDay.split('-').map(Number);
  const targetDoy = dayOfYearApprox(targetM || 1, targetD || 1);

  const byYear = new Map<number, JournalEntry[]>();
  const todayEntries: JournalEntry[] = [];
  const sameWeekPastEntries: { entry: JournalEntry; yearsAgo: number }[] = [];
  const mdMap = new Map<string, { count: number; latestDate: string }>();

  for (const entry of data.journalEntries) {
    if (!entry.date || entry.date.length < 10) continue;
    const ey = parseInt(entry.date.slice(0, 4), 10);
    const emd = entry.date.slice(5, 10);

    const prevMd = mdMap.get(emd);
    if (!prevMd || entry.date > prevMd.latestDate) {
      mdMap.set(emd, { count: (prevMd?.count ?? 0) + 1, latestDate: entry.date });
    } else {
      mdMap.set(emd, { count: prevMd.count + 1, latestDate: prevMd.latestDate });
    }

    if (emd === monthDay) {
      if (ey === referenceYear) {
        todayEntries.push(entry);
      } else if (ey < referenceYear) {
        const list = byYear.get(ey) ?? [];
        list.push(entry);
        byYear.set(ey, list);
      }
    } else if (ey < referenceYear) {
      const em = parseInt(entry.date.slice(5, 7), 10);
      const ed = parseInt(entry.date.slice(8, 10), 10);
      const doy = dayOfYearApprox(em || 1, ed || 1);
      const dist = Math.min(Math.abs(doy - targetDoy), 366 - Math.abs(doy - targetDoy));
      if (dist > 0 && dist <= 4) {
        sameWeekPastEntries.push({ entry, yearsAgo: referenceYear - ey });
      }
    }
  }

  const exactGroups: OnThisDayMemoryGroup[] = Array.from(byYear.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, entries]) => ({
      year,
      yearsAgo: referenceYear - year,
      entries,
    }));

  sameWeekPastEntries.sort((a, b) => b.entry.date.localeCompare(a.entry.date));

  const matchingMilestones = data.review.milestones
    .filter((m) => m.date.slice(5, 10) === monthDay)
    .sort((a, b) => b.date.localeCompare(a.date));

  const matchingDecisions = data.review.decisions
    .filter((d) => d.date.slice(5, 10) === monthDay)
    .sort((a, b) => b.date.localeCompare(a.date));

  const matchingLessons = data.review.lessons
    .filter((l) => l.date.slice(5, 10) === monthDay)
    .sort((a, b) => b.date.localeCompare(a.date));

  const availableMonthDays = Array.from(mdMap.entries())
    .map(([md, info]) => ({ monthDay: md, ...info }))
    .sort((a, b) => b.latestDate.localeCompare(a.latestDate));

  return {
    monthDay,
    exactGroups,
    todayEntries,
    sameWeekPastEntries,
    matchingMilestones,
    matchingDecisions,
    matchingLessons,
    availableMonthDays,
  };
}

export function createEmptyReviewData(): ReviewData {
  return {
    lifeWheelAreas: [...DEFAULT_LIFE_WHEEL_AREAS],
    weeklyReviews: {},
    monthlyReviews: {},
    yearlyReviews: {},
    milestones: [],
    decisions: [],
    values: [],
    principles: [],
    lessons: [],
  };
}

export function createSeedReviewData(today: string): ReviewData {
  const now = new Date().toISOString();
  const year = parseInt(today.slice(0, 4), 10) || 2026;
  const monthKey = today.slice(0, 7);
  const weekStart = getWeekStartMonday(today);
  const prevMonthDate = new Date(
    year,
    parseInt(today.slice(5, 7), 10) - 2,
    15,
    12,
    0,
    0,
    0
  );
  const prevMonthKey = `${prevMonthDate.getFullYear()}-${pad2(prevMonthDate.getMonth() + 1)}`;
  const monthDay = today.slice(5, 10);

  return {
    lifeWheelAreas: [...DEFAULT_LIFE_WHEEL_AREAS],
    weeklyReviews: {
      [weekStart]: {
        weekStart,
        wins: 'Kept morning deep work blocks unbroken on 4 out of 5 days and stayed on top of daily reading.',
        challenges: 'Late-afternoon context switching crept in mid-week when inbox items piled up.',
        lessons: 'A 10-minute shutdown ritual before dinner protects evening energy and sleep.',
        nextWeekFocus: 'Protect the 9–11 AM focus block and close financial review by Wednesday.',
        rating: 4,
        completed: false,
        updatedAt: now,
      },
    },
    monthlyReviews: {
      [monthKey]: {
        monthKey,
        scores: {
          health: 8,
          money: 7,
          career: 8,
          relationships: 7,
          learning: 9,
          fun: 6,
          environment: 7,
          purpose: 8,
        },
        highlights: 'Consistent workout rhythm and strong progress across reading & core skills.',
        focusAreaNote: 'Carve out unhurried weekend recreation and offline time with close friends.',
        keepStartStop:
          'Keep: Morning movement & reading.\nStart: Weekly Sunday walks.\nStop: Checking messages after 9 PM.',
        completed: false,
        updatedAt: now,
      },
      [prevMonthKey]: {
        monthKey: prevMonthKey,
        scores: {
          health: 7,
          money: 6,
          career: 7,
          relationships: 7,
          learning: 8,
          fun: 5,
          environment: 6,
          purpose: 7,
        },
        highlights: 'Built the monthly budgeting routine and shipped two personal milestones.',
        focusAreaNote: 'Improve sleep consistency and simplify evening schedule.',
        keepStartStop: 'Keep: Daily journaling.\nStart: Tracking workouts.\nStop: Overcommitting.',
        completed: true,
        updatedAt: now,
      },
    },
    yearlyReviews: {
      [String(year)]: {
        year,
        wordOfYear: 'Craft',
        proudMoments:
          'Built a steady personal operating system, strengthened health habits, and finished foundational books.',
        hardestLesson:
          'Saying yes to small low-impact obligations quietly steals the energy needed for meaningful work.',
        gratitude: 'Grateful for steady health, supportive friends, and quiet mornings to think.',
        nextYearVision:
          'Deepen mastery, expand financial runway, and stay deliberately present with family and friends.',
        completed: false,
        updatedAt: now,
      },
    },
    milestones: [
      {
        id: 'ms_life_1',
        title: 'Started daily personal life-tracking & reflection system',
        date: `${year}-01-12`,
        category: 'Personal',
        description:
          'Consolidated goals, habits, finances, health, reading, and journaling into one calm daily workspace.',
        reflection: 'Having one honest view of how I spend my days changed how I make decisions.',
        major: true,
        createdAt: now,
      },
      {
        id: 'ms_life_2',
        title: 'Completed first 6-month emergency savings buffer',
        date: `${year - 1}-09-18`,
        category: 'Finance',
        description: 'Automated monthly transfers until six full months of baseline expenses were liquid.',
        reflection: 'Financial calm creates better creative and career choices.',
        major: true,
        createdAt: now,
      },
      {
        id: 'ms_life_3',
        title: 'Ran first continuous 10K outdoors',
        date: `${year - 1}-${monthDay}`,
        category: 'Health',
        description: 'Trained three times a week for four months with steady pacing and mobility work.',
        reflection: 'Consistency beats heroic bursts every single time.',
        major: false,
        createdAt: now,
      },
      {
        id: 'ms_life_4',
        title: 'Shipped first independent software project',
        date: `${year - 2}-05-22`,
        category: 'Career',
        description: 'Designed, built, and published a small focused utility used by real people.',
        reflection: 'Finishing and shipping teaches ten times more than planning.',
        major: true,
        createdAt: now,
      },
    ],
    decisions: [
      {
        id: 'dec_1',
        title: 'Protect 9:00–11:00 AM daily as zero-meeting deep work',
        date: shiftKey(today, -32),
        category: 'Career',
        context: 'Mornings were getting fragmented by quick calls and reactive messages.',
        reasoning:
          'Two uninterrupted hours on high-leverage work produce more output than six scattered hours.',
        expectedOutcome: 'Faster project completion and lower end-of-day mental fatigue.',
        confidence: 5,
        reviewDate: shiftKey(today, -2),
        reviewed: true,
        reviewedAt: shiftKey(today, -1),
        actualOutcome:
          'Output rose noticeably and afternoon stress dropped. Occasional exceptions were easy to reschedule.',
        verdict: 'right-call',
        lessonExtracted: 'Guard your peak-energy window like an immovable appointment.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'dec_2',
        title: 'Automate 20% savings transfer on every payday',
        date: shiftKey(today, -14),
        category: 'Finance',
        context: 'Manual saving at month-end led to inconsistent contributions.',
        reasoning: 'Paying savings first removes willpower from the equation.',
        expectedOutcome: 'Predictable monthly reserve growth without feeling deprived.',
        confidence: 4,
        reviewDate: shiftKey(today, 16),
        reviewed: false,
        reviewedAt: null,
        actualOutcome: '',
        verdict: 'pending',
        lessonExtracted: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    values: [
      {
        id: 'val_1',
        name: 'Clarity over busyness',
        definition: 'Choose fewer, more meaningful commitments and give them full attention.',
        alignment: 4,
        createdAt: now,
      },
      {
        id: 'val_2',
        name: 'Honest craft',
        definition: 'Care about the details people feel even when they cannot name them.',
        alignment: 5,
        createdAt: now,
      },
      {
        id: 'val_3',
        name: 'Physical stewardship',
        definition: 'Treat sleep, movement, and nutrition as the foundation of everything else.',
        alignment: 4,
        createdAt: now,
      },
      {
        id: 'val_4',
        name: 'Unhurried presence',
        definition: 'Be genuinely where my feet are with the people who matter most.',
        alignment: 3,
        createdAt: now,
      },
    ],
    principles: [
      {
        id: 'prn_1',
        statement: 'Never miss twice on a core habit.',
        context: 'When a busy or sick day breaks a streak, bounce back gently the very next day.',
        category: 'Health',
        pinned: true,
        createdAt: now,
      },
      {
        id: 'prn_2',
        statement: 'Write down reasoning before big decisions so hindsight cannot rewrite memory.',
        context: 'Use the Decisions Log for career, money, and major project bets.',
        category: 'Decisions',
        pinned: true,
        createdAt: now,
      },
      {
        id: 'prn_3',
        statement: 'Default to "no" on obligations that crowd out deep work or rest.',
        context: 'Pause 24 hours before accepting any recurring commitment.',
        category: 'Focus',
        pinned: false,
        createdAt: now,
      },
    ],
    lessons: [
      {
        id: 'les_1',
        title: 'Energy management beats time management',
        details:
          'Two rested hours in the morning routinely outperform six exhausted hours late at night. Protect sleep and morning focus first.',
        category: 'Mindset',
        source: 'Personal reflection',
        date: shiftKey(today, -12),
        tags: ['energy', 'focus', 'rhythm'],
        pinned: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'les_2',
        title: 'Small defaults compound louder than rare breakthroughs',
        details:
          'Automated savings, 25 pages a day, and three workouts a week look ordinary in a week and transformative in a year.',
        category: 'Life',
        source: 'Yearly review',
        date: `${year - 1}-${monthDay}`,
        tags: ['compounding', 'habits'],
        pinned: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'les_3',
        title: 'Write to discover what you actually think',
        details:
          'Vague worries shrink the moment they are written down clearly with concrete next actions.',
        category: 'Craft',
        source: 'Daily Journal',
        date: shiftKey(today, -45),
        tags: ['writing', 'clarity'],
        pinned: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
  };
}

export function hydrateReviewData(raw: unknown, today: string): ReviewData {
  if (!raw || typeof raw !== 'object') {
    return createSeedReviewData(today);
  }
  const obj = raw as Partial<ReviewData>;

  const lifeWheelAreas: LifeWheelArea[] =
    Array.isArray(obj.lifeWheelAreas) && obj.lifeWheelAreas.length >= 3
      ? obj.lifeWheelAreas
          .filter(
            (a): a is LifeWheelArea =>
              Boolean(a && typeof a.id === 'string' && typeof a.label === 'string')
          )
          .map((a) => ({ id: a.id, label: a.label.trim() || 'Area' }))
      : [...DEFAULT_LIFE_WHEEL_AREAS];

  const weeklyReviews: Record<string, WeeklyReviewEntry> =
    obj.weeklyReviews && typeof obj.weeklyReviews === 'object' ? obj.weeklyReviews : {};
  const monthlyReviews: Record<string, MonthlyReviewEntry> =
    obj.monthlyReviews && typeof obj.monthlyReviews === 'object' ? obj.monthlyReviews : {};
  const yearlyReviews: Record<string, YearlyReviewEntry> =
    obj.yearlyReviews && typeof obj.yearlyReviews === 'object' ? obj.yearlyReviews : {};

  const milestones: LifeMilestone[] = Array.isArray(obj.milestones)
    ? obj.milestones.filter((m): m is LifeMilestone => Boolean(m && typeof m.id === 'string'))
    : [];
  const decisions: DecisionLogEntry[] = Array.isArray(obj.decisions)
    ? obj.decisions.filter((d): d is DecisionLogEntry => Boolean(d && typeof d.id === 'string'))
    : [];
  const values: CoreValueItem[] = Array.isArray(obj.values)
    ? obj.values.filter((v): v is CoreValueItem => Boolean(v && typeof v.id === 'string'))
    : [];
  const principles: PrincipleItem[] = Array.isArray(obj.principles)
    ? obj.principles.filter((p): p is PrincipleItem => Boolean(p && typeof p.id === 'string'))
    : [];
  const lessons: LearnedLessonItem[] = Array.isArray(obj.lessons)
    ? obj.lessons.filter((l): l is LearnedLessonItem => Boolean(l && typeof l.id === 'string'))
    : [];

  return {
    lifeWheelAreas,
    weeklyReviews,
    monthlyReviews,
    yearlyReviews,
    milestones,
    decisions,
    values,
    principles,
    lessons,
  };
}
