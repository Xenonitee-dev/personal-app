import type {
  AppTab,
  CalendarCategory,
  CustomTrackerItem,
  CustomTrackerKind,
  FutureLetterItem,
  HabitItem,
  LegacyCategory,
  LegacyVaultPayload,
  LegacyVaultState,
  LifeMode,
  ModulePreference,
  WorkspaceConfig,
} from '../types/life';
import { shiftAdminDate } from './lifeAdminStore';

export interface ModuleDefinition {
  id: AppTab;
  defaultLabel: string;
  defaultMobileLabel: string;
  description: string;
  locked?: boolean;
}

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  {
    id: 'dashboard',
    defaultLabel: 'Dashboard',
    defaultMobileLabel: 'Today',
    description: 'Daily overview, priorities, mood check-in, and active mode',
    locked: true,
  },
  {
    id: 'goals',
    defaultLabel: 'Goals',
    defaultMobileLabel: 'Goals',
    description: 'Daily goals and 1Y / 5Y / 10Y / Lifetime roadmaps',
  },
  {
    id: 'habits',
    defaultLabel: 'Habits',
    defaultMobileLabel: 'Habits',
    description: 'Daily rituals, gentle streaks, and rest-day freezes',
  },
  {
    id: 'trackers',
    defaultLabel: 'Trackers',
    defaultMobileLabel: 'Track',
    description: 'Custom trackers you build for any metric, count, or rating',
  },
  {
    id: 'journal',
    defaultLabel: 'Journal',
    defaultMobileLabel: 'Journal',
    description: 'Daily writing, prompts, tags, and attached photos',
  },
  {
    id: 'inbox',
    defaultLabel: 'Inbox',
    defaultMobileLabel: 'Inbox',
    description: 'Quick capture triage for thoughts, expenses, ideas, and tasks',
  },
  {
    id: 'calendar',
    defaultLabel: 'Calendar',
    defaultMobileLabel: 'Cal',
    description: 'Day, Week, and Month schedule with cross-module reminders',
  },
  {
    id: 'finance',
    defaultLabel: 'Finance',
    defaultMobileLabel: 'Money',
    description: 'Transactions, budgets, savings goals, bills, and net worth',
  },
  {
    id: 'health',
    defaultLabel: 'Health',
    defaultMobileLabel: 'Health',
    description: 'Workouts, water, sleep, measurements, meals, and records',
  },
  {
    id: 'reading',
    defaultLabel: 'Reading',
    defaultMobileLabel: 'Read',
    description: 'Book library, pages log, quotes, notes, and knowledge links',
  },
  {
    id: 'skills',
    defaultLabel: 'Skills',
    defaultMobileLabel: 'Skills',
    description: 'Skills mastery log, practice sessions, and milestones',
  },
  {
    id: 'projects',
    defaultLabel: 'Projects',
    defaultMobileLabel: 'Ideas',
    description: 'Ideas & projects pipeline board and business ideas',
  },
  {
    id: 'review',
    defaultLabel: 'Review',
    defaultMobileLabel: 'Review',
    description: 'Weekly/monthly/yearly reviews, Life Wheel, timeline, and values',
  },
  {
    id: 'life-admin',
    defaultLabel: 'Life Admin',
    defaultMobileLabel: 'Admin',
    description: 'Documents, insurance, maintenance, people, travel, investments & faith',
  },
  {
    id: 'vault',
    defaultLabel: 'Letters & Legacy',
    defaultMobileLabel: 'Vault',
    description: 'Time-locked letters to your future self and protected Legacy Vault',
  },
  {
    id: 'settings',
    defaultLabel: 'Settings',
    defaultMobileLabel: 'Settings',
    description: 'Appearance, wallpaper, module toggles, and local data backup',
    locked: true,
  },
];

export interface LifeModeMeta {
  id: LifeMode;
  label: string;
  shortDesc: string;
  reminderPolicy: string;
  protectsStreaks: boolean;
}

export const LIFE_MODES: LifeModeMeta[] = [
  {
    id: 'normal',
    label: 'Normal',
    shortDesc: 'Full routine — all scheduled habits, trackers, and reminders active.',
    reminderPolicy: 'All reminders and habits shown',
    protectsStreaks: false,
  },
  {
    id: 'busy',
    label: 'Busy',
    shortDesc: 'High-focus mode — shows only essential habits and high-priority reminders.',
    reminderPolicy: 'Essential habits & core deadlines prioritized',
    protectsStreaks: false,
  },
  {
    id: 'vacation',
    label: 'Vacation',
    shortDesc: 'Away & recharging — pauses work routines gently without breaking streaks.',
    reminderPolicy: 'Travel, health & people reminders only · streaks protected',
    protectsStreaks: true,
  },
  {
    id: 'recovery',
    label: 'Recovery',
    shortDesc: 'Low-energy care — keeps only Mind & Health essentials; protects all other streaks.',
    reminderPolicy: 'Gentle rest & health reminders only · streaks protected',
    protectsStreaks: true,
  },
];

