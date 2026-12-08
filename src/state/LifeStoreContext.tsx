import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccentPresetId,
  AdminDeadlineItem,
  AdminDeadlineKind,
  AdminRecurrence,
  AppearanceSettings,
  AppTab,
  AssetCategory,
  AssetMaintenanceItem,
  BlockRecurrence,
  BlockStatus,
  BodyMeasurement,
  BookItem,
  BookNote,
  BookPageLog,
  BookQuote,
  BookStatus,
  BookTakeaway,
  BoxTransparencySettings,
  BudgetCategory,
  CalendarCategory,
  CaptureDestination,
  CaptureKind,
  CoreValueItem,
  CurrencyCode,
  CustomTrackerItem,
  CustomTrackerKind,
  CustomWebsiteStyle,
  DailyCheckIn,
  DayTemplate,
  DayTemplateBlock,
  DebtAccount,
  DecisionCategory,
  DecisionLogEntry,
  DecisionVerdict,
  DocumentCategory,
  EnergyLevel,
  FinanceScheduleFrequency,
  FinanceScheduleItem,
  FinanceScheduleKind,
  FinanceTransaction,
  FinanceTransactionType,
  FitnessGoal,
  FutureLetterItem,
  GoalHorizon,
  GoalItem,
  HabitCategory,
  HabitItem,
  HabitSchedule,
  HealthRecord,
  HealthRecordKind,
  HealthReminderFrequency,
  ImportantDocumentItem,
  InboxItem,
  InvestmentAccountItem,
  InvestmentAssetClass,
  JournalEntry,
  KnowledgeItem,
  KnowledgeItemStatus,
  KnowledgeItemType,
  LearnedLessonItem,
  LegacyVaultState,
  LessonCategory,
  LifeData,
  LifeMilestone,
  LifeMode,
  LifeWheelArea,
  LongTermGoal,
  MealNote,
  MealType,
  ModulePreference,
  MonthlyReviewEntry,
  MoodLevel,
  NetWorthAccount,
  PatternFavoritePreset,
  PrincipleItem,
  ProjectItem,
  ProjectKind,
  ProjectStage,
  ProjectTask,
  RelationshipGroup,
  RelationshipPerson,
  RetirementPlanSettings,
  SavingsGoal,
  ScoreRating,
  SkillIconKey,
  SkillItem,
  SkillLevel,
  SkillPortfolioAttachment,
  SkillPortfolioItem,
  SkillPracticeLog,
  SleepLog,
  SleepQuality,
  SpiritualPracticeItem,
  SpiritualPracticeKind,
  SpiritualReflectionItem,
  SpiritualReflectionKind,
  SubscriptionItem,
  TextmodeEffectsSettings,
  TextmodePatternConfig,
  ThemeMode,
  TimeBlock,
  TimelineCategory,
  TravelBucketItem,
  TravelBucketKind,
  TravelBucketStatus,
  WallpaperSettings,
  WebsiteStyleId,
  WeeklyReviewEntry,
  WishListCategory,
  WishListItem,
  WishListPriority,
  WorkoutCategory,
  WorkoutLog,
  YearlyReviewEntry,
} from '../types/life';
import { getMonthKey } from '../storage/financeStore';
import { recomputeBookPagesRead } from '../storage/readingStore';
import { clampScoreRating } from '../storage/projectsStore';
import { DEFAULT_LIFE_WHEEL_AREAS } from '../storage/reviewStore';
import { shiftAdminDate, shiftAdminMonths } from '../storage/lifeAdminStore';
import {
  createDefaultWorkspaceConfig,
  createEmptyLegacyVaultState,
  MODULE_DEFINITIONS,
} from '../storage/personalizationStore';
import {
  applyAppearanceToDocument,
  clampBlurPx,
  clampOverlayOpacity,
  createDefaultAppearanceSettings,
  createDefaultBoxSettings,
  hydrateBoxSettings,
  hydrateEffectsSettings,
  hydratePatternConfig,
  loadCachedAppearance,
  normalizeHexColor,
  saveCachedAppearance,
  WEBSITE_STYLES,
} from '../storage/appearanceStore';
import {
  clearAllMediaAssets,
  deleteMediaAsset,
  listAllMediaAssets,
  loadLifeDataFromIdb,
  type MediaAssetRecord,
  restoreMediaBundle,
  saveLifeDataToIdb,
} from '../storage/idbStore';
import {
  createEmptyData,
  createSeedData,
  generateId,
  getTodayKey,
  hydrateLifeData,
  loadLifeData,
  loadTheme,
  parseImportedBackup,
  saveLifeData,
  saveTheme,
} from '../storage/localStore';

export interface ActiveSkillTimer {
  skillId: string;
  running: boolean;
  /** Accumulated elapsed ms prior to the current active segment */
  accumulatedMs: number;
  /** Timestamp (Date.now()) when current active segment started, or null if paused */
  startedAt: number | null;
}

interface LifeStoreContextValue {
  data: LifeData;
  theme: ThemeMode;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;

  // Goals (Daily)
  addGoal: (title: string, date?: string) => void;
  toggleGoal: (id: string) => void;
  updateGoal: (id: string, title: string) => void;
  deleteGoal: (id: string) => void;
  restoreDeletedGoal: (goal: GoalItem) => void;
  archiveGoal: (id: string) => void;
  restoreGoal: (id: string) => void;

  // Long-Term Goals (1y / 5y / 10y / lifetime)
  addLongTermGoal: (input: {
    title: string;
    description: string;
    horizon: GoalHorizon;
    targetYear: string;
    milestones: string[];
    tasks: string[];
    linkedHabitIds: string[];
    habitTargetCompletions: number;
    linkedDailyGoalIds: string[];
  }) => LongTermGoal;
  updateLongTermGoal: (
    id: string,
    input: {
      title: string;
      description: string;
      horizon: GoalHorizon;
      targetYear: string;
      linkedHabitIds: string[];
      habitTargetCompletions: number;
      linkedDailyGoalIds: string[];
    }
  ) => void;
  deleteLongTermGoal: (id: string) => void;
  restoreDeletedLongTermGoal: (goal: LongTermGoal) => void;
  archiveLongTermGoal: (id: string) => void;
  restoreLongTermGoal: (id: string) => void;
  addGoalMilestone: (goalId: string, title: string) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  removeGoalMilestone: (goalId: string, milestoneId: string) => void;
  addGoalTask: (goalId: string, title: string) => void;
  toggleGoalTask: (goalId: string, taskId: string) => void;
  removeGoalTask: (goalId: string, taskId: string) => void;
  toggleGoalLinkedHabit: (goalId: string, habitId: string) => void;
  toggleGoalLinkedDailyGoal: (goalId: string, dailyGoalId: string) => void;

  // Top 3 Priorities
  addPriority: (title: string, date?: string) => void;
  togglePriority: (id: string, date?: string) => void;
  updatePriority: (id: string, title: string, date?: string) => void;
  deletePriority: (id: string, date?: string) => void;
  movePriority: (id: string, direction: 'up' | 'down', date?: string) => void;

  // Habits
  addHabit: (input: {
    name: string;
    category: HabitCategory;
    schedule: HabitSchedule;
    customDays: number[];
    activeModes?: LifeMode[];
    freezesPerMonth?: number;
  }) => void;
  updateHabit: (
    id: string,
    input: {
      name: string;
      category: HabitCategory;
      schedule: HabitSchedule;
      customDays: number[];
      activeModes?: LifeMode[];
      freezesPerMonth?: number;
    }
  ) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (habitId: string, dateKey: string) => void;
  toggleHabitRestDate: (habitId: string, dateKey: string) => void;

  // Mood & Energy Check-in
  saveCheckIn: (input: {
    date?: string;
    mood: MoodLevel;
    energy: EnergyLevel;
    note: string;
  }) => void;

  // Journal
  saveJournalEntry: (input: {
    id?: string;
    date: string;
    title: string;
    prompt: string | null;
    content: string;
    tags: string[];
    photoIds?: string[];
  }) => JournalEntry;
  deleteJournalEntry: (id: string) => void;

  // Quick Capture & Inbox
  addInboxItem: (input: {
    kind: CaptureKind;
    title: string;
    note?: string;
    amount?: number | null;
  }) => InboxItem;
  updateInboxItem: (
    id: string,
    input: {
      kind: CaptureKind;
      title: string;
      note: string;
      amount: number | null;
    }
  ) => void;
  deleteInboxItem: (id: string) => void;
  moveInboxItem: (
    id: string,
    destination: Exclude<CaptureDestination, 'inbox'>
  ) => { ok: boolean; reason?: string };

  // Calendar Time Blocks & Day Templates
  addTimeBlock: (input: {
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    category: CalendarCategory;
    recurrence: BlockRecurrence;
    customDays: number[];
    note?: string;
  }) => TimeBlock;
  updateTimeBlock: (
    id: string,
    input: {
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      category: CalendarCategory;
      recurrence: BlockRecurrence;
      customDays: number[];
      note: string;
    }
  ) => void;
  deleteTimeBlock: (id: string) => void;
  setTimeBlockStatus: (blockId: string, dateKey: string, status: BlockStatus) => void;
  moveTimeBlockOccurrence: (
    blockId: string,
    fromDateKey: string,
    toDateKey: string,
    toStartTime: string,
    toEndTime: string
  ) => void;
  saveDayTemplate: (input: {
    name: string;
    description: string;
    blocks: DayTemplateBlock[];
  }) => DayTemplate;
  deleteDayTemplate: (id: string) => void;
  applyDayTemplate: (
    templateId: string,
    targetDateKey: string,
    mode?: 'append' | 'replace'
  ) => number;

  // Finance
  setCurrency: (currency: CurrencyCode) => void;
  addTransaction: (input: {
    type: FinanceTransactionType;
    title: string;
    amount: number;
    categoryId: string;
    date: string;
    note?: string;
  }) => FinanceTransaction;
  updateTransaction: (
    id: string,
    input: {
      type: FinanceTransactionType;
      title: string;
      amount: number;
      categoryId: string;
      date: string;
      note: string;
    }
  ) => void;
  deleteTransaction: (id: string) => void;
  restoreDeletedTransaction: (tx: FinanceTransaction) => void;

  addBudgetCategory: (input: {
    name: string;
    monthlyLimit: number;
    colorKey: CalendarCategory;
  }) => BudgetCategory;
  updateBudgetCategory: (
    id: string,
    input: { name: string; monthlyLimit: number; colorKey: CalendarCategory }
  ) => void;
  deleteBudgetCategory: (id: string) => void;

