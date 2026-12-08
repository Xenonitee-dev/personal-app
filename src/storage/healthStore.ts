import type {
  FitnessGoal,
  HealthData,
  HealthRecord,
  WorkoutLog,
} from '../types/life';

function parseLocalNoon(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function toDateKeyLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftDays(dateKey: string, delta: number): string {
  const d = parseLocalNoon(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKeyLocal(d);
}

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

/** Calculates sleep duration in hours from HH:MM bedtime and wakeTime (supports crossing midnight) */
export function computeSleepHours(bedtime: string, wakeTime: string): number {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if (!Number.isFinite(bh) || !Number.isFinite(wh)) return 0;
  const bedMins = bh * 60 + (bm || 0);
  const wakeMins = wh * 60 + (wm || 0);
  let diff = wakeMins - bedMins;
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
}

/** Computes 0..100 progress percentage for both increase (e.g. bench 60->80) and decrease (e.g. 74->68) goals */
export function computeFitnessGoalProgress(goal: FitnessGoal): number {
  const { startValue, currentValue, targetValue } = goal;
  if (targetValue === startValue) {
    return currentValue >= targetValue ? 100 : 0;
  }
  const ratio = (currentValue - startValue) / (targetValue - startValue);
  return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}

/** Computes total lifted volume (sets * reps * weightKg) for a strength workout */
export function getWorkoutVolume(workout: WorkoutLog): number {
  if (workout.weightKg <= 0 || workout.sets <= 0 || workout.reps <= 0) return 0;
  return Math.round(workout.sets * workout.reps * workout.weightKg);
}

/**
 * Returns true if a HealthRecord reminder occurs on targetDateKey (YYYY-MM-DD).
 * Respects showOnCalendar flag when onlyCalendarVisible is true.
 */
export function isHealthRecordOnDate(
  record: HealthRecord,
  targetDateKey: string,
  onlyCalendarVisible = true
): boolean {
  if (onlyCalendarVisible && !record.showOnCalendar) return false;
  if (!record.date) return false;

  if (record.frequency === 'once') {
    return record.date === targetDateKey;
  }

  // Recurring reminders start on or after their anchor date
  if (targetDateKey < record.date) return false;

  if (record.frequency === 'daily') return true;

  const anchor = parseLocalNoon(record.date);
  const target = parseLocalNoon(targetDateKey);

  if (record.frequency === 'weekly') {
    return anchor.getDay() === target.getDay();
  }

  if (record.frequency === 'monthly') {
    const maxDay = getDaysInMonth(target.getFullYear(), target.getMonth());
    const clampedDay = Math.min(anchor.getDate(), maxDay);
    return target.getDate() === clampedDay;
  }

  // yearly
  if (anchor.getMonth() !== target.getMonth()) return false;
  const maxDay = getDaysInMonth(target.getFullYear(), target.getMonth());
  return target.getDate() === Math.min(anchor.getDate(), maxDay);
}

export function getHealthRecordsForDate(
  records: HealthRecord[],
  dateKey: string
): HealthRecord[] {
  const kindOrder: Record<HealthRecord['kind'], number> = {
    appointment: 0,
    checkup: 1,
    vaccination: 2,
    medication: 3,
  };
  return records
    .filter((r) => isHealthRecordOnDate(r, dateKey, true))
    .sort((a, b) => {
      if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
      return kindOrder[a.kind] - kindOrder[b.kind];
    });
}

export function getHealthFrequencyLabel(record: HealthRecord): string {
  switch (record.frequency) {
    case 'daily':
      return 'Daily';
    case 'weekly':
      return 'Weekly';
    case 'monthly':
      return 'Monthly';
    case 'yearly':
      return 'Yearly';
    default:
      return 'One-time';
  }
}

export function createEmptyHealthData(): HealthData {
  return {
    waterGoalMl: 2500,
    waterByDate: {},
    sleepByDate: {},
    workouts: [],
    measurements: [],
    mealNotes: [],
    fitnessGoals: [],
    records: [],
  };
}

export function createSeedHealthData(todayKey: string): HealthData {
  const now = new Date().toISOString();
  const d1 = shiftDays(todayKey, -1);
  const d2 = shiftDays(todayKey, -2);
  const d3 = shiftDays(todayKey, -3);
  const d4 = shiftDays(todayKey, -4);
  const d5 = shiftDays(todayKey, -5);
  const d6 = shiftDays(todayKey, -6);
  const d14 = shiftDays(todayKey, -14);
  const d28 = shiftDays(todayKey, -28);
  const d42 = shiftDays(todayKey, -42);
  const d56 = shiftDays(todayKey, -56);
  const next2 = shiftDays(todayKey, 2);
  const next6 = shiftDays(todayKey, 6);
  const next14 = shiftDays(todayKey, 14);

  return {
    waterGoalMl: 2500,
    waterByDate: {
      [d6]: 2250,
      [d5]: 2500,
      [d4]: 2000,
      [d3]: 2750,
      [d2]: 2500,
      [d1]: 2250,
      [todayKey]: 1500,
    },
    sleepByDate: {
      [d6]: {
        date: d6,
        bedtime: '23:00',
        wakeTime: '06:30',
        hours: 7.5,
        quality: 4,
        note: 'Deep sleep after evening walk',
        updatedAt: now,
      },
      [d5]: {
        date: d5,
        bedtime: '23:30',
        wakeTime: '06:15',
        hours: 6.8,
        quality: 3,
        note: 'Stayed up reading',
        updatedAt: now,
      },
      [d4]: {
        date: d4,
        bedtime: '22:45',
        wakeTime: '06:30',
        hours: 7.8,
        quality: 4,
        note: 'Woke up clear before alarm',
        updatedAt: now,
      },
      [d3]: {
        date: d3,
        bedtime: '23:15',
        wakeTime: '06:30',
        hours: 7.3,
        quality: 4,
        note: 'Steady recovery night',
        updatedAt: now,
      },
      [d2]: {
        date: d2,
        bedtime: '00:00',
        wakeTime: '06:30',
        hours: 6.5,
        quality: 2,
        note: 'Late screen time',
        updatedAt: now,
      },
      [d1]: {
        date: d1,
        bedtime: '22:30',
        wakeTime: '06:30',
        hours: 8.0,
        quality: 5,
        note: 'Restorative full cycle',
        updatedAt: now,
      },
      [todayKey]: {
        date: todayKey,
        bedtime: '22:50',
        wakeTime: '06:25',
        hours: 7.6,
        quality: 4,
        note: 'Consistent wake time, no caffeine after 2 PM',
        updatedAt: now,
      },
    },
    workouts: [
      {
        id: 'wrk_1',
        date: todayKey,
        exercise: 'Barbell Back Squat',
        category: 'Strength',
        sets: 4,
        reps: 6,
        weightKg: 82.5,
        durationMin: 25,
        note: 'Controlled eccentric, felt solid on last set',
        createdAt: now,
      },
      {
        id: 'wrk_2',
        date: todayKey,
        exercise: 'Weighted Pull-Ups',
        category: 'Strength',
        sets: 3,
        reps: 8,
        weightKg: 10,
        durationMin: 15,
        note: 'Full dead hang each rep',
        createdAt: now,
      },
      {
        id: 'wrk_3',
        date: d1,
        exercise: 'Zone 2 Tempo Run (5.5 km)',
        category: 'Cardio',
        sets: 1,
        reps: 1,
        weightKg: 0,
        durationMin: 34,
        note: 'Avg HR 142 bpm, smooth breathing',
        createdAt: now,
      },
      {
        id: 'wrk_4',
        date: d2,
        exercise: 'Dumbbell Incline Press',
        category: 'Strength',
        sets: 4,
        reps: 10,
        weightKg: 24,
        durationMin: 20,
        note: 'Per hand, 90s rest',
        createdAt: now,
      },
      {
        id: 'wrk_5',
        date: d3,
        exercise: 'Hip & Thoracic Mobility Flow',
        category: 'Mobility',
        sets: 3,
        reps: 10,
        weightKg: 0,
        durationMin: 20,
        note: '90/90 transitions and deep squat holds',
        createdAt: now,
      },
    ],
    measurements: [
      {
        id: 'meas_1',
        date: d56,
        weightKg: 74.6,
        waistCm: 84.5,
        chestCm: 97.5,
        armsCm: 34.2,
        hipsCm: 96.0,
        bodyFatPct: 18.8,
        note: 'Baseline start of training block',
        createdAt: now,
      },
      {
        id: 'meas_2',
        date: d42,
        weightKg: 73.8,
        waistCm: 83.6,
        chestCm: 98.0,
        armsCm: 34.5,
        hipsCm: 95.6,
        bodyFatPct: 18.1,
        note: 'Consistent 4x weekly workouts',
        createdAt: now,
      },
      {
        id: 'meas_3',
        date: d28,
        weightKg: 72.9,
        waistCm: 82.4,
        chestCm: 98.4,
        armsCm: 34.8,
        hipsCm: 95.1,
        bodyFatPct: 17.4,
        note: 'Energy steadier with 7.5h sleep',
        createdAt: now,
      },
      {
        id: 'meas_4',
        date: d14,
        weightKg: 72.2,
        waistCm: 81.5,
        chestCm: 98.8,
        armsCm: 35.1,
        hipsCm: 94.8,
        bodyFatPct: 16.9,
        note: 'Morning fasted check-in',
        createdAt: now,
      },
      {
        id: 'meas_5',
        date: todayKey,
        weightKg: 71.5,
        waistCm: 80.8,
        chestCm: 99.1,
        armsCm: 35.4,
        hipsCm: 94.5,
        bodyFatPct: 16.3,
        note: 'Strong lifts, leaner waist',
        createdAt: now,
      },
    ],
    mealNotes: [
      {
        id: 'meal_1',
        date: todayKey,
        mealType: 'Breakfast',
        time: '07:45',
        title: '3 eggs, sourdough toast, sautéed spinach & black coffee',
        calories: 520,
        proteinG: 32,
        note: 'High protein start, felt full until lunch',
        createdAt: now,
      },
      {
        id: 'meal_2',
        date: todayKey,
        mealType: 'Lunch',
        time: '12:30',
        title: 'Grilled chicken bowl with brown rice, roasted broccoli & avocado',
        calories: 690,
        proteinG: 48,
        note: 'Post-workout recovery meal',
        createdAt: now,
      },
      {
        id: 'meal_3',
        date: todayKey,
        mealType: 'Snack',
        time: '16:15',
        title: 'Greek yogurt with banana & toasted almonds',
        calories: 280,
        proteinG: 19,
        note: 'Prevented late-afternoon slump',
        createdAt: now,
      },
    ],
    fitnessGoals: [
      {
        id: 'fg_1',
        title: 'Reach target body weight',
        unit: 'kg',
        startValue: 74.6,
        currentValue: 71.5,
        targetValue: 69.5,
        targetDate: shiftDays(todayKey, 60),
        note: 'Steady lean recomposition without crash dieting',
        createdAt: now,
      },
      {
        id: 'fg_2',
        title: 'Barbell Back Squat 100 kg working set',
        unit: 'kg',
        startValue: 70,
        currentValue: 82.5,
        targetValue: 100,
        targetDate: shiftDays(todayKey, 90),
        note: 'Progressive overload +2.5 kg every 2 weeks',
        createdAt: now,
      },
      {
        id: 'fg_3',
        title: 'Trim waist measurement to 78 cm',
        unit: 'cm',
        startValue: 84.5,
        currentValue: 80.8,
        targetValue: 78.0,
        targetDate: shiftDays(todayKey, 75),
        note: 'Paired with daily walking and whole foods',
        createdAt: now,
      },
    ],
    records: [
      {
        id: 'hrec_1',
        kind: 'medication',
        title: 'Vitamin D3 + Magnesium Glycinate',
        provider: 'Daily Supplement Stack',
        details: '2000 IU D3 morning · 200 mg Mg evening',
        date: d6,
        time: '08:00',
        frequency: 'daily',
        showOnCalendar: true,
        completedDates: [d2, d1],
        note: 'Take D3 with breakfast fat',
        createdAt: now,
      },
      {
        id: 'hrec_2',
        kind: 'appointment',
        title: 'Dental Cleaning & Checkup',
        provider: 'Dr. Santos · City Dental Clinic',
        details: '6-month prophylaxis & exam',
        date: next2,
        time: '10:30',
        frequency: 'once',
        showOnCalendar: true,
        completedDates: [],
        note: 'Arrive 10 minutes early with HMO card',
        createdAt: now,
      },
      {
        id: 'hrec_3',
        kind: 'checkup',
        title: 'Annual Blood Panel & Physical Exam',
        provider: 'St. Luke Medical Diagnostics',
        details: 'CBC, lipid profile, fasting glucose, HbA1c',
        date: next6,
        time: '07:30',
        frequency: 'yearly',
        showOnCalendar: true,
        completedDates: [],
        note: '10-hour overnight fast required (water allowed)',
        createdAt: now,
      },
      {
        id: 'hrec_4',
        kind: 'vaccination',
        title: 'Annual Quadrivalent Flu Shot',
        provider: 'Community Health Clinic',
        details: 'Seasonal influenza immunization',
        date: next14,
        time: '14:00',
        frequency: 'yearly',
        showOnCalendar: true,
        completedDates: [],
        note: 'Bring digital immunization card',
        createdAt: now,
      },
    ],
  };
}

export function hydrateHealthData(
  raw: Partial<HealthData> | undefined,
  todayKey: string
): HealthData {
  if (!raw || typeof raw !== 'object') {
    return createSeedHealthData(todayKey);
  }
  return {
    waterGoalMl:
      typeof raw.waterGoalMl === 'number' && Number.isFinite(raw.waterGoalMl) && raw.waterGoalMl > 0
        ? raw.waterGoalMl
        : 2500,
    waterByDate:
      raw.waterByDate && typeof raw.waterByDate === 'object' ? raw.waterByDate : {},
    sleepByDate:
      raw.sleepByDate && typeof raw.sleepByDate === 'object' ? raw.sleepByDate : {},
    workouts: Array.isArray(raw.workouts) ? raw.workouts : [],
    measurements: Array.isArray(raw.measurements) ? raw.measurements : [],
    mealNotes: Array.isArray(raw.mealNotes) ? raw.mealNotes : [],
    fitnessGoals: Array.isArray(raw.fitnessGoals) ? raw.fitnessGoals : [],
    records: Array.isArray(raw.records) ? raw.records : [],
  };
}