export const CUSTOM_TRACKER_KINDS: {
  id: CustomTrackerKind;
  label: string;
  hint: string;
}[] = [
  { id: 'boolean', label: 'Yes / No', hint: 'Single daily check-off (e.g., No Caffeine After 2 PM)' },
  { id: 'count', label: 'Counter', hint: 'Whole-number count with +/- buttons (e.g., Cups of Tea, Calls)' },
  { id: 'number', label: 'Number / Metric', hint: 'Decimal measurement with unit (e.g., Deep Work Hours, Steps)' },
  { id: 'rating', label: '1–5 Scale', hint: 'Daily score from 1 to 5 (e.g., Focus Quality, Stress Level)' },
];

export const LEGACY_CATEGORIES: LegacyCategory[] = [
  'Emergency & Medical',
  'Financial & Accounts',
  'Legal & Estate',
  'Digital Access & Devices',
  'Property & Keys',
  'Personal Wishes & Messages',
];

export function createDefaultWorkspaceConfig(): WorkspaceConfig {
  const modules: Partial<Record<AppTab, ModulePreference>> = {};
  for (const mod of MODULE_DEFINITIONS) {
    modules[mod.id] = { enabled: true, customLabel: '' };
  }
  return {
    lifeMode: 'normal',
    minimalMode: false,
    gentleStreaksEnabled: true,
    defaultFreezesPerMonth: 3,
    modules,
    modePausedDates: {},
  };
}

export function hydrateWorkspaceConfig(raw: unknown): WorkspaceConfig {
  const defaults = createDefaultWorkspaceConfig();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<WorkspaceConfig>;
  const validModes: LifeMode[] = ['normal', 'busy', 'vacation', 'recovery'];
  const lifeMode: LifeMode = validModes.includes(obj.lifeMode as LifeMode)
    ? (obj.lifeMode as LifeMode)
    : 'normal';

  const modules: Partial<Record<AppTab, ModulePreference>> = { ...defaults.modules };
  if (obj.modules && typeof obj.modules === 'object') {
    for (const def of MODULE_DEFINITIONS) {
      const incoming = (obj.modules as Record<string, Partial<ModulePreference> | undefined>)[
        def.id
      ];
      if (incoming && typeof incoming === 'object') {
        modules[def.id] = {
          enabled: def.locked ? true : incoming.enabled !== false,
          customLabel: typeof incoming.customLabel === 'string' ? incoming.customLabel : '',
        };
      }
    }
  }

  const modePausedDates: Record<string, LifeMode> = {};
  if (obj.modePausedDates && typeof obj.modePausedDates === 'object') {
    for (const [k, v] of Object.entries(obj.modePausedDates)) {
      if (validModes.includes(v as LifeMode)) {
        modePausedDates[k] = v as LifeMode;
      }
    }
  }

  return {
    lifeMode,
    minimalMode: Boolean(obj.minimalMode),
    gentleStreaksEnabled: obj.gentleStreaksEnabled !== false,
    defaultFreezesPerMonth:
      typeof obj.defaultFreezesPerMonth === 'number' &&
      Number.isFinite(obj.defaultFreezesPerMonth)
        ? Math.max(0, Math.min(15, Math.round(obj.defaultFreezesPerMonth)))
        : 3,
    modules,
    modePausedDates,
  };
}

export function isModuleEnabled(config: WorkspaceConfig, tab: AppTab): boolean {
  const def = MODULE_DEFINITIONS.find((m) => m.id === tab);
  if (def?.locked) return true;
  const pref = config.modules[tab];
  return pref ? pref.enabled !== false : true;
}

export function getModuleLabel(
  config: WorkspaceConfig,
  tab: AppTab,
  mobile = false
): string {
  const def = MODULE_DEFINITIONS.find((m) => m.id === tab);
  const custom = config.modules[tab]?.customLabel?.trim();
  if (custom) return custom;
  if (!def) return tab;
  return mobile ? def.defaultMobileLabel : def.defaultLabel;
}

