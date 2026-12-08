import type {
  AdminDeadlineItem,
  AdminDeadlineKind,
  AdminRecurrence,
  AssetCategory,
  AssetMaintenanceItem,
  DocumentCategory,
  ImportantDocumentItem,
  InvestmentAccountItem,
  InvestmentAssetClass,
  LifeAdminData,
  RelationshipGroup,
  RelationshipPerson,
  RetirementPlanSettings,
  SpiritualPracticeItem,
  SpiritualPracticeKind,
  SpiritualReflectionItem,
  SpiritualReflectionKind,
  TravelBucketItem,
  TravelBucketStatus,
  WishListCategory,
  WishListItem,
  WishListPriority,
} from '../types/life';

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'Identity',
  'Travel',
  'Legal',
  'Property',
  'Education',
  'Medical',
  'Financial',
  'Other',
];

export const ADMIN_DEADLINE_KINDS: { id: AdminDeadlineKind; label: string }[] = [
  { id: 'insurance', label: 'Insurance' },
  { id: 'tax', label: 'Tax' },
  { id: 'government', label: 'Government / ID' },
  { id: 'license', label: 'License / Permit' },
];

export const ADMIN_RECURRENCES: { id: AdminRecurrence; label: string }[] = [
  { id: 'once', label: 'One-time' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'annual', label: 'Annual' },
];

export const ASSET_CATEGORIES: { id: AssetCategory; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'car', label: 'Car & Vehicle' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'appliance', label: 'Appliance' },
  { id: 'belonging', label: 'Belonging' },
];

export const WISHLIST_CATEGORIES: WishListCategory[] = [
  'Tech',
  'Home',
  'Clothing',
  'Books & Media',
  'Experience',
  'Gear',
  'Gift',
  'Other',
];

export const WISHLIST_PRIORITIES: { id: WishListPriority; label: string }[] = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

export const RELATIONSHIP_GROUPS: RelationshipGroup[] = [
  'Family',
  'Partner',
  'Close Friend',
  'Friend',
  'Mentor',
  'Colleague',
  'Community',
];

export const TRAVEL_STATUSES: { id: TravelBucketStatus; label: string }[] = [
  { id: 'dreaming', label: 'Dreaming' },
  { id: 'planning', label: 'Planning' },
  { id: 'booked', label: 'Booked' },
  { id: 'completed', label: 'Completed' },
];

export const INVESTMENT_ASSET_CLASSES: InvestmentAssetClass[] = [
  'Index Funds / ETFs',
  'Stocks',
  'Bonds / MP2',
  'Retirement',
  'Real Estate',
  'Crypto',
  'Cash / High-Yield',
  'Other',
];

export const SPIRITUAL_PRACTICE_KINDS: SpiritualPracticeKind[] = [
  'Prayer',
  'Meditation',
  'Scripture & Study',
  'Gratitude',
  'Sabbath & Stillness',
  'Service',
  'Journaling',
];

export const SPIRITUAL_REFLECTION_KINDS: { id: SpiritualReflectionKind; label: string }[] = [
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'prayer', label: 'Prayer' },
  { id: 'intention', label: 'Intention' },
  { id: 'reading-note', label: 'Study Note' },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function shiftAdminDate(dateKey: string, deltaDays: number): string {
  const d = parseLocalDate(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDate(d);
}

export function shiftAdminMonths(dateKey: string, deltaMonths: number): string {
  const d = parseLocalDate(dateKey);
  const targetDay = d.getDate();
  const next = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1, 12, 0, 0, 0);
  const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(targetDay, maxDay));
  return formatLocalDate(next);
}

export function daysBetweenDates(fromKey: string, toKey: string): number {
  const a = parseLocalDate(fromKey).getTime();
  const b = parseLocalDate(toKey).getTime();
  return Math.round((b - a) / 86400000);
}