  addSavingsGoal: (input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    note?: string;
  }) => SavingsGoal;
  updateSavingsGoal: (
    id: string,
    input: {
      name: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      note: string;
    }
  ) => void;
  adjustSavingsGoal: (id: string, delta: number) => void;
  deleteSavingsGoal: (id: string) => void;

  addDebtAccount: (input: {
    name: string;
    lender: string;
    totalAmount: number;
    remainingAmount: number;
    interestRate: number;
    minimumPayment: number;
    dueDay: number;
  }) => DebtAccount;
  updateDebtAccount: (
    id: string,
    input: {
      name: string;
      lender: string;
      totalAmount: number;
      remainingAmount: number;
      interestRate: number;
      minimumPayment: number;
      dueDay: number;
    }
  ) => void;
  logDebtPayment: (id: string, amount: number, logAsExpense?: boolean) => void;
  deleteDebtAccount: (id: string) => void;

  addFinanceSchedule: (input: {
    kind: FinanceScheduleKind;
    title: string;
    amount: number;
    dayOfMonth: number;
    secondDayOfMonth?: number;
    frequency: FinanceScheduleFrequency;
    anchorDate: string;
    categoryId: string;
    note?: string;
  }) => FinanceScheduleItem;
  updateFinanceSchedule: (
    id: string,
    input: {
      kind: FinanceScheduleKind;
      title: string;
      amount: number;
      dayOfMonth: number;
      secondDayOfMonth?: number;
      frequency: FinanceScheduleFrequency;
      anchorDate: string;
      categoryId: string;
      note: string;
    }
  ) => void;
  deleteFinanceSchedule: (id: string) => void;
  toggleFinanceSchedulePaid: (
    id: string,
    dateKey: string,
    alsoLogTransaction?: boolean
  ) => void;

  addSubscription: (input: {
    name: string;
    amount: number;
    billingCycle: 'monthly' | 'yearly';
    nextBillDay: number;
    categoryId: string;
    note?: string;
  }) => SubscriptionItem;
  updateSubscription: (
    id: string,
    input: {
      name: string;
      amount: number;
      billingCycle: 'monthly' | 'yearly';
      nextBillDay: number;
      categoryId: string;
      active: boolean;
      note: string;
    }
  ) => void;
  toggleSubscriptionActive: (id: string) => void;
  deleteSubscription: (id: string) => void;

  addNetWorthAccount: (input: {
    name: string;
    kind: 'asset' | 'liability';
    category: string;
    balance: number;
  }) => NetWorthAccount;
  updateNetWorthAccount: (
    id: string,
    input: {
      name: string;
      kind: 'asset' | 'liability';
      category: string;
      balance: number;
    }
  ) => void;
  deleteNetWorthAccount: (id: string) => void;

  // Fitness & Health
  addWorkout: (input: {
    date: string;
    exercise: string;
    category: WorkoutCategory;
    sets: number;
    reps: number;
    weightKg: number;
    durationMin: number;
    note?: string;
  }) => WorkoutLog;
  updateWorkout: (
    id: string,
    input: {
      date: string;
      exercise: string;
      category: WorkoutCategory;
      sets: number;
      reps: number;
      weightKg: number;
      durationMin: number;
      note: string;
    }
  ) => void;
  deleteWorkout: (id: string) => void;
  restoreDeletedWorkout: (workout: WorkoutLog) => void;

  addBodyMeasurement: (input: {
    date: string;
    weightKg: number;
    waistCm: number | null;
    chestCm: number | null;
    armsCm: number | null;
    hipsCm: number | null;
    bodyFatPct: number | null;
    note?: string;
  }) => BodyMeasurement;
  deleteBodyMeasurement: (id: string) => void;

  setWaterGoalMl: (goalMl: number) => void;
  adjustWaterIntake: (dateKey: string, deltaMl: number) => void;
  setWaterIntake: (dateKey: string, amountMl: number) => void;

  saveSleepLog: (input: {
    date: string;
    bedtime: string;
    wakeTime: string;
    hours: number;
    quality: SleepQuality;
    note: string;
  }) => SleepLog;
  deleteSleepLog: (dateKey: string) => void;

  addMealNote: (input: {
    date: string;
    mealType: MealType;
    time: string;
    title: string;
    calories: number | null;
    proteinG: number | null;
    note?: string;
  }) => MealNote;
  deleteMealNote: (id: string) => void;

  addFitnessGoal: (input: {
    title: string;
    unit: string;
    startValue: number;
    currentValue: number;
    targetValue: number;
    targetDate: string;
    note?: string;
  }) => FitnessGoal;
  updateFitnessGoalCurrent: (id: string, nextValue: number) => void;
  deleteFitnessGoal: (id: string) => void;

  addHealthRecord: (input: {
    kind: HealthRecordKind;
    title: string;
    provider: string;
    details: string;
    date: string;
    time: string;
    frequency: HealthReminderFrequency;
    showOnCalendar: boolean;
    note?: string;
  }) => HealthRecord;
  updateHealthRecord: (
    id: string,
    input: {
      kind: HealthRecordKind;
      title: string;
      provider: string;
      details: string;
      date: string;
      time: string;
      frequency: HealthReminderFrequency;
      showOnCalendar: boolean;
      note: string;
    }
  ) => void;
  toggleHealthRecordDate: (id: string, dateKey: string) => void;
  toggleHealthRecordCalendar: (id: string) => void;
  deleteHealthRecord: (id: string) => void;

  // Reading & Knowledge
  setDailyPageGoal: (pagesPerDay: number) => void;
  addBook: (input: {
    title: string;
    author: string;
    totalPages: number;
    genre: string;
    status: BookStatus;
    rating: number;
    coverMediaId: string | null;
    dateStarted?: string | null;
    dateFinished?: string | null;
  }) => BookItem;
  updateBook: (
    id: string,
    input: {
      title: string;
      author: string;
      totalPages: number;
      genre: string;
      status: BookStatus;
      rating: number;
      coverMediaId: string | null;
      dateStarted?: string | null;
      dateFinished?: string | null;
      pagesRead?: number;
    }
  ) => void;
  deleteBook: (id: string) => void;
  restoreDeletedBook: (book: BookItem) => void;
  moveBookShelf: (
    id: string,
    nextStatus: BookStatus,
    options?: { startDate?: string; finishDate?: string }
  ) => void;
  setBookRating: (id: string, rating: number) => void;
  logBookPages: (
    bookId: string,
    input: {
      date: string;
      mode: 'pages' | 'stopped';
      value: number;
      note?: string;
    }
  ) => BookPageLog | null;
  updateBookPageLog: (
    bookId: string,
    logId: string,
    input: {
      date: string;
      pagesRead: number;
      stoppedOnPage: number | null;
      note: string;
    }
  ) => void;
  deleteBookPageLog: (bookId: string, logId: string) => void;
  addBookNote: (
    bookId: string,
    input: {
      title: string;
      content: string;
      pageNumber: number | null;
      date: string;
      tags: string[];
    }
  ) => BookNote | null;
  updateBookNote: (
    bookId: string,
    noteId: string,
    input: {
      title: string;
      content: string;
      pageNumber: number | null;
      date: string;
      tags: string[];
    }
  ) => void;
  deleteBookNote: (bookId: string, noteId: string) => void;
  addBookQuote: (
    bookId: string,
    input: {
      text: string;
      pageNumber: number | null;
      comment: string;
      favorite: boolean;
      date?: string;
    }
  ) => BookQuote | null;
  updateBookQuote: (
    bookId: string,
    quoteId: string,
    input: {
      text: string;
      pageNumber: number | null;
      comment: string;
      favorite: boolean;
    }
  ) => void;
  toggleQuoteFavorite: (bookId: string, quoteId: string) => void;
  deleteBookQuote: (bookId: string, quoteId: string) => void;
  addBookTakeaway: (
    bookId: string,
    input: { text: string; dueDate: string | null }
  ) => BookTakeaway | null;
  toggleBookTakeaway: (bookId: string, takeawayId: string) => void;
  updateBookTakeaway: (
    bookId: string,
    takeawayId: string,
    input: { text: string; dueDate: string | null }
  ) => void;
  deleteBookTakeaway: (bookId: string, takeawayId: string) => void;

  addKnowledgeItem: (input: {
    title: string;
    url: string;
    type: KnowledgeItemType;
    status: KnowledgeItemStatus;
    progress: number;
    notes: string;
    tags: string[];
    thumbnailMediaId: string | null;
  }) => KnowledgeItem;
  updateKnowledgeItem: (
    id: string,
    input: {
      title: string;
      url: string;
      type: KnowledgeItemType;
      status: KnowledgeItemStatus;
      progress: number;
      notes: string;
      tags: string[];
      thumbnailMediaId: string | null;
    }
  ) => void;
  deleteKnowledgeItem: (id: string) => void;

  // Skills & Practice Timer
  activePracticeTimer: ActiveSkillTimer | null;
  startSkillTimer: (skillId: string) => void;
  pauseSkillTimer: () => void;
  resumeSkillTimer: () => void;
  stopAndSaveSkillTimer: (note?: string) => SkillPracticeLog | null;
  discardSkillTimer: () => void;
  addSkill: (input: {
    name: string;
    category: string;
    iconKey: SkillIconKey;
    colorKey: CalendarCategory;
    level: SkillLevel;
    goal: string;
    targetHours: number;
  }) => SkillItem;
  updateSkill: (
    id: string,
    input: {
      name: string;
      category: string;
      iconKey: SkillIconKey;
      colorKey: CalendarCategory;
      level: SkillLevel;
      goal: string;
      targetHours: number;
    }
  ) => void;
  archiveSkill: (id: string) => void;
  restoreSkill: (id: string) => void;
  deleteSkill: (id: string) => void;
  restoreDeletedSkill: (skill: SkillItem) => void;
  addSkillMilestone: (skillId: string, title: string) => void;
  toggleSkillMilestone: (skillId: string, milestoneId: string) => void;
  reorderSkillMilestone: (skillId: string, fromIndex: number, toIndex: number) => void;
  removeSkillMilestone: (skillId: string, milestoneId: string) => void;
  addSkillPracticeLog: (
    skillId: string,
    input: { date: string; durationMinutes: number; note: string }
  ) => SkillPracticeLog | null;
  deleteSkillPracticeLog: (skillId: string, logId: string) => void;
  addPortfolioItem: (
    skillId: string,
    input: {
      title: string;
      description: string;
      date: string;
      link: string;
      attachments: SkillPortfolioAttachment[];
    }
  ) => SkillPortfolioItem | null;
  updatePortfolioItem: (
    skillId: string,
    itemId: string,
    input: {
      title: string;
      description: string;
      date: string;
      link: string;
      attachments: SkillPortfolioAttachment[];
    }
  ) => void;
  deletePortfolioItem: (skillId: string, itemId: string) => void;

  // Ideas & Projects Pipeline
  addProjectItem: (input: {
    kind: ProjectKind;
    title: string;
    summary: string;
    stage: ProjectStage;
    category: string;
    notes: string;
    deadline: string | null;
    effort: ScoreRating;
    potential: ScoreRating;
    businessModel?: string;
    targetAudience?: string;
    tags?: string[];
  }) => ProjectItem | null;
  updateProjectItem: (
    id: string,
    input: {
      kind: ProjectKind;
      title: string;
      summary: string;
      stage: ProjectStage;
      category: string;
      notes: string;
      deadline: string | null;
      effort: ScoreRating;
      potential: ScoreRating;
      businessModel?: string;
      targetAudience?: string;
      tags?: string[];
    }
  ) => void;
  moveProjectStage: (id: string, stage: ProjectStage) => void;
  updateProjectNotes: (id: string, notes: string) => void;
  updateProjectScores: (id: string, effort: ScoreRating, potential: ScoreRating) => void;
  updateProjectDeadline: (id: string, deadline: string | null) => void;
  archiveProjectItem: (id: string) => void;
  restoreProjectItem: (id: string) => void;
  deleteProjectItem: (id: string) => void;
  restoreDeletedProjectItem: (item: ProjectItem) => void;
  addProjectTask: (
    projectId: string,
    input: { title: string; dueDate: string | null }
  ) => ProjectTask | null;
  toggleProjectTask: (projectId: string, taskId: string) => void;
  updateProjectTask: (
    projectId: string,
    taskId: string,
    input: { title: string; dueDate: string | null }
  ) => void;
  removeProjectTask: (projectId: string, taskId: string) => void;

  // Appearance (Wallpaper, Box Transparency, Textmode Patterns, Effects & Website Styles)
  updateWallpaper: (patch: Partial<WallpaperSettings>) => void;
  removeWallpaperImage: () => void;
  setAccentColor: (preset: AccentPresetId, customHex?: string) => void;
  updateBoxTransparency: (patch: Partial<BoxTransparencySettings>) => void;
  resetBoxTransparency: () => void;
  updatePatternConfig: (patch: Partial<TextmodePatternConfig>) => void;
  updateEffectsSettings: (patch: Partial<TextmodeEffectsSettings>) => void;
  updateAppearanceOptions: (
    patch: Partial<
      Pick<
        AppearanceSettings,
        | 'performanceMode'
        | 'overrideReduceMotion'
        | 'patternScope'
        | 'usePatternInHeaders'
        | 'usePatternInEmptyStates'
      >
    >
  ) => void;
  savePatternFavorite: (name: string) => PatternFavoritePreset;
  applyPatternFavorite: (id: string) => void;
  deletePatternFavorite: (id: string) => void;
  applyWebsiteStyle: (styleId: Exclude<WebsiteStyleId, 'custom'>) => void;
  saveCustomWebsiteStyle: (name: string) => CustomWebsiteStyle;
  applyCustomWebsiteStyle: (id: string) => void;
  deleteCustomWebsiteStyle: (id: string) => void;
  resetAppearanceToDefault: () => void;
  restoreAppearanceSnapshot: (snapshot: AppearanceSettings) => void;

  // Review, Life Wheel, Timeline, Decisions, Values & Principles, Lessons Learned
  saveWeeklyReview: (input: {
    weekStart: string;
    wins: string;
    challenges: string;
    lessons: string;
    nextWeekFocus: string;
    rating: number;
    completed: boolean;
  }) => WeeklyReviewEntry;
  saveMonthlyReview: (input: {
    monthKey: string;
    scores: Record<string, number>;
    highlights: string;
    focusAreaNote: string;
    keepStartStop: string;
    completed: boolean;
  }) => MonthlyReviewEntry;
  saveYearlyReview: (input: {
    year: number;
    wordOfYear: string;
    proudMoments: string;
    hardestLesson: string;
    gratitude: string;
    nextYearVision: string;
    completed: boolean;
  }) => YearlyReviewEntry;
  addLifeWheelArea: (label: string) => LifeWheelArea | null;
  removeLifeWheelArea: (id: string) => void;
  resetLifeWheelAreas: () => void;
  addLifeMilestone: (input: {
    title: string;
    date: string;
    category: TimelineCategory;
    description: string;
    reflection: string;
    major: boolean;
    photoIds?: string[];
  }) => LifeMilestone | null;
  updateLifeMilestone: (
    id: string,
    input: {
      title: string;
      date: string;
      category: TimelineCategory;
      description: string;
      reflection: string;
      major: boolean;
      photoIds?: string[];
    }
  ) => void;
  deleteLifeMilestone: (id: string) => void;
  restoreLifeMilestone: (milestone: LifeMilestone) => void;
  addDecisionEntry: (input: {
    title: string;
    date: string;
    category: DecisionCategory;
    context: string;
    reasoning: string;
    expectedOutcome: string;
    confidence: 1 | 2 | 3 | 4 | 5;
    reviewDate: string | null;
  }) => DecisionLogEntry | null;
  updateDecisionEntry: (
    id: string,
    input: {
      title: string;
      date: string;
      category: DecisionCategory;
      context: string;
      reasoning: string;
      expectedOutcome: string;
      confidence: 1 | 2 | 3 | 4 | 5;
      reviewDate: string | null;
    }
  ) => void;
  reviewDecisionOutcome: (
    id: string,
    input: {
      actualOutcome: string;
      verdict: DecisionVerdict;
      lessonExtracted: string;
      reviewed: boolean;
      reviewedAt?: string | null;
    }
  ) => void;
  deleteDecisionEntry: (id: string) => void;
  restoreDecisionEntry: (entry: DecisionLogEntry) => void;
  addCoreValue: (input: {
    name: string;
    definition: string;
    alignment: 1 | 2 | 3 | 4 | 5;
  }) => CoreValueItem | null;
  updateCoreValue: (
    id: string,
    input: {
      name: string;
      definition: string;
      alignment: 1 | 2 | 3 | 4 | 5;
    }
  ) => void;
  moveCoreValue: (id: string, direction: 'up' | 'down') => void;
  deleteCoreValue: (id: string) => void;
  restoreCoreValue: (value: CoreValueItem) => void;
  addPrinciple: (input: {
    statement: string;
    context: string;
    category: string;
    pinned?: boolean;
  }) => PrincipleItem | null;
  updatePrinciple: (
    id: string,
    input: {
      statement: string;
      context: string;
      category: string;
      pinned: boolean;
    }
  ) => void;
  togglePrinciplePin: (id: string) => void;
  deletePrinciple: (id: string) => void;
  restorePrinciple: (item: PrincipleItem) => void;
  addLearnedLesson: (input: {
    title: string;
    details: string;
    category: LessonCategory;
    source: string;
    date: string;
    tags: string[];
    pinned?: boolean;
  }) => LearnedLessonItem | null;
  updateLearnedLesson: (
    id: string,
    input: {
      title: string;
      details: string;
      category: LessonCategory;
      source: string;
      date: string;
      tags: string[];
      pinned: boolean;
    }
  ) => void;
  toggleLessonPin: (id: string) => void;
  deleteLearnedLesson: (id: string) => void;
  restoreLearnedLesson: (item: LearnedLessonItem) => void;

  // Life Admin (Documents, Deadlines, Maintenance, Wish List, Relationships, Travel, Investments, Spiritual)
  addDocumentItem: (input: {
    title: string;
    category: DocumentCategory;
    documentNumber: string;
    issuer: string;
    issueDate: string;
    expiryDate: string;
    reminderDaysBefore: number;
    location: string;
    notes: string;
    showOnCalendar: boolean;
  }) => ImportantDocumentItem | null;
  updateDocumentItem: (
    id: string,
    input: {
      title: string;
      category: DocumentCategory;
      documentNumber: string;
      issuer: string;
      issueDate: string;
      expiryDate: string;
      reminderDaysBefore: number;
      location: string;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  deleteDocumentItem: (id: string) => void;
  restoreDocumentItem: (item: ImportantDocumentItem) => void;

  addAdminDeadline: (input: {
    title: string;
    kind: AdminDeadlineKind;
    provider: string;
    policyOrRef: string;
    dueDate: string;
    amount: number | null;
    recurrence: AdminRecurrence;
    notes: string;
    showOnCalendar: boolean;
  }) => AdminDeadlineItem | null;
  updateAdminDeadline: (
    id: string,
    input: {
      title: string;
      kind: AdminDeadlineKind;
      provider: string;
      policyOrRef: string;
      dueDate: string;
      amount: number | null;
      recurrence: AdminRecurrence;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  toggleAdminDeadlineDate: (id: string, dateKey: string) => void;
  deleteAdminDeadline: (id: string) => void;
  restoreAdminDeadline: (item: AdminDeadlineItem) => void;

  addMaintenanceItem: (input: {
    name: string;
    assetType: AssetCategory;
    brandModel: string;
    purchaseDate: string;
    purchasePrice: number | null;
    warrantyExpiryDate: string;
    nextServiceDate: string;
    serviceIntervalMonths: number | null;
    lastServicedDate: string;
    serviceNotes: string;
    showOnCalendar: boolean;
  }) => AssetMaintenanceItem | null;
  updateMaintenanceItem: (
    id: string,
    input: {
      name: string;
      assetType: AssetCategory;
      brandModel: string;
      purchaseDate: string;
      purchasePrice: number | null;
      warrantyExpiryDate: string;
      nextServiceDate: string;
      serviceIntervalMonths: number | null;
      lastServicedDate: string;
      serviceNotes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  markAssetServicedToday: (id: string) => void;
  deleteMaintenanceItem: (id: string) => void;
  restoreMaintenanceItem: (item: AssetMaintenanceItem) => void;

  addWishListItem: (input: {
    title: string;
    category: WishListCategory;
    price: number | null;
    priority: WishListPriority;
    link: string;
    targetDate: string;
    notes: string;
    showOnCalendar: boolean;
  }) => WishListItem | null;
  updateWishListItem: (
    id: string,
    input: {
      title: string;
      category: WishListCategory;
      price: number | null;
      priority: WishListPriority;
      link: string;
      targetDate: string;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  toggleWishListPurchased: (id: string) => void;
  deleteWishListItem: (id: string) => void;
  restoreWishListItem: (item: WishListItem) => void;

  addRelationshipPerson: (input: {
    name: string;
    relation: RelationshipGroup;
    birthday: string;
    anniversary: string;
    anniversaryLabel: string;
    checkInFrequencyDays: number | null;
    lastCheckInDate: string;
    nextCheckInDate: string;
    notes: string;
    showOnCalendar: boolean;
  }) => RelationshipPerson | null;
  updateRelationshipPerson: (
    id: string,
    input: {
      name: string;
      relation: RelationshipGroup;
      birthday: string;
      anniversary: string;
      anniversaryLabel: string;
      checkInFrequencyDays: number | null;
      lastCheckInDate: string;
      nextCheckInDate: string;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  logRelationshipCheckIn: (id: string, dateKey?: string) => void;
  addPersonGiftIdea: (personId: string, text: string) => void;
  togglePersonGiftIdea: (personId: string, giftId: string) => void;
  deletePersonGiftIdea: (personId: string, giftId: string) => void;
  deleteRelationshipPerson: (id: string) => void;
  restoreRelationshipPerson: (person: RelationshipPerson) => void;

  addTravelBucketItem: (input: {
    title: string;
    kind: TravelBucketKind;
    location: string;
    status: TravelBucketStatus;
    targetDate: string;
    endDate: string;
    estimatedBudget: number | null;
    savedBudget: number | null;
    notes: string;
    showOnCalendar: boolean;
  }) => TravelBucketItem | null;
  updateTravelBucketItem: (
    id: string,
    input: {
      title: string;
      kind: TravelBucketKind;
      location: string;
      status: TravelBucketStatus;
      targetDate: string;
      endDate: string;
      estimatedBudget: number | null;
      savedBudget: number | null;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  setTravelBucketStatus: (id: string, status: TravelBucketStatus) => void;
  addTravelChecklistItem: (itemId: string, text: string) => void;
  toggleTravelChecklistItem: (itemId: string, checkId: string) => void;
  deleteTravelChecklistItem: (itemId: string, checkId: string) => void;
  deleteTravelBucketItem: (id: string) => void;
  restoreTravelBucketItem: (item: TravelBucketItem) => void;

  addInvestmentAccount: (input: {
    name: string;
    assetClass: InvestmentAssetClass;
    institution: string;
    investedAmount: number;
    currentValue: number;
    monthlyContribution: number;
    targetAllocationPct: number | null;
    rebalanceDate: string;
    notes: string;
    showOnCalendar: boolean;
  }) => InvestmentAccountItem | null;
  updateInvestmentAccount: (
    id: string,
    input: {
      name: string;
      assetClass: InvestmentAssetClass;
      institution: string;
      investedAmount: number;
      currentValue: number;
      monthlyContribution: number;
      targetAllocationPct: number | null;
      rebalanceDate: string;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  deleteInvestmentAccount: (id: string) => void;
  restoreInvestmentAccount: (item: InvestmentAccountItem) => void;
  updateRetirementPlan: (patch: Partial<RetirementPlanSettings>) => void;

  addSpiritualPractice: (input: {
    title: string;
    kind: SpiritualPracticeKind;
    cadence: HabitSchedule;
    customDays: number[];
    durationMin: number;
    reminderTime: string;
    notes: string;
    showOnCalendar: boolean;
  }) => SpiritualPracticeItem | null;
  updateSpiritualPractice: (
    id: string,
    input: {
      title: string;
      kind: SpiritualPracticeKind;
      cadence: HabitSchedule;
      customDays: number[];
      durationMin: number;
      reminderTime: string;
      notes: string;
      showOnCalendar: boolean;
    }
  ) => void;
  toggleSpiritualPracticeDate: (id: string, dateKey: string) => void;
  deleteSpiritualPractice: (id: string) => void;
  restoreSpiritualPractice: (item: SpiritualPracticeItem) => void;

  addSpiritualReflection: (input: {
    date: string;
    kind: SpiritualReflectionKind;
    title: string;
    content: string;
  }) => SpiritualReflectionItem | null;
  toggleSpiritualReflectionAnswered: (id: string) => void;
  deleteSpiritualReflection: (id: string) => void;
  restoreSpiritualReflection: (item: SpiritualReflectionItem) => void;

  // Workspace Personalization: Modules, Life Modes, Minimal Mode, Gentle Streaks
  setLifeMode: (mode: LifeMode) => void;
  setMinimalMode: (enabled: boolean) => void;
  setGentleStreaksSettings: (patch: { enabled?: boolean; defaultFreezesPerMonth?: number }) => void;
  updateModulePreference: (tab: AppTab, patch: Partial<ModulePreference>) => void;
  resetModulePreferences: () => void;

  // Custom Trackers
  addCustomTracker: (input: {
    name: string;
    description: string;
    kind: CustomTrackerKind;
    unit: string;
    target: number | null;
    colorKey: CustomTrackerItem['colorKey'];
    activeModes: LifeMode[];
  }) => CustomTrackerItem | null;
  updateCustomTracker: (
    id: string,
    input: {
      name: string;
      description: string;
      kind: CustomTrackerKind;
      unit: string;
      target: number | null;
      colorKey: CustomTrackerItem['colorKey'];
      activeModes: LifeMode[];
    }
  ) => void;
  logCustomTrackerEntry: (trackerId: string, dateKey: string, value: number, note?: string) => void;
  clearCustomTrackerEntry: (trackerId: string, dateKey: string) => void;
  deleteCustomTracker: (id: string) => void;
  restoreCustomTracker: (item: CustomTrackerItem) => void;

  // Letters to Future Self
  addFutureLetter: (input: {
    title: string;
    body: string;
    unlockDate: string;
    moodWhenWritten: MoodLevel | null;
    showOnCalendar: boolean;
  }) => FutureLetterItem | null;
  updateFutureLetter: (
    id: string,
    input: {
      title: string;
      body: string;
      unlockDate: string;
      moodWhenWritten: MoodLevel | null;
      showOnCalendar: boolean;
    }
  ) => void;
  openFutureLetter: (id: string) => void;
  saveFutureLetterReflection: (id: string, reflection: string) => void;
  deleteFutureLetter: (id: string) => void;
  restoreFutureLetter: (item: FutureLetterItem) => void;

  // Protected Legacy Vault (encrypted at rest)
  saveLegacyVaultState: (next: LegacyVaultState) => void;
  resetLegacyVaultState: () => void;

  // Data Management (IndexedDB + Full Media Bundle Backup)
  exportDataJson: () => Promise<string>;
  importDataJson: (jsonText: string) => Promise<boolean>;
  resetToSampleData: () => void;
  clearAllData: () => void;
}

const LifeStoreContext = createContext<LifeStoreContextValue | null>(null);

export function LifeStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LifeData>(() => {
    const base = loadLifeData();
    const cachedAppearance = loadCachedAppearance();
    return cachedAppearance ? { ...base, appearance: cachedAppearance } : base;
  });
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [activePracticeTimer, setActivePracticeTimer] = useState<ActiveSkillTimer | null>(null);
  const idbHydratedRef = useRef(false);

  // Hydrate primary store from IndexedDB on mount (seamlessly migrating localStorage data on first run)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const fromIdb = await loadLifeDataFromIdb();
      if (cancelled) return;
      if (fromIdb) {
        setData(hydrateLifeData(fromIdb));
      } else {
        await saveLifeDataToIdb(data);
      }
      idbHydratedRef.current = true;
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist life data to IndexedDB on every change (with lightweight localStorage fallback)
  useEffect(() => {
    if (!idbHydratedRef.current) return;
    void saveLifeDataToIdb(data);
    saveLifeData(data);
  }, [data]);

  // Sync theme to DOM and localStorage
  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Sync wallpaper active marker and accent CSS custom properties smoothly across the whole app
  useEffect(() => {
    applyAppearanceToDocument(data.appearance, theme);
    saveCachedAppearance(data.appearance);
  }, [data.appearance, theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  // --- GOALS ---
  const addGoal = useCallback(
    (title: string, date?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const targetDate = date || selectedDate;
      setData((prev) => ({
        ...prev,
        goals: [
          {
            id: generateId('goal'),
            date: targetDate,
            title: trimmed,
            completed: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.goals,
        ],
      }));
    },
    [selectedDate]
  );

  const toggleGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g)),
    }));
  }, []);

  const updateGoal = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, title: trimmed } : g)),
    }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  }, []);

  const restoreDeletedGoal = useCallback((goal: GoalItem) => {
    setData((prev) => {
      if (prev.goals.some((g) => g.id === goal.id)) return prev;
      return {
        ...prev,
        goals: [goal, ...prev.goals],
      };
    });
  }, []);

  const archiveGoal = useCallback((id: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, archived: true, archivedAt: now } : g
      ),
    }));
  }, []);

  const restoreGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, archived: false, archivedAt: undefined } : g
      ),
    }));
  }, []);

  // --- LONG-TERM GOALS ---
  const addLongTermGoal = useCallback(
    (input: {
      title: string;
      description: string;
      horizon: GoalHorizon;
      targetYear: string;
      milestones: string[];
      tasks: string[];
      linkedHabitIds: string[];
      habitTargetCompletions: number;
      linkedDailyGoalIds: string[];
    }): LongTermGoal => {
      const now = new Date().toISOString();
      const goal: LongTermGoal = {
        id: generateId('ltg'),
        title: input.title.trim(),
        description: input.description.trim(),
        horizon: input.horizon,
        targetYear: input.targetYear.trim(),
        milestones: input.milestones
          .map((m) => m.trim())
          .filter(Boolean)
          .map((m) => ({ id: generateId('ms'), title: m, completed: false })),
        tasks: input.tasks
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => ({ id: generateId('gt'), title: t, completed: false })),
        linkedHabitIds: Array.from(new Set(input.linkedHabitIds)),
        habitTargetCompletions: Math.max(1, Math.round(input.habitTargetCompletions || 10)),
        linkedDailyGoalIds: Array.from(new Set(input.linkedDailyGoalIds)),
        archived: false,
        createdAt: now,
      };
      setData((prev) => ({
        ...prev,
        longTermGoals: [goal, ...prev.longTermGoals],
      }));
      return goal;
    },
    []
  );

  const updateLongTermGoal = useCallback(
    (
      id: string,
      input: {
        title: string;
        description: string;
        horizon: GoalHorizon;
        targetYear: string;
        linkedHabitIds: string[];
        habitTargetCompletions: number;
        linkedDailyGoalIds: string[];
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        longTermGoals: prev.longTermGoals.map((g) =>
          g.id === id
            ? {
                ...g,
                title: trimmed,
                description: input.description.trim(),
                horizon: input.horizon,
                targetYear: input.targetYear.trim(),
                linkedHabitIds: Array.from(new Set(input.linkedHabitIds)),
                habitTargetCompletions: Math.max(
                  1,
                  Math.round(input.habitTargetCompletions || 10)
                ),
                linkedDailyGoalIds: Array.from(new Set(input.linkedDailyGoalIds)),
              }
            : g
        ),
      }));
    },
    []
  );

  const deleteLongTermGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.filter((g) => g.id !== id),
    }));
  }, []);

  const restoreDeletedLongTermGoal = useCallback((goal: LongTermGoal) => {
    setData((prev) => {
      if (prev.longTermGoals.some((g) => g.id === goal.id)) return prev;
      return {
        ...prev,
        longTermGoals: [goal, ...prev.longTermGoals],
      };
    });
  }, []);

  const archiveLongTermGoal = useCallback((id: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === id ? { ...g, archived: true, archivedAt: now } : g
      ),
    }));
  }, []);

  const restoreLongTermGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === id ? { ...g, archived: false, archivedAt: undefined } : g
      ),
    }));
  }, []);

  const addGoalMilestone = useCallback((goalId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: [
                ...g.milestones,
                { id: generateId('ms'), title: trimmed, completed: false },
              ],
            }
          : g
      ),
    }));
  }, []);

  const toggleGoalMilestone = useCallback((goalId: string, milestoneId: string) => {
    const today = getTodayKey();
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: g.milestones.map((m) =>
                m.id === milestoneId
                  ? {
                      ...m,
                      completed: !m.completed,
                      completedAt: !m.completed ? today : undefined,
                    }
                  : m
              ),
            }
          : g
      ),
    }));
  }, []);

  const removeGoalMilestone = useCallback((goalId: string, milestoneId: string) => {
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === goalId
          ? { ...g, milestones: g.milestones.filter((m) => m.id !== milestoneId) }
          : g
      ),
    }));
  }, []);

  const addGoalTask = useCallback((goalId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              tasks: [...g.tasks, { id: generateId('gt'), title: trimmed, completed: false }],
            }
          : g
      ),
    }));
  }, []);

  const toggleGoalTask = useCallback((goalId: string, taskId: string) => {
    const today = getTodayKey();
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              tasks: g.tasks.map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      completed: !t.completed,
                      completedAt: !t.completed ? today : undefined,
                    }
                  : t
              ),
            }
          : g
      ),
    }));
  }, []);

  const removeGoalTask = useCallback((goalId: string, taskId: string) => {
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) =>
        g.id === goalId ? { ...g, tasks: g.tasks.filter((t) => t.id !== taskId) } : g
      ),
    }));
  }, []);

  const toggleGoalLinkedHabit = useCallback((goalId: string, habitId: string) => {
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) => {
        if (g.id !== goalId) return g;
        const exists = g.linkedHabitIds.includes(habitId);
        return {
          ...g,
          linkedHabitIds: exists
            ? g.linkedHabitIds.filter((h) => h !== habitId)
            : [...g.linkedHabitIds, habitId],
        };
      }),
    }));
  }, []);

  const toggleGoalLinkedDailyGoal = useCallback((goalId: string, dailyGoalId: string) => {
    setData((prev) => ({
      ...prev,
      longTermGoals: prev.longTermGoals.map((g) => {
        if (g.id !== goalId) return g;
        const exists = g.linkedDailyGoalIds.includes(dailyGoalId);
        return {
          ...g,
          linkedDailyGoalIds: exists
            ? g.linkedDailyGoalIds.filter((d) => d !== dailyGoalId)
            : [...g.linkedDailyGoalIds, dailyGoalId],
        };
      }),
    }));
  }, []);

  // --- TOP 3 PRIORITIES ---
  const addPriority = useCallback(
    (title: string, date?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const targetDate = date || selectedDate;
      setData((prev) => {
        const list = prev.prioritiesByDate[targetDate] ?? [];
        if (list.length >= 3) return prev;
        return {
          ...prev,
          prioritiesByDate: {
            ...prev.prioritiesByDate,
            [targetDate]: [
              ...list,
              { id: generateId('prio'), title: trimmed, completed: false },
            ],
          },
        };
      });
    },
    [selectedDate]
  );

  const togglePriority = useCallback(
    (id: string, date?: string) => {
      const targetDate = date || selectedDate;
      setData((prev) => {
        const list = prev.prioritiesByDate[targetDate] ?? [];
        return {
          ...prev,
          prioritiesByDate: {
            ...prev.prioritiesByDate,
            [targetDate]: list.map((p) =>
              p.id === id ? { ...p, completed: !p.completed } : p
            ),
          },
        };
      });
    },
    [selectedDate]
  );

  const updatePriority = useCallback(
    (id: string, title: string, date?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const targetDate = date || selectedDate;
      setData((prev) => {
        const list = prev.prioritiesByDate[targetDate] ?? [];
        return {
          ...prev,
          prioritiesByDate: {
            ...prev.prioritiesByDate,
            [targetDate]: list.map((p) => (p.id === id ? { ...p, title: trimmed } : p)),
          },
        };
      });
    },
    [selectedDate]
  );

  const deletePriority = useCallback(
    (id: string, date?: string) => {
      const targetDate = date || selectedDate;
      setData((prev) => {
        const list = prev.prioritiesByDate[targetDate] ?? [];
        return {
          ...prev,
          prioritiesByDate: {
            ...prev.prioritiesByDate,
            [targetDate]: list.filter((p) => p.id !== id),
          },
        };
      });
    },
    [selectedDate]
  );

  const movePriority = useCallback(
    (id: string, direction: 'up' | 'down', date?: string) => {
      const targetDate = date || selectedDate;
      setData((prev) => {
        const list = [...(prev.prioritiesByDate[targetDate] ?? [])];
        const idx = list.findIndex((p) => p.id === id);
        if (idx === -1) return prev;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= list.length) return prev;
        const temp = list[idx];
        list[idx] = list[swapIdx];
        list[swapIdx] = temp;
        return {
          ...prev,
          prioritiesByDate: {
            ...prev.prioritiesByDate,
            [targetDate]: list,
          },
        };
      });
    },
    [selectedDate]
  );

  // --- HABITS ---
  const addHabit = useCallback(
    (input: {
      name: string;
      category: HabitCategory;
      schedule: HabitSchedule;
      customDays: number[];
      activeModes?: LifeMode[];
      freezesPerMonth?: number;
    }) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      const newHabit: HabitItem = {
        id: generateId('hab'),
        name: trimmed,
        category: input.category,
        schedule: input.schedule,
        customDays: input.schedule === 'custom' ? [...input.customDays].sort() : [],
        completedDates: [],
        restDates: [],
        activeModes:
          input.activeModes && input.activeModes.length > 0
            ? input.activeModes
            : ['normal', 'busy', 'vacation', 'recovery'],
        freezesPerMonth:
          typeof input.freezesPerMonth === 'number'
            ? Math.max(0, Math.min(10, Math.round(input.freezesPerMonth)))
            : undefined,
        createdAt: getTodayKey(),
      };
      setData((prev) => ({
        ...prev,
        habits: [newHabit, ...prev.habits],
      }));
    },
    []
  );

  const updateHabit = useCallback(
    (
      id: string,
      input: {
        name: string;
        category: HabitCategory;
        schedule: HabitSchedule;
        customDays: number[];
        activeModes?: LifeMode[];
        freezesPerMonth?: number;
      }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id
            ? {
                ...h,
                name: trimmed,
                category: input.category,
                schedule: input.schedule,
                customDays: input.schedule === 'custom' ? [...input.customDays].sort() : [],
                activeModes:
                  input.activeModes && input.activeModes.length > 0
                    ? input.activeModes
                    : h.activeModes,
                freezesPerMonth:
                  typeof input.freezesPerMonth === 'number'
                    ? Math.max(0, Math.min(10, Math.round(input.freezesPerMonth)))
                    : h.freezesPerMonth,
              }
            : h
        ),
      }));
    },
    []
  );

  const deleteHabit = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  }, []);

  const toggleHabitDate = useCallback((habitId: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(dateKey);
        const nextDates = exists
          ? h.completedDates.filter((d) => d !== dateKey)
          : [...h.completedDates, dateKey].sort();
        const nextRestDates = !exists && h.restDates
          ? h.restDates.filter((d) => d !== dateKey)
          : h.restDates;
        return { ...h, completedDates: nextDates, restDates: nextRestDates };
      }),
    }));
  }, []);

  const toggleHabitRestDate = useCallback((habitId: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const currentRest = h.restDates ?? [];
        const exists = currentRest.includes(dateKey);
        const nextRestDates = exists
          ? currentRest.filter((d) => d !== dateKey)
          : [...currentRest, dateKey].sort();
        const nextCompletedDates = !exists
          ? h.completedDates.filter((d) => d !== dateKey)
          : h.completedDates;
        return {
          ...h,
          completedDates: nextCompletedDates,
          restDates: nextRestDates,
        };
      }),
    }));
  }, []);

  // --- CHECK-IN ---
  const saveCheckIn = useCallback(
    (input: { date?: string; mood: MoodLevel; energy: EnergyLevel; note: string }) => {
      const targetDate = input.date || selectedDate;
      const entry: DailyCheckIn = {
        date: targetDate,
        mood: input.mood,
        energy: input.energy,
        note: input.note,
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        checkInsByDate: {
          ...prev.checkInsByDate,
          [targetDate]: entry,
        },
      }));
    },
    [selectedDate]
  );

  // --- JOURNAL ---
  const saveJournalEntry = useCallback(
    (input: {
      id?: string;
      date: string;
      title: string;
      prompt: string | null;
      content: string;
      tags: string[];
      photoIds?: string[];
    }): JournalEntry => {
      const now = new Date().toISOString();
      const normalizedTags = Array.from(
        new Set(
          input.tags
            .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
            .filter(Boolean)
        )
      );
      const normalizedPhotos = Array.isArray(input.photoIds)
        ? Array.from(new Set(input.photoIds.filter((id) => typeof id === 'string' && id.trim().length > 0)))
        : undefined;

      let saved: JournalEntry = {
        id: input.id || generateId('jrn'),
        date: input.date,
        title: input.title.trim() || 'Untitled entry',
        prompt: input.prompt,
        content: input.content.trim(),
        tags: normalizedTags,
        photoIds: normalizedPhotos ?? [],
        createdAt: now,
        updatedAt: now,
      };

      setData((prev) => {
        if (input.id) {
          const existing = prev.journalEntries.find((e) => e.id === input.id);
          if (existing) {
            saved = {
              ...saved,
              photoIds: normalizedPhotos ?? existing.photoIds ?? [],
              createdAt: existing.createdAt,
            };
            return {
              ...prev,
              journalEntries: prev.journalEntries.map((e) => (e.id === input.id ? saved : e)),
            };
          }
        }
        return {
          ...prev,
          journalEntries: [saved, ...prev.journalEntries],
        };
      });

      return saved;
    },
    []
  );

  const deleteJournalEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((e) => e.id !== id),
    }));
  }, []);

  // --- QUICK CAPTURE & INBOX ---
  const addInboxItem = useCallback(
    (input: {
      kind: CaptureKind;
      title: string;
      note?: string;
      amount?: number | null;
    }): InboxItem => {
      const item: InboxItem = {
        id: generateId('inb'),
        kind: input.kind,
        title: input.title.trim(),
        note: (input.note ?? '').trim(),
        amount:
          input.kind === 'expense' &&
          typeof input.amount === 'number' &&
          Number.isFinite(input.amount) &&
          input.amount >= 0
            ? Math.round(input.amount * 100) / 100
            : null,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        inboxItems: [item, ...prev.inboxItems],
      }));
      return item;
    },
    []
  );

  const updateInboxItem = useCallback(
    (
      id: string,
      input: {
        kind: CaptureKind;
        title: string;
        note: string;
        amount: number | null;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        inboxItems: prev.inboxItems.map((item) =>
          item.id === id
            ? {
                ...item,
                kind: input.kind,
                title: trimmed,
                note: input.note.trim(),
                amount:
                  input.kind === 'expense' &&
                  typeof input.amount === 'number' &&
                  Number.isFinite(input.amount) &&
                  input.amount >= 0
                    ? Math.round(input.amount * 100) / 100
                    : null,
              }
            : item
        ),
      }));
    },
    []
  );

  const deleteInboxItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.filter((item) => item.id !== id),
    }));
  }, []);

  const moveInboxItem = useCallback(
    (
      id: string,
      destination: Exclude<CaptureDestination, 'inbox'>
    ): { ok: boolean; reason?: string } => {
      const item = data.inboxItems.find((i) => i.id === id);
      if (!item) return { ok: false, reason: 'Item not found.' };

      const targetDate = selectedDate || getTodayKey();
      const formattedLabel =
        item.kind === 'expense' && item.amount !== null
          ? `${item.title} ($${item.amount.toFixed(2)})`
          : item.title;

      if (destination === 'priorities') {
        const currentPriorities = data.prioritiesByDate[targetDate] ?? [];
        if (currentPriorities.length >= 3) {
          return {
            ok: false,
            reason: 'Top 3 Priorities is full for the selected date.',
          };
        }
      }

      const now = new Date().toISOString();

      setData((prev) => {
        const remainingInbox = prev.inboxItems.filter((i) => i.id !== id);

        if (destination === 'goals') {
          return {
            ...prev,
            inboxItems: remainingInbox,
            goals: [
              {
                id: generateId('goal'),
                date: targetDate,
                title: formattedLabel,
                completed: false,
                createdAt: now,
              },
              ...prev.goals,
            ],
          };
        }

        if (destination === 'priorities') {
          const list = prev.prioritiesByDate[targetDate] ?? [];
          if (list.length >= 3) return prev;
          return {
            ...prev,
            inboxItems: remainingInbox,
            prioritiesByDate: {
              ...prev.prioritiesByDate,
              [targetDate]: [
                ...list,
                { id: generateId('prio'), title: formattedLabel, completed: false },
              ],
            },
          };
        }

        if (destination === 'habits') {
          const categoryMap: Record<CaptureKind, HabitCategory> = {
            thought: 'Mind',
            expense: 'Routine',
            idea: 'Learning',
            task: 'Focus',
          };
          const newHabit: HabitItem = {
            id: generateId('hab'),
            name: formattedLabel,
            category: categoryMap[item.kind],
            schedule: 'daily',
            customDays: [],
            completedDates: [],
            createdAt: getTodayKey(),
          };
          return {
            ...prev,
            inboxItems: remainingInbox,
            habits: [newHabit, ...prev.habits],
          };
        }

        // destination === 'journal'
        const bodyLines: string[] = [];
        if (item.kind === 'expense' && item.amount !== null) {
          bodyLines.push(`Amount: $${item.amount.toFixed(2)}`);
        }
        if (item.note) {
          bodyLines.push(item.note);
        } else {
          bodyLines.push(item.title);
        }

        const newEntry: JournalEntry = {
          id: generateId('jrn'),
          date: targetDate,
          title: item.title,
          prompt: null,
          content: bodyLines.join('\n\n'),
          tags: [item.kind, 'inbox'],
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          inboxItems: remainingInbox,
          journalEntries: [newEntry, ...prev.journalEntries],
        };
      });

      return { ok: true };
    },
    [data.inboxItems, data.prioritiesByDate, selectedDate]
  );

  // --- CALENDAR TIME BLOCKS & DAY TEMPLATES ---
  const addTimeBlock = useCallback(
    (input: {
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      category: CalendarCategory;
      recurrence: BlockRecurrence;
      customDays: number[];
      note?: string;
    }): TimeBlock => {
      const block: TimeBlock = {
        id: generateId('blk'),
        title: input.title.trim(),
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        category: input.category,
        recurrence: input.recurrence,
        customDays: input.recurrence === 'custom' ? [...input.customDays].sort((a, b) => a - b) : [],
        note: (input.note ?? '').trim(),
        occurrences: {},
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        timeBlocks: [...prev.timeBlocks, block],
      }));
      return block;
    },
    []
  );

  const updateTimeBlock = useCallback(
    (
      id: string,
      input: {
        title: string;
        date: string;
        startTime: string;
        endTime: string;
        category: CalendarCategory;
        recurrence: BlockRecurrence;
        customDays: number[];
        note: string;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        timeBlocks: prev.timeBlocks.map((b) =>
          b.id === id
            ? {
                ...b,
                title: trimmed,
                date: input.date,
                startTime: input.startTime,
                endTime: input.endTime,
                category: input.category,
                recurrence: input.recurrence,
                customDays:
                  input.recurrence === 'custom'
                    ? [...input.customDays].sort((a, b2) => a - b2)
                    : [],
                note: input.note.trim(),
              }
            : b
        ),
      }));
    },
    []
  );

  const deleteTimeBlock = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter((b) => b.id !== id),
    }));
  }, []);

  const setTimeBlockStatus = useCallback(
    (blockId: string, dateKey: string, status: BlockStatus) => {
      setData((prev) => ({
        ...prev,
        timeBlocks: prev.timeBlocks.map((b) => {
          if (b.id !== blockId) return b;
          const nextOccurrences = { ...b.occurrences };
          if (status === 'pending') {
            delete nextOccurrences[dateKey];
          } else {
            nextOccurrences[dateKey] = {
              ...(nextOccurrences[dateKey] ?? {}),
              status,
            };
          }
          return { ...b, occurrences: nextOccurrences };
        }),
      }));
    },
    []
  );

  const moveTimeBlockOccurrence = useCallback(
    (
      blockId: string,
      fromDateKey: string,
      toDateKey: string,
      toStartTime: string,
      toEndTime: string
    ) => {
      setData((prev) => {
        const source = prev.timeBlocks.find((b) => b.id === blockId);
        if (!source) return prev;

        // Mark original occurrence as moved AND create a concrete rescheduled block at the new slot
        const updatedBlocks = prev.timeBlocks.map((b) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            occurrences: {
              ...b.occurrences,
              [fromDateKey]: {
                status: 'moved' as BlockStatus,
                movedToDate: toDateKey,
                movedToStart: toStartTime,
                movedToEnd: toEndTime,
              },
            },
          };
        });

        const rescheduledBlock: TimeBlock = {
          id: generateId('blk'),
          title: source.title,
          date: toDateKey,
          startTime: toStartTime,
          endTime: toEndTime,
          category: source.category,
          recurrence: 'none',
          customDays: [],
          note: source.note,
          occurrences: {},
          createdAt: new Date().toISOString(),
        };

        return {
          ...prev,
          timeBlocks: [...updatedBlocks, rescheduledBlock],
        };
      });
    },
    []
  );

  const saveDayTemplate = useCallback(
    (input: {
      name: string;
      description: string;
      blocks: DayTemplateBlock[];
    }): DayTemplate => {
      const template: DayTemplate = {
        id: generateId('tpl'),
        name: input.name.trim(),
        description: input.description.trim(),
        blocks: input.blocks.map((b) => ({ ...b })),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        dayTemplates: [template, ...prev.dayTemplates],
      }));
      return template;
    },
    []
  );

  const deleteDayTemplate = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      dayTemplates: prev.dayTemplates.filter((t) => t.id !== id),
    }));
  }, []);

  const applyDayTemplate = useCallback(
    (
      templateId: string,
      targetDateKey: string,
      mode: 'append' | 'replace' = 'append'
    ): number => {
      const template = data.dayTemplates.find((t) => t.id === templateId);
      if (!template || template.blocks.length === 0) return 0;

      const now = new Date().toISOString();
      const created: TimeBlock[] = template.blocks.map((tb) => ({
        id: generateId('blk'),
        title: tb.title,
        date: targetDateKey,
        startTime: tb.startTime,
        endTime: tb.endTime,
        category: tb.category,
        recurrence: 'none',
        customDays: [],
        note: tb.note,
        occurrences: {},
        createdAt: now,
      }));

      setData((prev) => {
        const base =
          mode === 'replace'
            ? prev.timeBlocks.filter(
                (b) => !(b.recurrence === 'none' && b.date === targetDateKey)
              )
            : prev.timeBlocks;
        return {
          ...prev,
          timeBlocks: [...base, ...created],
        };
      });

      return created.length;
    },
    [data.dayTemplates]
  );

  // --- FINANCE ---
  const syncSavingsHistory = (
    history: { month: string; total: number }[],
    nextGoals: SavingsGoal[]
  ) => {
    const currentMonth = getMonthKey(getTodayKey());
    const total = Math.round(
      nextGoals.reduce((sum, g) => sum + Math.max(0, g.currentAmount), 0) * 100
    ) / 100;
    const exists = history.some((pt) => pt.month === currentMonth);
    const updated = exists
      ? history.map((pt) => (pt.month === currentMonth ? { ...pt, total } : pt))
      : [...history, { month: currentMonth, total }];
    return updated.sort((a, b) => a.month.localeCompare(b.month));
  };

  const setCurrency = useCallback((currency: CurrencyCode) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        currency,
      },
    }));
  }, []);

  const addTransaction = useCallback(
    (input: {
      type: FinanceTransactionType;
      title: string;
      amount: number;
      categoryId: string;
      date: string;
      note?: string;
    }): FinanceTransaction => {
      const tx: FinanceTransaction = {
        id: generateId('tx'),
        type: input.type,
        title: input.title.trim(),
        amount: Math.max(0, Math.round(input.amount * 100) / 100),
        categoryId: input.categoryId,
        date: input.date,
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          transactions: [tx, ...prev.finance.transactions],
        },
      }));
      return tx;
    },
    []
  );

  const updateTransaction = useCallback(
    (
      id: string,
      input: {
        type: FinanceTransactionType;
        title: string;
        amount: number;
        categoryId: string;
        date: string;
        note: string;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          transactions: prev.finance.transactions.map((t) =>
            t.id === id
              ? {
                  ...t,
                  type: input.type,
                  title: trimmed,
                  amount: Math.max(0, Math.round(input.amount * 100) / 100),
                  categoryId: input.categoryId,
                  date: input.date,
                  note: input.note.trim(),
                }
              : t
          ),
        },
      }));
    },
    []
  );

  const deleteTransaction = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        transactions: prev.finance.transactions.filter((t) => t.id !== id),
      },
    }));
  }, []);

  const restoreDeletedTransaction = useCallback((tx: FinanceTransaction) => {
    setData((prev) => {
      if (prev.finance.transactions.some((t) => t.id === tx.id)) return prev;
      return {
        ...prev,
        finance: {
          ...prev.finance,
          transactions: [tx, ...prev.finance.transactions],
        },
      };
    });
  }, []);

  const addBudgetCategory = useCallback(
    (input: {
      name: string;
      monthlyLimit: number;
      colorKey: CalendarCategory;
    }): BudgetCategory => {
      const cat: BudgetCategory = {
        id: generateId('cat'),
        name: input.name.trim(),
        monthlyLimit: Math.max(0, Math.round(input.monthlyLimit * 100) / 100),
        colorKey: input.colorKey,
      };
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          budgetCategories: [...prev.finance.budgetCategories, cat],
        },
      }));
      return cat;
    },
    []
  );

  const updateBudgetCategory = useCallback(
    (
      id: string,
      input: { name: string; monthlyLimit: number; colorKey: CalendarCategory }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          budgetCategories: prev.finance.budgetCategories.map((c) =>
            c.id === id
              ? {
                  ...c,
                  name: trimmed,
                  monthlyLimit: Math.max(0, Math.round(input.monthlyLimit * 100) / 100),
                  colorKey: input.colorKey,
                }
              : c
          ),
        },
      }));
    },
    []
  );

  const deleteBudgetCategory = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        budgetCategories: prev.finance.budgetCategories.filter((c) => c.id !== id),
      },
    }));
  }, []);

  const addSavingsGoal = useCallback(
    (input: {
      name: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      note?: string;
    }): SavingsGoal => {
      const goal: SavingsGoal = {
        id: generateId('sav'),
        name: input.name.trim(),
        targetAmount: Math.max(1, Math.round(input.targetAmount * 100) / 100),
        currentAmount: Math.max(0, Math.round(input.currentAmount * 100) / 100),
        targetDate: input.targetDate,
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        const nextGoals = [goal, ...prev.finance.savingsGoals];
        return {
          ...prev,
          finance: {
            ...prev.finance,
            savingsGoals: nextGoals,
            savingsHistory: syncSavingsHistory(prev.finance.savingsHistory, nextGoals),
          },
        };
      });
      return goal;
    },
    []
  );

  const updateSavingsGoal = useCallback(
    (
      id: string,
      input: {
        name: string;
        targetAmount: number;
        currentAmount: number;
        targetDate: string;
        note: string;
      }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      setData((prev) => {
        const nextGoals = prev.finance.savingsGoals.map((g) =>
          g.id === id
            ? {
                ...g,
                name: trimmed,
                targetAmount: Math.max(1, Math.round(input.targetAmount * 100) / 100),
                currentAmount: Math.max(0, Math.round(input.currentAmount * 100) / 100),
                targetDate: input.targetDate,
                note: input.note.trim(),
              }
            : g
        );
        return {
          ...prev,
          finance: {
            ...prev.finance,
            savingsGoals: nextGoals,
            savingsHistory: syncSavingsHistory(prev.finance.savingsHistory, nextGoals),
          },
        };
      });
    },
    []
  );

  const adjustSavingsGoal = useCallback((id: string, delta: number) => {
    if (!Number.isFinite(delta) || delta === 0) return;
    setData((prev) => {
      const nextGoals = prev.finance.savingsGoals.map((g) =>
        g.id === id
          ? {
              ...g,
              currentAmount: Math.max(
                0,
                Math.round((g.currentAmount + delta) * 100) / 100
              ),
            }
          : g
      );
      return {
        ...prev,
        finance: {
          ...prev.finance,
          savingsGoals: nextGoals,
          savingsHistory: syncSavingsHistory(prev.finance.savingsHistory, nextGoals),
        },
      };
    });
  }, []);

  const deleteSavingsGoal = useCallback((id: string) => {
    setData((prev) => {
      const nextGoals = prev.finance.savingsGoals.filter((g) => g.id !== id);
      return {
        ...prev,
        finance: {
          ...prev.finance,
          savingsGoals: nextGoals,
          savingsHistory: syncSavingsHistory(prev.finance.savingsHistory, nextGoals),
        },
      };
    });
  }, []);

  const addDebtAccount = useCallback(
    (input: {
      name: string;
      lender: string;
      totalAmount: number;
      remainingAmount: number;
      interestRate: number;
      minimumPayment: number;
      dueDay: number;
    }): DebtAccount => {
      const total = Math.max(1, Math.round(input.totalAmount * 100) / 100);
      const remaining = Math.min(
        total,
        Math.max(0, Math.round(input.remainingAmount * 100) / 100)
      );
      const debt: DebtAccount = {
        id: generateId('debt'),
        name: input.name.trim(),
        lender: input.lender.trim(),
        totalAmount: total,
        remainingAmount: remaining,
        interestRate: Math.max(0, Math.round(input.interestRate * 100) / 100),
        minimumPayment: Math.max(0, Math.round(input.minimumPayment * 100) / 100),
        dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay || 1))),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          debts: [debt, ...prev.finance.debts],
        },
      }));
      return debt;
    },
    []
  );

  const updateDebtAccount = useCallback(
    (
      id: string,
      input: {
        name: string;
        lender: string;
        totalAmount: number;
        remainingAmount: number;
        interestRate: number;
        minimumPayment: number;
        dueDay: number;
      }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      const total = Math.max(1, Math.round(input.totalAmount * 100) / 100);
      const remaining = Math.min(
        total,
        Math.max(0, Math.round(input.remainingAmount * 100) / 100)
      );
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          debts: prev.finance.debts.map((d) =>
            d.id === id
              ? {
                  ...d,
                  name: trimmed,
                  lender: input.lender.trim(),
                  totalAmount: total,
                  remainingAmount: remaining,
                  interestRate: Math.max(0, Math.round(input.interestRate * 100) / 100),
                  minimumPayment: Math.max(0, Math.round(input.minimumPayment * 100) / 100),
                  dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay || 1))),
                }
              : d
          ),
        },
      }));
    },
    []
  );

  const logDebtPayment = useCallback(
    (id: string, amount: number, logAsExpense = true) => {
      const pay = Math.max(0, Math.round(amount * 100) / 100);
      if (pay <= 0) return;
      setData((prev) => {
        const target = prev.finance.debts.find((d) => d.id === id);
        if (!target) return prev;
        const nextDebts = prev.finance.debts.map((d) =>
          d.id === id
            ? {
                ...d,
                remainingAmount: Math.max(
                  0,
                  Math.round((d.remainingAmount - pay) * 100) / 100
                ),
              }
            : d
        );
        const nextTransactions = logAsExpense
          ? [
              {
                id: generateId('tx'),
                type: 'expense' as const,
                title: `Debt payment — ${target.name}`,
                amount: pay,
                categoryId:
                  prev.finance.budgetCategories.find((c) => c.id === 'cat_subs')?.id ??
                  prev.finance.budgetCategories[0]?.id ??
                  'cat_subs',
                date: getTodayKey(),
                note: target.lender ? `Lender: ${target.lender}` : '',
                createdAt: new Date().toISOString(),
              },
              ...prev.finance.transactions,
            ]
          : prev.finance.transactions;

        return {
          ...prev,
          finance: {
            ...prev.finance,
            debts: nextDebts,
            transactions: nextTransactions,
          },
        };
      });
    },
    []
  );

  const deleteDebtAccount = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        debts: prev.finance.debts.filter((d) => d.id !== id),
      },
    }));
  }, []);

  const addFinanceSchedule = useCallback(
    (input: {
      kind: FinanceScheduleKind;
      title: string;
      amount: number;
      dayOfMonth: number;
      secondDayOfMonth?: number;
      frequency: FinanceScheduleFrequency;
      anchorDate: string;
      categoryId: string;
      note?: string;
    }): FinanceScheduleItem => {
      const item: FinanceScheduleItem = {
        id: generateId('sch'),
        kind: input.kind,
        title: input.title.trim(),
        amount: Math.max(0, Math.round(input.amount * 100) / 100),
        dayOfMonth: Math.max(1, Math.min(31, Math.round(input.dayOfMonth || 1))),
        secondDayOfMonth:
          input.frequency === 'semi-monthly'
            ? Math.max(1, Math.min(31, Math.round(input.secondDayOfMonth || 30)))
            : undefined,
        frequency: input.frequency,
        anchorDate: input.anchorDate || getTodayKey(),
        categoryId: input.categoryId,
        paidDates: [],
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          schedules: [item, ...prev.finance.schedules],
        },
      }));
      return item;
    },
    []
  );

  const updateFinanceSchedule = useCallback(
    (
      id: string,
      input: {
        kind: FinanceScheduleKind;
        title: string;
        amount: number;
        dayOfMonth: number;
        secondDayOfMonth?: number;
        frequency: FinanceScheduleFrequency;
        anchorDate: string;
        categoryId: string;
        note: string;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          schedules: prev.finance.schedules.map((s) =>
            s.id === id
              ? {
                  ...s,
                  kind: input.kind,
                  title: trimmed,
                  amount: Math.max(0, Math.round(input.amount * 100) / 100),
                  dayOfMonth: Math.max(1, Math.min(31, Math.round(input.dayOfMonth || 1))),
                  secondDayOfMonth:
                    input.frequency === 'semi-monthly'
                      ? Math.max(1, Math.min(31, Math.round(input.secondDayOfMonth || 30)))
                      : undefined,
                  frequency: input.frequency,
                  anchorDate: input.anchorDate || s.anchorDate,
                  categoryId: input.categoryId,
                  note: input.note.trim(),
                }
              : s
          ),
        },
      }));
    },
    []
  );

  const deleteFinanceSchedule = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        schedules: prev.finance.schedules.filter((s) => s.id !== id),
      },
    }));
  }, []);

  const toggleFinanceSchedulePaid = useCallback(
    (id: string, dateKey: string, alsoLogTransaction = false) => {
      setData((prev) => {
        const target = prev.finance.schedules.find((s) => s.id === id);
        if (!target) return prev;
        const alreadyPaid = target.paidDates.includes(dateKey);
        const nextSchedules = prev.finance.schedules.map((s) => {
          if (s.id !== id) return s;
          return {
            ...s,
            paidDates: alreadyPaid
              ? s.paidDates.filter((d) => d !== dateKey)
              : [...s.paidDates, dateKey].sort(),
          };
        });

        const nextTransactions =
          !alreadyPaid && alsoLogTransaction
            ? [
                {
                  id: generateId('tx'),
                  type: target.kind === 'payday' ? ('income' as const) : ('expense' as const),
                  title: target.title,
                  amount: target.amount,
                  categoryId: target.categoryId,
                  date: dateKey,
                  note: target.note || (target.kind === 'payday' ? 'Scheduled payday' : 'Scheduled bill'),
                  createdAt: new Date().toISOString(),
                },
                ...prev.finance.transactions,
              ]
            : prev.finance.transactions;

        return {
          ...prev,
          finance: {
            ...prev.finance,
            schedules: nextSchedules,
            transactions: nextTransactions,
          },
        };
      });
    },
    []
  );

  const addSubscription = useCallback(
    (input: {
      name: string;
      amount: number;
      billingCycle: 'monthly' | 'yearly';
      nextBillDay: number;
      categoryId: string;
      note?: string;
    }): SubscriptionItem => {
      const sub: SubscriptionItem = {
        id: generateId('sub'),
        name: input.name.trim(),
        amount: Math.max(0, Math.round(input.amount * 100) / 100),
        billingCycle: input.billingCycle,
        nextBillDay: Math.max(1, Math.min(31, Math.round(input.nextBillDay || 1))),
        categoryId: input.categoryId,
        active: true,
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          subscriptions: [sub, ...prev.finance.subscriptions],
        },
      }));
      return sub;
    },
    []
  );

  const updateSubscription = useCallback(
    (
      id: string,
      input: {
        name: string;
        amount: number;
        billingCycle: 'monthly' | 'yearly';
        nextBillDay: number;
        categoryId: string;
        active: boolean;
        note: string;
      }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          subscriptions: prev.finance.subscriptions.map((s) =>
            s.id === id
              ? {
                  ...s,
                  name: trimmed,
                  amount: Math.max(0, Math.round(input.amount * 100) / 100),
                  billingCycle: input.billingCycle,
                  nextBillDay: Math.max(1, Math.min(31, Math.round(input.nextBillDay || 1))),
                  categoryId: input.categoryId,
                  active: input.active,
                  note: input.note.trim(),
                }
              : s
          ),
        },
      }));
    },
    []
  );

  const toggleSubscriptionActive = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        subscriptions: prev.finance.subscriptions.map((s) =>
          s.id === id ? { ...s, active: !s.active } : s
        ),
      },
    }));
  }, []);

  const deleteSubscription = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        subscriptions: prev.finance.subscriptions.filter((s) => s.id !== id),
      },
    }));
  }, []);

  const addNetWorthAccount = useCallback(
    (input: {
      name: string;
      kind: 'asset' | 'liability';
      category: string;
      balance: number;
    }): NetWorthAccount => {
      const acc: NetWorthAccount = {
        id: generateId('nw'),
        name: input.name.trim(),
        kind: input.kind,
        category: input.category.trim() || (input.kind === 'asset' ? 'Cash' : 'Other'),
        balance: Math.max(0, Math.round(input.balance * 100) / 100),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          netWorthAccounts: [acc, ...prev.finance.netWorthAccounts],
        },
      }));
      return acc;
    },
    []
  );

  const updateNetWorthAccount = useCallback(
    (
      id: string,
      input: {
        name: string;
        kind: 'asset' | 'liability';
        category: string;
        balance: number;
      }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          netWorthAccounts: prev.finance.netWorthAccounts.map((a) =>
            a.id === id
              ? {
                  ...a,
                  name: trimmed,
                  kind: input.kind,
                  category: input.category.trim() || a.category,
                  balance: Math.max(0, Math.round(input.balance * 100) / 100),
                  updatedAt: new Date().toISOString(),
                }
              : a
          ),
        },
      }));
    },
    []
  );

  const deleteNetWorthAccount = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        netWorthAccounts: prev.finance.netWorthAccounts.filter((a) => a.id !== id),
      },
    }));
  }, []);

  // --- DATA MANAGEMENT (IndexedDB + Full Media Bundle) ---
  const exportDataJson = useCallback(async () => {
    const allMedia = await listAllMediaAssets();
    const mediaBundle: Record<string, MediaAssetRecord> = {};
    for (const asset of allMedia) {
      mediaBundle[asset.id] = asset;
    }
    return JSON.stringify({ ...data, __mediaBundle: mediaBundle }, null, 2);
  }, [data]);

  const importDataJson = useCallback(async (jsonText: string) => {
    const parsed = parseImportedBackup(jsonText);
    if (!parsed) return false;
    await clearAllMediaAssets();
    if (parsed.mediaBundle) {
      await restoreMediaBundle(parsed.mediaBundle);
    }
    setData(parsed.data);
    await saveLifeDataToIdb(parsed.data);
    saveLifeData(parsed.data);
    return true;
  }, []);

  const resetToSampleData = useCallback(() => {
    const seed = createSeedData();
    setData(seed);
    void clearAllMediaAssets();
    void saveLifeDataToIdb(seed);
  }, []);

  const clearAllData = useCallback(() => {
    const empty = createEmptyData();
    setData(empty);
    setActivePracticeTimer(null);
    void clearAllMediaAssets();
    void saveLifeDataToIdb(empty);
  }, []);

  // --- FITNESS & HEALTH ---
  const addWorkout = useCallback(
    (input: {
      date: string;
      exercise: string;
      category: WorkoutCategory;
      sets: number;
      reps: number;
      weightKg: number;
      durationMin: number;
      note?: string;
    }): WorkoutLog => {
      const entry: WorkoutLog = {
        id: generateId('wrk'),
        date: input.date,
        exercise: input.exercise.trim(),
        category: input.category,
        sets: Math.max(0, Math.round(input.sets)),
        reps: Math.max(0, Math.round(input.reps)),
        weightKg: Math.max(0, Math.round(input.weightKg * 10) / 10),
        durationMin: Math.max(0, Math.round(input.durationMin)),
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          workouts: [entry, ...prev.health.workouts],
        },
      }));
      return entry;
    },
    []
  );

  const updateWorkout = useCallback(
    (
      id: string,
      input: {
        date: string;
        exercise: string;
        category: WorkoutCategory;
        sets: number;
        reps: number;
        weightKg: number;
        durationMin: number;
        note: string;
      }
    ) => {
      const trimmed = input.exercise.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          workouts: prev.health.workouts.map((w) =>
            w.id === id
              ? {
                  ...w,
                  date: input.date,
                  exercise: trimmed,
                  category: input.category,
                  sets: Math.max(0, Math.round(input.sets)),
                  reps: Math.max(0, Math.round(input.reps)),
                  weightKg: Math.max(0, Math.round(input.weightKg * 10) / 10),
                  durationMin: Math.max(0, Math.round(input.durationMin)),
                  note: input.note.trim(),
                }
              : w
          ),
        },
      }));
    },
    []
  );

  const deleteWorkout = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        workouts: prev.health.workouts.filter((w) => w.id !== id),
      },
    }));
  }, []);

  const restoreDeletedWorkout = useCallback((workout: WorkoutLog) => {
    setData((prev) => {
      if (prev.health.workouts.some((w) => w.id === workout.id)) return prev;
      return {
        ...prev,
        health: {
          ...prev.health,
          workouts: [workout, ...prev.health.workouts],
        },
      };
    });
  }, []);

  const addBodyMeasurement = useCallback(
    (input: {
      date: string;
      weightKg: number;
      waistCm: number | null;
      chestCm: number | null;
      armsCm: number | null;
      hipsCm: number | null;
      bodyFatPct: number | null;
      note?: string;
    }): BodyMeasurement => {
      const roundOpt = (v: number | null) =>
        v !== null && Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : null;
      const entry: BodyMeasurement = {
        id: generateId('meas'),
        date: input.date,
        weightKg: Math.max(0, Math.round(input.weightKg * 10) / 10),
        waistCm: roundOpt(input.waistCm),
        chestCm: roundOpt(input.chestCm),
        armsCm: roundOpt(input.armsCm),
        hipsCm: roundOpt(input.hipsCm),
        bodyFatPct: roundOpt(input.bodyFatPct),
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          measurements: [...prev.health.measurements, entry].sort((a, b) =>
            a.date.localeCompare(b.date)
          ),
        },
      }));
      return entry;
    },
    []
  );

  const deleteBodyMeasurement = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        measurements: prev.health.measurements.filter((m) => m.id !== id),
      },
    }));
  }, []);

  const setWaterGoalMl = useCallback((goalMl: number) => {
    const clean = Math.max(500, Math.min(10000, Math.round(goalMl)));
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        waterGoalMl: clean,
      },
    }));
  }, []);

  const adjustWaterIntake = useCallback((dateKey: string, deltaMl: number) => {
    setData((prev) => {
      const current = prev.health.waterByDate[dateKey] ?? 0;
      const next = Math.max(0, Math.round(current + deltaMl));
      return {
        ...prev,
        health: {
          ...prev.health,
          waterByDate: {
            ...prev.health.waterByDate,
            [dateKey]: next,
          },
        },
      };
    });
  }, []);

  const setWaterIntake = useCallback((dateKey: string, amountMl: number) => {
    const next = Math.max(0, Math.round(amountMl));
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        waterByDate: {
          ...prev.health.waterByDate,
          [dateKey]: next,
        },
      },
    }));
  }, []);

  const saveSleepLog = useCallback(
    (input: {
      date: string;
      bedtime: string;
      wakeTime: string;
      hours: number;
      quality: SleepQuality;
      note: string;
    }): SleepLog => {
      const entry: SleepLog = {
        date: input.date,
        bedtime: input.bedtime,
        wakeTime: input.wakeTime,
        hours: Math.max(0, Math.min(24, Math.round(input.hours * 10) / 10)),
        quality: input.quality,
        note: input.note.trim(),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          sleepByDate: {
            ...prev.health.sleepByDate,
            [input.date]: entry,
          },
        },
      }));
      return entry;
    },
    []
  );

  const deleteSleepLog = useCallback((dateKey: string) => {
    setData((prev) => {
      const next = { ...prev.health.sleepByDate };
      delete next[dateKey];
      return {
        ...prev,
        health: {
          ...prev.health,
          sleepByDate: next,
        },
      };
    });
  }, []);

  const addMealNote = useCallback(
    (input: {
      date: string;
      mealType: MealType;
      time: string;
      title: string;
      calories: number | null;
      proteinG: number | null;
      note?: string;
    }): MealNote => {
      const entry: MealNote = {
        id: generateId('meal'),
        date: input.date,
        mealType: input.mealType,
        time: input.time,
        title: input.title.trim(),
        calories:
          input.calories !== null && Number.isFinite(input.calories) && input.calories >= 0
            ? Math.round(input.calories)
            : null,
        proteinG:
          input.proteinG !== null && Number.isFinite(input.proteinG) && input.proteinG >= 0
            ? Math.round(input.proteinG)
            : null,
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          mealNotes: [entry, ...prev.health.mealNotes],
        },
      }));
      return entry;
    },
    []
  );

  const deleteMealNote = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        mealNotes: prev.health.mealNotes.filter((m) => m.id !== id),
      },
    }));
  }, []);

  const addFitnessGoal = useCallback(
    (input: {
      title: string;
      unit: string;
      startValue: number;
      currentValue: number;
      targetValue: number;
      targetDate: string;
      note?: string;
    }): FitnessGoal => {
      const goal: FitnessGoal = {
        id: generateId('fg'),
        title: input.title.trim(),
        unit: input.unit.trim() || 'pts',
        startValue: Math.round(input.startValue * 10) / 10,
        currentValue: Math.round(input.currentValue * 10) / 10,
        targetValue: Math.round(input.targetValue * 10) / 10,
        targetDate: input.targetDate,
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          fitnessGoals: [goal, ...prev.health.fitnessGoals],
        },
      }));
      return goal;
    },
    []
  );

  const updateFitnessGoalCurrent = useCallback((id: string, nextValue: number) => {
    if (!Number.isFinite(nextValue)) return;
    const rounded = Math.round(nextValue * 10) / 10;
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        fitnessGoals: prev.health.fitnessGoals.map((g) =>
          g.id === id ? { ...g, currentValue: rounded } : g
        ),
      },
    }));
  }, []);

  const deleteFitnessGoal = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        fitnessGoals: prev.health.fitnessGoals.filter((g) => g.id !== id),
      },
    }));
  }, []);

  const addHealthRecord = useCallback(
    (input: {
      kind: HealthRecordKind;
      title: string;
      provider: string;
      details: string;
      date: string;
      time: string;
      frequency: HealthReminderFrequency;
      showOnCalendar: boolean;
      note?: string;
    }): HealthRecord => {
      const record: HealthRecord = {
        id: generateId('hrec'),
        kind: input.kind,
        title: input.title.trim(),
        provider: input.provider.trim(),
        details: input.details.trim(),
        date: input.date,
        time: input.time,
        frequency: input.frequency,
        showOnCalendar: input.showOnCalendar,
        completedDates: [],
        note: (input.note ?? '').trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          records: [record, ...prev.health.records],
        },
      }));
      return record;
    },
    []
  );

  const updateHealthRecord = useCallback(
    (
      id: string,
      input: {
        kind: HealthRecordKind;
        title: string;
        provider: string;
        details: string;
        date: string;
        time: string;
        frequency: HealthReminderFrequency;
        showOnCalendar: boolean;
        note: string;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        health: {
          ...prev.health,
          records: prev.health.records.map((r) =>
            r.id === id
              ? {
                  ...r,
                  kind: input.kind,
                  title: trimmed,
                  provider: input.provider.trim(),
                  details: input.details.trim(),
                  date: input.date,
                  time: input.time,
                  frequency: input.frequency,
                  showOnCalendar: input.showOnCalendar,
                  note: input.note.trim(),
                }
              : r
          ),
        },
      }));
    },
    []
  );

  const toggleHealthRecordDate = useCallback((id: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        records: prev.health.records.map((r) => {
          if (r.id !== id) return r;
          const exists = r.completedDates.includes(dateKey);
          return {
            ...r,
            completedDates: exists
              ? r.completedDates.filter((d) => d !== dateKey)
              : [...r.completedDates, dateKey].sort(),
          };
        }),
      },
    }));
  }, []);

  const toggleHealthRecordCalendar = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        records: prev.health.records.map((r) =>
          r.id === id ? { ...r, showOnCalendar: !r.showOnCalendar } : r
        ),
      },
    }));
  }, []);

  const deleteHealthRecord = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      health: {
        ...prev.health,
        records: prev.health.records.filter((r) => r.id !== id),
      },
    }));
  }, []);

  // --- READING & KNOWLEDGE ---
  const setDailyPageGoal = useCallback((pagesPerDay: number) => {
    const clamped = Math.max(1, Math.min(500, Math.round(pagesPerDay || 25)));
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        dailyPageGoal: clamped,
      },
    }));
  }, []);

  const addBook = useCallback(
    (input: {
      title: string;
      author: string;
      totalPages: number;
      genre: string;
      status: BookStatus;
      rating: number;
      coverMediaId: string | null;
      dateStarted?: string | null;
      dateFinished?: string | null;
    }): BookItem => {
      const today = getTodayKey();
      const now = new Date().toISOString();
      const totalPages = Math.max(1, Math.round(input.totalPages || 100));
      const dateStarted =
        input.dateStarted ??
        (input.status === 'reading' || input.status === 'finished' ? today : null);
      const dateFinished =
        input.dateFinished ?? (input.status === 'finished' ? today : null);

      const book: BookItem = {
        id: generateId('book'),
        title: input.title.trim(),
        author: input.author.trim() || 'Unknown Author',
        totalPages,
        pagesRead: input.status === 'finished' ? totalPages : 0,
        genre: input.genre.trim() || 'General',
        status: input.status,
        rating: Math.max(0, Math.min(5, Math.round(input.rating || 0))),
        coverMediaId: input.coverMediaId,
        dateAdded: today,
        dateStarted,
        dateFinished,
        notes: [],
        quotes: [],
        toApply: [],
        pagesLog: [],
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: [book, ...prev.reading.books],
        },
      }));
      return book;
    },
    []
  );

  const updateBook = useCallback(
    (
      id: string,
      input: {
        title: string;
        author: string;
        totalPages: number;
        genre: string;
        status: BookStatus;
        rating: number;
        coverMediaId: string | null;
        dateStarted?: string | null;
        dateFinished?: string | null;
        pagesRead?: number;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const today = getTodayKey();
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) => {
            if (b.id !== id) return b;
            const totalPages = Math.max(1, Math.round(input.totalPages || b.totalPages));
            const nextStatus = input.status;
            const nextDateStarted =
              input.dateStarted !== undefined
                ? input.dateStarted
                : nextStatus === 'reading' && !b.dateStarted
                  ? today
                  : b.dateStarted;
            const nextDateFinished =
              input.dateFinished !== undefined
                ? input.dateFinished
                : nextStatus === 'finished' && !b.dateFinished
                  ? today
                  : nextStatus !== 'finished'
                    ? null
                    : b.dateFinished;
            const nextPagesRead =
              nextStatus === 'finished'
                ? totalPages
                : input.pagesRead !== undefined
                  ? Math.max(0, Math.min(totalPages, Math.round(input.pagesRead)))
                  : Math.min(totalPages, b.pagesRead);
            return {
              ...b,
              title: trimmed,
              author: input.author.trim() || 'Unknown Author',
              totalPages,
              pagesRead: nextPagesRead,
              genre: input.genre.trim() || 'General',
              status: nextStatus,
              rating: Math.max(0, Math.min(5, Math.round(input.rating || 0))),
              coverMediaId: input.coverMediaId,
              dateStarted: nextDateStarted,
              dateFinished: nextDateFinished,
              updatedAt: now,
            };
          }),
        },
      }));
    },
    []
  );

  const deleteBook = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.filter((b) => b.id !== id),
      },
    }));
  }, []);

  const restoreDeletedBook = useCallback((book: BookItem) => {
    setData((prev) => {
      if (prev.reading.books.some((b) => b.id === book.id)) return prev;
      return {
        ...prev,
        reading: {
          ...prev.reading,
          books: [book, ...prev.reading.books],
        },
      };
    });
  }, []);

  const moveBookShelf = useCallback(
    (
      id: string,
      nextStatus: BookStatus,
      options?: { startDate?: string; finishDate?: string }
    ) => {
      const today = getTodayKey();
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) => {
            if (b.id !== id) return b;
            if (nextStatus === 'reading') {
              return {
                ...b,
                status: 'reading',
                dateStarted: options?.startDate || b.dateStarted || today,
                dateFinished: null,
                updatedAt: now,
              };
            }
            if (nextStatus === 'finished') {
              return {
                ...b,
                status: 'finished',
                dateStarted: b.dateStarted || options?.startDate || options?.finishDate || today,
                dateFinished: options?.finishDate || today,
                pagesRead: b.totalPages,
                updatedAt: now,
              };
            }
            // to-read
            return {
              ...b,
              status: 'to-read',
              dateFinished: null,
              updatedAt: now,
            };
          }),
        },
      }));
    },
    []
  );

  const setBookRating = useCallback((id: string, rating: number) => {
    const clamped = Math.max(0, Math.min(5, Math.round(rating)));
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) =>
          b.id === id ? { ...b, rating: clamped, updatedAt: now } : b
        ),
      },
    }));
  }, []);

  const logBookPages = useCallback(
    (
      bookId: string,
      input: {
        date: string;
        mode: 'pages' | 'stopped';
        value: number;
        note?: string;
      }
    ): BookPageLog | null => {
      const numeric = Math.max(0, Math.round(input.value || 0));
      if (numeric <= 0) return null;
      const now = new Date().toISOString();
      let created: BookPageLog | null = null;

      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) => {
            if (b.id !== bookId) return b;
            const prevPages = b.pagesRead;
            let pagesReadDelta = numeric;
            let stoppedOnPage: number | null = null;

            if (input.mode === 'stopped') {
              stoppedOnPage = Math.min(b.totalPages, numeric);
              pagesReadDelta = Math.max(1, stoppedOnPage - prevPages);
            } else {
              stoppedOnPage = Math.min(b.totalPages, prevPages + numeric);
            }

            const entry: BookPageLog = {
              id: generateId('plog'),
              date: input.date || getTodayKey(),
              pagesRead: pagesReadDelta,
              stoppedOnPage,
              note: (input.note ?? '').trim(),
              createdAt: now,
            };
            created = entry;

            const nextLogs = [entry, ...b.pagesLog];
            const nextTotalRead = Math.min(
              b.totalPages,
              input.mode === 'stopped'
                ? Math.max(prevPages, stoppedOnPage ?? prevPages)
                : prevPages + pagesReadDelta
            );

            return {
              ...b,
              pagesLog: nextLogs,
              pagesRead: nextTotalRead,
              status: b.status === 'to-read' ? 'reading' : b.status,
              dateStarted: b.dateStarted ?? (input.date || getTodayKey()),
              updatedAt: now,
            };
          }),
        },
      }));

      return created;
    },
    []
  );

  const updateBookPageLog = useCallback(
    (
      bookId: string,
      logId: string,
      input: {
        date: string;
        pagesRead: number;
        stoppedOnPage: number | null;
        note: string;
      }
    ) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) => {
            if (b.id !== bookId) return b;
            const nextLogs = b.pagesLog.map((l) =>
              l.id === logId
                ? {
                    ...l,
                    date: input.date,
                    pagesRead: Math.max(1, Math.round(input.pagesRead || 1)),
                    stoppedOnPage:
                      input.stoppedOnPage !== null
                        ? Math.max(0, Math.min(b.totalPages, Math.round(input.stoppedOnPage)))
                        : null,
                    note: input.note.trim(),
                  }
                : l
            );
            const recomputed = recomputeBookPagesRead(nextLogs, b.totalPages, 0);
            return {
              ...b,
              pagesLog: nextLogs,
              pagesRead: b.status === 'finished' ? b.totalPages : recomputed,
              updatedAt: now,
            };
          }),
        },
      }));
    },
    []
  );

  const deleteBookPageLog = useCallback((bookId: string, logId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) => {
          if (b.id !== bookId) return b;
          const nextLogs = b.pagesLog.filter((l) => l.id !== logId);
          const recomputed = recomputeBookPagesRead(nextLogs, b.totalPages, 0);
          return {
            ...b,
            pagesLog: nextLogs,
            pagesRead: b.status === 'finished' ? b.totalPages : recomputed,
            updatedAt: now,
          };
        }),
      },
    }));
  }, []);

  const addBookNote = useCallback(
    (
      bookId: string,
      input: {
        title: string;
        content: string;
        pageNumber: number | null;
        date: string;
        tags: string[];
      }
    ): BookNote | null => {
      if (!input.title.trim() && !input.content.trim()) return null;
      const now = new Date().toISOString();
      const note: BookNote = {
        id: generateId('bnote'),
        title: input.title.trim() || 'Untitled note',
        content: input.content.trim(),
        pageNumber:
          input.pageNumber !== null && Number.isFinite(input.pageNumber) && input.pageNumber > 0
            ? Math.round(input.pageNumber)
            : null,
        date: input.date || getTodayKey(),
        tags: Array.from(
          new Set(
            input.tags
              .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
              .filter(Boolean)
          )
        ),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) =>
            b.id === bookId ? { ...b, notes: [note, ...b.notes], updatedAt: now } : b
          ),
        },
      }));
      return note;
    },
    []
  );

  const updateBookNote = useCallback(
    (
      bookId: string,
      noteId: string,
      input: {
        title: string;
        content: string;
        pageNumber: number | null;
        date: string;
        tags: string[];
      }
    ) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) => {
            if (b.id !== bookId) return b;
            return {
              ...b,
              notes: b.notes.map((n) =>
                n.id === noteId
                  ? {
                      ...n,
                      title: input.title.trim() || 'Untitled note',
                      content: input.content.trim(),
                      pageNumber:
                        input.pageNumber !== null &&
                        Number.isFinite(input.pageNumber) &&
                        input.pageNumber > 0
                          ? Math.round(input.pageNumber)
                          : null,
                      date: input.date || n.date,
                      tags: Array.from(
                        new Set(
                          input.tags
                            .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
                            .filter(Boolean)
                        )
                      ),
                      updatedAt: now,
                    }
                  : n
              ),
              updatedAt: now,
            };
          }),
        },
      }));
    },
    []
  );

  const deleteBookNote = useCallback((bookId: string, noteId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) =>
          b.id === bookId
            ? { ...b, notes: b.notes.filter((n) => n.id !== noteId), updatedAt: now }
            : b
        ),
      },
    }));
  }, []);

  const addBookQuote = useCallback(
    (
      bookId: string,
      input: {
        text: string;
        pageNumber: number | null;
        comment: string;
        favorite: boolean;
        date?: string;
      }
    ): BookQuote | null => {
      const trimmed = input.text.trim();
      if (!trimmed) return null;
      const now = new Date().toISOString();
      const quote: BookQuote = {
        id: generateId('bq'),
        text: trimmed,
        pageNumber:
          input.pageNumber !== null && Number.isFinite(input.pageNumber) && input.pageNumber > 0
            ? Math.round(input.pageNumber)
            : null,
        comment: input.comment.trim(),
        favorite: Boolean(input.favorite),
        date: input.date || getTodayKey(),
        createdAt: now,
      };
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) =>
            b.id === bookId ? { ...b, quotes: [quote, ...b.quotes], updatedAt: now } : b
          ),
        },
      }));
      return quote;
    },
    []
  );

  const updateBookQuote = useCallback(
    (
      bookId: string,
      quoteId: string,
      input: {
        text: string;
        pageNumber: number | null;
        comment: string;
        favorite: boolean;
      }
    ) => {
      const trimmed = input.text.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  quotes: b.quotes.map((q) =>
                    q.id === quoteId
                      ? {
                          ...q,
                          text: trimmed,
                          pageNumber:
                            input.pageNumber !== null &&
                            Number.isFinite(input.pageNumber) &&
                            input.pageNumber > 0
                              ? Math.round(input.pageNumber)
                              : null,
                          comment: input.comment.trim(),
                          favorite: Boolean(input.favorite),
                        }
                      : q
                  ),
                  updatedAt: now,
                }
              : b
          ),
        },
      }));
    },
    []
  );

  const toggleQuoteFavorite = useCallback((bookId: string, quoteId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) =>
          b.id === bookId
            ? {
                ...b,
                quotes: b.quotes.map((q) =>
                  q.id === quoteId ? { ...q, favorite: !q.favorite } : q
                ),
                updatedAt: now,
              }
            : b
        ),
      },
    }));
  }, []);

  const deleteBookQuote = useCallback((bookId: string, quoteId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) =>
          b.id === bookId
            ? { ...b, quotes: b.quotes.filter((q) => q.id !== quoteId), updatedAt: now }
            : b
        ),
      },
    }));
  }, []);

  const addBookTakeaway = useCallback(
    (
      bookId: string,
      input: { text: string; dueDate: string | null }
    ): BookTakeaway | null => {
      const trimmed = input.text.trim();
      if (!trimmed) return null;
      const now = new Date().toISOString();
      const item: BookTakeaway = {
        id: generateId('bapp'),
        text: trimmed,
        completed: false,
        dueDate: input.dueDate ? input.dueDate : null,
        createdAt: now,
      };
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) =>
            b.id === bookId ? { ...b, toApply: [item, ...b.toApply], updatedAt: now } : b
          ),
        },
      }));
      return item;
    },
    []
  );

  const toggleBookTakeaway = useCallback((bookId: string, takeawayId: string) => {
    const today = getTodayKey();
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) =>
          b.id === bookId
            ? {
                ...b,
                toApply: b.toApply.map((t) =>
                  t.id === takeawayId
                    ? {
                        ...t,
                        completed: !t.completed,
                        completedAt: !t.completed ? today : undefined,
                      }
                    : t
                ),
                updatedAt: now,
              }
            : b
        ),
      },
    }));
  }, []);

  const updateBookTakeaway = useCallback(
    (
      bookId: string,
      takeawayId: string,
      input: { text: string; dueDate: string | null }
    ) => {
      const trimmed = input.text.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          books: prev.reading.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  toApply: b.toApply.map((t) =>
                    t.id === takeawayId
                      ? { ...t, text: trimmed, dueDate: input.dueDate || null }
                      : t
                  ),
                  updatedAt: now,
                }
              : b
          ),
        },
      }));
    },
    []
  );

  const deleteBookTakeaway = useCallback((bookId: string, takeawayId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        books: prev.reading.books.map((b) =>
          b.id === bookId
            ? { ...b, toApply: b.toApply.filter((t) => t.id !== takeawayId), updatedAt: now }
            : b
        ),
      },
    }));
  }, []);

  const addKnowledgeItem = useCallback(
    (input: {
      title: string;
      url: string;
      type: KnowledgeItemType;
      status: KnowledgeItemStatus;
      progress: number;
      notes: string;
      tags: string[];
      thumbnailMediaId: string | null;
    }): KnowledgeItem => {
      const now = new Date().toISOString();
      const progress =
        input.status === 'done'
          ? 100
          : Math.max(0, Math.min(100, Math.round(input.progress || 0)));
      const item: KnowledgeItem = {
        id: generateId('kn'),
        title: input.title.trim(),
        url: input.url.trim(),
        type: input.type,
        status: input.status,
        progress,
        notes: input.notes.trim(),
        tags: Array.from(
          new Set(
            input.tags
              .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
              .filter(Boolean)
          )
        ),
        thumbnailMediaId: input.thumbnailMediaId,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          knowledgeItems: [item, ...prev.reading.knowledgeItems],
        },
      }));
      return item;
    },
    []
  );

  const updateKnowledgeItem = useCallback(
    (
      id: string,
      input: {
        title: string;
        url: string;
        type: KnowledgeItemType;
        status: KnowledgeItemStatus;
        progress: number;
        notes: string;
        tags: string[];
        thumbnailMediaId: string | null;
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const progress =
        input.status === 'done'
          ? 100
          : Math.max(0, Math.min(100, Math.round(input.progress || 0)));
      setData((prev) => ({
        ...prev,
        reading: {
          ...prev.reading,
          knowledgeItems: prev.reading.knowledgeItems.map((k) =>
            k.id === id
              ? {
                  ...k,
                  title: trimmed,
                  url: input.url.trim(),
                  type: input.type,
                  status: input.status,
                  progress,
                  notes: input.notes.trim(),
                  tags: Array.from(
                    new Set(
                      input.tags
                        .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
                        .filter(Boolean)
                    )
                  ),
                  thumbnailMediaId: input.thumbnailMediaId,
                  updatedAt: now,
                }
              : k
          ),
        },
      }));
    },
    []
  );

  const deleteKnowledgeItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        knowledgeItems: prev.reading.knowledgeItems.filter((k) => k.id !== id),
      },
    }));
  }, []);

  // --- SKILLS & LIVE PRACTICE TIMER ---
  const startSkillTimer = useCallback((skillId: string) => {
    setActivePracticeTimer({
      skillId,
      running: true,
      accumulatedMs: 0,
      startedAt: Date.now(),
    });
  }, []);

  const pauseSkillTimer = useCallback(() => {
    setActivePracticeTimer((prev) => {
      if (!prev || !prev.running || prev.startedAt === null) return prev;
      return {
        ...prev,
        running: false,
        accumulatedMs: prev.accumulatedMs + (Date.now() - prev.startedAt),
        startedAt: null,
      };
    });
  }, []);

  const resumeSkillTimer = useCallback(() => {
    setActivePracticeTimer((prev) => {
      if (!prev || prev.running) return prev;
      return {
        ...prev,
        running: true,
        startedAt: Date.now(),
      };
    });
  }, []);

  const discardSkillTimer = useCallback(() => {
    setActivePracticeTimer(null);
  }, []);

  const addSkillPracticeLog = useCallback(
    (
      skillId: string,
      input: { date: string; durationMinutes: number; note: string }
    ): SkillPracticeLog | null => {
      const mins = Math.max(1, Math.round(input.durationMinutes || 0));
      if (!mins) return null;
      const entry: SkillPracticeLog = {
        id: generateId('spl'),
        date: input.date || getTodayKey(),
        durationMinutes: mins,
        note: input.note.trim(),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          skills: prev.skills.skills.map((s) =>
            s.id === skillId ? { ...s, practiceLogs: [entry, ...s.practiceLogs] } : s
          ),
        },
      }));
      return entry;
    },
    []
  );

  const stopAndSaveSkillTimer = useCallback(
    (note = ''): SkillPracticeLog | null => {
      if (!activePracticeTimer) return null;
      const totalMs =
        activePracticeTimer.accumulatedMs +
        (activePracticeTimer.running && activePracticeTimer.startedAt !== null
          ? Date.now() - activePracticeTimer.startedAt
          : 0);
      const minutes = Math.max(1, Math.round(totalMs / 60000));
      const saved = addSkillPracticeLog(activePracticeTimer.skillId, {
        date: getTodayKey(),
        durationMinutes: minutes,
        note: note.trim() || 'Timed practice session',
      });
      setActivePracticeTimer(null);
      return saved;
    },
    [activePracticeTimer, addSkillPracticeLog]
  );

  const addSkill = useCallback(
    (input: {
      name: string;
      category: string;
      iconKey: SkillIconKey;
      colorKey: CalendarCategory;
      level: SkillLevel;
      goal: string;
      targetHours: number;
    }): SkillItem => {
      const skill: SkillItem = {
        id: generateId('sk'),
        name: input.name.trim(),
        category: input.category.trim() || 'Craft',
        iconKey: input.iconKey,
        colorKey: input.colorKey,
        level: input.level,
        goal: input.goal.trim(),
        targetHours: Math.max(1, Math.round(input.targetHours || 20)),
        milestones: [],
        practiceLogs: [],
        portfolio: [],
        archived: false,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          skills: [skill, ...prev.skills.skills],
        },
      }));
      return skill;
    },
    []
  );

  const updateSkill = useCallback(
    (
      id: string,
      input: {
        name: string;
        category: string;
        iconKey: SkillIconKey;
        colorKey: CalendarCategory;
        level: SkillLevel;
        goal: string;
        targetHours: number;
      }
    ) => {
      const trimmed = input.name.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          skills: prev.skills.skills.map((s) =>
            s.id === id
              ? {
                  ...s,
                  name: trimmed,
                  category: input.category.trim() || s.category,
                  iconKey: input.iconKey,
                  colorKey: input.colorKey,
                  level: input.level,
                  goal: input.goal.trim(),
                  targetHours: Math.max(1, Math.round(input.targetHours || s.targetHours)),
                }
              : s
          ),
        },
      }));
    },
    []
  );

  const archiveSkill = useCallback((id: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === id ? { ...s, archived: true, archivedAt: now } : s
        ),
      },
    }));
  }, []);

  const restoreSkill = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === id ? { ...s, archived: false, archivedAt: undefined } : s
        ),
      },
    }));
  }, []);

  const deleteSkill = useCallback((id: string) => {
    setActivePracticeTimer((prev) => (prev && prev.skillId === id ? null : prev));
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.filter((s) => s.id !== id),
      },
    }));
  }, []);

  const restoreDeletedSkill = useCallback((skill: SkillItem) => {
    setData((prev) => {
      if (prev.skills.skills.some((s) => s.id === skill.id)) return prev;
      return {
        ...prev,
        skills: {
          ...prev.skills,
          skills: [skill, ...prev.skills.skills],
        },
      };
    });
  }, []);

  const addSkillMilestone = useCallback((skillId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === skillId
            ? {
                ...s,
                milestones: [
                  ...s.milestones,
                  { id: generateId('sm'), title: trimmed, completed: false },
                ],
              }
            : s
        ),
      },
    }));
  }, []);

  const toggleSkillMilestone = useCallback((skillId: string, milestoneId: string) => {
    const today = getTodayKey();
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === skillId
            ? {
                ...s,
                milestones: s.milestones.map((m) =>
                  m.id === milestoneId
                    ? {
                        ...m,
                        completed: !m.completed,
                        completedAt: !m.completed ? today : undefined,
                      }
                    : m
                ),
              }
            : s
        ),
      },
    }));
  }, []);

  const reorderSkillMilestone = useCallback(
    (skillId: string, fromIndex: number, toIndex: number) => {
      setData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          skills: prev.skills.skills.map((s) => {
            if (s.id !== skillId) return s;
            if (
              fromIndex < 0 ||
              toIndex < 0 ||
              fromIndex >= s.milestones.length ||
              toIndex >= s.milestones.length ||
              fromIndex === toIndex
            ) {
              return s;
            }
            const next = [...s.milestones];
            const [moved] = next.splice(fromIndex, 1);
            next.splice(toIndex, 0, moved);
            return { ...s, milestones: next };
          }),
        },
      }));
    },
    []
  );

  const removeSkillMilestone = useCallback((skillId: string, milestoneId: string) => {
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === skillId
            ? { ...s, milestones: s.milestones.filter((m) => m.id !== milestoneId) }
            : s
        ),
      },
    }));
  }, []);

  const deleteSkillPracticeLog = useCallback((skillId: string, logId: string) => {
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === skillId
            ? { ...s, practiceLogs: s.practiceLogs.filter((l) => l.id !== logId) }
            : s
        ),
      },
    }));
  }, []);

  const addPortfolioItem = useCallback(
    (
      skillId: string,
      input: {
        title: string;
        description: string;
        date: string;
        link: string;
        attachments: SkillPortfolioAttachment[];
      }
    ): SkillPortfolioItem | null => {
      const trimmed = input.title.trim();
      if (!trimmed) return null;
      const item: SkillPortfolioItem = {
        id: generateId('port'),
        title: trimmed,
        description: input.description.trim(),
        date: input.date || getTodayKey(),
        link: input.link.trim(),
        attachments: input.attachments,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          skills: prev.skills.skills.map((s) =>
            s.id === skillId ? { ...s, portfolio: [item, ...s.portfolio] } : s
          ),
        },
      }));
      return item;
    },
    []
  );

  const updatePortfolioItem = useCallback(
    (
      skillId: string,
      itemId: string,
      input: {
        title: string;
        description: string;
        date: string;
        link: string;
        attachments: SkillPortfolioAttachment[];
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        skills: {
          ...prev.skills,
          skills: prev.skills.skills.map((s) =>
            s.id === skillId
              ? {
                  ...s,
                  portfolio: s.portfolio.map((p) =>
                    p.id === itemId
                      ? {
                          ...p,
                          title: trimmed,
                          description: input.description.trim(),
                          date: input.date || p.date,
                          link: input.link.trim(),
                          attachments: input.attachments,
                        }
                      : p
                  ),
                }
              : s
          ),
        },
      }));
    },
    []
  );

  const deletePortfolioItem = useCallback((skillId: string, itemId: string) => {
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        skills: prev.skills.skills.map((s) =>
          s.id === skillId
            ? { ...s, portfolio: s.portfolio.filter((p) => p.id !== itemId) }
            : s
        ),
      },
    }));
  }, []);

  // --- IDEAS & PROJECTS PIPELINE ---
  const addProjectItem = useCallback(
    (input: {
      kind: ProjectKind;
      title: string;
      summary: string;
      stage: ProjectStage;
      category: string;
      notes: string;
      deadline: string | null;
      effort: ScoreRating;
      potential: ScoreRating;
      businessModel?: string;
      targetAudience?: string;
      tags?: string[];
    }): ProjectItem | null => {
      const trimmed = input.title.trim();
      if (!trimmed) return null;
      const now = new Date().toISOString();
      const item: ProjectItem = {
        id: generateId(input.kind === 'business' ? 'biz' : 'proj'),
        kind: input.kind,
        title: trimmed,
        summary: input.summary.trim(),
        stage: input.stage,
        category: input.category.trim() || 'Product',
        notes: input.notes,
        tasks: [],
        deadline: input.deadline && input.deadline.trim() ? input.deadline.trim() : null,
        effort: clampScoreRating(input.effort),
        potential: clampScoreRating(input.potential),
        businessModel: (input.businessModel ?? '').trim(),
        targetAudience: (input.targetAudience ?? '').trim(),
        tags: (input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
        archived: false,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        projects: {
          ...prev.projects,
          items: [item, ...prev.projects.items],
        },
      }));
      return item;
    },
    []
  );

  const updateProjectItem = useCallback(
    (
      id: string,
      input: {
        kind: ProjectKind;
        title: string;
        summary: string;
        stage: ProjectStage;
        category: string;
        notes: string;
        deadline: string | null;
        effort: ScoreRating;
        potential: ScoreRating;
        businessModel?: string;
        targetAudience?: string;
        tags?: string[];
      }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        projects: {
          ...prev.projects,
          items: prev.projects.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  kind: input.kind,
                  title: trimmed,
                  summary: input.summary.trim(),
                  stage: input.stage,
                  category: input.category.trim() || item.category,
                  notes: input.notes,
                  deadline: input.deadline && input.deadline.trim() ? input.deadline.trim() : null,
                  effort: clampScoreRating(input.effort),
                  potential: clampScoreRating(input.potential),
                  businessModel: (input.businessModel ?? '').trim(),
                  targetAudience: (input.targetAudience ?? '').trim(),
                  tags: (input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
                  updatedAt: now,
                }
              : item
          ),
        },
      }));
    },
    []
  );

  const moveProjectStage = useCallback((id: string, stage: ProjectStage) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === id ? { ...item, stage, updatedAt: now } : item
        ),
      },
    }));
  }, []);

  const updateProjectNotes = useCallback((id: string, notes: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === id ? { ...item, notes, updatedAt: now } : item
        ),
      },
    }));
  }, []);

  const updateProjectScores = useCallback(
    (id: string, effort: ScoreRating, potential: ScoreRating) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        projects: {
          ...prev.projects,
          items: prev.projects.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  effort: clampScoreRating(effort),
                  potential: clampScoreRating(potential),
                  updatedAt: now,
                }
              : item
          ),
        },
      }));
    },
    []
  );

  const updateProjectDeadline = useCallback((id: string, deadline: string | null) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === id
            ? {
                ...item,
                deadline: deadline && deadline.trim() ? deadline.trim() : null,
                updatedAt: now,
              }
            : item
        ),
      },
    }));
  }, []);

  const archiveProjectItem = useCallback((id: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === id ? { ...item, archived: true, archivedAt: now, updatedAt: now } : item
        ),
      },
    }));
  }, []);

  const restoreProjectItem = useCallback((id: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === id
            ? { ...item, archived: false, archivedAt: undefined, updatedAt: now }
            : item
        ),
      },
    }));
  }, []);

  const deleteProjectItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.filter((item) => item.id !== id),
      },
    }));
  }, []);

  const restoreDeletedProjectItem = useCallback((item: ProjectItem) => {
    setData((prev) => {
      if (prev.projects.items.some((existing) => existing.id === item.id)) {
        return prev;
      }
      return {
        ...prev,
        projects: {
          ...prev.projects,
          items: [item, ...prev.projects.items],
        },
      };
    });
  }, []);

  const addProjectTask = useCallback(
    (
      projectId: string,
      input: { title: string; dueDate: string | null }
    ): ProjectTask | null => {
      const trimmed = input.title.trim();
      if (!trimmed) return null;
      const now = new Date().toISOString();
      const task: ProjectTask = {
        id: generateId('pt'),
        title: trimmed,
        completed: false,
        dueDate: input.dueDate && input.dueDate.trim() ? input.dueDate.trim() : null,
      };
      setData((prev) => ({
        ...prev,
        projects: {
          ...prev.projects,
          items: prev.projects.items.map((item) =>
            item.id === projectId
              ? { ...item, tasks: [...item.tasks, task], updatedAt: now }
              : item
          ),
        },
      }));
      return task;
    },
    []
  );

  const toggleProjectTask = useCallback((projectId: string, taskId: string) => {
    const today = getTodayKey();
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === projectId
            ? {
                ...item,
                tasks: item.tasks.map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        completed: !t.completed,
                        completedAt: !t.completed ? today : undefined,
                      }
                    : t
                ),
                updatedAt: now,
              }
            : item
        ),
      },
    }));
  }, []);

  const updateProjectTask = useCallback(
    (
      projectId: string,
      taskId: string,
      input: { title: string; dueDate: string | null }
    ) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        projects: {
          ...prev.projects,
          items: prev.projects.items.map((item) =>
            item.id === projectId
              ? {
                  ...item,
                  tasks: item.tasks.map((t) =>
                    t.id === taskId
                      ? {
                          ...t,
                          title: trimmed,
                          dueDate:
                            input.dueDate && input.dueDate.trim()
                              ? input.dueDate.trim()
                              : null,
                        }
                      : t
                  ),
                  updatedAt: now,
                }
              : item
          ),
        },
      }));
    },
    []
  );

  const removeProjectTask = useCallback((projectId: string, taskId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        items: prev.projects.items.map((item) =>
          item.id === projectId
            ? {
                ...item,
                tasks: item.tasks.filter((t) => t.id !== taskId),
                updatedAt: now,
              }
            : item
        ),
      },
    }));
  }, []);

  const updateWallpaper = useCallback((patch: Partial<WallpaperSettings>) => {
    setData((prev) => {
      const current = prev.appearance.wallpaper;
      const next: WallpaperSettings = {
        ...current,
        ...patch,
        overlayOpacity:
          patch.overlayOpacity !== undefined
            ? clampOverlayOpacity(patch.overlayOpacity)
            : current.overlayOpacity,
        blurPx: patch.blurPx !== undefined ? clampBlurPx(patch.blurPx) : current.blurPx,
        solidColor:
          patch.solidColor !== undefined
            ? normalizeHexColor(patch.solidColor, current.solidColor)
            : current.solidColor,
      };
      return {
        ...prev,
        appearance: {
          ...prev.appearance,
          wallpaper: next,
        },
      };
    });
  }, []);

  const removeWallpaperImage = useCallback(() => {
    setData((prev) => {
      const oldId = prev.appearance.wallpaper.imageMediaId;
      if (oldId) {
        void deleteMediaAsset(oldId);
      }
      return {
        ...prev,
        appearance: {
          ...prev.appearance,
          wallpaper: {
            ...prev.appearance.wallpaper,
            mode:
              prev.appearance.wallpaper.mode === 'image'
                ? 'default'
                : prev.appearance.wallpaper.mode,
            imageMediaId: null,
            imageName: null,
          },
        },
      };
    });
  }, []);

  const setAccentColor = useCallback((preset: AccentPresetId, customHex?: string) => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        accentPreset: preset,
        customAccentHex:
          customHex !== undefined
            ? normalizeHexColor(customHex, prev.appearance.customAccentHex)
            : prev.appearance.customAccentHex,
      },
    }));
  }, []);

  const updateBoxTransparency = useCallback((patch: Partial<BoxTransparencySettings>) => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        box: hydrateBoxSettings({ ...prev.appearance.box, ...patch }),
      },
    }));
  }, []);

  const resetBoxTransparency = useCallback(() => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        box: createDefaultBoxSettings(),
      },
    }));
  }, []);

  const updatePatternConfig = useCallback((patch: Partial<TextmodePatternConfig>) => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        pattern: hydratePatternConfig({ ...prev.appearance.pattern, ...patch }),
      },
    }));
  }, []);

  const updateEffectsSettings = useCallback((patch: Partial<TextmodeEffectsSettings>) => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        effects: hydrateEffectsSettings({ ...prev.appearance.effects, ...patch }),
      },
    }));
  }, []);

  const updateAppearanceOptions = useCallback(
    (
      patch: Partial<
        Pick<
          AppearanceSettings,
          | 'performanceMode'
          | 'overrideReduceMotion'
          | 'patternScope'
          | 'usePatternInHeaders'
          | 'usePatternInEmptyStates'
        >
      >
    ) => {
      setData((prev) => ({
        ...prev,
        appearance: {
          ...prev.appearance,
          ...patch,
        },
      }));
    },
    []
  );

  const savePatternFavorite = useCallback(
    (name: string): PatternFavoritePreset => {
      const preset: PatternFavoritePreset = {
        id: generateId('patfav'),
        name: name.trim().slice(0, 48) || `Pattern ${data.appearance.savedPatternFavorites.length + 1}`,
        createdAt: new Date().toISOString(),
        config: { ...data.appearance.pattern },
        effects: { ...data.appearance.effects },
      };
      setData((prev) => ({
        ...prev,
        appearance: {
          ...prev.appearance,
          savedPatternFavorites: [preset, ...prev.appearance.savedPatternFavorites].slice(0, 16),
        },
      }));
      return preset;
    },
    [data.appearance.pattern, data.appearance.effects, data.appearance.savedPatternFavorites.length]
  );

  const applyPatternFavorite = useCallback((id: string) => {
    setData((prev) => {
      const found = prev.appearance.savedPatternFavorites.find((p) => p.id === id);
      if (!found) return prev;
      return {
        ...prev,
        appearance: {
          ...prev.appearance,
          wallpaper: {
            ...prev.appearance.wallpaper,
            mode: 'pattern',
          },
          pattern: { ...found.config },
          effects: { ...found.effects },
        },
      };
    });
  }, []);

  const deletePatternFavorite = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        savedPatternFavorites: prev.appearance.savedPatternFavorites.filter((p) => p.id !== id),
      },
    }));
  }, []);

  const applyWebsiteStyle = useCallback((styleId: Exclude<WebsiteStyleId, 'custom'>) => {
    const def = WEBSITE_STYLES.find((s) => s.id === styleId);
    if (!def) return;
    setThemeState(def.recommendedTheme);
    setData((prev) => ({
      ...prev,
      appearance: def.buildAppearance(prev.appearance),
    }));
  }, []);

  const saveCustomWebsiteStyle = useCallback(
    (name: string): CustomWebsiteStyle => {
      const { savedWebsiteStyles: _w, savedPatternFavorites: _p, ...snapshot } = data.appearance;
      const customStyle: CustomWebsiteStyle = {
        id: generateId('webstyle'),
        name: name.trim().slice(0, 48) || `My Style ${data.appearance.savedWebsiteStyles.length + 1}`,
        createdAt: new Date().toISOString(),
        theme,
        baseStyle: data.appearance.styleDesignBase,
        appearance: {
          ...snapshot,
          websiteStyle: 'custom',
        },
      };
      setData((prev) => ({
        ...prev,
        appearance: {
          ...prev.appearance,
          savedWebsiteStyles: [customStyle, ...prev.appearance.savedWebsiteStyles].slice(0, 12),
        },
      }));
      return customStyle;
    },
    [data.appearance, theme]
  );

  const applyCustomWebsiteStyle = useCallback((id: string) => {
    let targetTheme: ThemeMode | null = null;
    setData((prev) => {
      const found = prev.appearance.savedWebsiteStyles.find((s) => s.id === id);
      if (!found) return prev;
      targetTheme = found.theme;
      return {
        ...prev,
        appearance: {
          ...found.appearance,
          styleDesignBase: found.baseStyle,
          websiteStyle: 'custom',
          savedPatternFavorites: prev.appearance.savedPatternFavorites,
          savedWebsiteStyles: prev.appearance.savedWebsiteStyles,
        },
      };
    });
    if (targetTheme) {
      setThemeState(targetTheme);
    }
  }, []);

  const deleteCustomWebsiteStyle = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        savedWebsiteStyles: prev.appearance.savedWebsiteStyles.filter((s) => s.id !== id),
      },
    }));
  }, []);

  const resetAppearanceToDefault = useCallback(() => {
    setData((prev) => ({
      ...prev,
      appearance: {
        ...createDefaultAppearanceSettings(),
        savedPatternFavorites: prev.appearance.savedPatternFavorites,
        savedWebsiteStyles: prev.appearance.savedWebsiteStyles,
      },
    }));
  }, []);

  const restoreAppearanceSnapshot = useCallback((snapshot: AppearanceSettings) => {
    setData((prev) => ({
      ...prev,
      appearance: snapshot,
    }));
  }, []);

  // --- REVIEW & REFLECTION ---
  const saveWeeklyReview = useCallback(
    (input: {
      weekStart: string;
      wins: string;
      challenges: string;
      lessons: string;
      nextWeekFocus: string;
      rating: number;
      completed: boolean;
    }): WeeklyReviewEntry => {
      const clampedRating = Math.min(5, Math.max(0, Math.round(input.rating)));
      const entry: WeeklyReviewEntry = {
        weekStart: input.weekStart,
        wins: input.wins.trim(),
        challenges: input.challenges.trim(),
        lessons: input.lessons.trim(),
        nextWeekFocus: input.nextWeekFocus.trim(),
        rating: clampedRating,
        completed: Boolean(input.completed),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          weeklyReviews: {
            ...prev.review.weeklyReviews,
            [entry.weekStart]: entry,
          },
        },
      }));
      return entry;
    },
    []
  );

  const saveMonthlyReview = useCallback(
    (input: {
      monthKey: string;
      scores: Record<string, number>;
      highlights: string;
      focusAreaNote: string;
      keepStartStop: string;
      completed: boolean;
    }): MonthlyReviewEntry => {
      const cleanScores: Record<string, number> = {};
      for (const [k, v] of Object.entries(input.scores)) {
        cleanScores[k] = Math.min(10, Math.max(1, Math.round(Number(v) || 5)));
      }
      const entry: MonthlyReviewEntry = {
        monthKey: input.monthKey,
        scores: cleanScores,
        highlights: input.highlights.trim(),
        focusAreaNote: input.focusAreaNote.trim(),
        keepStartStop: input.keepStartStop.trim(),
        completed: Boolean(input.completed),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          monthlyReviews: {
            ...prev.review.monthlyReviews,
            [entry.monthKey]: entry,
          },
        },
      }));
      return entry;
    },
    []
  );

  const saveYearlyReview = useCallback(
    (input: {
      year: number;
      wordOfYear: string;
      proudMoments: string;
      hardestLesson: string;
      gratitude: string;
      nextYearVision: string;
      completed: boolean;
    }): YearlyReviewEntry => {
      const entry: YearlyReviewEntry = {
        year: Math.round(input.year),
        wordOfYear: input.wordOfYear.trim(),
        proudMoments: input.proudMoments.trim(),
        hardestLesson: input.hardestLesson.trim(),
        gratitude: input.gratitude.trim(),
        nextYearVision: input.nextYearVision.trim(),
        completed: Boolean(input.completed),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          yearlyReviews: {
            ...prev.review.yearlyReviews,
            [String(entry.year)]: entry,
          },
        },
      }));
      return entry;
    },
    []
  );

  const addLifeWheelArea = useCallback((label: string): LifeWheelArea | null => {
    const trimmed = label.trim().slice(0, 28);
    if (!trimmed) return null;
    const area: LifeWheelArea = {
      id: generateId('area'),
      label: trimmed,
    };
    setData((prev) => {
      if (prev.review.lifeWheelAreas.length >= 12) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          lifeWheelAreas: [...prev.review.lifeWheelAreas, area],
        },
      };
    });
    return area;
  }, []);

  const removeLifeWheelArea = useCallback((id: string) => {
    setData((prev) => {
      if (prev.review.lifeWheelAreas.length <= 3) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          lifeWheelAreas: prev.review.lifeWheelAreas.filter((a) => a.id !== id),
        },
      };
    });
  }, []);

  const resetLifeWheelAreas = useCallback(() => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        lifeWheelAreas: [...DEFAULT_LIFE_WHEEL_AREAS],
      },
    }));
  }, []);

  const addLifeMilestone = useCallback(
    (input: {
      title: string;
      date: string;
      category: TimelineCategory;
      description: string;
      reflection: string;
      major: boolean;
      photoIds?: string[];
    }): LifeMilestone | null => {
      const title = input.title.trim();
      if (!title) return null;
      const photoIds = Array.isArray(input.photoIds)
        ? Array.from(new Set(input.photoIds.filter((id) => typeof id === 'string' && id.trim().length > 0)))
        : [];
      const item: LifeMilestone = {
        id: generateId('ms_life'),
        title,
        date: input.date || getTodayKey(),
        category: input.category,
        description: input.description.trim(),
        reflection: input.reflection.trim(),
        major: Boolean(input.major),
        photoIds,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          milestones: [item, ...prev.review.milestones],
        },
      }));
      return item;
    },
    []
  );

  const updateLifeMilestone = useCallback(
    (
      id: string,
      input: {
        title: string;
        date: string;
        category: TimelineCategory;
        description: string;
        reflection: string;
        major: boolean;
        photoIds?: string[];
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      const photoIds = Array.isArray(input.photoIds)
        ? Array.from(new Set(input.photoIds.filter((pid) => typeof pid === 'string' && pid.trim().length > 0)))
        : undefined;
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          milestones: prev.review.milestones.map((m) =>
            m.id === id
              ? {
                  ...m,
                  title,
                  date: input.date || m.date,
                  category: input.category,
                  description: input.description.trim(),
                  reflection: input.reflection.trim(),
                  major: Boolean(input.major),
                  photoIds: photoIds ?? m.photoIds ?? [],
                }
              : m
          ),
        },
      }));
    },
    []
  );

  const deleteLifeMilestone = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        milestones: prev.review.milestones.filter((m) => m.id !== id),
      },
    }));
  }, []);

  const restoreLifeMilestone = useCallback((milestone: LifeMilestone) => {
    setData((prev) => {
      if (prev.review.milestones.some((m) => m.id === milestone.id)) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          milestones: [milestone, ...prev.review.milestones],
        },
      };
    });
  }, []);

  const addDecisionEntry = useCallback(
    (input: {
      title: string;
      date: string;
      category: DecisionCategory;
      context: string;
      reasoning: string;
      expectedOutcome: string;
      confidence: 1 | 2 | 3 | 4 | 5;
      reviewDate: string | null;
    }): DecisionLogEntry | null => {
      const title = input.title.trim();
      if (!title) return null;
      const now = new Date().toISOString();
      const entry: DecisionLogEntry = {
        id: generateId('dec'),
        title,
        date: input.date || getTodayKey(),
        category: input.category,
        context: input.context.trim(),
        reasoning: input.reasoning.trim(),
        expectedOutcome: input.expectedOutcome.trim(),
        confidence: clampScoreRating(input.confidence),
        reviewDate: input.reviewDate ?? '',
        reviewed: false,
        reviewedAt: null,
        actualOutcome: '',
        verdict: 'pending',
        lessonExtracted: '',
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          decisions: [entry, ...prev.review.decisions],
        },
      }));
      return entry;
    },
    []
  );

  const updateDecisionEntry = useCallback(
    (
      id: string,
      input: {
        title: string;
        date: string;
        category: DecisionCategory;
        context: string;
        reasoning: string;
        expectedOutcome: string;
        confidence: 1 | 2 | 3 | 4 | 5;
        reviewDate: string | null;
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          decisions: prev.review.decisions.map((d) =>
            d.id === id
              ? {
                  ...d,
                  title,
                  date: input.date || d.date,
                  category: input.category,
                  context: input.context.trim(),
                  reasoning: input.reasoning.trim(),
                  expectedOutcome: input.expectedOutcome.trim(),
                  confidence: clampScoreRating(input.confidence),
                  reviewDate: input.reviewDate ?? '',
                  updatedAt: now,
                }
              : d
          ),
        },
      }));
    },
    []
  );

  const reviewDecisionOutcome = useCallback(
    (
      id: string,
      input: {
        actualOutcome: string;
        verdict: DecisionVerdict;
        lessonExtracted: string;
        reviewed: boolean;
        reviewedAt?: string | null;
      }
    ) => {
      const now = new Date().toISOString();
      const today = getTodayKey();
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          decisions: prev.review.decisions.map((d) =>
            d.id === id
              ? {
                  ...d,
                  actualOutcome: input.actualOutcome.trim(),
                  verdict: input.reviewed ? input.verdict : 'pending',
                  lessonExtracted: input.lessonExtracted.trim(),
                  reviewed: input.reviewed,
                  reviewedAt: input.reviewed ? (input.reviewedAt ?? today) : null,
                  updatedAt: now,
                }
              : d
          ),
        },
      }));
    },
    []
  );

  const deleteDecisionEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        decisions: prev.review.decisions.filter((d) => d.id !== id),
      },
    }));
  }, []);

  const restoreDecisionEntry = useCallback((entry: DecisionLogEntry) => {
    setData((prev) => {
      if (prev.review.decisions.some((d) => d.id === entry.id)) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          decisions: [entry, ...prev.review.decisions],
        },
      };
    });
  }, []);

  const addCoreValue = useCallback(
    (input: {
      name: string;
      definition: string;
      alignment: 1 | 2 | 3 | 4 | 5;
    }): CoreValueItem | null => {
      const name = input.name.trim();
      if (!name) return null;
      const item: CoreValueItem = {
        id: generateId('val'),
        name,
        definition: input.definition.trim(),
        alignment: clampScoreRating(input.alignment),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          values: [...prev.review.values, item],
        },
      }));
      return item;
    },
    []
  );

  const updateCoreValue = useCallback(
    (
      id: string,
      input: {
        name: string;
        definition: string;
        alignment: 1 | 2 | 3 | 4 | 5;
      }
    ) => {
      const name = input.name.trim();
      if (!name) return;
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          values: prev.review.values.map((v) =>
            v.id === id
              ? {
                  ...v,
                  name,
                  definition: input.definition.trim(),
                  alignment: clampScoreRating(input.alignment),
                }
              : v
          ),
        },
      }));
    },
    []
  );

  const moveCoreValue = useCallback((id: string, direction: 'up' | 'down') => {
    setData((prev) => {
      const list = [...prev.review.values];
      const idx = list.findIndex((v) => v.id === id);
      if (idx === -1) return prev;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      return {
        ...prev,
        review: {
          ...prev.review,
          values: list,
        },
      };
    });
  }, []);

  const deleteCoreValue = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        values: prev.review.values.filter((v) => v.id !== id),
      },
    }));
  }, []);

  const restoreCoreValue = useCallback((value: CoreValueItem) => {
    setData((prev) => {
      if (prev.review.values.some((v) => v.id === value.id)) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          values: [...prev.review.values, value],
        },
      };
    });
  }, []);

  const addPrinciple = useCallback(
    (input: {
      statement: string;
      context: string;
      category: string;
      pinned?: boolean;
    }): PrincipleItem | null => {
      const statement = input.statement.trim();
      if (!statement) return null;
      const item: PrincipleItem = {
        id: generateId('prn'),
        statement,
        context: input.context.trim(),
        category: input.category.trim() || 'Focus',
        pinned: Boolean(input.pinned),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          principles: [item, ...prev.review.principles],
        },
      }));
      return item;
    },
    []
  );

  const updatePrinciple = useCallback(
    (
      id: string,
      input: {
        statement: string;
        context: string;
        category: string;
        pinned: boolean;
      }
    ) => {
      const statement = input.statement.trim();
      if (!statement) return;
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          principles: prev.review.principles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  statement,
                  context: input.context.trim(),
                  category: input.category.trim() || 'Focus',
                  pinned: Boolean(input.pinned),
                }
              : p
          ),
        },
      }));
    },
    []
  );

  const togglePrinciplePin = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        principles: prev.review.principles.map((p) =>
          p.id === id ? { ...p, pinned: !p.pinned } : p
        ),
      },
    }));
  }, []);

  const deletePrinciple = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        principles: prev.review.principles.filter((p) => p.id !== id),
      },
    }));
  }, []);

  const restorePrinciple = useCallback((item: PrincipleItem) => {
    setData((prev) => {
      if (prev.review.principles.some((p) => p.id === item.id)) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          principles: [item, ...prev.review.principles],
        },
      };
    });
  }, []);

  const addLearnedLesson = useCallback(
    (input: {
      title: string;
      details: string;
      category: LessonCategory;
      source: string;
      date: string;
      tags: string[];
      pinned?: boolean;
    }): LearnedLessonItem | null => {
      const title = input.title.trim();
      if (!title) return null;
      const now = new Date().toISOString();
      const normalizedTags = Array.from(
        new Set(
          input.tags
            .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
            .filter(Boolean)
        )
      );
      const item: LearnedLessonItem = {
        id: generateId('les'),
        title,
        details: input.details.trim(),
        category: input.category,
        source: input.source.trim(),
        date: input.date || getTodayKey(),
        tags: normalizedTags,
        pinned: Boolean(input.pinned),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          lessons: [item, ...prev.review.lessons],
        },
      }));
      return item;
    },
    []
  );

  const updateLearnedLesson = useCallback(
    (
      id: string,
      input: {
        title: string;
        details: string;
        category: LessonCategory;
        source: string;
        date: string;
        tags: string[];
        pinned: boolean;
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      const now = new Date().toISOString();
      const normalizedTags = Array.from(
        new Set(
          input.tags
            .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
            .filter(Boolean)
        )
      );
      setData((prev) => ({
        ...prev,
        review: {
          ...prev.review,
          lessons: prev.review.lessons.map((l) =>
            l.id === id
              ? {
                  ...l,
                  title,
                  details: input.details.trim(),
                  category: input.category,
                  source: input.source.trim(),
                  date: input.date || l.date,
                  tags: normalizedTags,
                  pinned: Boolean(input.pinned),
                  updatedAt: now,
                }
              : l
          ),
        },
      }));
    },
    []
  );

  const toggleLessonPin = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        lessons: prev.review.lessons.map((l) =>
          l.id === id ? { ...l, pinned: !l.pinned } : l
        ),
      },
    }));
  }, []);

  const deleteLearnedLesson = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      review: {
        ...prev.review,
        lessons: prev.review.lessons.filter((l) => l.id !== id),
      },
    }));
  }, []);

  const restoreLearnedLesson = useCallback((item: LearnedLessonItem) => {
    setData((prev) => {
      if (prev.review.lessons.some((l) => l.id === item.id)) return prev;
      return {
        ...prev,
        review: {
          ...prev.review,
          lessons: [item, ...prev.review.lessons],
        },
      };
    });
  }, []);

  // --- LIFE ADMIN ---
  const addDocumentItem = useCallback(
    (input: {
      title: string;
      category: DocumentCategory;
      documentNumber: string;
      issuer: string;
      issueDate: string;
      expiryDate: string;
      reminderDaysBefore: number;
      location: string;
      notes: string;
      showOnCalendar: boolean;
    }): ImportantDocumentItem | null => {
      const title = input.title.trim();
      if (!title) return null;
      const now = new Date().toISOString();
      const item: ImportantDocumentItem = {
        id: generateId('doc'),
        title,
        category: input.category,
        documentNumber: input.documentNumber.trim(),
        issuer: input.issuer.trim(),
        issueDate: input.issueDate,
        expiryDate: input.expiryDate,
        reminderDaysBefore: Math.max(0, Math.min(365, Math.round(input.reminderDaysBefore || 0))),
        location: input.location.trim(),
        notes: input.notes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          documents: [item, ...prev.lifeAdmin.documents],
        },
      }));
      return item;
    },
    []
  );

  const updateDocumentItem = useCallback(
    (
      id: string,
      input: {
        title: string;
        category: DocumentCategory;
        documentNumber: string;
        issuer: string;
        issueDate: string;
        expiryDate: string;
        reminderDaysBefore: number;
        location: string;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          documents: prev.lifeAdmin.documents.map((d) =>
            d.id === id
              ? {
                  ...d,
                  title,
                  category: input.category,
                  documentNumber: input.documentNumber.trim(),
                  issuer: input.issuer.trim(),
                  issueDate: input.issueDate,
                  expiryDate: input.expiryDate,
                  reminderDaysBefore: Math.max(
                    0,
                    Math.min(365, Math.round(input.reminderDaysBefore || 0))
                  ),
                  location: input.location.trim(),
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                  updatedAt: now,
                }
              : d
          ),
        },
      }));
    },
    []
  );

  const deleteDocumentItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        documents: prev.lifeAdmin.documents.filter((d) => d.id !== id),
      },
    }));
  }, []);

  const restoreDocumentItem = useCallback((item: ImportantDocumentItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.documents.some((d) => d.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          documents: [item, ...prev.lifeAdmin.documents],
        },
      };
    });
  }, []);

  const addAdminDeadline = useCallback(
    (input: {
      title: string;
      kind: AdminDeadlineKind;
      provider: string;
      policyOrRef: string;
      dueDate: string;
      amount: number | null;
      recurrence: AdminRecurrence;
      notes: string;
      showOnCalendar: boolean;
    }): AdminDeadlineItem | null => {
      const title = input.title.trim();
      if (!title || !input.dueDate) return null;
      const now = new Date().toISOString();
      const item: AdminDeadlineItem = {
        id: generateId('adl'),
        title,
        kind: input.kind,
        provider: input.provider.trim(),
        policyOrRef: input.policyOrRef.trim(),
        dueDate: input.dueDate,
        amount:
          typeof input.amount === 'number' && Number.isFinite(input.amount) && input.amount >= 0
            ? Math.round(input.amount * 100) / 100
            : null,
        recurrence: input.recurrence,
        completedDates: [],
        notes: input.notes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          deadlines: [item, ...prev.lifeAdmin.deadlines],
        },
      }));
      return item;
    },
    []
  );

  const updateAdminDeadline = useCallback(
    (
      id: string,
      input: {
        title: string;
        kind: AdminDeadlineKind;
        provider: string;
        policyOrRef: string;
        dueDate: string;
        amount: number | null;
        recurrence: AdminRecurrence;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const title = input.title.trim();
      if (!title || !input.dueDate) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          deadlines: prev.lifeAdmin.deadlines.map((d) =>
            d.id === id
              ? {
                  ...d,
                  title,
                  kind: input.kind,
                  provider: input.provider.trim(),
                  policyOrRef: input.policyOrRef.trim(),
                  dueDate: input.dueDate,
                  amount:
                    typeof input.amount === 'number' &&
                    Number.isFinite(input.amount) &&
                    input.amount >= 0
                      ? Math.round(input.amount * 100) / 100
                      : null,
                  recurrence: input.recurrence,
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                  updatedAt: now,
                }
              : d
          ),
        },
      }));
    },
    []
  );

  const toggleAdminDeadlineDate = useCallback((id: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        deadlines: prev.lifeAdmin.deadlines.map((d) => {
          if (d.id !== id) return d;
          const exists = d.completedDates.includes(dateKey);
          return {
            ...d,
            completedDates: exists
              ? d.completedDates.filter((x) => x !== dateKey)
              : [...d.completedDates, dateKey].sort(),
            updatedAt: new Date().toISOString(),
          };
        }),
      },
    }));
  }, []);

  const deleteAdminDeadline = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        deadlines: prev.lifeAdmin.deadlines.filter((d) => d.id !== id),
      },
    }));
  }, []);

  const restoreAdminDeadline = useCallback((item: AdminDeadlineItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.deadlines.some((d) => d.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          deadlines: [item, ...prev.lifeAdmin.deadlines],
        },
      };
    });
  }, []);

  const addMaintenanceItem = useCallback(
    (input: {
      name: string;
      assetType: AssetCategory;
      brandModel: string;
      purchaseDate: string;
      purchasePrice: number | null;
      warrantyExpiryDate: string;
      nextServiceDate: string;
      serviceIntervalMonths: number | null;
      lastServicedDate: string;
      serviceNotes: string;
      showOnCalendar: boolean;
    }): AssetMaintenanceItem | null => {
      const name = input.name.trim();
      if (!name) return null;
      const now = new Date().toISOString();
      const item: AssetMaintenanceItem = {
        id: generateId('mnt'),
        name,
        assetType: input.assetType,
        brandModel: input.brandModel.trim(),
        purchaseDate: input.purchaseDate,
        purchasePrice:
          typeof input.purchasePrice === 'number' &&
          Number.isFinite(input.purchasePrice) &&
          input.purchasePrice >= 0
            ? Math.round(input.purchasePrice * 100) / 100
            : null,
        warrantyExpiryDate: input.warrantyExpiryDate,
        nextServiceDate: input.nextServiceDate,
        serviceIntervalMonths:
          typeof input.serviceIntervalMonths === 'number' &&
          Number.isFinite(input.serviceIntervalMonths) &&
          input.serviceIntervalMonths > 0
            ? Math.round(input.serviceIntervalMonths)
            : null,
        lastServicedDate: input.lastServicedDate,
        serviceNotes: input.serviceNotes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          maintenance: [item, ...prev.lifeAdmin.maintenance],
        },
      }));
      return item;
    },
    []
  );

  const updateMaintenanceItem = useCallback(
    (
      id: string,
      input: {
        name: string;
        assetType: AssetCategory;
        brandModel: string;
        purchaseDate: string;
        purchasePrice: number | null;
        warrantyExpiryDate: string;
        nextServiceDate: string;
        serviceIntervalMonths: number | null;
        lastServicedDate: string;
        serviceNotes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const name = input.name.trim();
      if (!name) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          maintenance: prev.lifeAdmin.maintenance.map((m) =>
            m.id === id
              ? {
                  ...m,
                  name,
                  assetType: input.assetType,
                  brandModel: input.brandModel.trim(),
                  purchaseDate: input.purchaseDate,
                  purchasePrice:
                    typeof input.purchasePrice === 'number' &&
                    Number.isFinite(input.purchasePrice) &&
                    input.purchasePrice >= 0
                      ? Math.round(input.purchasePrice * 100) / 100
                      : null,
                  warrantyExpiryDate: input.warrantyExpiryDate,
                  nextServiceDate: input.nextServiceDate,
                  serviceIntervalMonths:
                    typeof input.serviceIntervalMonths === 'number' &&
                    Number.isFinite(input.serviceIntervalMonths) &&
                    input.serviceIntervalMonths > 0
                      ? Math.round(input.serviceIntervalMonths)
                      : null,
                  lastServicedDate: input.lastServicedDate,
                  serviceNotes: input.serviceNotes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                  updatedAt: now,
                }
              : m
          ),
        },
      }));
    },
    []
  );

  const markAssetServicedToday = useCallback((id: string) => {
    const today = getTodayKey();
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        maintenance: prev.lifeAdmin.maintenance.map((m) => {
          if (m.id !== id) return m;
          const nextService =
            m.serviceIntervalMonths && m.serviceIntervalMonths > 0
              ? shiftAdminMonths(today, m.serviceIntervalMonths)
              : '';
          return {
            ...m,
            lastServicedDate: today,
            nextServiceDate: nextService,
            updatedAt: now,
          };
        }),
      },
    }));
  }, []);

  const deleteMaintenanceItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        maintenance: prev.lifeAdmin.maintenance.filter((m) => m.id !== id),
      },
    }));
  }, []);

  const restoreMaintenanceItem = useCallback((item: AssetMaintenanceItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.maintenance.some((m) => m.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          maintenance: [item, ...prev.lifeAdmin.maintenance],
        },
      };
    });
  }, []);

  const addWishListItem = useCallback(
    (input: {
      title: string;
      category: WishListCategory;
      price: number | null;
      priority: WishListPriority;
      link: string;
      targetDate: string;
      notes: string;
      showOnCalendar: boolean;
    }): WishListItem | null => {
      const title = input.title.trim();
      if (!title) return null;
      const item: WishListItem = {
        id: generateId('wsh'),
        title,
        category: input.category,
        price:
          typeof input.price === 'number' && Number.isFinite(input.price) && input.price >= 0
            ? Math.round(input.price * 100) / 100
            : null,
        priority: input.priority,
        link: input.link.trim(),
        targetDate: input.targetDate,
        notes: input.notes.trim(),
        purchased: false,
        purchasedAt: null,
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          wishList: [item, ...prev.lifeAdmin.wishList],
        },
      }));
      return item;
    },
    []
  );

  const updateWishListItem = useCallback(
    (
      id: string,
      input: {
        title: string;
        category: WishListCategory;
        price: number | null;
        priority: WishListPriority;
        link: string;
        targetDate: string;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          wishList: prev.lifeAdmin.wishList.map((w) =>
            w.id === id
              ? {
                  ...w,
                  title,
                  category: input.category,
                  price:
                    typeof input.price === 'number' &&
                    Number.isFinite(input.price) &&
                    input.price >= 0
                      ? Math.round(input.price * 100) / 100
                      : null,
                  priority: input.priority,
                  link: input.link.trim(),
                  targetDate: input.targetDate,
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                }
              : w
          ),
        },
      }));
    },
    []
  );

  const toggleWishListPurchased = useCallback((id: string) => {
    const today = getTodayKey();
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        wishList: prev.lifeAdmin.wishList.map((w) =>
          w.id === id
            ? {
                ...w,
                purchased: !w.purchased,
                purchasedAt: !w.purchased ? today : null,
              }
            : w
        ),
      },
    }));
  }, []);

  const deleteWishListItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        wishList: prev.lifeAdmin.wishList.filter((w) => w.id !== id),
      },
    }));
  }, []);

  const restoreWishListItem = useCallback((item: WishListItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.wishList.some((w) => w.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          wishList: [item, ...prev.lifeAdmin.wishList],
        },
      };
    });
  }, []);

  const addRelationshipPerson = useCallback(
    (input: {
      name: string;
      relation: RelationshipGroup;
      birthday: string;
      anniversary: string;
      anniversaryLabel: string;
      checkInFrequencyDays: number | null;
      lastCheckInDate: string;
      nextCheckInDate: string;
      notes: string;
      showOnCalendar: boolean;
    }): RelationshipPerson | null => {
      const name = input.name.trim();
      if (!name) return null;
      const now = new Date().toISOString();
      const freq =
        typeof input.checkInFrequencyDays === 'number' && input.checkInFrequencyDays > 0
          ? Math.round(input.checkInFrequencyDays)
          : null;
      const computedNext =
        input.nextCheckInDate ||
        (freq ? shiftAdminDate(input.lastCheckInDate || getTodayKey(), freq) : '');
      const person: RelationshipPerson = {
        id: generateId('rel'),
        name,
        relation: input.relation,
        birthday: input.birthday,
        anniversary: input.anniversary,
        anniversaryLabel: input.anniversaryLabel.trim(),
        checkInFrequencyDays: freq,
        lastCheckInDate: input.lastCheckInDate,
        nextCheckInDate: computedNext,
        giftIdeas: [],
        notes: input.notes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          relationships: [person, ...prev.lifeAdmin.relationships],
        },
      }));
      return person;
    },
    []
  );

  const updateRelationshipPerson = useCallback(
    (
      id: string,
      input: {
        name: string;
        relation: RelationshipGroup;
        birthday: string;
        anniversary: string;
        anniversaryLabel: string;
        checkInFrequencyDays: number | null;
        lastCheckInDate: string;
        nextCheckInDate: string;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const name = input.name.trim();
      if (!name) return;
      const now = new Date().toISOString();
      const freq =
        typeof input.checkInFrequencyDays === 'number' && input.checkInFrequencyDays > 0
          ? Math.round(input.checkInFrequencyDays)
          : null;
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          relationships: prev.lifeAdmin.relationships.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name,
                  relation: input.relation,
                  birthday: input.birthday,
                  anniversary: input.anniversary,
                  anniversaryLabel: input.anniversaryLabel.trim(),
                  checkInFrequencyDays: freq,
                  lastCheckInDate: input.lastCheckInDate,
                  nextCheckInDate: input.nextCheckInDate,
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                  updatedAt: now,
                }
              : p
          ),
        },
      }));
    },
    []
  );

  const logRelationshipCheckIn = useCallback((id: string, dateKey?: string) => {
    const doneDate = dateKey || getTodayKey();
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        relationships: prev.lifeAdmin.relationships.map((p) => {
          if (p.id !== id) return p;
          const next =
            p.checkInFrequencyDays && p.checkInFrequencyDays > 0
              ? shiftAdminDate(doneDate, p.checkInFrequencyDays)
              : '';
          return {
            ...p,
            lastCheckInDate: doneDate,
            nextCheckInDate: next,
            updatedAt: now,
          };
        }),
      },
    }));
  }, []);

  const addPersonGiftIdea = useCallback((personId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        relationships: prev.lifeAdmin.relationships.map((p) =>
          p.id === personId
            ? {
                ...p,
                giftIdeas: [...p.giftIdeas, { id: generateId('gf'), text: trimmed, bought: false }],
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
      },
    }));
  }, []);

  const togglePersonGiftIdea = useCallback((personId: string, giftId: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        relationships: prev.lifeAdmin.relationships.map((p) =>
          p.id === personId
            ? {
                ...p,
                giftIdeas: p.giftIdeas.map((g) =>
                  g.id === giftId ? { ...g, bought: !g.bought } : g
                ),
              }
            : p
        ),
      },
    }));
  }, []);

  const deletePersonGiftIdea = useCallback((personId: string, giftId: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        relationships: prev.lifeAdmin.relationships.map((p) =>
          p.id === personId
            ? {
                ...p,
                giftIdeas: p.giftIdeas.filter((g) => g.id !== giftId),
              }
            : p
        ),
      },
    }));
  }, []);

  const deleteRelationshipPerson = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        relationships: prev.lifeAdmin.relationships.filter((p) => p.id !== id),
      },
    }));
  }, []);

  const restoreRelationshipPerson = useCallback((person: RelationshipPerson) => {
    setData((prev) => {
      if (prev.lifeAdmin.relationships.some((p) => p.id === person.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          relationships: [person, ...prev.lifeAdmin.relationships],
        },
      };
    });
  }, []);

  const addTravelBucketItem = useCallback(
    (input: {
      title: string;
      kind: TravelBucketKind;
      location: string;
      status: TravelBucketStatus;
      targetDate: string;
      endDate: string;
      estimatedBudget: number | null;
      savedBudget: number | null;
      notes: string;
      showOnCalendar: boolean;
    }): TravelBucketItem | null => {
      const title = input.title.trim();
      if (!title) return null;
      const now = new Date().toISOString();
      const item: TravelBucketItem = {
        id: generateId('trv'),
        title,
        kind: input.kind,
        location: input.location.trim(),
        status: input.status,
        targetDate: input.targetDate,
        endDate: input.endDate,
        estimatedBudget:
          typeof input.estimatedBudget === 'number' &&
          Number.isFinite(input.estimatedBudget) &&
          input.estimatedBudget >= 0
            ? Math.round(input.estimatedBudget * 100) / 100
            : null,
        savedBudget:
          typeof input.savedBudget === 'number' &&
          Number.isFinite(input.savedBudget) &&
          input.savedBudget >= 0
            ? Math.round(input.savedBudget * 100) / 100
            : null,
        checklist: [],
        notes: input.notes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          travelBucket: [item, ...prev.lifeAdmin.travelBucket],
        },
      }));
      return item;
    },
    []
  );

  const updateTravelBucketItem = useCallback(
    (
      id: string,
      input: {
        title: string;
        kind: TravelBucketKind;
        location: string;
        status: TravelBucketStatus;
        targetDate: string;
        endDate: string;
        estimatedBudget: number | null;
        savedBudget: number | null;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          travelBucket: prev.lifeAdmin.travelBucket.map((t) =>
            t.id === id
              ? {
                  ...t,
                  title,
                  kind: input.kind,
                  location: input.location.trim(),
                  status: input.status,
                  targetDate: input.targetDate,
                  endDate: input.endDate,
                  estimatedBudget:
                    typeof input.estimatedBudget === 'number' &&
                    Number.isFinite(input.estimatedBudget) &&
                    input.estimatedBudget >= 0
                      ? Math.round(input.estimatedBudget * 100) / 100
                      : null,
                  savedBudget:
                    typeof input.savedBudget === 'number' &&
                    Number.isFinite(input.savedBudget) &&
                    input.savedBudget >= 0
                      ? Math.round(input.savedBudget * 100) / 100
                      : null,
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                  updatedAt: now,
                }
              : t
          ),
        },
      }));
    },
    []
  );

  const setTravelBucketStatus = useCallback((id: string, status: TravelBucketStatus) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        travelBucket: prev.lifeAdmin.travelBucket.map((t) =>
          t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
        ),
      },
    }));
  }, []);

  const addTravelChecklistItem = useCallback((itemId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        travelBucket: prev.lifeAdmin.travelBucket.map((t) =>
          t.id === itemId
            ? {
                ...t,
                checklist: [...t.checklist, { id: generateId('tc'), text: trimmed, done: false }],
                updatedAt: new Date().toISOString(),
              }
            : t
        ),
      },
    }));
  }, []);

  const toggleTravelChecklistItem = useCallback((itemId: string, checkId: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        travelBucket: prev.lifeAdmin.travelBucket.map((t) =>
          t.id === itemId
            ? {
                ...t,
                checklist: t.checklist.map((c) =>
                  c.id === checkId ? { ...c, done: !c.done } : c
                ),
              }
            : t
        ),
      },
    }));
  }, []);

  const deleteTravelChecklistItem = useCallback((itemId: string, checkId: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        travelBucket: prev.lifeAdmin.travelBucket.map((t) =>
          t.id === itemId
            ? {
                ...t,
                checklist: t.checklist.filter((c) => c.id !== checkId),
              }
            : t
        ),
      },
    }));
  }, []);

  const deleteTravelBucketItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        travelBucket: prev.lifeAdmin.travelBucket.filter((t) => t.id !== id),
      },
    }));
  }, []);

  const restoreTravelBucketItem = useCallback((item: TravelBucketItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.travelBucket.some((t) => t.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          travelBucket: [item, ...prev.lifeAdmin.travelBucket],
        },
      };
    });
  }, []);

  const addInvestmentAccount = useCallback(
    (input: {
      name: string;
      assetClass: InvestmentAssetClass;
      institution: string;
      investedAmount: number;
      currentValue: number;
      monthlyContribution: number;
      targetAllocationPct: number | null;
      rebalanceDate: string;
      notes: string;
      showOnCalendar: boolean;
    }): InvestmentAccountItem | null => {
      const name = input.name.trim();
      if (!name) return null;
      const item: InvestmentAccountItem = {
        id: generateId('inv'),
        name,
        assetClass: input.assetClass,
        institution: input.institution.trim(),
        investedAmount: Math.max(0, Math.round((Number(input.investedAmount) || 0) * 100) / 100),
        currentValue: Math.max(0, Math.round((Number(input.currentValue) || 0) * 100) / 100),
        monthlyContribution: Math.max(
          0,
          Math.round((Number(input.monthlyContribution) || 0) * 100) / 100
        ),
        targetAllocationPct:
          typeof input.targetAllocationPct === 'number' &&
          Number.isFinite(input.targetAllocationPct)
            ? Math.min(100, Math.max(0, Math.round(input.targetAllocationPct)))
            : null,
        rebalanceDate: input.rebalanceDate,
        notes: input.notes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          investments: [item, ...prev.lifeAdmin.investments],
        },
      }));
      return item;
    },
    []
  );

  const updateInvestmentAccount = useCallback(
    (
      id: string,
      input: {
        name: string;
        assetClass: InvestmentAssetClass;
        institution: string;
        investedAmount: number;
        currentValue: number;
        monthlyContribution: number;
        targetAllocationPct: number | null;
        rebalanceDate: string;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const name = input.name.trim();
      if (!name) return;
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          investments: prev.lifeAdmin.investments.map((inv) =>
            inv.id === id
              ? {
                  ...inv,
                  name,
                  assetClass: input.assetClass,
                  institution: input.institution.trim(),
                  investedAmount: Math.max(
                    0,
                    Math.round((Number(input.investedAmount) || 0) * 100) / 100
                  ),
                  currentValue: Math.max(
                    0,
                    Math.round((Number(input.currentValue) || 0) * 100) / 100
                  ),
                  monthlyContribution: Math.max(
                    0,
                    Math.round((Number(input.monthlyContribution) || 0) * 100) / 100
                  ),
                  targetAllocationPct:
                    typeof input.targetAllocationPct === 'number' &&
                    Number.isFinite(input.targetAllocationPct)
                      ? Math.min(100, Math.max(0, Math.round(input.targetAllocationPct)))
                      : null,
                  rebalanceDate: input.rebalanceDate,
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                  updatedAt: new Date().toISOString(),
                }
              : inv
          ),
        },
      }));
    },
    []
  );

  const deleteInvestmentAccount = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        investments: prev.lifeAdmin.investments.filter((i) => i.id !== id),
      },
    }));
  }, []);

  const restoreInvestmentAccount = useCallback((item: InvestmentAccountItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.investments.some((i) => i.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          investments: [item, ...prev.lifeAdmin.investments],
        },
      };
    });
  }, []);

  const updateRetirementPlan = useCallback((patch: Partial<RetirementPlanSettings>) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        retirementPlan: {
          ...prev.lifeAdmin.retirementPlan,
          ...patch,
        },
      },
    }));
  }, []);

  const addSpiritualPractice = useCallback(
    (input: {
      title: string;
      kind: SpiritualPracticeKind;
      cadence: HabitSchedule;
      customDays: number[];
      durationMin: number;
      reminderTime: string;
      notes: string;
      showOnCalendar: boolean;
    }): SpiritualPracticeItem | null => {
      const title = input.title.trim();
      if (!title) return null;
      const item: SpiritualPracticeItem = {
        id: generateId('spr'),
        title,
        kind: input.kind,
        cadence: input.cadence,
        customDays: input.cadence === 'custom' ? [...input.customDays].sort() : [],
        durationMin: Math.max(1, Math.min(360, Math.round(input.durationMin || 10))),
        reminderTime: input.reminderTime,
        completedDates: [],
        notes: input.notes.trim(),
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          spiritualPractices: [item, ...prev.lifeAdmin.spiritualPractices],
        },
      }));
      return item;
    },
    []
  );

  const updateSpiritualPractice = useCallback(
    (
      id: string,
      input: {
        title: string;
        kind: SpiritualPracticeKind;
        cadence: HabitSchedule;
        customDays: number[];
        durationMin: number;
        reminderTime: string;
        notes: string;
        showOnCalendar: boolean;
      }
    ) => {
      const title = input.title.trim();
      if (!title) return;
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          spiritualPractices: prev.lifeAdmin.spiritualPractices.map((p) =>
            p.id === id
              ? {
                  ...p,
                  title,
                  kind: input.kind,
                  cadence: input.cadence,
                  customDays: input.cadence === 'custom' ? [...input.customDays].sort() : [],
                  durationMin: Math.max(1, Math.min(360, Math.round(input.durationMin || 10))),
                  reminderTime: input.reminderTime,
                  notes: input.notes.trim(),
                  showOnCalendar: Boolean(input.showOnCalendar),
                }
              : p
          ),
        },
      }));
    },
    []
  );

  const toggleSpiritualPracticeDate = useCallback((id: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        spiritualPractices: prev.lifeAdmin.spiritualPractices.map((p) => {
          if (p.id !== id) return p;
          const exists = p.completedDates.includes(dateKey);
          return {
            ...p,
            completedDates: exists
              ? p.completedDates.filter((d) => d !== dateKey)
              : [...p.completedDates, dateKey].sort(),
          };
        }),
      },
    }));
  }, []);

  const deleteSpiritualPractice = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        spiritualPractices: prev.lifeAdmin.spiritualPractices.filter((p) => p.id !== id),
      },
    }));
  }, []);

  const restoreSpiritualPractice = useCallback((item: SpiritualPracticeItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.spiritualPractices.some((p) => p.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          spiritualPractices: [item, ...prev.lifeAdmin.spiritualPractices],
        },
      };
    });
  }, []);

  const addSpiritualReflection = useCallback(
    (input: {
      date: string;
      kind: SpiritualReflectionKind;
      title: string;
      content: string;
    }): SpiritualReflectionItem | null => {
      const title = input.title.trim();
      const content = input.content.trim();
      if (!title && !content) return null;
      const item: SpiritualReflectionItem = {
        id: generateId('sref'),
        date: input.date || getTodayKey(),
        kind: input.kind,
        title: title || 'Quiet note',
        content,
        answered: false,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          spiritualReflections: [item, ...prev.lifeAdmin.spiritualReflections],
        },
      }));
      return item;
    },
    []
  );

  const toggleSpiritualReflectionAnswered = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        spiritualReflections: prev.lifeAdmin.spiritualReflections.map((r) =>
          r.id === id ? { ...r, answered: !r.answered } : r
        ),
      },
    }));
  }, []);

  const deleteSpiritualReflection = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      lifeAdmin: {
        ...prev.lifeAdmin,
        spiritualReflections: prev.lifeAdmin.spiritualReflections.filter((r) => r.id !== id),
      },
    }));
  }, []);

  const restoreSpiritualReflection = useCallback((item: SpiritualReflectionItem) => {
    setData((prev) => {
      if (prev.lifeAdmin.spiritualReflections.some((r) => r.id === item.id)) return prev;
      return {
        ...prev,
        lifeAdmin: {
          ...prev.lifeAdmin,
          spiritualReflections: [item, ...prev.lifeAdmin.spiritualReflections],
        },
      };
    });
  }, []);

  // --- WORKSPACE PERSONALIZATION: MODULES, LIFE MODES, MINIMAL MODE, GENTLE STREAKS ---
  const setLifeMode = useCallback((mode: LifeMode) => {
    const todayKey = getTodayKey();
    setData((prev) => {
      const nextPaused = { ...prev.workspaceConfig.modePausedDates };
      if (mode === 'vacation' || mode === 'recovery') {
        nextPaused[todayKey] = mode;
      } else if (nextPaused[todayKey]) {
        delete nextPaused[todayKey];
      }
      return {
        ...prev,
        workspaceConfig: {
          ...prev.workspaceConfig,
          lifeMode: mode,
          modePausedDates: nextPaused,
        },
      };
    });
  }, []);

  const setMinimalMode = useCallback((enabled: boolean) => {
    setData((prev) => ({
      ...prev,
      workspaceConfig: {
        ...prev.workspaceConfig,
        minimalMode: enabled,
      },
    }));
  }, []);

  const setGentleStreaksSettings = useCallback(
    (patch: { enabled?: boolean; defaultFreezesPerMonth?: number }) => {
      setData((prev) => ({
        ...prev,
        workspaceConfig: {
          ...prev.workspaceConfig,
          gentleStreaksEnabled:
            typeof patch.enabled === 'boolean'
              ? patch.enabled
              : prev.workspaceConfig.gentleStreaksEnabled,
          defaultFreezesPerMonth:
            typeof patch.defaultFreezesPerMonth === 'number'
              ? Math.max(0, Math.min(10, Math.round(patch.defaultFreezesPerMonth)))
              : prev.workspaceConfig.defaultFreezesPerMonth,
        },
      }));
    },
    []
  );

  const updateModulePreference = useCallback((tab: AppTab, patch: Partial<ModulePreference>) => {
    const def = MODULE_DEFINITIONS.find((m) => m.id === tab);
    if (!def) return;
    setData((prev) => {
      const existing = prev.workspaceConfig.modules[tab] ?? {
        enabled: true,
        customLabel: '',
      };
      const nextEnabled = def.locked ? true : typeof patch.enabled === 'boolean' ? patch.enabled : existing.enabled;
      const nextLabel =
        typeof patch.customLabel === 'string'
          ? patch.customLabel.slice(0, 32)
          : existing.customLabel;
      return {
        ...prev,
        workspaceConfig: {
          ...prev.workspaceConfig,
          modules: {
            ...prev.workspaceConfig.modules,
            [tab]: {
              enabled: nextEnabled,
              customLabel: nextLabel,
            },
          },
        },
      };
    });
  }, []);

  const resetModulePreferences = useCallback(() => {
    const defaults = createDefaultWorkspaceConfig();
    setData((prev) => ({
      ...prev,
      workspaceConfig: {
        ...prev.workspaceConfig,
        modules: defaults.modules,
      },
    }));
  }, []);

  // --- CUSTOM TRACKERS ---
  const addCustomTracker = useCallback(
    (input: {
      name: string;
      description: string;
      kind: CustomTrackerKind;
      unit: string;
      target: number | null;
      colorKey: CustomTrackerItem['colorKey'];
      activeModes: LifeMode[];
    }): CustomTrackerItem | null => {
      const name = input.name.trim();
      if (!name) return null;
      const item: CustomTrackerItem = {
        id: generateId('trk'),
        name,
        description: input.description.trim(),
        kind: input.kind,
        unit: input.unit.trim().slice(0, 16),
        target:
          typeof input.target === 'number' && Number.isFinite(input.target) && input.target > 0
            ? input.target
            : null,
        colorKey: input.colorKey,
        activeModes:
          input.activeModes.length > 0
            ? input.activeModes
            : ['normal', 'busy', 'vacation', 'recovery'],
        entriesByDate: {},
        createdAt: getTodayKey(),
      };
      setData((prev) => ({
        ...prev,
        customTrackers: [item, ...prev.customTrackers],
      }));
      return item;
    },
    []
  );

  const updateCustomTracker = useCallback(
    (
      id: string,
      input: {
        name: string;
        description: string;
        kind: CustomTrackerKind;
        unit: string;
        target: number | null;
        colorKey: CustomTrackerItem['colorKey'];
        activeModes: LifeMode[];
      }
    ) => {
      const name = input.name.trim();
      if (!name) return;
      setData((prev) => ({
        ...prev,
        customTrackers: prev.customTrackers.map((t) =>
          t.id === id
            ? {
                ...t,
                name,
                description: input.description.trim(),
                kind: input.kind,
                unit: input.unit.trim().slice(0, 16),
                target:
                  typeof input.target === 'number' && Number.isFinite(input.target) && input.target > 0
                    ? input.target
                    : null,
                colorKey: input.colorKey,
                activeModes:
                  input.activeModes.length > 0
                    ? input.activeModes
                    : ['normal', 'busy', 'vacation', 'recovery'],
              }
            : t
        ),
      }));
    },
    []
  );

  const logCustomTrackerEntry = useCallback(
    (trackerId: string, dateKey: string, value: number, note?: string) => {
      if (!Number.isFinite(value)) return;
      setData((prev) => ({
        ...prev,
        customTrackers: prev.customTrackers.map((t) => {
          if (t.id !== trackerId) return t;
          const clamped =
            t.kind === 'boolean'
              ? value > 0
                ? 1
                : 0
              : t.kind === 'rating'
                ? Math.max(0, Math.min(5, Math.round(value)))
                : Math.max(0, Math.round(value * 100) / 100);
          const existingNote = t.entriesByDate[dateKey]?.note ?? '';
          return {
            ...t,
            entriesByDate: {
              ...t.entriesByDate,
              [dateKey]: {
                value: clamped,
                note: typeof note === 'string' ? note : existingNote,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      }));
    },
    []
  );

  const clearCustomTrackerEntry = useCallback((trackerId: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      customTrackers: prev.customTrackers.map((t) => {
        if (t.id !== trackerId) return t;
        const nextEntries = { ...t.entriesByDate };
        delete nextEntries[dateKey];
        return {
          ...t,
          entriesByDate: nextEntries,
        };
      }),
    }));
  }, []);

  const deleteCustomTracker = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      customTrackers: prev.customTrackers.filter((t) => t.id !== id),
    }));
  }, []);

  const restoreCustomTracker = useCallback((item: CustomTrackerItem) => {
    setData((prev) => {
      if (prev.customTrackers.some((t) => t.id === item.id)) return prev;
      return {
        ...prev,
        customTrackers: [item, ...prev.customTrackers],
      };
    });
  }, []);

  // --- LETTERS TO FUTURE SELF ---
  const addFutureLetter = useCallback(
    (input: {
      title: string;
      body: string;
      unlockDate: string;
      moodWhenWritten: MoodLevel | null;
      showOnCalendar: boolean;
    }): FutureLetterItem | null => {
      const title = input.title.trim();
      const body = input.body.trim();
      if (!title || !body) return null;
      const item: FutureLetterItem = {
        id: generateId('ltr'),
        title,
        body,
        writtenDate: getTodayKey(),
        unlockDate: input.unlockDate || getTodayKey(),
        openedAt: null,
        moodWhenWritten: input.moodWhenWritten,
        reflectionOnOpen: '',
        showOnCalendar: Boolean(input.showOnCalendar),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        futureLetters: [item, ...prev.futureLetters],
      }));
      return item;
    },
    []
  );

  const updateFutureLetter = useCallback(
    (
      id: string,
      input: {
        title: string;
        body: string;
        unlockDate: string;
        moodWhenWritten: MoodLevel | null;
        showOnCalendar: boolean;
      }
    ) => {
      const title = input.title.trim();
      const body = input.body.trim();
      if (!title || !body) return;
      setData((prev) => ({
        ...prev,
        futureLetters: prev.futureLetters.map((l) =>
          l.id === id
            ? {
                ...l,
                title,
                body,
                unlockDate: input.unlockDate || l.unlockDate,
                moodWhenWritten: input.moodWhenWritten,
                showOnCalendar: Boolean(input.showOnCalendar),
              }
            : l
        ),
      }));
    },
    []
  );

  const openFutureLetter = useCallback((id: string) => {
    const today = getTodayKey();
    setData((prev) => ({
      ...prev,
      futureLetters: prev.futureLetters.map((l) =>
        l.id === id ? { ...l, openedAt: l.openedAt || today } : l
      ),
    }));
  }, []);

  const saveFutureLetterReflection = useCallback((id: string, reflection: string) => {
    setData((prev) => ({
      ...prev,
      futureLetters: prev.futureLetters.map((l) =>
        l.id === id ? { ...l, reflectionOnOpen: reflection } : l
      ),
    }));
  }, []);

  const deleteFutureLetter = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      futureLetters: prev.futureLetters.filter((l) => l.id !== id),
    }));
  }, []);

  const restoreFutureLetter = useCallback((item: FutureLetterItem) => {
    setData((prev) => {
      if (prev.futureLetters.some((l) => l.id === item.id)) return prev;
      return {
        ...prev,
        futureLetters: [item, ...prev.futureLetters],
      };
    });
  }, []);

  // --- PROTECTED LEGACY VAULT ---
  const saveLegacyVaultState = useCallback((next: LegacyVaultState) => {
    setData((prev) => ({
      ...prev,
      legacyVault: next,
    }));
  }, []);

  const resetLegacyVaultState = useCallback(() => {
    setData((prev) => ({
      ...prev,
      legacyVault: createEmptyLegacyVaultState(),
    }));
  }, []);

  const value = useMemo<LifeStoreContextValue>(
    () => ({
      data,
      theme,
      selectedDate,
      setSelectedDate,
      toggleTheme,
      setThemeMode,
      addGoal,
      toggleGoal,
      updateGoal,
      deleteGoal,
      restoreDeletedGoal,
      archiveGoal,
      restoreGoal,
      addLongTermGoal,
      updateLongTermGoal,
      deleteLongTermGoal,
      restoreDeletedLongTermGoal,
      archiveLongTermGoal,
      restoreLongTermGoal,
      addGoalMilestone,
      toggleGoalMilestone,
      removeGoalMilestone,
      addGoalTask,
      toggleGoalTask,
      removeGoalTask,
      toggleGoalLinkedHabit,
      toggleGoalLinkedDailyGoal,
      addPriority,
      togglePriority,
      updatePriority,
      deletePriority,
      movePriority,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitDate,
      toggleHabitRestDate,
      saveCheckIn,
      saveJournalEntry,
      deleteJournalEntry,
      addInboxItem,
      updateInboxItem,
      deleteInboxItem,
      moveInboxItem,
      addTimeBlock,
      updateTimeBlock,
      deleteTimeBlock,
      setTimeBlockStatus,
      moveTimeBlockOccurrence,
      saveDayTemplate,
      deleteDayTemplate,
      applyDayTemplate,
      setCurrency,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      restoreDeletedTransaction,
      addBudgetCategory,
      updateBudgetCategory,
      deleteBudgetCategory,
      addSavingsGoal,
      updateSavingsGoal,
      adjustSavingsGoal,
      deleteSavingsGoal,
      addDebtAccount,
      updateDebtAccount,
      logDebtPayment,
      deleteDebtAccount,
      addFinanceSchedule,
      updateFinanceSchedule,
      deleteFinanceSchedule,
      toggleFinanceSchedulePaid,
      addSubscription,
      updateSubscription,
      toggleSubscriptionActive,
      deleteSubscription,
      addNetWorthAccount,
      updateNetWorthAccount,
      deleteNetWorthAccount,
      addWorkout,
      updateWorkout,
      deleteWorkout,
      restoreDeletedWorkout,
      addBodyMeasurement,
      deleteBodyMeasurement,
      setWaterGoalMl,
      adjustWaterIntake,
      setWaterIntake,
      saveSleepLog,
      deleteSleepLog,
      addMealNote,
      deleteMealNote,
      addFitnessGoal,
      updateFitnessGoalCurrent,
      deleteFitnessGoal,
      addHealthRecord,
      updateHealthRecord,
      toggleHealthRecordDate,
      toggleHealthRecordCalendar,
      deleteHealthRecord,
      setDailyPageGoal,
      addBook,
      updateBook,
      deleteBook,
      restoreDeletedBook,
      moveBookShelf,
      setBookRating,
      logBookPages,
      updateBookPageLog,
      deleteBookPageLog,
      addBookNote,
      updateBookNote,
      deleteBookNote,
      addBookQuote,
      updateBookQuote,
      toggleQuoteFavorite,
      deleteBookQuote,
      addBookTakeaway,
      toggleBookTakeaway,
      updateBookTakeaway,
      deleteBookTakeaway,
      addKnowledgeItem,
      updateKnowledgeItem,
      deleteKnowledgeItem,
      activePracticeTimer,
      startSkillTimer,
      pauseSkillTimer,
      resumeSkillTimer,
      stopAndSaveSkillTimer,
      discardSkillTimer,
      addSkill,
      updateSkill,
      archiveSkill,
      restoreSkill,
      deleteSkill,
      restoreDeletedSkill,
      addSkillMilestone,
      toggleSkillMilestone,
      reorderSkillMilestone,
      removeSkillMilestone,
      addSkillPracticeLog,
      deleteSkillPracticeLog,
      addPortfolioItem,
      updatePortfolioItem,
      deletePortfolioItem,
      addProjectItem,
      updateProjectItem,
      moveProjectStage,
      updateProjectNotes,
      updateProjectScores,
      updateProjectDeadline,
      archiveProjectItem,
      restoreProjectItem,
      deleteProjectItem,
      restoreDeletedProjectItem,
      addProjectTask,
      toggleProjectTask,
      updateProjectTask,
      removeProjectTask,
      updateWallpaper,
      removeWallpaperImage,
      setAccentColor,
      updateBoxTransparency,
      resetBoxTransparency,
      updatePatternConfig,
      updateEffectsSettings,
      updateAppearanceOptions,
      savePatternFavorite,
      applyPatternFavorite,
      deletePatternFavorite,
      applyWebsiteStyle,
      saveCustomWebsiteStyle,
      applyCustomWebsiteStyle,
      deleteCustomWebsiteStyle,
      resetAppearanceToDefault,
      restoreAppearanceSnapshot,
      saveWeeklyReview,
      saveMonthlyReview,
      saveYearlyReview,
      addLifeWheelArea,
      removeLifeWheelArea,
      resetLifeWheelAreas,
      addLifeMilestone,
      updateLifeMilestone,
      deleteLifeMilestone,
      restoreLifeMilestone,
      addDecisionEntry,
      updateDecisionEntry,
      reviewDecisionOutcome,
      deleteDecisionEntry,
      restoreDecisionEntry,
      addCoreValue,
      updateCoreValue,
      moveCoreValue,
      deleteCoreValue,
      restoreCoreValue,
      addPrinciple,
      updatePrinciple,
      togglePrinciplePin,
      deletePrinciple,
      restorePrinciple,
      addLearnedLesson,
      updateLearnedLesson,
      toggleLessonPin,
      deleteLearnedLesson,
      restoreLearnedLesson,
      addDocumentItem,
      updateDocumentItem,
      deleteDocumentItem,
      restoreDocumentItem,
      addAdminDeadline,
      updateAdminDeadline,
      toggleAdminDeadlineDate,
      deleteAdminDeadline,
      restoreAdminDeadline,
      addMaintenanceItem,
      updateMaintenanceItem,
      markAssetServicedToday,
      deleteMaintenanceItem,
      restoreMaintenanceItem,
      addWishListItem,
      updateWishListItem,
      toggleWishListPurchased,
      deleteWishListItem,
      restoreWishListItem,
      addRelationshipPerson,
      updateRelationshipPerson,
      logRelationshipCheckIn,
      addPersonGiftIdea,
      togglePersonGiftIdea,
      deletePersonGiftIdea,
      deleteRelationshipPerson,
      restoreRelationshipPerson,
      addTravelBucketItem,
      updateTravelBucketItem,
      setTravelBucketStatus,
      addTravelChecklistItem,
      toggleTravelChecklistItem,
      deleteTravelChecklistItem,
      deleteTravelBucketItem,
      restoreTravelBucketItem,
      addInvestmentAccount,
      updateInvestmentAccount,
      deleteInvestmentAccount,
      restoreInvestmentAccount,
      updateRetirementPlan,
      addSpiritualPractice,
      updateSpiritualPractice,
      toggleSpiritualPracticeDate,
      deleteSpiritualPractice,
      restoreSpiritualPractice,
      addSpiritualReflection,
      toggleSpiritualReflectionAnswered,
      deleteSpiritualReflection,
      restoreSpiritualReflection,
      setLifeMode,
      setMinimalMode,
      setGentleStreaksSettings,
      updateModulePreference,
      resetModulePreferences,
      addCustomTracker,
      updateCustomTracker,
      logCustomTrackerEntry,
      clearCustomTrackerEntry,
      deleteCustomTracker,
      restoreCustomTracker,
      addFutureLetter,
      updateFutureLetter,
      openFutureLetter,
      saveFutureLetterReflection,
      deleteFutureLetter,
      restoreFutureLetter,
      saveLegacyVaultState,
      resetLegacyVaultState,
      exportDataJson,
      importDataJson,
      resetToSampleData,
      clearAllData,
    }),
    [
      data,
      theme,
      selectedDate,
      toggleTheme,
      setThemeMode,
      addGoal,
      toggleGoal,
      updateGoal,
      deleteGoal,
      restoreDeletedGoal,
      archiveGoal,
      restoreGoal,
      addLongTermGoal,
      updateLongTermGoal,
      deleteLongTermGoal,
      restoreDeletedLongTermGoal,
      archiveLongTermGoal,
      restoreLongTermGoal,
      addGoalMilestone,
      toggleGoalMilestone,
      removeGoalMilestone,
      addGoalTask,
      toggleGoalTask,
      removeGoalTask,
      toggleGoalLinkedHabit,
      toggleGoalLinkedDailyGoal,
      addPriority,
      togglePriority,
      updatePriority,
      deletePriority,
      movePriority,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitDate,
      toggleHabitRestDate,
      saveCheckIn,
      saveJournalEntry,
      deleteJournalEntry,
      addInboxItem,
      updateInboxItem,
      deleteInboxItem,
      moveInboxItem,
      addTimeBlock,
      updateTimeBlock,
      deleteTimeBlock,
      setTimeBlockStatus,
      moveTimeBlockOccurrence,
      saveDayTemplate,
      deleteDayTemplate,
      applyDayTemplate,
      setCurrency,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      restoreDeletedTransaction,
      addBudgetCategory,
      updateBudgetCategory,
      deleteBudgetCategory,
      addSavingsGoal,
      updateSavingsGoal,
      adjustSavingsGoal,
      deleteSavingsGoal,
      addDebtAccount,
      updateDebtAccount,
      logDebtPayment,
      deleteDebtAccount,
      addFinanceSchedule,
      updateFinanceSchedule,
      deleteFinanceSchedule,
      toggleFinanceSchedulePaid,
      addSubscription,
      updateSubscription,
      toggleSubscriptionActive,
      deleteSubscription,
      addNetWorthAccount,
      updateNetWorthAccount,
      deleteNetWorthAccount,
      addWorkout,
      updateWorkout,
      deleteWorkout,
      restoreDeletedWorkout,
      addBodyMeasurement,
      deleteBodyMeasurement,
      setWaterGoalMl,
      adjustWaterIntake,
      setWaterIntake,
      saveSleepLog,
      deleteSleepLog,
      addMealNote,
      deleteMealNote,
      addFitnessGoal,
      updateFitnessGoalCurrent,
      deleteFitnessGoal,
      addHealthRecord,
      updateHealthRecord,
      toggleHealthRecordDate,
      toggleHealthRecordCalendar,
      deleteHealthRecord,
      setDailyPageGoal,
      addBook,
      updateBook,
      deleteBook,
      restoreDeletedBook,
      moveBookShelf,
      setBookRating,
      logBookPages,
      updateBookPageLog,
      deleteBookPageLog,
      addBookNote,
      updateBookNote,
      deleteBookNote,
      addBookQuote,
      updateBookQuote,
      toggleQuoteFavorite,
      deleteBookQuote,
      addBookTakeaway,
      toggleBookTakeaway,
      updateBookTakeaway,
      deleteBookTakeaway,
      addKnowledgeItem,
      updateKnowledgeItem,
      deleteKnowledgeItem,
      activePracticeTimer,
      startSkillTimer,
      pauseSkillTimer,
      resumeSkillTimer,
      stopAndSaveSkillTimer,
      discardSkillTimer,
      addSkill,
      updateSkill,
      archiveSkill,
      restoreSkill,
      deleteSkill,
      restoreDeletedSkill,
      addSkillMilestone,
      toggleSkillMilestone,
      reorderSkillMilestone,
      removeSkillMilestone,
      addSkillPracticeLog,
      deleteSkillPracticeLog,
      addPortfolioItem,
      updatePortfolioItem,
      deletePortfolioItem,
      addProjectItem,
      updateProjectItem,
      moveProjectStage,
      updateProjectNotes,
      updateProjectScores,
      updateProjectDeadline,
      archiveProjectItem,
      restoreProjectItem,
      deleteProjectItem,
      restoreDeletedProjectItem,
      addProjectTask,
      toggleProjectTask,
      updateProjectTask,
      removeProjectTask,
      updateWallpaper,
      removeWallpaperImage,
      setAccentColor,
      updateBoxTransparency,
      resetBoxTransparency,
      updatePatternConfig,
      updateEffectsSettings,
      updateAppearanceOptions,
      savePatternFavorite,
      applyPatternFavorite,
      deletePatternFavorite,
      applyWebsiteStyle,
      saveCustomWebsiteStyle,
      applyCustomWebsiteStyle,
      deleteCustomWebsiteStyle,
      resetAppearanceToDefault,
      restoreAppearanceSnapshot,
      saveWeeklyReview,
      saveMonthlyReview,
      saveYearlyReview,
      addLifeWheelArea,
      removeLifeWheelArea,
      resetLifeWheelAreas,
      addLifeMilestone,
      updateLifeMilestone,
      deleteLifeMilestone,
      restoreLifeMilestone,
      addDecisionEntry,
      updateDecisionEntry,
      reviewDecisionOutcome,
      deleteDecisionEntry,
      restoreDecisionEntry,
      addCoreValue,
      updateCoreValue,
      moveCoreValue,
      deleteCoreValue,
      restoreCoreValue,
      addPrinciple,
      updatePrinciple,
      togglePrinciplePin,
      deletePrinciple,
      restorePrinciple,
      addLearnedLesson,
      updateLearnedLesson,
      toggleLessonPin,
      deleteLearnedLesson,
      restoreLearnedLesson,
      addDocumentItem,
      updateDocumentItem,
      deleteDocumentItem,
      restoreDocumentItem,
      addAdminDeadline,
      updateAdminDeadline,
      toggleAdminDeadlineDate,
      deleteAdminDeadline,
      restoreAdminDeadline,
      addMaintenanceItem,
      updateMaintenanceItem,
      markAssetServicedToday,
      deleteMaintenanceItem,
      restoreMaintenanceItem,
      addWishListItem,
      updateWishListItem,
      toggleWishListPurchased,
      deleteWishListItem,
      restoreWishListItem,
      addRelationshipPerson,
      updateRelationshipPerson,
      logRelationshipCheckIn,
      addPersonGiftIdea,
      togglePersonGiftIdea,
      deletePersonGiftIdea,
      deleteRelationshipPerson,
      restoreRelationshipPerson,
      addTravelBucketItem,
      updateTravelBucketItem,
      setTravelBucketStatus,
      addTravelChecklistItem,
      toggleTravelChecklistItem,
      deleteTravelChecklistItem,
      deleteTravelBucketItem,
      restoreTravelBucketItem,
      addInvestmentAccount,
      updateInvestmentAccount,
      deleteInvestmentAccount,
      restoreInvestmentAccount,
      updateRetirementPlan,
      addSpiritualPractice,
      updateSpiritualPractice,
      toggleSpiritualPracticeDate,
      deleteSpiritualPractice,
      restoreSpiritualPractice,
      addSpiritualReflection,
      toggleSpiritualReflectionAnswered,
      deleteSpiritualReflection,
      restoreSpiritualReflection,
      setLifeMode,
      setMinimalMode,
      setGentleStreaksSettings,
      updateModulePreference,
      resetModulePreferences,
      addCustomTracker,
      updateCustomTracker,
      logCustomTrackerEntry,
      clearCustomTrackerEntry,
      deleteCustomTracker,
      restoreCustomTracker,
      addFutureLetter,
      updateFutureLetter,
      openFutureLetter,
      saveFutureLetterReflection,
      deleteFutureLetter,
      restoreFutureLetter,
      saveLegacyVaultState,
      resetLegacyVaultState,
      exportDataJson,
      importDataJson,
      resetToSampleData,
      clearAllData,
    ]
  );

  return <LifeStoreContext.Provider value={value}>{children}</LifeStoreContext.Provider>;
}

export function useLifeStore(): LifeStoreContextValue {
  const ctx = useContext(LifeStoreContext);
  if (!ctx) {
    throw new Error('useLifeStore must be used inside LifeStoreProvider');
  }
  return ctx;
}