/** Determines default Life Modes for habits that don't explicitly specify activeModes */
export function getEffectiveHabitModes(habit: HabitItem): LifeMode[] {
  if (Array.isArray(habit.activeModes) && habit.activeModes.length > 0) {
    return habit.activeModes;
  }
  if (habit.category === 'Health' || habit.category === 'Mind') {
    return ['normal', 'busy', 'vacation', 'recovery'];
  }
  if (habit.category === 'Routine') {
    return ['normal', 'busy', 'vacation'];
  }
  return ['normal', 'busy'];
}

export function isHabitVisibleInMode(habit: HabitItem, mode: LifeMode): boolean {
  if (mode === 'normal') return true;
  return getEffectiveHabitModes(habit).includes(mode);
}

export function isTrackerVisibleInMode(
  tracker: CustomTrackerItem,
  mode: LifeMode
): boolean {
  if (tracker.archived) return false;
  if (mode === 'normal') return true;
  if (!tracker.activeModes || tracker.activeModes.length === 0) return true;
  return tracker.activeModes.includes(mode);
}

/** Filters Calendar reminder categories cleanly when in Busy / Vacation / Recovery modes */
export function shouldShowReminderCategoryInMode(
  category: 'blocks' | 'habits' | 'goals' | 'money' | 'health' | 'reading' | 'projects' | 'lifeAdmin',
  mode: LifeMode
): boolean {
  if (mode === 'normal') return true;
  if (mode === 'busy') {
    return category !== 'reading';
  }
  if (mode === 'vacation') {
    return category === 'health' || category === 'lifeAdmin' || category === 'habits';
  }
  // recovery
  return category === 'health' || category === 'habits' || category === 'lifeAdmin';
}

export function createSeedCustomTrackers(today: string): CustomTrackerItem[] {
  const d1 = shiftAdminDate(today, -1);
  const d2 = shiftAdminDate(today, -2);
  const d3 = shiftAdminDate(today, -3);
  const now = new Date().toISOString();

  return [
    {
      id: 'trk_1',
      name: 'Deep Focus Hours',
      description: 'Uninterrupted craft or study hours logged without notifications',
      kind: 'number',
      unit: 'hrs',
      dailyTarget: 3,
      colorKey: 'projects',
      activeModes: ['normal', 'busy'],
      entries: {
        [d3]: { value: 2.5, updatedAt: now },
        [d2]: { value: 3.5, updatedAt: now },
        [d1]: { value: 3, updatedAt: now },
        [today]: { value: 2, note: 'Morning architecture sprint', updatedAt: now },
      },
      archived: false,
      createdAt: now,
    },
    {
      id: 'trk_2',
      name: 'Sunlight Walk',
      description: '10+ minutes of natural outdoor daylight in the morning',
      kind: 'boolean',
      unit: '',
      dailyTarget: 1,
      colorKey: 'health',
      activeModes: ['normal', 'busy', 'vacation', 'recovery'],
      entries: {
        [d3]: { value: 1, updatedAt: now },
        [d2]: { value: 1, updatedAt: now },
        [d1]: { value: 1, updatedAt: now },
        [today]: { value: 1, updatedAt: now },
      },
      archived: false,
      createdAt: now,
    },
    {
      id: 'trk_3',
      name: 'Caffeine Cups',
      description: 'Keep daily coffee/espresso mindful and before 2 PM',
      kind: 'count',
      unit: 'cups',
      dailyTarget: 2,
      colorKey: 'money',
      activeModes: ['normal', 'busy', 'vacation'],
      entries: {
        [d2]: { value: 2, updatedAt: now },
        [d1]: { value: 1, updatedAt: now },
        [today]: { value: 1, note: 'Morning pour-over', updatedAt: now },
      },
      archived: false,
      createdAt: now,
    },
    {
      id: 'trk_4',
      name: 'Inner Calm',
      description: 'End-of-day calm and groundedness rating (1–5)',
      kind: 'rating',
      unit: '/5',
      dailyTarget: 4,
      colorKey: 'personal',
      activeModes: ['normal', 'busy', 'vacation', 'recovery'],
      entries: {
        [d2]: { value: 4, updatedAt: now },
        [d1]: { value: 4, updatedAt: now },
      },
      archived: false,
      createdAt: now,
    },
  ];
}