/** Days until next annual occurrence of an MM-DD date from referenceKey */
export function daysUntilAnnualDate(dateStr: string, referenceKey: string): number | null {
  if (!dateStr || dateStr.length < 5) return null;
  const md = dateStr.length >= 10 ? dateStr.slice(5, 10) : dateStr.slice(0, 5);
  const [m, d] = md.split('-').map(Number);
  if (!m || !d) return null;
  const ref = parseLocalDate(referenceKey);
  let target = new Date(ref.getFullYear(), m - 1, d, 12, 0, 0, 0);
  if (formatLocalDate(target) < referenceKey) {
    target = new Date(ref.getFullYear() + 1, m - 1, d, 12, 0, 0, 0);
  }
  return daysBetweenDates(referenceKey, formatLocalDate(target));
}

export function isDeadlineOnDate(item: AdminDeadlineItem, dateKey: string): boolean {
  if (!item.dueDate || item.dueDate.length < 10) return false;
  if (dateKey < item.dueDate) return false;
  if (item.recurrence === 'once') return item.dueDate === dateKey;

  const anchor = parseLocalDate(item.dueDate);
  const target = parseLocalDate(dateKey);
  const anchorDay = anchor.getDate();
  const maxTargetDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const expectedDay = Math.min(anchorDay, maxTargetDay);

  if (target.getDate() !== expectedDay) return false;

  if (item.recurrence === 'monthly') return true;
  if (item.recurrence === 'quarterly') {
    const monthsDiff =
      (target.getFullYear() - anchor.getFullYear()) * 12 +
      (target.getMonth() - anchor.getMonth());
    return monthsDiff >= 0 && monthsDiff % 3 === 0;
  }
  // annual
  return target.getMonth() === anchor.getMonth();
}

export function getNextDeadlineOccurrence(item: AdminDeadlineItem, fromKey: string): string {
  if (!item.dueDate) return '';
  if (item.recurrence === 'once' || item.dueDate >= fromKey) return item.dueDate;

  const stepMonths =
    item.recurrence === 'monthly' ? 1 : item.recurrence === 'quarterly' ? 3 : 12;
  let candidate = item.dueDate;
  let guard = 0;
  while (candidate < fromKey && guard < 240) {
    candidate = shiftAdminMonths(candidate, stepMonths);
    guard += 1;
  }
  return candidate;
}

export function isSpiritualPracticeOnDate(
  practice: SpiritualPracticeItem,
  dateKey: string
): boolean {
  const dow = parseLocalDate(dateKey).getDay();
  if (practice.cadence === 'daily') return true;
  if (practice.cadence === 'weekdays') return dow >= 1 && dow <= 5;
  return Array.isArray(practice.customDays) && practice.customDays.includes(dow);
}

export function computePracticeStreak(
  practice: SpiritualPracticeItem,
  todayKey: string
): number {
  const completed = new Set(practice.completedDates);
  let streak = 0;
  let cursor = todayKey;
  for (let i = 0; i < 365; i += 1) {
    if (isSpiritualPracticeOnDate(practice, cursor)) {
      if (completed.has(cursor)) {
        streak += 1;
      } else if (cursor === todayKey) {
        // allow today not done yet without breaking yesterday's streak
      } else {
        break;
      }
    }
    cursor = shiftAdminDate(cursor, -1);
  }
  return streak;
}

export interface PortfolioSummary {
  totalValue: number;
  totalInvested: number;
  totalGain: number;
  gainPct: number;
  totalMonthlyContribution: number;
  byAssetClass: { assetClass: InvestmentAssetClass; value: number; pct: number }[];
  projectedAtRetirement: number;
  yearsToRetirement: number;
  retirementProgressPct: number;
}

