export type ThemeMode = 'dark' | 'light';

export type AppTab =
  | 'dashboard'
  | 'goals'
  | 'habits'
  | 'journal'
  | 'inbox'
  | 'calendar'
  | 'finance'
  | 'health'
  | 'reading'
  | 'skills'
  | 'projects'
  | 'review'
  | 'life-admin'
  | 'trackers'
  | 'vault'
  | 'settings';

export type CaptureKind = 'thought' | 'expense' | 'idea' | 'task';

export type CaptureDestination = 'inbox' | 'goals' | 'priorities' | 'journal' | 'habits';

export type CalendarViewMode = 'day' | 'week' | 'month';

export type CalendarCategory = 'health' | 'money' | 'learning' | 'projects' | 'personal';

export type BlockRecurrence = 'none' | 'daily' | 'weekly' | 'custom';

export type BlockStatus = 'pending' | 'done' | 'skipped' | 'moved';

export type HabitSchedule = 'daily' | 'weekdays' | 'custom';

export type HabitCategory = 'Health' | 'Focus' | 'Learning' | 'Mind' | 'Routine';

export type GoalHorizon = '1y' | '5y' | '10y' | 'lifetime';

export interface GoalItem {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  completed: boolean;
  archived?: boolean;
  archivedAt?: string;
  createdAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface GoalTask {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface LongTermGoal {
  id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  targetYear: string;
  milestones: GoalMilestone[];
  tasks: GoalTask[];
  linkedHabitIds: string[];
  /** Target completed sessions per linked habit contributing to progress */
  habitTargetCompletions: number;
  linkedDailyGoalIds: string[];
  archived: boolean;
  archivedAt?: string;
  createdAt: string;
}

export interface PriorityItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  category: HabitCategory;
  schedule: HabitSchedule;
  /** 0 = Sunday ... 6 = Saturday. Used when schedule === 'custom'. */
  customDays: number[];
  /** List of YYYY-MM-DD strings when this habit was completed */
  completedDates: string[];
  /** Optional YYYY-MM-DD dates marked as gentle rest days / streak freezes */
  restDates?: string[];
  /** Which Life Modes this habit is active in (defaults to normal + busy) */
  activeModes?: LifeMode[];
  /** Monthly streak freeze allowance (defaults to workspace setting) */
  freezesPerMonth?: number;
  createdAt: string;
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export interface DailyCheckIn {
  date: string; // YYYY-MM-DD
  mood: MoodLevel;
  energy: EnergyLevel;
  note: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  prompt: string | null;
  content: string;
  tags: string[];
  /** Optional IndexedDB media IDs for attached photos */
  photoIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InboxItem {
  id: string;
  kind: CaptureKind;
  title: string;
  note: string;
  /** Optional numeric expense amount when kind === 'expense' */
  amount: number | null;
  createdAt: string;
}

export interface BlockOccurrenceRecord {
  status: BlockStatus;
  movedToDate?: string;
  movedToStart?: string;
  movedToEnd?: string;
}

export interface TimeBlock {
  id: string;
  title: string;
  /** Anchor start date (YYYY-MM-DD) */
  date: string;
  /** 24-hour HH:MM format */
  startTime: string;
  /** 24-hour HH:MM format */
  endTime: string;
  category: CalendarCategory;
  recurrence: BlockRecurrence;
  /** 0 = Sunday ... 6 = Saturday. Used when recurrence === 'custom'. */
  customDays: number[];
  note: string;
  /** Per-date (YYYY-MM-DD) status overrides for done / skipped / moved */
  occurrences: Record<string, BlockOccurrenceRecord>;
  createdAt: string;
}

export interface DayTemplateBlock {
  title: string;
  startTime: string;
  endTime: string;
  category: CalendarCategory;
  note: string;
}

export interface DayTemplate {
  id: string;
  name: string;
  description: string;
  blocks: DayTemplateBlock[];
  createdAt: string;
}

export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'SGD' | 'AUD' | 'CAD';

export type FinanceTransactionType = 'income' | 'expense';

export interface FinanceTransaction {
  id: string;
  type: FinanceTransactionType;
  title: string;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface BudgetCategory {
  id: string;
  name: string;
  monthlyLimit: number;
  colorKey: CalendarCategory;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD or ''
  note: string;
  createdAt: string;
}

export interface SavingsSnapshot {
  /** YYYY-MM */
  month: string;
  total: number;
}

export interface DebtAccount {
  id: string;
  name: string;
  lender: string;
  totalAmount: number;
  remainingAmount: number;
  interestRate: number;
  minimumPayment: number;
  dueDay: number; // 1..31
  createdAt: string;
}

export type FinanceScheduleKind = 'bill' | 'payday';
export type FinanceScheduleFrequency = 'monthly' | 'semi-monthly' | 'biweekly' | 'once';

export interface FinanceScheduleItem {
  id: string;
  kind: FinanceScheduleKind;
  title: string;
  amount: number;
  dayOfMonth: number; // 1..31
  /** Used when frequency === 'semi-monthly' (e.g., 15 and 30) */
  secondDayOfMonth?: number;
  frequency: FinanceScheduleFrequency;
  anchorDate: string; // YYYY-MM-DD
  categoryId: string;
  /** YYYY-MM-DD dates marked paid (bills) or received (paydays) */
  paidDates: string[];
  note: string;
  createdAt: string;
}

export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  billingCycle: 'monthly' | 'yearly';
  nextBillDay: number; // 1..31
  categoryId: string;
  active: boolean;
  note: string;
  createdAt: string;
}

export interface NetWorthAccount {
  id: string;
  name: string;
  kind: 'asset' | 'liability';
  category: string;
  balance: number;
  updatedAt: string;
}

export interface FinanceData {
  currency: CurrencyCode;
  transactions: FinanceTransaction[];
  budgetCategories: BudgetCategory[];
  savingsGoals: SavingsGoal[];
  savingsHistory: SavingsSnapshot[];
  debts: DebtAccount[];
  schedules: FinanceScheduleItem[];
  subscriptions: SubscriptionItem[];
  netWorthAccounts: NetWorthAccount[];
}

export type WorkoutCategory = 'Strength' | 'Cardio' | 'Mobility' | 'Sport';

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  exercise: string;
  category: WorkoutCategory;
  sets: number;
  reps: number;
  /** Weight in kg (0 for bodyweight / cardio) */
  weightKg: number;
  /** Duration in minutes */
  durationMin: number;
  note: string;
  createdAt: string;
}

export interface BodyMeasurement {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm: number | null;
  chestCm: number | null;
  armsCm: number | null;
  hipsCm: number | null;
  bodyFatPct: number | null;
  note: string;
  createdAt: string;
}

export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export interface SleepLog {
  date: string; // YYYY-MM-DD
  bedtime: string; // HH:MM
  wakeTime: string; // HH:MM
  hours: number;
  quality: SleepQuality;
  note: string;
  updatedAt: string;
}

export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export interface MealNote {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  time: string; // HH:MM
  title: string;
  calories: number | null;
  proteinG: number | null;
  note: string;
  createdAt: string;
}

export interface FitnessGoal {
  id: string;
  title: string;
  unit: string;
  startValue: number;
  currentValue: number;
  targetValue: number;
  targetDate: string; // YYYY-MM-DD or ''
  note: string;
  createdAt: string;
}

export type HealthRecordKind = 'appointment' | 'medication' | 'checkup' | 'vaccination';
export type HealthReminderFrequency = 'once' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface HealthRecord {
  id: string;
  kind: HealthRecordKind;
  title: string;
  provider: string;
  details: string;
  /** Anchor or scheduled date YYYY-MM-DD */
  date: string;
  /** Optional HH:MM reminder time */
  time: string;
  frequency: HealthReminderFrequency;
  showOnCalendar: boolean;
  /** YYYY-MM-DD dates marked completed / taken */
  completedDates: string[];
  note: string;
  createdAt: string;
}

export interface HealthData {
  waterGoalMl: number;
  /** Keyed by YYYY-MM-DD, amount in ml */
  waterByDate: Record<string, number>;
  /** Keyed by YYYY-MM-DD */
  sleepByDate: Record<string, SleepLog>;
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  mealNotes: MealNote[];
  fitnessGoals: FitnessGoal[];
  records: HealthRecord[];
}

// --- READING & KNOWLEDGE ---
export type BookStatus = 'to-read' | 'reading' | 'finished';

export interface BookPageLog {
  id: string;
  date: string; // YYYY-MM-DD
  pagesRead: number;
  stoppedOnPage: number | null;
  note: string;
  createdAt: string;
}

export interface BookNote {
  id: string;
  title: string;
  /** Structured formatted text supporting **bold**, *italic*, ==highlight==, # headings, > quotes, - bullets */
  content: string;
  pageNumber: number | null;
  date: string; // YYYY-MM-DD
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BookQuote {
  id: string;
  text: string;
  pageNumber: number | null;
  comment: string;
  favorite: boolean;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface BookTakeaway {
  id: string;
  text: string;
  completed: boolean;
  completedAt?: string;
  dueDate: string | null; // YYYY-MM-DD or null; shows on Calendar when set
  createdAt: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  totalPages: number;
  pagesRead: number;
  genre: string;
  status: BookStatus;
  /** 0 = unrated, 1..5 = star rating */
  rating: number;
  /** IndexedDB media asset id for compressed cover image */
  coverMediaId: string | null;
  dateAdded: string; // YYYY-MM-DD
  dateStarted: string | null; // YYYY-MM-DD
  dateFinished: string | null; // YYYY-MM-DD
  notes: BookNote[];
  quotes: BookQuote[];
  toApply: BookTakeaway[];
  pagesLog: BookPageLog[];
  createdAt: string;
  updatedAt: string;
}

export type KnowledgeItemType = 'article' | 'course' | 'video';
export type KnowledgeItemStatus = 'todo' | 'in-progress' | 'done';

export interface KnowledgeItem {
  id: string;
  title: string;
  url: string;
  type: KnowledgeItemType;
  status: KnowledgeItemStatus;
  /** 0..100 */
  progress: number;
  notes: string;
  tags: string[];
  /** IndexedDB media asset id for optional compressed thumbnail */
  thumbnailMediaId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingData {
  dailyPageGoal: number;
  books: BookItem[];
  knowledgeItems: KnowledgeItem[];
}

// --- SKILLS ---
export type SkillLevel = 'Beginner' | 'Developing' | 'Intermediate' | 'Advanced' | 'Mastery';

export type SkillIconKey =
  | 'code'
  | 'pen'
  | 'music'
  | 'camera'
  | 'compass'
  | 'cpu'
  | 'globe'
  | 'hammer'
  | 'palette'
  | 'mic';

export interface SkillMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface SkillPracticeLog {
  id: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  note: string;
  createdAt: string;
}

export interface SkillPortfolioAttachment {
  id: string;
  mediaId: string;
  name: string;
  mimeType: string;
  size: number;
  isImage: boolean;
}

export interface SkillPortfolioItem {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  link: string;
  attachments: SkillPortfolioAttachment[];
  createdAt: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  iconKey: SkillIconKey;
  colorKey: CalendarCategory;
  level: SkillLevel;
  goal: string;
  targetHours: number;
  milestones: SkillMilestone[];
  practiceLogs: SkillPracticeLog[];
  portfolio: SkillPortfolioItem[];
  archived: boolean;
  archivedAt?: string;
  createdAt: string;
}

export interface SkillsData {
  skills: SkillItem[];
}

// --- IDEAS & PROJECTS ---
export type ProjectStage = 'idea' | 'researching' | 'building' | 'launched';
export type ProjectKind = 'project' | 'business';
export type ScoreRating = 1 | 2 | 3 | 4 | 5;

export interface ProjectTask {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
  dueDate: string | null; // YYYY-MM-DD or null; shows on Calendar when set
}

export interface ProjectItem {
  id: string;
  kind: ProjectKind;
  title: string;
  summary: string;
  stage: ProjectStage;
  category: string;
  notes: string;
  tasks: ProjectTask[];
  deadline: string | null; // YYYY-MM-DD or null; shows on Calendar when set
  effort: ScoreRating; // 1 (Low) .. 5 (Heavy)
  potential: ScoreRating; // 1 (Low) .. 5 (High)
  businessModel: string;
  targetAudience: string;
  tags: string[];
  archived: boolean;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectsData {
  items: ProjectItem[];
}

export type WallpaperMode = 'default' | 'preset' | 'solid' | 'image' | 'pattern';

export type AccentPresetId =
  | 'crimson'
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'teal'
  | 'copper'
  | 'rosewood'
  | 'custom';

export type BoxTransparencyPresetId = 'solid' | 'soft' | 'glass' | 'clear' | 'custom';

export type TextReadabilityMode = 'auto' | 'subtle' | 'strong' | 'off';

export interface BoxTransparencySettings {
  /** 0 (solid) .. 100 (fully see-through) for main cards, panels, modals, boxes */
  boxTransparency: number;
  /** 0..30 px backdrop-filter blur behind boxes */
  boxBlurPx: number;
  /** 0..100% border/outline brightness so boxes remain visible when clear */
  borderBrightness: number;
  /** Whether sidebar/mobile navigation shares boxTransparency or uses its own value */
  linkNavTransparency: boolean;
  /** 0..100% transparency specifically for sidebar, top bar, and mobile bottom bar */
  navTransparency: number;
  /** Automatic text shadow / adaptive readability backing when boxes are very transparent */
  textReadability: TextReadabilityMode;
}

export type TextmodePatternStyle =
  | 'waves'
  | 'plasma'
  | 'rain'
  | 'ripples'
  | 'cellular'
  | 'starfield'
  | 'gradient-scan'
  | 'mouse-flow'
  | 'contour'
  | 'tunnel';

export type TextmodeCharsetId =
  | 'blocks'
  | 'dots'
  | 'letters'
  | 'numbers'
  | 'symbols'
  | 'binary'
  | 'katakana'
  | 'custom';

export type TextmodeColorMode = 'accent' | 'single' | 'gradient' | 'rainbow';

export type TextmodeDirection = 'right' | 'left' | 'down' | 'up' | 'diagonal' | 'radial';

export type PatternPerformanceMode = 'low' | 'medium' | 'high';

export type PatternScope = 'app' | 'dashboard' | 'lockscreen';

export interface TextmodePatternConfig {
  style: TextmodePatternStyle;
  charset: TextmodeCharsetId;
  customChars: string;
  /** Character cell size in px (10..34) */
  charSize: number;
  /** Animation speed multiplier (0.1..2.5) */
  speed: number;
  colorMode: TextmodeColorMode;
  singleColor: string;
  gradientColorA: string;
  gradientColorB: string;
  /** Background color hex or 'theme' to follow Light/Dark canvas */
  backgroundColor: string;
  matchThemeBg: boolean;
  /** Brightness 40..180 (%) */
  brightness: number;
  /** Contrast 50..180 (%) */
  contrast: number;
  direction: TextmodeDirection;
  /** Optional overlay of animated pattern on top of uploaded image wallpaper (0..100%) */
  overlayOnImage: boolean;
  overlayPatternOpacity: number;
}

export interface TextmodeEffectsSettings {
  scanlines: boolean;
  scanlinesIntensity: number;
  glow: boolean;
  glowIntensity: number;
  grain: boolean;
  grainIntensity: number;
  crtCurve: boolean;
  crtIntensity: number;
  colorTint: boolean;
  tintColor: string;
  tintOpacity: number;
}

export interface PatternFavoritePreset {
  id: string;
  name: string;
  createdAt: string;
  config: TextmodePatternConfig;
  effects: TextmodeEffectsSettings;
}

export type WebsiteStyleId = 'classic' | 'glass' | 'textmode' | 'custom';

export interface CustomWebsiteStyle {
  id: string;
  name: string;
  createdAt: string;
  theme: ThemeMode;
  baseStyle: Exclude<WebsiteStyleId, 'custom'>;
  appearance: Omit<AppearanceSettings, 'savedWebsiteStyles' | 'savedPatternFavorites'>;
}

export interface WallpaperSettings {
  mode: WallpaperMode;
  presetId: string;
  solidColor: string;
  imageMediaId: string | null;
  imageName: string | null;
  /** Dark overlay opacity percentage 0..85 */
  overlayOpacity: number;
  /** Background blur radius in pixels 0..24 */
  blurPx: number;
}

export interface AppearanceSettings {
  wallpaper: WallpaperSettings;
  accentPreset: AccentPresetId;
  customAccentHex: string;
  box: BoxTransparencySettings;
  pattern: TextmodePatternConfig;
  effects: TextmodeEffectsSettings;
  performanceMode: PatternPerformanceMode;
  /** Allow pattern motion even when OS prefers-reduced-motion is active */
  overrideReduceMotion: boolean;
  patternScope: PatternScope;
  usePatternInHeaders: boolean;
  usePatternInEmptyStates: boolean;
  websiteStyle: WebsiteStyleId;
  /** Which visual chrome family (font/radius/motion) is active even when customized */
  styleDesignBase: Exclude<WebsiteStyleId, 'custom'>;
  savedPatternFavorites: PatternFavoritePreset[];
  savedWebsiteStyles: CustomWebsiteStyle[];
}

// --- REVIEWS, TIMELINE, DECISIONS, VALUES & LESSONS ---
export type ReviewSubTab =
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'timeline'
  | 'decisions'
  | 'values'
  | 'lessons'
  | 'on-this-day';

export interface WeeklyReviewEntry {
  /** Monday of the week: YYYY-MM-DD */
  weekStart: string;
  wins: string;
  challenges: string;
  lessons: string;
  nextWeekFocus: string;
  /** 1..5 subjective week rating */
  rating: number;
  completed: boolean;
  updatedAt: string;
}

export interface LifeWheelArea {
  id: string;
  label: string;
}

export interface MonthlyReviewEntry {
  /** YYYY-MM */
  monthKey: string;
  /** Area id -> score 1..10 */
  scores: Record<string, number>;
  highlights: string;
  focusAreaNote: string;
  keepStartStop: string;
  completed: boolean;
  updatedAt: string;
}

export interface YearlyReviewEntry {
  /** e.g. 2026 */
  year: number;
  wordOfYear: string;
  proudMoments: string;
  hardestLesson: string;
  gratitude: string;
  nextYearVision: string;
  completed: boolean;
  updatedAt: string;
}

export type TimelineCategory =
  | 'Career'
  | 'Health'
  | 'Personal'
  | 'Relationships'
  | 'Learning'
  | 'Finance'
  | 'Travel'
  | 'Creative';

export interface LifeMilestone {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  category: TimelineCategory;
  description: string;
  reflection: string;
  /** Highlight major turning points */
  major: boolean;
  /** Optional IndexedDB media IDs for attached photos */
  photoIds?: string[];
  createdAt: string;
}

export type DecisionCategory =
  | 'Career'
  | 'Finance'
  | 'Health'
  | 'Relationships'
  | 'Projects'
  | 'Personal';

export type DecisionVerdict = 'pending' | 'right-call' | 'mixed' | 'would-change';

export interface DecisionLogEntry {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  category: DecisionCategory;
  context: string;
  reasoning: string;
  expectedOutcome: string;
  /** 1..5 confidence at time of decision */
  confidence: number;
  /** YYYY-MM-DD scheduled outcome review date */
  reviewDate: string;
  reviewed: boolean;
  reviewedAt: string | null;
  actualOutcome: string;
  verdict: DecisionVerdict;
  lessonExtracted: string;
  createdAt: string;
  updatedAt: string;
}

export interface CoreValueItem {
  id: string;
  name: string;
  definition: string;
  /** 1..5 current living-alignment score */
  alignment: number;
  createdAt: string;
}

export interface PrincipleItem {
  id: string;
  statement: string;
  context: string;
  category: string;
  pinned: boolean;
  createdAt: string;
}

export type LessonCategory =
  | 'Life'
  | 'Work'
  | 'Money'
  | 'Health'
  | 'Relationships'
  | 'Mindset'
  | 'Craft';

export interface LearnedLessonItem {
  id: string;
  title: string;
  details: string;
  category: LessonCategory;
  source: string;
  /** YYYY-MM-DD */
  date: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewData {
  lifeWheelAreas: LifeWheelArea[];
  weeklyReviews: Record<string, WeeklyReviewEntry>;
  monthlyReviews: Record<string, MonthlyReviewEntry>;
  yearlyReviews: Record<string, YearlyReviewEntry>;
  milestones: LifeMilestone[];
  decisions: DecisionLogEntry[];
  values: CoreValueItem[];
  principles: PrincipleItem[];
  lessons: LearnedLessonItem[];
}

export interface LifeData {
  version: number;
  goals: GoalItem[];
  /** Keyed by YYYY-MM-DD; max 3 items per day */
  prioritiesByDate: Record<string, PriorityItem[]>;
  habits: HabitItem[];
  /** Keyed by YYYY-MM-DD */
  checkInsByDate: Record<string, DailyCheckIn>;
  journalEntries: JournalEntry[];
  inboxItems: InboxItem[];
  timeBlocks: TimeBlock[];
  dayTemplates: DayTemplate[];
  longTermGoals: LongTermGoal[];
  finance: FinanceData;
  health: HealthData;
  reading: ReadingData;
  skills: SkillsData;
  projects: ProjectsData;
  review: ReviewData;
  lifeAdmin: LifeAdminData;
  workspaceConfig: WorkspaceConfig;
  customTrackers: CustomTrackerItem[];
  futureLetters: FutureLetterItem[];
  legacyVault: LegacyVaultState;
  appearance: AppearanceSettings;
}

export type LifeMode = 'normal' | 'busy' | 'vacation' | 'recovery';

export interface ModulePreference {
  enabled: boolean;
  customLabel: string;
}

export interface WorkspaceConfig {
  lifeMode: LifeMode;
  minimalMode: boolean;
  gentleStreaksEnabled: boolean;
  defaultFreezesPerMonth: number;
  modules: Partial<Record<AppTab, ModulePreference>>;
  /** Records YYYY-MM-DD dates when Vacation or Recovery mode was active to protect streaks gently */
  modePausedDates: Record<string, LifeMode>;
}

export type CustomTrackerKind = 'boolean' | 'count' | 'number' | 'rating';

export interface CustomTrackerEntry {
  value: number;
  note?: string;
  updatedAt: string;
}

export interface CustomTrackerItem {
  id: string;
  name: string;
  description: string;
  kind: CustomTrackerKind;
  unit: string;
  dailyTarget: number | null;
  colorKey: CalendarCategory;
  activeModes: LifeMode[];
  entries: Record<string, CustomTrackerEntry>;
  archived: boolean;
  createdAt: string;
}

export interface FutureLetterItem {
  id: string;
  title: string;
  content: string;
  writtenDate: string; // YYYY-MM-DD
  unlockDate: string; // YYYY-MM-DD
  moodAtWriting: MoodLevel | null;
  openedAt: string | null; // YYYY-MM-DD when seal was broken
  reflectionAfterReading: string;
  showOnCalendar: boolean;
  createdAt: string;
}

export type LegacyCategory =
  | 'Emergency & Medical'
  | 'Financial & Accounts'
  | 'Legal & Estate'
  | 'Digital Access & Devices'
  | 'Property & Keys'
  | 'Personal Wishes & Messages';

export interface LegacyContact {
  id: string;
  name: string;
  relation: string;
  role: string;
  phone: string;
  email: string;
  notes: string;
}

export interface LegacyEntry {
  id: string;
  title: string;
  category: LegacyCategory;
  locationOrAccess: string;
  details: string;
  updatedAt: string;
}

export interface LegacyVaultPayload {
  trustedPersonNote: string;
  contacts: LegacyContact[];
  entries: LegacyEntry[];
}

/** Stored at rest — passphrase is NEVER persisted in plaintext */
export interface LegacyVaultState {
  configured: boolean;
  saltB64: string;
  verifierHashB64: string;
  ivB64: string;
  ciphertextB64: string;
  hint: string;
  updatedAt: string;
}

export type LifeAdminSubTab =
  | 'documents'
  | 'deadlines'
  | 'maintenance'
  | 'wishlist'
  | 'relationships'
  | 'travel'
  | 'investments'
  | 'spiritual';

export type DocumentCategory =
  | 'Identity'
  | 'Travel'
  | 'Legal'
  | 'Property'
  | 'Education'
  | 'Medical'
  | 'Financial'
  | 'Other';

export interface ImportantDocumentItem {
  id: string;
  title: string;
  category: DocumentCategory;
  documentNumber: string;
  issuer: string;
  issueDate: string; // YYYY-MM-DD or ''
  expiryDate: string; // YYYY-MM-DD or ''
  reminderDaysBefore: number;
  location: string;
  notes: string;
  showOnCalendar: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AdminDeadlineKind = 'insurance' | 'tax' | 'government' | 'license';
export type AdminRecurrence = 'once' | 'monthly' | 'quarterly' | 'annual';

export interface AdminDeadlineItem {
  id: string;
  title: string;
  kind: AdminDeadlineKind;
  provider: string;
  policyOrRef: string;
  dueDate: string; // YYYY-MM-DD anchor
  amount: number | null;
  recurrence: AdminRecurrence;
  completedDates: string[]; // occurrence YYYY-MM-DD keys marked done/paid
  notes: string;
  showOnCalendar: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AssetCategory = 'home' | 'car' | 'electronics' | 'appliance' | 'belonging';

export interface AssetMaintenanceItem {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export type WishListCategory =
  | 'Tech'
  | 'Home'
  | 'Clothing'
  | 'Books & Media'
  | 'Experience'
  | 'Gear'
  | 'Gift'
  | 'Other';
export type WishListPriority = 'high' | 'medium' | 'low';

export interface WishListItem {
  id: string;
  title: string;
  category: WishListCategory;
  price: number | null;
  priority: WishListPriority;
  link: string;
  targetDate: string;
  notes: string;
  purchased: boolean;
  purchasedAt: string | null;
  showOnCalendar: boolean;
  createdAt: string;
}

export type RelationshipGroup =
  | 'Family'
  | 'Partner'
  | 'Close Friend'
  | 'Friend'
  | 'Mentor'
  | 'Colleague'
  | 'Community';

export interface GiftIdeaItem {
  id: string;
  text: string;
  bought: boolean;
}

export interface RelationshipPerson {
  id: string;
  name: string;
  relation: RelationshipGroup;
  birthday: string; // YYYY-MM-DD or ''
  anniversary: string; // YYYY-MM-DD or ''
  anniversaryLabel: string;
  checkInFrequencyDays: number | null;
  lastCheckInDate: string; // YYYY-MM-DD or ''
  nextCheckInDate: string; // YYYY-MM-DD or ''
  giftIdeas: GiftIdeaItem[];
  notes: string;
  showOnCalendar: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TravelBucketKind = 'travel' | 'bucket';
export type TravelBucketStatus = 'dreaming' | 'planning' | 'booked' | 'completed';

export interface TravelChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TravelBucketItem {
  id: string;
  title: string;
  kind: TravelBucketKind;
  location: string;
  status: TravelBucketStatus;
  targetDate: string;
  endDate: string;
  estimatedBudget: number | null;
  savedBudget: number | null;
  checklist: TravelChecklistItem[];
  notes: string;
  showOnCalendar: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InvestmentAssetClass =
  | 'Index Funds / ETFs'
  | 'Stocks'
  | 'Bonds / MP2'
  | 'Retirement'
  | 'Real Estate'
  | 'Crypto'
  | 'Cash / High-Yield'
  | 'Other';

export interface InvestmentAccountItem {
  id: string;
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
  updatedAt: string;
}

export interface RetirementPlanSettings {
  targetAmount: number;
  currentAge: number;
  targetAge: number;
  expectedAnnualReturnPct: number;
  monthlyContributionGoal: number;
  notes: string;
}

export type SpiritualPracticeKind =
  | 'Prayer'
  | 'Meditation'
  | 'Scripture & Study'
  | 'Gratitude'
  | 'Sabbath & Stillness'
  | 'Service'
  | 'Journaling';

export interface SpiritualPracticeItem {
  id: string;
  title: string;
  kind: SpiritualPracticeKind;
  cadence: HabitSchedule;
  customDays: number[];
  durationMin: number;
  reminderTime: string; // HH:MM or ''
  completedDates: string[];
  notes: string;
  showOnCalendar: boolean;
  createdAt: string;
}

export type SpiritualReflectionKind = 'gratitude' | 'intention' | 'prayer' | 'reading-note';

export interface SpiritualReflectionItem {
  id: string;
  date: string;
  kind: SpiritualReflectionKind;
  title: string;
  content: string;
  answered: boolean;
  createdAt: string;
}

export interface LifeAdminData {
  documents: ImportantDocumentItem[];
  deadlines: AdminDeadlineItem[];
  maintenance: AssetMaintenanceItem[];
  wishList: WishListItem[];
  relationships: RelationshipPerson[];
  travelBucket: TravelBucketItem[];
  investments: InvestmentAccountItem[];
  retirementPlan: RetirementPlanSettings;
  spiritualPractices: SpiritualPracticeItem[];
  spiritualReflections: SpiritualReflectionItem[];
}

export const MOOD_SCALE: { level: MoodLevel; label: string; glyph: string; description: string }[] = [
  { level: 1, label: 'Low', glyph: '[--]', description: 'Drained or heavy' },
  { level: 2, label: 'Uneasy', glyph: '[-.]', description: 'Scattered or tense' },
  { level: 3, label: 'Steady', glyph: '[==]', description: 'Balanced and calm' },
  { level: 4, label: 'Good', glyph: '[+.]', description: 'Clear and upbeat' },
  { level: 5, label: 'Peak', glyph: '[++]', description: 'Energized and sharp' },
];

export const ENERGY_SCALE: { level: EnergyLevel; label: string; glyph: string }[] = [
  { level: 1, label: 'Depleted', glyph: '░' },
  { level: 2, label: 'Low', glyph: '▒' },
  { level: 3, label: 'Moderate', glyph: '▓' },
  { level: 4, label: 'High', glyph: '█' },
  { level: 5, label: 'Full', glyph: '█' },
];

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export const HABIT_CATEGORIES: HabitCategory[] = [
  'Focus',
  'Health',
  'Learning',
  'Mind',
  'Routine',
];

export const SUGGESTED_JOURNAL_TAGS = [
  'reflection',
  'clarity',
  'work',
  'health',
  'gratitude',
  'ideas',
  'evening',
  'planning',
];

export const CAPTURE_KINDS: {
  id: CaptureKind;
  label: string;
  glyph: string;
  placeholder: string;
}[] = [
  { id: 'thought', label: 'Thought', glyph: '[~]', placeholder: 'Capture a fleeting thought or observation...' },
  { id: 'expense', label: 'Expense', glyph: '[$]', placeholder: 'What did you spend on? (e.g., Coffee, Groceries)' },
  { id: 'idea', label: 'Idea', glyph: '[*]', placeholder: 'Jot down a spark, concept, or project idea...' },
  { id: 'task', label: 'Task', glyph: '[!]', placeholder: 'Write down something to do later...' },
];

export const CALENDAR_CATEGORIES: {
  id: CalendarCategory;
  label: string;
  lightColor: string;
  darkColor: string;
  cssVar: string;
}[] = [
  { id: 'health', label: 'Health', lightColor: '#15803d', darkColor: '#4ade80', cssVar: 'var(--cat-health)' },
  { id: 'money', label: 'Money', lightColor: '#b45309', darkColor: '#fbbf24', cssVar: 'var(--cat-money)' },
  { id: 'learning', label: 'Learning', lightColor: '#1d4ed8', darkColor: '#60a5fa', cssVar: 'var(--cat-learning)' },
  { id: 'projects', label: 'Projects', lightColor: '#b11226', darkColor: '#ef4960', cssVar: 'var(--cat-projects)' },
  { id: 'personal', label: 'Personal', lightColor: '#6d28d9', darkColor: '#c084fc', cssVar: 'var(--cat-personal)' },
];

export const GOAL_HORIZONS: {
  id: GoalHorizon;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  { id: '1y', label: '1 Year', shortLabel: '1Y', description: 'Concrete milestones for the next 12 months' },
  { id: '5y', label: '5 Years', shortLabel: '5Y', description: 'Medium-range career, craft, and lifestyle shifts' },
  { id: '10y', label: '10 Years', shortLabel: '10Y', description: 'Decade-scale compounding outcomes' },
  { id: 'lifetime', label: 'Lifetime', shortLabel: 'Life', description: 'Enduring personal vision and legacy' },
];

export const CURRENCY_OPTIONS: {
  code: CurrencyCode;
  symbol: string;
  name: string;
}[] = [
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
];

export const WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Strength',
  'Cardio',
  'Mobility',
  'Sport',
];

export const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export const SLEEP_QUALITY_SCALE: { level: SleepQuality; label: string }[] = [
  { level: 1, label: 'Poor' },
  { level: 2, label: 'Fair' },
  { level: 3, label: 'Good' },
  { level: 4, label: 'Great' },
  { level: 5, label: 'Restorative' },
];

export const HEALTH_RECORD_KINDS: {
  id: HealthRecordKind;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'appointment', label: 'Appointment', shortLabel: 'Appt' },
  { id: 'medication', label: 'Medication & Supplement', shortLabel: 'Med' },
  { id: 'checkup', label: 'Checkup', shortLabel: 'Checkup' },
  { id: 'vaccination', label: 'Vaccination', shortLabel: 'Vaccine' },
];

export const BOOK_STATUS_OPTIONS: { id: BookStatus; label: string }[] = [
  { id: 'to-read', label: 'To Read' },
  { id: 'reading', label: 'Reading' },
  { id: 'finished', label: 'Finished' },
];

export const BOOK_GENRE_SUGGESTIONS: string[] = [
  'Philosophy',
  'Design & Craft',
  'Engineering',
  'History',
  'Biography',
  'Science',
  'Fiction',
  'Business',
  'Psychology',
  'Productivity',
];

export const KNOWLEDGE_TYPES: { id: KnowledgeItemType; label: string }[] = [
  { id: 'article', label: 'Article' },
  { id: 'course', label: 'Course' },
  { id: 'video', label: 'Video' },
];

export const KNOWLEDGE_STATUSES: { id: KnowledgeItemStatus; label: string }[] = [
  { id: 'todo', label: 'To do' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'done', label: 'Done' },
];

export const SKILL_LEVELS: SkillLevel[] = [
  'Beginner',
  'Developing',
  'Intermediate',
  'Advanced',
  'Mastery',
];

export const SKILL_CATEGORIES: string[] = [
  'Engineering',
  'Design',
  'Writing',
  'Music',
  'Languages',
  'Photography',
  'Craft',
  'Communication',
];

export const SKILL_ICON_OPTIONS: { id: SkillIconKey; label: string }[] = [
  { id: 'code', label: 'Code' },
  { id: 'pen', label: 'Writing' },
  { id: 'palette', label: 'Design' },
  { id: 'music', label: 'Music' },
  { id: 'camera', label: 'Photo' },
  { id: 'cpu', label: 'Systems' },
  { id: 'globe', label: 'Language' },
  { id: 'hammer', label: 'Craft' },
  { id: 'mic', label: 'Speaking' },
  { id: 'compass', label: 'Strategy' },
];

export const PROJECT_STAGES: {
  id: ProjectStage;
  index: string;
  label: string;
  description: string;
}[] = [
  { id: 'idea', index: '01', label: 'Idea', description: 'Raw concepts and sparks to evaluate' },
  { id: 'researching', index: '02', label: 'Researching', description: 'Validating demand, scope, and approach' },
  { id: 'building', index: '03', label: 'Building', description: 'Active execution and shipping milestones' },
  { id: 'launched', index: '04', label: 'Launched', description: 'Shipped into the world and iterating' },
];

export const PROJECT_CATEGORIES: string[] = [
  'Software',
  'Product',
  'Content',
  'Design',
  'Service',
  'Community',
  'Automation',
  'Personal',
];

export const BUSINESS_MODEL_SUGGESTIONS: string[] = [
  'SaaS / Subscription',
  'Digital Product',
  'Consulting / Service',
  'Marketplace',
  'E-Commerce',
  'Media / Sponsorship',
  'Agency',
  'Micro-Tool',
];

export const EFFORT_LABELS: Record<ScoreRating, string> = {
  1: 'Tiny',
  2: 'Light',
  3: 'Moderate',
  4: 'Heavy',
  5: 'Major',
};

export const POTENTIAL_LABELS: Record<ScoreRating, string> = {
  1: 'Modest',
  2: 'Useful',
  3: 'Solid',
  4: 'High',
  5: 'Breakout',
};