export function hydrateCustomTrackers(
  raw: unknown,
  today: string
): CustomTrackerItem[] {
  if (!Array.isArray(raw)) return createSeedCustomTrackers(today);
  const validKinds: CustomTrackerKind[] = ['boolean', 'count', 'number', 'rating'];
  const validColors: CalendarCategory[] = ['health', 'money', 'learning', 'projects', 'personal'];
  return raw
    .filter((item): item is Partial<CustomTrackerItem> => Boolean(item && typeof item === 'object'))
    .filter((item) => typeof item.id === 'string' && typeof item.name === 'string')
    .map((item) => ({
      id: item.id!,
      name: item.name!,
      description: typeof item.description === 'string' ? item.description : '',
      kind: validKinds.includes(item.kind as CustomTrackerKind)
        ? (item.kind as CustomTrackerKind)
        : 'boolean',
      unit: typeof item.unit === 'string' ? item.unit : '',
      dailyTarget:
        typeof item.dailyTarget === 'number' && Number.isFinite(item.dailyTarget)
          ? item.dailyTarget
          : null,
      colorKey: validColors.includes(item.colorKey as CalendarCategory)
        ? (item.colorKey as CalendarCategory)
        : 'personal',
      activeModes:
        Array.isArray(item.activeModes) && item.activeModes.length > 0
          ? item.activeModes
          : ['normal', 'busy', 'vacation', 'recovery'],
      entries:
        item.entries && typeof item.entries === 'object' ? item.entries : {},
      archived: Boolean(item.archived),
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    }));
}