export function computePortfolioSummary(
  investments: InvestmentAccountItem[],
  plan: RetirementPlanSettings
): PortfolioSummary {
  let totalValue = 0;
  let totalInvested = 0;
  let totalMonthlyContribution = 0;
  const classTotals = new Map<InvestmentAssetClass, number>();

  for (const inv of investments) {
    totalValue += inv.currentValue;
    totalInvested += inv.investedAmount;
    totalMonthlyContribution += inv.monthlyContribution;
    classTotals.set(inv.assetClass, (classTotals.get(inv.assetClass) ?? 0) + inv.currentValue);
  }

  const totalGain = totalValue - totalInvested;
  const gainPct =
    totalInvested > 0 ? Math.round((totalGain / totalInvested) * 1000) / 10 : 0;

  const byAssetClass = Array.from(classTotals.entries())
    .map(([assetClass, value]) => ({
      assetClass,
      value,
      pct: totalValue > 0 ? Math.round((value / totalValue) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const yearsToRetirement = Math.max(0, plan.targetAge - plan.currentAge);
  const monthlyRate = Math.max(0, plan.expectedAnnualReturnPct) / 100 / 12;
  const months = yearsToRetirement * 12;
  const monthlyContrib = Math.max(totalMonthlyContribution, plan.monthlyContributionGoal);

  let projected = totalValue;
  if (months > 0) {
    if (monthlyRate > 0) {
      const growth = Math.pow(1 + monthlyRate, months);
      projected = totalValue * growth + monthlyContrib * ((growth - 1) / monthlyRate);
    } else {
      projected = totalValue + monthlyContrib * months;
    }
  }

  const retirementProgressPct =
    plan.targetAmount > 0
      ? Math.min(100, Math.round((totalValue / plan.targetAmount) * 100))
      : 0;

  return {
    totalValue,
    totalInvested,
    totalGain,
    gainPct,
    totalMonthlyContribution,
    byAssetClass,
    projectedAtRetirement: Math.round(projected),
    yearsToRetirement,
    retirementProgressPct,
  };
}

export type LifeAdminCalendarSource =
  | 'document'
  | 'deadline'
  | 'maintenance'
  | 'wishlist'
  | 'relationship'
  | 'travel'
  | 'investment'
  | 'spiritual';

export interface LifeAdminCalendarEvent {
  id: string;
  source: LifeAdminCalendarSource;
  sourceItemId: string;
  title: string;
  subtitle: string;
  dateKey: string;
  completed?: boolean;
  actionType?: 'toggle-deadline' | 'toggle-spiritual' | 'checkin-person' | 'none';
}

/** Collects ALL Life Admin dates and reminders occurring on dateKey for Calendar integration */
export function getLifeAdminEventsForDate(
  lifeAdmin: LifeAdminData,
  dateKey: string
): LifeAdminCalendarEvent[] {
  const events: LifeAdminCalendarEvent[] = [];
  const targetMd = dateKey.slice(5, 10);

  // 1. Important Documents (expiry date + pre-expiry reminder)
  for (const doc of lifeAdmin.documents) {
    if (!doc.showOnCalendar || !doc.expiryDate) continue;
    if (doc.expiryDate === dateKey) {
      events.push({
        id: `la_doc_exp_${doc.id}_${dateKey}`,
        source: 'document',
        sourceItemId: doc.id,
        title: `Doc expires: ${doc.title}`,
        subtitle: `${doc.category}${doc.issuer ? ` · ${doc.issuer}` : ''}`,
        dateKey,
        actionType: 'none',
      });
    } else if (doc.reminderDaysBefore > 0) {
      const reminderKey = shiftAdminDate(doc.expiryDate, -doc.reminderDaysBefore);
      if (reminderKey === dateKey) {
        events.push({
          id: `la_doc_rem_${doc.id}_${dateKey}`,
          source: 'document',
          sourceItemId: doc.id,
          title: `Renew soon: ${doc.title}`,
          subtitle: `Expires in ${doc.reminderDaysBefore}d (${doc.expiryDate})`,
          dateKey,
          actionType: 'none',
        });
      }
    }
  }

  // 2. Insurance & Tax Deadlines
  for (const dl of lifeAdmin.deadlines) {
    if (!dl.showOnCalendar) continue;
    if (isDeadlineOnDate(dl, dateKey)) {
      const done = dl.completedDates.includes(dateKey);
      events.push({
        id: `la_dl_${dl.id}_${dateKey}`,
        source: 'deadline',
        sourceItemId: dl.id,
        title: dl.title,
        subtitle: `${dl.kind.toUpperCase()}${dl.provider ? ` · ${dl.provider}` : ''}`,
        dateKey,
        completed: done,
        actionType: 'toggle-deadline',
      });
    }
  }

  // 3. Home / Car / Belongings Maintenance & Warranties
  for (const m of lifeAdmin.maintenance) {
    if (!m.showOnCalendar) continue;
    if (m.nextServiceDate === dateKey) {
      events.push({
        id: `la_mnt_svc_${m.id}_${dateKey}`,
        source: 'maintenance',
        sourceItemId: m.id,
        title: `Service due: ${m.name}`,
        subtitle: `${m.assetType}${m.brandModel ? ` · ${m.brandModel}` : ''}`,
        dateKey,
        actionType: 'none',
      });
    }
    if (m.warrantyExpiryDate === dateKey) {
      events.push({
        id: `la_mnt_war_${m.id}_${dateKey}`,
        source: 'maintenance',
        sourceItemId: m.id,
        title: `Warranty ends: ${m.name}`,
        subtitle: m.brandModel || m.assetType,
        dateKey,
        actionType: 'none',
      });
    }
  }

  // 4. Wish List Target Dates
  for (const w of lifeAdmin.wishList) {
    if (!w.showOnCalendar || w.purchased || !w.targetDate) continue;
    if (w.targetDate === dateKey) {
      events.push({
        id: `la_wish_${w.id}_${dateKey}`,
        source: 'wishlist',
        sourceItemId: w.id,
        title: `Wish target: ${w.title}`,
        subtitle: `${w.category} · ${w.priority} priority`,
        dateKey,
        actionType: 'none',
      });
    }
  }

  // 5. Relationships & Family (annual birthdays, annual anniversaries, check-in reminders)
  for (const p of lifeAdmin.relationships) {
    if (!p.showOnCalendar) continue;
    if (p.birthday && p.birthday.length >= 5) {
      const bmd = p.birthday.length >= 10 ? p.birthday.slice(5, 10) : p.birthday.slice(0, 5);
      if (bmd === targetMd) {
        events.push({
          id: `la_rel_bday_${p.id}_${dateKey}`,
          source: 'relationship',
          sourceItemId: p.id,
          title: `${p.name}'s Birthday`,
          subtitle: p.relation,
          dateKey,
          actionType: 'none',
        });
      }
    }
    if (p.anniversary && p.anniversary.length >= 5) {
      const amd =
        p.anniversary.length >= 10 ? p.anniversary.slice(5, 10) : p.anniversary.slice(0, 5);
      if (amd === targetMd) {
        events.push({
          id: `la_rel_ann_${p.id}_${dateKey}`,
          source: 'relationship',
          sourceItemId: p.id,
          title: `${p.name} — ${p.anniversaryLabel || 'Anniversary'}`,
          subtitle: p.relation,
          dateKey,
          actionType: 'none',
        });
      }
    }
    if (p.nextCheckInDate === dateKey) {
      events.push({
        id: `la_rel_chk_${p.id}_${dateKey}`,
        source: 'relationship',
        sourceItemId: p.id,
        title: `Check in with ${p.name}`,
        subtitle: p.relation,
        dateKey,
        completed: p.lastCheckInDate === dateKey,
        actionType: 'checkin-person',
      });
    }
  }

  // 6. Travel & Bucket List
  for (const t of lifeAdmin.travelBucket) {
    if (!t.showOnCalendar || !t.targetDate || t.status === 'completed') continue;
    if (t.targetDate === dateKey) {
      events.push({
        id: `la_trv_${t.id}_${dateKey}`,
        source: 'travel',
        sourceItemId: t.id,
        title: `${t.kind === 'travel' ? 'Trip' : 'Bucket list'}: ${t.title}`,
        subtitle: `${t.location || t.status}${t.endDate ? ` → ${t.endDate}` : ''}`,
        dateKey,
        actionType: 'none',
      });
    }
  }

  // 7. Investments Rebalance / Review Dates
  for (const inv of lifeAdmin.investments) {
    if (!inv.showOnCalendar || !inv.rebalanceDate) continue;
    if (inv.rebalanceDate === dateKey) {
      events.push({
        id: `la_inv_${inv.id}_${dateKey}`,
        source: 'investment',
        sourceItemId: inv.id,
        title: `Portfolio review: ${inv.name}`,
        subtitle: inv.assetClass,
        dateKey,
        actionType: 'none',
      });
    }
  }

  // 8. Spiritual & Reflective Practice Schedule
  for (const sp of lifeAdmin.spiritualPractices) {
    if (!sp.showOnCalendar) continue;
    if (isSpiritualPracticeOnDate(sp, dateKey)) {
      events.push({
        id: `la_spr_${sp.id}_${dateKey}`,
        source: 'spiritual',
        sourceItemId: sp.id,
        title: sp.title,
        subtitle: `${sp.kind}${sp.reminderTime ? ` · ${sp.reminderTime}` : ''} (${sp.durationMin}m)`,
        dateKey,
        completed: sp.completedDates.includes(dateKey),
        actionType: 'toggle-spiritual',
      });
    }
  }

  return events;
}

export function createDefaultRetirementPlan(): RetirementPlanSettings {
  return {
    targetAmount: 15000000,
    currentAge: 28,
    targetAge: 55,
    expectedAnnualReturnPct: 7.5,
    monthlyContributionGoal: 20000,
    notes: 'Automate monthly index fund + MP2 contributions and rebalance twice a year.',
  };
}

export function createEmptyLifeAdminData(): LifeAdminData {
  return {
    documents: [],
    deadlines: [],
    maintenance: [],
    wishList: [],
    relationships: [],
    travelBucket: [],
    investments: [],
    retirementPlan: createDefaultRetirementPlan(),
    spiritualPractices: [],
    spiritualReflections: [],
  };
}

export function createSeedLifeAdminData(today: string): LifeAdminData {
  const now = new Date().toISOString();
  const d1 = shiftAdminDate(today, -1);
  const d2 = shiftAdminDate(today, -2);
  const d3 = shiftAdminDate(today, -3);
  const in3 = shiftAdminDate(today, 3);
  const in5 = shiftAdminDate(today, 5);
  const in10 = shiftAdminDate(today, 10);
  const in18 = shiftAdminDate(today, 18);
  const in25 = shiftAdminDate(today, 25);
  const in45 = shiftAdminDate(today, 45);
  const in90 = shiftAdminDate(today, 90);
  const bdaySoon = `${Number(today.slice(0, 4)) - 30}-${in5.slice(5, 10)}`;
  const annivSoon = `${Number(today.slice(0, 4)) - 4}-${in18.slice(5, 10)}`;

  return {
    documents: [
      {
        id: 'doc_1',
        title: 'Philippine Passport',
        category: 'Travel',
        documentNumber: 'P-••••4821A',
        issuer: 'DFA',
        issueDate: '2021-06-15',
        expiryDate: shiftAdminDate(today, 240),
        reminderDaysBefore: 60,
        location: 'Home fireproof folder + encrypted scan',
        notes: 'Renew at least 6 months before any international trip.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'doc_2',
        title: "Driver's License",
        category: 'Identity',
        documentNumber: 'N02-••-094312',
        issuer: 'LTO',
        issueDate: '2022-03-10',
        expiryDate: in25,
        reminderDaysBefore: 25,
        location: 'Wallet',
        notes: 'Complete online CDE renewal exam before clinic visit.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'doc_3',
        title: 'Apartment Lease Agreement',
        category: 'Property',
        documentNumber: 'LEASE-2026-04',
        issuer: 'Building Admin',
        issueDate: shiftAdminDate(today, -280),
        expiryDate: in90,
        reminderDaysBefore: 30,
        location: 'Desk cabinet · Folder 02',
        notes: 'Notify landlord 30 days ahead for renewal terms.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    deadlines: [
      {
        id: 'adl_1',
        title: 'Quarterly Income Tax Return (BIR 1701Q)',
        kind: 'tax',
        provider: 'BIR eFPS / eBIRForms',
        policyOrRef: 'TIN-•••-419-000',
        dueDate: in10,
        amount: 14500,
        recurrence: 'quarterly',
        completedDates: [],
        notes: 'Prepare official receipts and withheld tax certificates (2307).',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'adl_2',
        title: 'Comprehensive Health & HMO Renewal',
        kind: 'insurance',
        provider: 'Pacific Cross / Maxicare',
        policyOrRef: 'POL-882410',
        dueDate: in18,
        amount: 24000,
        recurrence: 'annual',
        completedDates: [],
        notes: 'Compare outpatient rider before auto-renewal.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'adl_3',
        title: 'Vehicle Registration & CTPL Insurance',
        kind: 'insurance',
        provider: 'LTO + Standard Insurance',
        policyOrRef: 'PLATE-•••7',
        dueDate: in45,
        amount: 6800,
        recurrence: 'annual',
        completedDates: [],
        notes: 'Schedule emission test a week before deadline.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    maintenance: [
      {
        id: 'mnt_1',
        name: 'Car Preventive Maintenance (Oil & Brakes)',
        assetType: 'car',
        brandModel: 'Honda Civic · 45,000 km',
        purchaseDate: '2022-08-12',
        purchasePrice: null,
        warrantyExpiryDate: '',
        nextServiceDate: in10,
        serviceIntervalMonths: 6,
        lastServicedDate: shiftAdminMonths(today, -6),
        serviceNotes: 'Change synthetic oil, cabin filter, and rotate tires.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'mnt_2',
        name: 'Split-Type Air Conditioner Deep Clean',
        assetType: 'home',
        brandModel: 'Daikin Inverter 1.5HP',
        purchaseDate: '2024-04-20',
        purchasePrice: 38500,
        warrantyExpiryDate: shiftAdminDate(today, 180),
        nextServiceDate: in3,
        serviceIntervalMonths: 4,
        lastServicedDate: shiftAdminMonths(today, -4),
        serviceNotes: 'Wash condenser coils and check drain line.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'mnt_3',
        name: 'Workstation Laptop Care & Warranty',
        assetType: 'electronics',
        brandModel: 'MacBook Pro 14"',
        purchaseDate: '2024-11-05',
        purchasePrice: 112000,
        warrantyExpiryDate: in45,
        nextServiceDate: '',
        serviceIntervalMonths: null,
        lastServicedDate: '',
        serviceNotes: 'Check battery cycle health before extended warranty ends.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    wishList: [
      {
        id: 'wsh_1',
        title: 'Ergonomic Mechanical Split Keyboard',
        category: 'Tech',
        price: 11500,
        priority: 'high',
        link: '',
        targetDate: in25,
        notes: 'Wait for quarter-end bonus or holiday discount.',
        purchased: false,
        purchasedAt: null,
        showOnCalendar: true,
        createdAt: now,
      },
      {
        id: 'wsh_2',
        title: 'Pour-Over Precision Gooseneck Kettle',
        category: 'Home',
        price: 5400,
        priority: 'medium',
        link: '',
        targetDate: '',
        notes: 'Matte black temperature-controlled model for morning coffee ritual.',
        purchased: false,
        purchasedAt: null,
        showOnCalendar: false,
        createdAt: now,
      },
      {
        id: 'wsh_3',
        title: 'Trail Running Shoes (Waterproof)',
        category: 'Gear',
        price: 7800,
        priority: 'low',
        link: '',
        targetDate: '',
        notes: 'Upgrade once current pair passes 500 km.',
        purchased: false,
        purchasedAt: null,
        showOnCalendar: false,
        createdAt: now,
      },
    ],
    relationships: [
      {
        id: 'rel_1',
        name: 'Mom & Dad',
        relation: 'Family',
        birthday: bdaySoon,
        anniversary: annivSoon,
        anniversaryLabel: 'Wedding Anniversary',
        checkInFrequencyDays: 7,
        lastCheckInDate: d3,
        nextCheckInDate: today,
        giftIdeas: [
          { id: 'gf_1', text: 'Framed family dinner photo book', bought: false },
          { id: 'gf_2', text: 'Weekend lunch at their favorite seafood place', bought: false },
        ],
        notes: 'Call every Sunday afternoon; ask about Dad’s garden project.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'rel_2',
        name: 'Marco Reyes',
        relation: 'Close Friend',
        birthday: `${Number(today.slice(0, 4)) - 29}-${in25.slice(5, 10)}`,
        anniversary: '',
        anniversaryLabel: '',
        checkInFrequencyDays: 21,
        lastCheckInDate: shiftAdminDate(today, -15),
        nextCheckInDate: shiftAdminDate(today, 6),
        giftIdeas: [
          { id: 'gf_3', text: 'Single-origin Benguet coffee beans', bought: false },
        ],
        notes: 'Planning a Saturday morning trail hike next month.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    travelBucket: [
      {
        id: 'trv_1',
        title: 'Kyoto & Kanazawa Autumn Train Loop',
        kind: 'travel',
        location: 'Japan',
        status: 'planning',
        targetDate: in90,
        endDate: shiftAdminDate(in90, 8),
        estimatedBudget: 95000,
        savedBudget: 54000,
        checklist: [
          { id: 'tc_1', text: 'Renew passport & check visa docs', done: true },
          { id: 'tc_2', text: 'Book guesthouse near Philosopher’s Path', done: false },
          { id: 'tc_3', text: 'Reserve JR regional rail pass', done: false },
        ],
        notes: 'Focus on slow mornings, temples, coffee shops, and film photography.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'trv_2',
        title: 'Surf & Unplug Week in Siargao',
        kind: 'travel',
        location: 'Surigao del Norte, PH',
        status: 'dreaming',
        targetDate: '',
        endDate: '',
        estimatedBudget: 32000,
        savedBudget: 12000,
        checklist: [
          { id: 'tc_4', text: 'Book morning surf coaching lessons', done: false },
        ],
        notes: 'Go outside peak holiday crowd.',
        showOnCalendar: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'trv_3',
        title: 'Publish an illustrated essay zine in print',
        kind: 'bucket',
        location: 'Personal milestone',
        status: 'planning',
        targetDate: in45,
        endDate: '',
        estimatedBudget: 8500,
        savedBudget: 5000,
        checklist: [
          { id: 'tc_5', text: 'Outline 5 short chapters', done: true },
          { id: 'tc_6', text: 'Order test risograph print run (50 copies)', done: false },
        ],
        notes: 'Share with close friends and creative community.',
        showOnCalendar: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    investments: [
      {
        id: 'inv_1',
        name: 'Global Equity Index ETF (VWRA / S&P 500)',
        assetClass: 'Index Funds / ETFs',
        institution: 'Interactive Brokers',
        investedAmount: 320000,
        currentValue: 378500,
        monthlyContribution: 12000,
        targetAllocationPct: 50,
        rebalanceDate: in18,
        notes: 'Core long-term compounding sleeve; buy monthly regardless of headlines.',
        showOnCalendar: true,
        updatedAt: now,
      },
      {
        id: 'inv_2',
        name: 'Pag-IBIG MP2 Dividend Savings',
        assetClass: 'Bonds / MP2',
        institution: 'Pag-IBIG Fund',
        investedAmount: 180000,
        currentValue: 201200,
        monthlyContribution: 6000,
        targetAllocationPct: 30,
        rebalanceDate: '',
        notes: 'Tax-free 5-year compounding dividend account.',
        showOnCalendar: false,
        updatedAt: now,
      },
      {
        id: 'inv_3',
        name: 'PERA / Retirement Core Fund',
        assetClass: 'Retirement',
        institution: 'BPI / ATRAM',
        investedAmount: 110000,
        currentValue: 124600,
        monthlyContribution: 4000,
        targetAllocationPct: 20,
        rebalanceDate: in90,
        notes: 'Max out annual tax-advantaged contribution cap.',
        showOnCalendar: true,
        updatedAt: now,
      },
    ],
    retirementPlan: createDefaultRetirementPlan(),
    spiritualPractices: [
      {
        id: 'spr_1',
        title: 'Morning Stillness, Prayer & Gratitude',
        kind: 'Prayer',
        cadence: 'daily',
        customDays: [],
        durationMin: 15,
        reminderTime: '06:45',
        completedDates: [d3, d2, d1, today],
        notes: 'Begin the day before checking messages — three gratitudes and a quiet intention.',
        showOnCalendar: true,
        createdAt: now,
      },
      {
        id: 'spr_2',
        title: 'Evening Examen & Breath Meditation',
        kind: 'Meditation',
        cadence: 'daily',
        customDays: [],
        durationMin: 10,
        reminderTime: '21:15',
        completedDates: [d2, d1],
        notes: 'Notice where peace was present today and release tomorrow’s worries.',
        showOnCalendar: true,
        createdAt: now,
      },
      {
        id: 'spr_3',
        title: 'Sunday Unhurried Sabbath Walk & Study',
        kind: 'Sabbath & Stillness',
        cadence: 'custom',
        customDays: [0],
        durationMin: 45,
        reminderTime: '08:30',
        completedDates: [],
        notes: 'Leave laptop closed; read contemplative notes and walk slowly.',
        showOnCalendar: true,
        createdAt: now,
      },
    ],
    spiritualReflections: [
      {
        id: 'sref_1',
        date: today,
        kind: 'gratitude',
        title: 'Quiet morning light and steady health',
        content:
          'Grateful for unhurried coffee, a clear head for meaningful work, and family checking in.',
        answered: false,
        createdAt: now,
      },
      {
        id: 'sref_2',
        date: d2,
        kind: 'intention',
        title: 'Respond with patience when plans shift',
        content:
          'Pause for three slow breaths before replying to urgent messages; choose gentleness over rush.',
        answered: true,
        createdAt: now,
      },
    ],
  };
}

export function hydrateLifeAdminData(raw: unknown, today: string): LifeAdminData {
  if (!raw || typeof raw !== 'object') {
    return createSeedLifeAdminData(today);
  }
  const obj = raw as Partial<LifeAdminData>;
  const defaultPlan = createDefaultRetirementPlan();
  const rawPlan: Partial<RetirementPlanSettings> =
    obj.retirementPlan && typeof obj.retirementPlan === 'object'
      ? (obj.retirementPlan as Partial<RetirementPlanSettings>)
      : {};

  return {
    documents: Array.isArray(obj.documents)
      ? obj.documents.filter((d): d is ImportantDocumentItem => Boolean(d && typeof d.id === 'string'))
      : [],
    deadlines: Array.isArray(obj.deadlines)
      ? obj.deadlines.filter((d): d is AdminDeadlineItem => Boolean(d && typeof d.id === 'string'))
      : [],
    maintenance: Array.isArray(obj.maintenance)
      ? obj.maintenance.filter((m): m is AssetMaintenanceItem => Boolean(m && typeof m.id === 'string'))
      : [],
    wishList: Array.isArray(obj.wishList)
      ? obj.wishList.filter((w): w is WishListItem => Boolean(w && typeof w.id === 'string'))
      : [],
    relationships: Array.isArray(obj.relationships)
      ? obj.relationships.filter((r): r is RelationshipPerson => Boolean(r && typeof r.id === 'string'))
      : [],
    travelBucket: Array.isArray(obj.travelBucket)
      ? obj.travelBucket.filter((t): t is TravelBucketItem => Boolean(t && typeof t.id === 'string'))
      : [],
    investments: Array.isArray(obj.investments)
      ? obj.investments.filter((i): i is InvestmentAccountItem => Boolean(i && typeof i.id === 'string'))
      : [],
    retirementPlan: {
      targetAmount:
        typeof rawPlan.targetAmount === 'number' && Number.isFinite(rawPlan.targetAmount)
          ? rawPlan.targetAmount
          : defaultPlan.targetAmount,
      currentAge:
        typeof rawPlan.currentAge === 'number' && Number.isFinite(rawPlan.currentAge)
          ? rawPlan.currentAge
          : defaultPlan.currentAge,
      targetAge:
        typeof rawPlan.targetAge === 'number' && Number.isFinite(rawPlan.targetAge)
          ? rawPlan.targetAge
          : defaultPlan.targetAge,
      expectedAnnualReturnPct:
        typeof rawPlan.expectedAnnualReturnPct === 'number' &&
        Number.isFinite(rawPlan.expectedAnnualReturnPct)
          ? rawPlan.expectedAnnualReturnPct
          : defaultPlan.expectedAnnualReturnPct,
      monthlyContributionGoal:
        typeof rawPlan.monthlyContributionGoal === 'number' &&
        Number.isFinite(rawPlan.monthlyContributionGoal)
          ? rawPlan.monthlyContributionGoal
          : defaultPlan.monthlyContributionGoal,
      notes: typeof rawPlan.notes === 'string' ? rawPlan.notes : defaultPlan.notes,
    },
    spiritualPractices: Array.isArray(obj.spiritualPractices)
      ? obj.spiritualPractices.filter(
          (s): s is SpiritualPracticeItem => Boolean(s && typeof s.id === 'string')
        )
      : [],
    spiritualReflections: Array.isArray(obj.spiritualReflections)
      ? obj.spiritualReflections.filter(
          (r): r is SpiritualReflectionItem => Boolean(r && typeof r.id === 'string')
        )
      : [],
  };
}
