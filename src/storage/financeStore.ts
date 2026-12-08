import {
  CURRENCY_OPTIONS,
  type BudgetCategory,
  type CurrencyCode,
  type FinanceData,
  type FinanceScheduleItem,
  type SavingsSnapshot,
  type SubscriptionItem,
} from '../types/life';

const VALID_CURRENCIES = new Set<CurrencyCode>(CURRENCY_OPTIONS.map((c) => c.code));

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && VALID_CURRENCIES.has(value as CurrencyCode);
}

export function getCurrencySymbol(code: CurrencyCode): string {
  return CURRENCY_OPTIONS.find((c) => c.code === code)?.symbol ?? '₱';
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'PHP',
  options?: { compact?: boolean; decimals?: boolean }
): string {
  const symbol = getCurrencySymbol(currency);
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const sign = amount < 0 ? '-' : '';

  if (options?.compact && abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (options?.compact && abs >= 10_000) {
    return `${sign}${symbol}${(abs / 1_000).toFixed(1)}k`;
  }

  const hasCents = abs % 1 !== 0;
  const fractionDigits =
    currency === 'JPY'
      ? 0
      : options?.decimals === true
        ? 2
        : options?.decimals === false
          ? 0
          : hasCents
            ? 2
            : 0;

  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

  return `${sign}${symbol}${formatted}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7); // YYYY-MM
}

export function shiftMonthKeyYYYYMM(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + deltaMonths, 1, 12, 0, 0, 0);
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export function formatMonthKeyLabel(monthKey: string, short = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1, 12, 0, 0, 0);
  return d.toLocaleDateString('en-US', {
    month: short ? 'short' : 'long',
    year: short ? undefined : 'numeric',
  });
}

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function parseLocalNoon(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * Returns true if a Bill or Payday occurs on targetDateKey (YYYY-MM-DD).
 * Handles month-end clamping (e.g., day 30/31 maps cleanly to Feb 28/29).
 */
export function isFinanceScheduleOnDate(
  item: FinanceScheduleItem,
  targetDateKey: string
): boolean {
  if (item.frequency === 'once') {
    return item.anchorDate === targetDateKey;
  }

  const target = parseLocalNoon(targetDateKey);
  const year = target.getFullYear();
  const month0 = target.getMonth();
  const day = target.getDate();
  const maxDay = getDaysInMonth(year, month0);

  if (item.frequency === 'monthly') {
    const clampedDay = Math.min(Math.max(1, item.dayOfMonth), maxDay);
    return day === clampedDay;
  }

  if (item.frequency === 'semi-monthly') {
    const first = Math.min(Math.max(1, item.dayOfMonth), maxDay);
    const secondRaw = item.secondDayOfMonth ?? (item.dayOfMonth <= 15 ? 30 : 15);
    const second = Math.min(Math.max(1, secondRaw), maxDay);
    return day === first || day === second;
  }

  // biweekly: every 14 days from anchorDate
  const anchor = parseLocalNoon(item.anchorDate);
  const diffDays = Math.round((target.getTime() - anchor.getTime()) / 86_400_000);
  return diffDays >= 0 && diffDays % 14 === 0;
}

export function getFinanceSchedulesForDate(
  schedules: FinanceScheduleItem[],
  dateKey: string
): FinanceScheduleItem[] {
  return schedules
    .filter((s) => isFinanceScheduleOnDate(s, dateKey))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'payday' ? -1 : 1;
      return b.amount - a.amount;
    });
}

export function getScheduleFrequencyLabel(item: FinanceScheduleItem): string {
  if (item.frequency === 'once') return `Once (${item.anchorDate})`;
  if (item.frequency === 'biweekly') return 'Every 2 weeks';
  if (item.frequency === 'semi-monthly') {
    const second = item.secondDayOfMonth ?? 30;
    return `Day ${item.dayOfMonth} & ${second}`;
  }
  return `Monthly · Day ${item.dayOfMonth}`;
}

export function getMonthlySubscriptionCost(sub: SubscriptionItem): number {
  if (!sub.active) return 0;
  return sub.billingCycle === 'yearly' ? sub.amount / 12 : sub.amount;
}

export function computeNetWorthSummary(finance: FinanceData): {
  manualAssets: number;
  savingsTotal: number;
  totalAssets: number;
  manualLiabilities: number;
  trackedDebts: number;
  totalLiabilities: number;
  netWorth: number;
} {
  const manualAssets = finance.netWorthAccounts
    .filter((a) => a.kind === 'asset')
    .reduce((sum, a) => sum + a.balance, 0);
  const savingsTotal = finance.savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalAssets = manualAssets + savingsTotal;

  const manualLiabilities = finance.netWorthAccounts
    .filter((a) => a.kind === 'liability')
    .reduce((sum, a) => sum + a.balance, 0);
  const trackedDebts = finance.debts.reduce((sum, d) => sum + d.remainingAmount, 0);
  const totalLiabilities = manualLiabilities + trackedDebts;

  return {
    manualAssets,
    savingsTotal,
    totalAssets,
    manualLiabilities,
    trackedDebts,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}

export function createDefaultBudgetCategories(): BudgetCategory[] {
  return [
    { id: 'cat_housing', name: 'Housing & Utilities', monthlyLimit: 18000, colorKey: 'projects' },
    { id: 'cat_food', name: 'Food & Groceries', monthlyLimit: 12000, colorKey: 'money' },
    { id: 'cat_transport', name: 'Transport', monthlyLimit: 4500, colorKey: 'learning' },
    { id: 'cat_health', name: 'Health & Fitness', monthlyLimit: 4000, colorKey: 'health' },
    { id: 'cat_subs', name: 'Bills & Subscriptions', monthlyLimit: 5000, colorKey: 'personal' },
    { id: 'cat_learning', name: 'Learning & Books', monthlyLimit: 3000, colorKey: 'learning' },
    { id: 'cat_personal', name: 'Personal & Leisure', monthlyLimit: 6000, colorKey: 'personal' },
  ];
}

export function createEmptyFinanceData(currency: CurrencyCode = 'PHP'): FinanceData {
  return {
    currency,
    transactions: [],
    budgetCategories: createDefaultBudgetCategories(),
    savingsGoals: [],
    savingsHistory: [],
    debts: [],
    schedules: [],
    subscriptions: [],
    netWorthAccounts: [],
  };
}

export function createSeedFinanceData(todayKey: string): FinanceData {
  const now = new Date().toISOString();
  const currentMonth = getMonthKey(todayKey);
  const [y, m] = currentMonth.split('-').map(Number);
  const clampDate = (day: number) => {
    const maxD = getDaysInMonth(y, (m || 1) - 1);
    return `${currentMonth}-${String(Math.min(day, maxD)).padStart(2, '0')}`;
  };

  const todayDay = parseLocalNoon(todayKey).getDate();

  const savingsGoals = [
    {
      id: 'sav_1',
      name: 'Emergency Fund (6 Months)',
      targetAmount: 240000,
      currentAmount: 145000,
      targetDate: `${y + 1}-06-30`,
      note: 'High-yield digital bank reserve',
      createdAt: now,
    },
    {
      id: 'sav_2',
      name: 'Workstation & Gear Upgrade',
      targetAmount: 85000,
      currentAmount: 52000,
      targetDate: `${y + 1}-03-15`,
      note: 'Ergonomic monitor + chair',
      createdAt: now,
    },
    {
      id: 'sav_3',
      name: 'Annual Travel & Retreat Fund',
      targetAmount: 60000,
      currentAmount: 28000,
      targetDate: `${y + 1}-11-01`,
      note: 'Restorative week away',
      createdAt: now,
    },
  ];

  const currentSavingsTotal = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const savingsHistory: SavingsSnapshot[] = [
    { month: shiftMonthKeyYYYYMM(currentMonth, -5), total: 142000 },
    { month: shiftMonthKeyYYYYMM(currentMonth, -4), total: 158500 },
    { month: shiftMonthKeyYYYYMM(currentMonth, -3), total: 173000 },
    { month: shiftMonthKeyYYYYMM(currentMonth, -2), total: 191000 },
    { month: shiftMonthKeyYYYYMM(currentMonth, -1), total: 208500 },
    { month: currentMonth, total: currentSavingsTotal },
  ];

  return {
    currency: 'PHP',
    budgetCategories: createDefaultBudgetCategories(),
    transactions: [
      {
        id: 'tx_1',
        type: 'income',
        title: 'Mid-month salary payout',
        amount: 42000,
        categoryId: 'income_salary',
        date: clampDate(Math.min(todayDay, 5)),
        note: 'Direct payroll deposit',
        createdAt: now,
      },
      {
        id: 'tx_2',
        type: 'income',
        title: 'Design consulting retainer',
        amount: 18500,
        categoryId: 'income_freelance',
        date: clampDate(Math.min(todayDay, 7)),
        note: 'Monthly advisory work',
        createdAt: now,
      },
      {
        id: 'tx_3',
        type: 'expense',
        title: 'Apartment rent & condo dues',
        amount: 14500,
        categoryId: 'cat_housing',
        date: clampDate(Math.min(todayDay, 2)),
        note: 'Monthly lease',
        createdAt: now,
      },
      {
        id: 'tx_4',
        type: 'expense',
        title: 'Weekly groceries & produce market',
        amount: 4850,
        categoryId: 'cat_food',
        date: clampDate(Math.min(todayDay, 4)),
        note: 'Fresh vegetables, chicken, pantry',
        createdAt: now,
      },
      {
        id: 'tx_5',
        type: 'expense',
        title: 'Fiber internet & mobile postpaid',
        amount: 2499,
        categoryId: 'cat_subs',
        date: clampDate(Math.min(todayDay, 6)),
        note: 'Home fiber + data plan',
        createdAt: now,
      },
      {
        id: 'tx_6',
        type: 'expense',
        title: 'Gym membership & electrolytes',
        amount: 2650,
        categoryId: 'cat_health',
        date: clampDate(Math.min(todayDay, 6)),
        note: 'Monthly athletic club',
        createdAt: now,
      },
      {
        id: 'tx_7',
        type: 'expense',
        title: 'Commute, fuel & parking',
        amount: 2150,
        categoryId: 'cat_transport',
        date: clampDate(Math.min(todayDay, 8)),
        note: 'City transit & fuel top-up',
        createdAt: now,
      },
      {
        id: 'tx_8',
        type: 'expense',
        title: 'Coffee shop & team lunch',
        amount: 1620,
        categoryId: 'cat_food',
        date: todayKey,
        note: 'Working lunch',
        createdAt: now,
      },
      {
        id: 'tx_9',
        type: 'expense',
        title: 'Technical books & course bundle',
        amount: 1850,
        categoryId: 'cat_learning',
        date: clampDate(Math.min(todayDay, 7)),
        note: 'Systems architecture reading',
        createdAt: now,
      },
    ],
    savingsGoals,
    savingsHistory,
    debts: [
      {
        id: 'debt_1',
        name: 'Credit Card Installment (Laptop)',
        lender: 'BPI',
        totalAmount: 72000,
        remainingAmount: 24000,
        interestRate: 0,
        minimumPayment: 6000,
        dueDay: 18,
        createdAt: now,
      },
      {
        id: 'debt_2',
        name: 'Scooter Financing Balance',
        lender: 'UnionBank',
        totalAmount: 110000,
        remainingAmount: 48500,
        interestRate: 7.5,
        minimumPayment: 5200,
        dueDay: 25,
        createdAt: now,
      },
    ],
    schedules: [
      {
        id: 'sch_1',
        kind: 'payday',
        title: 'Salary Payday',
        amount: 42000,
        dayOfMonth: 15,
        secondDayOfMonth: 30,
        frequency: 'semi-monthly',
        anchorDate: todayKey,
        categoryId: 'income_salary',
        paidDates: [],
        note: '15th & 30th payroll',
        createdAt: now,
      },
      {
        id: 'sch_2',
        kind: 'bill',
        title: 'Electricity Bill (Meralco)',
        amount: 3450,
        dayOfMonth: Math.min(28, todayDay),
        frequency: 'monthly',
        anchorDate: todayKey,
        categoryId: 'cat_housing',
        paidDates: [],
        note: 'Pay via banking app before cutoff',
        createdAt: now,
      },
      {
        id: 'sch_3',
        kind: 'bill',
        title: 'Fiber Internet Bill',
        amount: 1899,
        dayOfMonth: Math.min(28, Math.max(1, todayDay + 3 > 28 ? 5 : todayDay + 3)),
        frequency: 'monthly',
        anchorDate: todayKey,
        categoryId: 'cat_subs',
        paidDates: [],
        note: 'PLDT / Converge monthly fiber',
        createdAt: now,
      },
      {
        id: 'sch_4',
        kind: 'bill',
        title: 'Apartment Rent',
        amount: 14500,
        dayOfMonth: 1,
        frequency: 'monthly',
        anchorDate: todayKey,
        categoryId: 'cat_housing',
        paidDates: [clampDate(1)],
        note: 'Bank transfer to landlord',
        createdAt: now,
      },
    ],
    subscriptions: [
      {
        id: 'sub_1',
        name: 'Spotify Premium',
        amount: 149,
        billingCycle: 'monthly',
        nextBillDay: 12,
        categoryId: 'cat_subs',
        active: true,
        note: 'Individual plan',
        createdAt: now,
      },
      {
        id: 'sub_2',
        name: 'Cloud Storage 2TB',
        amount: 479,
        billingCycle: 'monthly',
        nextBillDay: 19,
        categoryId: 'cat_subs',
        active: true,
        note: 'Photos and device backups',
        createdAt: now,
      },
      {
        id: 'sub_3',
        name: 'Streaming Video Plan',
        amount: 399,
        billingCycle: 'monthly',
        nextBillDay: 22,
        categoryId: 'cat_subs',
        active: true,
        note: 'Standard HD',
        createdAt: now,
      },
      {
        id: 'sub_4',
        name: 'Domain & Hosting Renewal',
        amount: 4200,
        billingCycle: 'yearly',
        nextBillDay: 14,
        categoryId: 'cat_subs',
        active: true,
        note: 'Personal site & email',
        createdAt: now,
      },
    ],
    netWorthAccounts: [
      {
        id: 'nw_1',
        name: 'Checking & Payroll Account',
        kind: 'asset',
        category: 'Cash',
        balance: 68500,
        updatedAt: now,
      },
      {
        id: 'nw_2',
        name: 'Index Fund & MP2 Savings',
        kind: 'asset',
        category: 'Investments',
        balance: 195000,
        updatedAt: now,
      },
      {
        id: 'nw_3',
        name: 'Digital Wallet Buffer',
        kind: 'asset',
        category: 'Cash',
        balance: 14200,
        updatedAt: now,
      },
    ],
  };
}

export function hydrateFinanceData(
  raw: Partial<FinanceData> | undefined,
  todayKey: string
): FinanceData {
  if (!raw || typeof raw !== 'object') {
    return createSeedFinanceData(todayKey);
  }
  return {
    currency: isCurrencyCode(raw.currency) ? raw.currency : 'PHP',
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
    budgetCategories:
      Array.isArray(raw.budgetCategories) && raw.budgetCategories.length > 0
        ? raw.budgetCategories
        : createDefaultBudgetCategories(),
    savingsGoals: Array.isArray(raw.savingsGoals) ? raw.savingsGoals : [],
    savingsHistory: Array.isArray(raw.savingsHistory) ? raw.savingsHistory : [],
    debts: Array.isArray(raw.debts) ? raw.debts : [],
    schedules: Array.isArray(raw.schedules) ? raw.schedules : [],
    subscriptions: Array.isArray(raw.subscriptions) ? raw.subscriptions : [],
    netWorthAccounts: Array.isArray(raw.netWorthAccounts) ? raw.netWorthAccounts : [],
  };
}
