import React, { useState } from 'react';
import { ArrowUpRight, CalendarDays, Pause, Play, Plus, Trash2 } from 'lucide-react';
import type {
  FinanceScheduleFrequency,
  FinanceScheduleKind,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatMoney,
  getCurrencySymbol,
  getMonthlySubscriptionCost,
  getScheduleFrequencyLabel,
} from '../../storage/financeStore';
import { getTodayKey } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { INCOME_CATEGORIES } from './TransactionModal';

interface BillsSubscriptionsPanelProps {
  onNavigateCalendar: () => void;
  onFeedback: (msg: string) => void;
}

export function BillsSubscriptionsPanel({
  onNavigateCalendar,
  onFeedback,
}: BillsSubscriptionsPanelProps) {
  const {
    data,
    addFinanceSchedule,
    deleteFinanceSchedule,
    toggleFinanceSchedulePaid,
    addSubscription,
    toggleSubscriptionActive,
    deleteSubscription,
  } = useLifeStore();

  const { currency, schedules, subscriptions, budgetCategories } = data.finance;
  const symbol = getCurrencySymbol(currency);
  const todayKey = getTodayKey();
  const currentMonth = todayKey.slice(0, 7);

  // Add Bill / Payday state
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [schKind, setSchKind] = useState<FinanceScheduleKind>('bill');
  const [schTitle, setSchTitle] = useState('');
  const [schAmount, setSchAmount] = useState('');
  const [schFreq, setSchFreq] = useState<FinanceScheduleFrequency>('monthly');
  const [schDay1, setSchDay1] = useState('15');
  const [schDay2, setSchDay2] = useState('30');
  const [schAnchor, setSchAnchor] = useState(todayKey);
  const [schCat, setSchCat] = useState(budgetCategories[0]?.id ?? 'cat_housing');

  // Add Subscription state
  const [showAddSub, setShowAddSub] = useState(false);
  const [subName, setSubName] = useState('');
  const [subAmount, setSubAmount] = useState('');
  const [subCycle, setSubCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subDay, setSubDay] = useState('15');
  const [subNote, setSubNote] = useState('');

  const monthlySubTotal = subscriptions.reduce(
    (s, sub) => s + getMonthlySubscriptionCost(sub),
    0
  );
  const yearlySubTotal = monthlySubTotal * 12;

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = schTitle.trim();
    const amt = Number.parseFloat(schAmount);
    if (!trimmed || !Number.isFinite(amt) || amt <= 0) return;

    addFinanceSchedule({
      kind: schKind,
      title: trimmed,
      amount: amt,
      dayOfMonth: Number.parseInt(schDay1, 10) || 15,
      secondDayOfMonth:
        schFreq === 'semi-monthly' ? Number.parseInt(schDay2, 10) || 30 : undefined,
      frequency: schFreq,
      anchorDate: schAnchor || todayKey,
      categoryId: schKind === 'payday' ? INCOME_CATEGORIES[0].id : schCat,
    });
    setSchTitle('');
    setSchAmount('');
    setShowAddSchedule(false);
    onFeedback(
      `Scheduled ${schKind} "${trimmed}" — now visible on your Calendar.`
    );
  };

  const handleCreateSub = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = subName.trim();
    const amt = Number.parseFloat(subAmount);
    if (!trimmed || !Number.isFinite(amt) || amt <= 0) return;

    addSubscription({
      name: trimmed,
      amount: amt,
      billingCycle: subCycle,
      nextBillDay: Number.parseInt(subDay, 10) || 1,
      categoryId:
        budgetCategories.find((c) => c.id === 'cat_subs')?.id ??
        budgetCategories[0]?.id ??
        'cat_subs',
      note: subNote,
    });
    setSubName('');
    setSubAmount('');
    setSubNote('');
    setShowAddSub(false);
    onFeedback(`Added subscription "${trimmed}".`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Bills & Paydays (Calendar-Synced) */}
      <TextmodeFrame className="p-5 lg:col-span-7 space-y-4">
        <SectionHeader
          index="06"
          title="Bills & Paydays"
          meta={`${schedules.length} on Calendar`}
          action={
            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="sm" onClick={onNavigateCalendar}>
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Calendar</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={showAddSchedule ? 'ghost' : 'primary'}
                size="sm"
                onClick={() => setShowAddSchedule((v) => !v)}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddSchedule ? 'Close' : 'Add'}</span>
              </Button>
            </div>
          }
        />

        {showAddSchedule && (
          <form onSubmit={handleCreateSchedule} className="p-4 surface-subtle space-y-3">
            <div className="grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
              <button
                type="button"
                onClick={() => setSchKind('bill')}
                className={`min-h-[38px] text-base leading-none cursor-pointer interactive-transition ${
                  schKind === 'bill'
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                Bill (Expense)
              </button>
              <button
                type="button"
                onClick={() => setSchKind('payday')}
                className={`min-h-[38px] text-base leading-none cursor-pointer interactive-transition ${
                  schKind === 'payday'
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                Payday (Income)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                autoFocus
                value={schTitle}
                onChange={(e) => setSchTitle(e.target.value)}
                placeholder={
                  schKind === 'payday'
                    ? 'e.g., Salary Payday'
                    : 'e.g., Meralco Electricity, Rent'
                }
                aria-label="Bill or payday title"
                className="min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
              />
              <input
                type="number"
                min="1"
                step="10"
                value={schAmount}
                onChange={(e) => setSchAmount(e.target.value)}
                placeholder={`Amount (${symbol})`}
                aria-label="Bill or payday amount"
                className="min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={schFreq}
                onChange={(e) => setSchFreq(e.target.value as FinanceScheduleFrequency)}
                aria-label="Schedule frequency"
                className="min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              >
                <option value="monthly">Monthly</option>
                <option value="semi-monthly">Semi-monthly (e.g. 15 & 30)</option>
                <option value="biweekly">Every 2 weeks</option>
                <option value="once">One-time date</option>
              </select>

              {schFreq === 'monthly' || schFreq === 'semi-monthly' ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={schDay1}
                    onChange={(e) => setSchDay1(e.target.value)}
                    aria-label="Day of month"
                    placeholder="Day"
                    className="w-full min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                  />
                  {schFreq === 'semi-monthly' && (
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={schDay2}
                      onChange={(e) => setSchDay2(e.target.value)}
                      aria-label="Second day of month"
                      placeholder="Day 2"
                      className="w-full min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                    />
                  )}
                </div>
              ) : (
                <input
                  type="date"
                  value={schAnchor}
                  onChange={(e) => setSchAnchor(e.target.value)}
                  aria-label="Schedule date"
                  className="min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                />
              )}

              {schKind === 'bill' ? (
                <select
                  value={schCat}
                  onChange={(e) => setSchCat(e.target.value)}
                  aria-label="Bill category"
                  className="min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
                >
                  {budgetCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="min-h-[40px]"
                  disabled={!schTitle.trim() || !schAmount}
                >
                  Save to Calendar
                </Button>
              )}
            </div>

            {schKind === 'bill' && (
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!schTitle.trim() || !schAmount}
                >
                  Save to Calendar
                </Button>
              </div>
            )}
          </form>
        )}

        {schedules.length === 0 ? (
          <p className="text-base text-[var(--text-muted)] py-4">
            No scheduled bills or paydays yet. Add one to show it automatically on your Calendar.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {schedules.map((item) => {
              const targetDate = `${currentMonth}-${String(
                Math.min(28, item.dayOfMonth)
              ).padStart(2, '0')}`;
              const isPaidThisMonth = item.paidDates.some((d) =>
                d.startsWith(currentMonth)
              );

              return (
                <li
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Checkbox
                      checked={isPaidThisMonth}
                      onChange={() => {
                        toggleFinanceSchedulePaid(item.id, targetDate, !isPaidThisMonth);
                        onFeedback(
                          isPaidThisMonth
                            ? `Marked "${item.title}" unpaid for this month.`
                            : `Marked "${item.title}" ${
                                item.kind === 'payday' ? 'received' : 'paid'
                              } and logged transaction.`
                        );
                      }}
                      ariaLabel={`Mark ${item.title} ${
                        item.kind === 'payday' ? 'received' : 'paid'
                      }`}
                      accent={item.kind === 'payday'}
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-xl leading-tight ${
                          isPaidThisMonth
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
                        <span
                          className={
                            item.kind === 'payday'
                              ? 'text-[var(--success)]'
                              : 'text-[var(--accent)]'
                          }
                        >
                          {item.kind === 'payday' ? 'Payday' : 'Bill'}
                        </span>{' '}
                        · {getScheduleFrequencyLabel(item)}
                        {isPaidThisMonth
                          ? item.kind === 'payday'
                            ? ' · Received'
                            : ' · Paid'
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xl tnum ${
                        item.kind === 'payday'
                          ? 'text-[var(--success)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.kind === 'payday' ? '+' : '-'}
                      {formatMoney(item.amount, currency)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete schedule ${item.title}`}
                      onClick={() => {
                        deleteFinanceSchedule(item.id);
                        onFeedback(`Removed "${item.title}" from schedule.`);
                      }}
                      className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </TextmodeFrame>

      {/* Subscription Tracker */}
      <TextmodeFrame className="p-5 lg:col-span-5 space-y-4">
        <SectionHeader
          index="07"
          title="Subscriptions"
          meta={`${formatMoney(monthlySubTotal, currency)}/mo · ${formatMoney(yearlySubTotal, currency)}/yr`}
          action={
            <Button
              variant={showAddSub ? 'ghost' : 'secondary'}
              size="sm"
              onClick={() => setShowAddSub((v) => !v)}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddSub ? 'Close' : 'Add'}</span>
            </Button>
          }
        />

        {showAddSub && (
          <form onSubmit={handleCreateSub} className="p-3.5 surface-subtle space-y-2.5">
            <input
              type="text"
              autoFocus
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Service name (e.g., Spotify, iCloud)"
              aria-label="Subscription name"
              className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="1"
                step="1"
                value={subAmount}
                onChange={(e) => setSubAmount(e.target.value)}
                placeholder={`Cost (${symbol})`}
                aria-label="Subscription cost"
                className="min-h-[38px] px-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
              <select
                value={subCycle}
                onChange={(e) =>
                  setSubCycle(e.target.value as 'monthly' | 'yearly')
                }
                aria-label="Billing cycle"
                className="min-h-[38px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
              <input
                type="number"
                min="1"
                max="31"
                value={subDay}
                onChange={(e) => setSubDay(e.target.value)}
                placeholder="Day"
                aria-label="Billing day of month"
                className="min-h-[38px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={subNote}
                onChange={(e) => setSubNote(e.target.value)}
                placeholder="Plan note (optional)"
                aria-label="Subscription note"
                className="flex-1 min-h-[38px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!subName.trim() || !subAmount}
              >
                Save
              </Button>
            </div>
          </form>
        )}

        {subscriptions.length === 0 ? (
          <p className="text-base text-[var(--text-muted)] py-4">
            No subscriptions tracked yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {subscriptions.map((sub) => (
              <li
                key={sub.id}
                className={`py-3 flex items-center justify-between gap-2 ${
                  sub.active ? '' : 'opacity-60'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-lg leading-tight text-[var(--text-primary)] truncate">
                    {sub.name}
                  </p>
                  <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
                    {sub.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'} · Day{' '}
                    {sub.nextBillDay} · {sub.active ? 'Active' : 'Paused'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="text-right tnum mr-1">
                    <p className="text-lg leading-none text-[var(--text-primary)]">
                      {formatMoney(sub.amount, currency)}
                    </p>
                    {sub.billingCycle === 'yearly' && (
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {formatMoney(sub.amount / 12, currency)}/mo
                      </p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={sub.active ? `Pause ${sub.name}` : `Resume ${sub.name}`}
                    title={sub.active ? 'Pause subscription' : 'Resume subscription'}
                    onClick={() => toggleSubscriptionActive(sub.id)}
                  >
                    {sub.active ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete subscription ${sub.name}`}
                    onClick={() => {
                      deleteSubscription(sub.id);
                      onFeedback(`Removed subscription "${sub.name}".`);
                    }}
                    className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </TextmodeFrame>
    </div>
  );
}
