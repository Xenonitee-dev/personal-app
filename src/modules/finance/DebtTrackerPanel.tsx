import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatMoney, getCurrencySymbol } from '../../storage/financeStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';

interface DebtTrackerPanelProps {
  onFeedback: (msg: string) => void;
}

export function DebtTrackerPanel({ onFeedback }: DebtTrackerPanelProps) {
  const { data, addDebtAccount, logDebtPayment, deleteDebtAccount } = useLifeStore();
  const { currency, debts } = data.finance;
  const symbol = getCurrencySymbol(currency);

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [lender, setLender] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [interestRate, setInterestRate] = useState('0');
  const [minimumPayment, setMinimumPayment] = useState('');
  const [dueDay, setDueDay] = useState('15');

  const [paymentInputs, setPaymentInputs] = useState<Record<string, string>>({});
  const [logExpenseFlags, setLogExpenseFlags] = useState<Record<string, boolean>>({});

  const totalRemaining = debts.reduce((s, d) => s + d.remainingAmount, 0);
  const totalMinimums = debts.reduce((s, d) => s + d.minimumPayment, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const total = Number.parseFloat(totalAmount);
    const rem = Number.parseFloat(remainingAmount || totalAmount);
    if (!trimmed || !Number.isFinite(total) || total <= 0) return;

    addDebtAccount({
      name: trimmed,
      lender,
      totalAmount: total,
      remainingAmount: Number.isFinite(rem) && rem >= 0 ? rem : total,
      interestRate: Number.parseFloat(interestRate) || 0,
      minimumPayment: Number.parseFloat(minimumPayment) || 0,
      dueDay: Number.parseInt(dueDay, 10) || 15,
    });
    setName('');
    setLender('');
    setTotalAmount('');
    setRemainingAmount('');
    setInterestRate('0');
    setMinimumPayment('');
    setDueDay('15');
    setShowAdd(false);
    onFeedback(`Added debt account "${trimmed}".`);
  };

  const handlePay = (id: string, debtName: string, defaultMin: number) => {
    const raw = paymentInputs[id];
    const amt = raw ? Number.parseFloat(raw) : defaultMin;
    if (!Number.isFinite(amt) || amt <= 0) return;
    const recordExpense = logExpenseFlags[id] ?? true;
    logDebtPayment(id, amt, recordExpense);
    setPaymentInputs((prev) => ({ ...prev, [id]: '' }));
    onFeedback(
      `Logged ${formatMoney(amt, currency)} payment toward "${debtName}"${
        recordExpense ? ' (and recorded expense)' : ''
      }.`
    );
  };

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="05"
        title="Debt Tracker"
        meta={`${formatMoney(totalRemaining, currency)} remaining · ${formatMoney(totalMinimums, currency)}/mo min`}
        action={
          <Button
            variant={showAdd ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'Add debt'}</span>
          </Button>
        }
      />

      {showAdd && (
        <form onSubmit={handleAdd} className="p-4 surface-subtle space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="debt-name" className="block text-sm text-[var(--text-muted)]">
                Account Name
              </label>
              <input
                id="debt-name"
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Credit Card Balance"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="debt-lender" className="block text-sm text-[var(--text-muted)]">
                Lender / Bank
              </label>
              <input
                id="debt-lender"
                type="text"
                value={lender}
                onChange={(e) => setLender(e.target.value)}
                placeholder="e.g., BPI, BDO, Pag-IBIG"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="debt-total" className="block text-sm text-[var(--text-muted)]">
                Original Total ({symbol})
              </label>
              <input
                id="debt-total"
                type="number"
                min="1"
                step="100"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="50000"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="debt-rem" className="block text-sm text-[var(--text-muted)]">
                Remaining ({symbol})
              </label>
              <input
                id="debt-rem"
                type="number"
                min="0"
                step="100"
                value={remainingAmount}
                onChange={(e) => setRemainingAmount(e.target.value)}
                placeholder="Defaults to total"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
            <div className="space-y-1">
              <label htmlFor="debt-apr" className="block text-sm text-[var(--text-muted)]">
                Interest Rate (% APR)
              </label>
              <input
                id="debt-apr"
                type="number"
                min="0"
                step="0.1"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="debt-min" className="block text-sm text-[var(--text-muted)]">
                Monthly Payment ({symbol})
              </label>
              <input
                id="debt-min"
                type="number"
                min="0"
                step="100"
                value={minimumPayment}
                onChange={(e) => setMinimumPayment(e.target.value)}
                placeholder="3500"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="debt-due" className="block text-sm text-[var(--text-muted)]">
                Due Day (1–31)
              </label>
              <input
                id="debt-due"
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="min-h-[40px]"
              disabled={!name.trim() || !totalAmount}
            >
              Save debt
            </Button>
          </div>
        </form>
      )}

      {debts.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">Zero debts tracked.</p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Add loans, installments, or card balances above to track payoff progress.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {debts.map((debt) => {
            const paidAmount = Math.max(0, debt.totalAmount - debt.remainingAmount);
            const paidPct =
              debt.totalAmount > 0 ? Math.round((paidAmount / debt.totalAmount) * 100) : 100;
            const logExpense = logExpenseFlags[debt.id] ?? true;

            return (
              <div
                key={debt.id}
                className="p-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-2xl leading-none text-[var(--text-primary)]">
                      {debt.name}
                    </h3>
                    <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
                      {[
                        debt.lender || null,
                        `${debt.interestRate}% APR`,
                        `Due day ${debt.dueDay}`,
                        debt.minimumPayment > 0
                          ? `Min ${formatMoney(debt.minimumPayment, currency)}/mo`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete debt ${debt.name}`}
                    onClick={() => {
                      deleteDebtAccount(debt.id);
                      onFeedback(`Removed debt "${debt.name}".`);
                    }}
                    className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 tnum">
                    <span className="text-2xl leading-none text-[var(--accent)]">
                      {formatMoney(debt.remainingAmount, currency)} left
                    </span>
                    <span className="text-base text-[var(--text-muted)]">
                      Paid {formatMoney(paidAmount, currency)} /{' '}
                      {formatMoney(debt.totalAmount, currency)}
                    </span>
                  </div>
                  <ProgressBar
                    value={paidPct}
                    label={`${debt.name} payoff progress`}
                    showBlocks
                    blockCount={14}
                  />
                </div>

                {/* Log payment bar */}
                {debt.remainingAmount > 0 ? (
                  <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        step="100"
                        value={paymentInputs[debt.id] ?? ''}
                        onChange={(e) =>
                          setPaymentInputs((prev) => ({
                            ...prev,
                            [debt.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          debt.minimumPayment > 0
                            ? `${debt.minimumPayment} (${symbol})`
                            : `Payment (${symbol})`
                        }
                        aria-label={`Payment amount for ${debt.name}`}
                        className="flex-1 min-w-[120px] min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          handlePay(debt.id, debt.name, debt.minimumPayment || 1000)
                        }
                      >
                        Log payment
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={logExpense}
                        onChange={() =>
                          setLogExpenseFlags((prev) => ({
                            ...prev,
                            [debt.id]: !logExpense,
                          }))
                        }
                        ariaLabel={`Also record ${debt.name} payment as an expense`}
                      />
                      <span className="text-sm text-[var(--text-muted)]">
                        Also log payment as an expense transaction
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="pt-2 border-t border-[var(--border-hairline)] text-base text-[var(--success)]">
                    Paid off in full.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </TextmodeFrame>
  );
}