export function computeTrackerStreak(
  tracker: CustomTrackerItem,
  referenceDateKey: string
): number {
  let streak = 0;
  let cursor = referenceDateKey;
  const hasEntry = (dk: string) => {
    const entry = tracker.entries[dk];
    return Boolean(entry && entry.value > 0);
  };
  if (!hasEntry(cursor)) {
    cursor = shiftAdminDate(cursor, -1);
  }
  for (let i = 0; i < 365; i += 1) {
    if (hasEntry(cursor)) {
      streak += 1;
      cursor = shiftAdminDate(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function createSeedFutureLetters(today: string): FutureLetterItem[] {
  const pastWritten = shiftAdminDate(today, -90);
  const futureUnlock = shiftAdminDate(today, 180);
  const now = new Date().toISOString();
  return [
    {
      id: 'ltr_1',
      title: 'A note for the quieter season ahead',
      content:
        'If you are opening this today, pause and notice how many things you were worried about three months ago have already resolved or made you steadier. Keep protecting your mornings, stay kind to the people who love you, and measure progress in calm consistency rather than frantic speed.',
      writtenDate: pastWritten,
      unlockDate: today,
      moodAtWriting: 4,
      openedAt: null,
      reflectionAfterReading: '',
      showOnCalendar: true,
      createdAt: now,
    },
    {
      id: 'ltr_2',
      title: 'Check-in six months from now',
      content:
        'Dear future me — by the time this unlocks, I hope you shipped the work that mattered, took at least one unhurried trip, and stayed faithful to the values you wrote down. What surprised you most over the last half year?',
      writtenDate: today,
      unlockDate: futureUnlock,
      moodAtWriting: 4,
      openedAt: null,
      reflectionAfterReading: '',
      showOnCalendar: true,
      createdAt: now,
    },
  ];
}

export function hydrateFutureLetters(
  raw: unknown,
  today: string
): FutureLetterItem[] {
  if (!Array.isArray(raw)) return createSeedFutureLetters(today);
  return raw
    .filter((l): l is Partial<FutureLetterItem> => Boolean(l && typeof l === 'object'))
    .filter((l) => typeof l.id === 'string' && typeof l.title === 'string')
    .map((l) => ({
      id: l.id!,
      title: l.title!,
      content: typeof l.content === 'string' ? l.content : '',
      writtenDate: typeof l.writtenDate === 'string' ? l.writtenDate : today,
      unlockDate: typeof l.unlockDate === 'string' ? l.unlockDate : today,
      moodAtWriting:
        typeof l.moodAtWriting === 'number' && l.moodAtWriting >= 1 && l.moodAtWriting <= 5
          ? (l.moodAtWriting as 1 | 2 | 3 | 4 | 5)
          : null,
      openedAt: typeof l.openedAt === 'string' ? l.openedAt : null,
      reflectionAfterReading:
        typeof l.reflectionAfterReading === 'string' ? l.reflectionAfterReading : '',
      showOnCalendar: l.showOnCalendar !== false,
      createdAt: typeof l.createdAt === 'string' ? l.createdAt : new Date().toISOString(),
    }));
}

export function getFutureLetterUnlockEventsForDate(
  letters: FutureLetterItem[],
  dateKey: string
): FutureLetterItem[] {
  return letters.filter((l) => l.showOnCalendar && l.unlockDate === dateKey);
}

// ---------------------------------------------------------------------------
// Protected Legacy Vault (PBKDF2-SHA256 salted verifier + AES-GCM at rest)
// ---------------------------------------------------------------------------

export function createEmptyLegacyPayload(): LegacyVaultPayload {
  return {
    trustedPersonNote: '',
    contacts: [],
    entries: [],
  };
}

export function createEmptyLegacyVaultState(): LegacyVaultState {
  return {
    configured: false,
    saltB64: '',
    verifierHashB64: '',
    ivB64: '',
    ciphertextB64: '',
    hint: '',
    updatedAt: '',
  };
}

export function hydrateLegacyVaultState(raw: unknown): LegacyVaultState {
  if (!raw || typeof raw !== 'object') return createEmptyLegacyVaultState();
  const obj = raw as Partial<LegacyVaultState>;
  return {
    configured: Boolean(obj.configured && obj.saltB64 && obj.verifierHashB64),
    saltB64: typeof obj.saltB64 === 'string' ? obj.saltB64 : '',
    verifierHashB64: typeof obj.verifierHashB64 === 'string' ? obj.verifierHashB64 : '',
    ivB64: typeof obj.ivB64 === 'string' ? obj.ivB64 : '',
    ciphertextB64: typeof obj.ciphertextB64 === 'string' ? obj.ciphertextB64 : '',
    hint: typeof obj.hint === 'string' ? obj.hint : '',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : '',
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveVaultKeys(
  passphrase: string,
  salt: Uint8Array
): Promise<{ aesKey: CryptoKey; verifierHashB64: string }> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  // Derive 512 bits: first 256 bits for AES-GCM encryption, next 256 bits for verifier hash
  const saltBuf = new Uint8Array(salt).buffer;
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuf,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    512
  );
  const derivedBytes = new Uint8Array(derivedBits);
  const encKeyBytes = derivedBytes.slice(0, 32);
  const verifierRaw = derivedBytes.slice(32, 64);

  const verifierDigest = await subtle.digest('SHA-256', verifierRaw);
  const verifierHashB64 = bytesToBase64(new Uint8Array(verifierDigest));

  const aesKey = await subtle.importKey(
    'raw',
    encKeyBytes,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
  return { aesKey, verifierHashB64 };
}

export async function setupLegacyVaultPassphrase(
  passphrase: string,
  hint: string,
  initialPayload: LegacyVaultPayload = createEmptyLegacyPayload()
): Promise<LegacyVaultState> {
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  const { aesKey, verifierHashB64 } = await deriveVaultKeys(passphrase, salt);

  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const plaintext = new TextEncoder().encode(JSON.stringify(initialPayload));
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    plaintext
  );

  return {
    configured: true,
    saltB64: bytesToBase64(salt),
    verifierHashB64,
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(encrypted)),
    hint: hint.trim(),
    updatedAt: new Date().toISOString(),
  };
}

export async function unlockLegacyVault(
  vault: LegacyVaultState,
  passphrase: string
): Promise<LegacyVaultPayload | null> {
  if (!vault.configured || !vault.saltB64 || !vault.verifierHashB64) {
    return null;
  }
  try {
    const salt = base64ToBytes(vault.saltB64);
    const { aesKey, verifierHashB64 } = await deriveVaultKeys(passphrase, salt);
    if (!constantTimeEqual(verifierHashB64, vault.verifierHashB64)) {
      return null;
    }
    if (!vault.ciphertextB64 || !vault.ivB64) {
      return createEmptyLegacyPayload();
    }
    const iv = new Uint8Array(base64ToBytes(vault.ivB64));
    const ciphertext = new Uint8Array(base64ToBytes(vault.ciphertextB64));
    const decrypted = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      ciphertext
    );
    const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as Partial<LegacyVaultPayload>;
    return {
      trustedPersonNote:
        typeof parsed.trustedPersonNote === 'string' ? parsed.trustedPersonNote : '',
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    };
  } catch {
    return null;
  }
}

export async function encryptLegacyPayload(
  vault: LegacyVaultState,
  passphrase: string,
  payload: LegacyVaultPayload
): Promise<LegacyVaultState> {
  const salt = base64ToBytes(vault.saltB64);
  const { aesKey, verifierHashB64 } = await deriveVaultKeys(passphrase, salt);
  if (!constantTimeEqual(verifierHashB64, vault.verifierHashB64)) {
    throw new Error('Vault passphrase verification failed.');
  }
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    plaintext
  );
  return {
    ...vault,
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(encrypted)),
    updatedAt: new Date().toISOString(),
  };
}
