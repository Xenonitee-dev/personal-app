import React, { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatMoney, getCurrencySymbol } from '../../storage/financeStore';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';

interface SavingsGoalsPanelProps {
  onFeedback: (msg: string) => void;
}

export function SavingsGoalsPanel({ onFeedback }: SavingsGoalsPanelProps) {
  const { data, addSavingsGoal, adjustSavingsGoal, deleteSavingsGoal } = useLifeStore();
  const { currency, savingsGoals } = data.finance;
  const symbol = getCurrencySymbol(currency);

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');

  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});

  const totalSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const target = Number.parseFloat(targetAmount);
    const current = Number.parseFloat(currentAmount || '0');
    if (!trimmed || !Number.isFinite(target) || target <= 0) return;

    addSavingsGoal({
      name: trimmed,
      targetAmount: target,
      currentAmount: Number.isFinite(current) && current >= 0 ? current : 0,
      targetDate,
      note,
    });
    setName('');
    setTargetAmount('');
    setCurrentAmount('');
    setTargetDate('');
    setNote('');
    setShowAdd(false);
    onFeedback(`Created savings goal "${trimmed}".`);
  };

  const handleAdjust = (id: string, goalName: string, delta: number) => {
    if (!Number.isFinite(delta) || delta === 0) return;
    adjustSavingsGoal(id, delta);
    onFeedback(
      `${delta > 0 ? 'Added' : 'Withdrew'} ${formatMoney(Math.abs(delta), currency)} ${
        delta > 0 ? 'to' : 'from'
      } "${goalName}".`
    );
  };

  const handleCustomSubmit = (id: string, goalName: string, sign: 1 | -1) => {
    const raw = customAmounts[id] ?? '';
    const amt = Number.parseFloat(raw);
    if (!Number.isFinite(amt) || amt <= 0) return;
    handleAdjust(id, goalName, sign * amt);
    setCustomAmounts((prev) => ({ ...prev, [id]: '' }));
  };

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="04"
        title="Savings Goals"
        meta={`${formatMoney(totalSaved, currency)} / ${formatMoney(totalTarget, currency)}`}
        action={
          <Button
            variant={showAdd ? 'ghost' : 'primary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'New goal'}</span>
          </Button>
        }
      />

      {showAdd && (
        <form onSubmit={handleCreate} className="p-4 surface-subtle space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="sav-name" className="block text-sm text-[var(--text-muted)]">
                Goal Name
              </label>
              <input
                id="sav-name"
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Emergency Fund"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sav-target" className="block text-sm text-[var(--text-muted)]">
                Target ({symbol})
              </label>
              <input
                id="sav-target"
                type="number"
                min="1"
                step="100"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="100000"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sav-current" className="block text-sm text-[var(--text-muted)]">
                Starting Saved ({symbol})
              </label>
              <input
                id="sav-current"
                type="number"
                min="0"
                step="100"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                placeholder="0"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sav-date" className="block text-sm text-[var(--text-muted)]">
                Target Date
              </label>
              <input
                id="sav-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (e.g., Digital bank vault)"
              aria-label="Savings goal note"
              className="flex-1 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!name.trim() || !targetAmount}
            >
              Save goal
            </Button>
          </div>
        </form>
      )}

      {savingsGoals.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">No savings goals yet.</p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Add a goal above to track progress bars and your savings-over-time trend.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {savingsGoals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

            return (
              <div
                key={goal.id}
                className="p-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-2xl leading-none text-[var(--text-primary)]">
                      {goal.name}
                    </h3>
                    <p className="text-sm text-[var(--text-muted)] mt-1 tnum">
                      {goal.targetDate
                        ? `Target ${formatShortDate(goal.targetDate)} · `
                        : ''}
                      {remaining > 0
                        ? `${formatMoney(remaining, currency)} to go`
                        : 'Goal reached'}
                    </p>
                    {goal.note && (
                      <p className="text-sm text-[var(--text-muted)] mt-0.5">{goal.note}</p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete savings goal ${goal.name}`}
                    onClick={() => {
                      deleteSavingsGoal(goal.id);
                      onFeedback(`Removed savings goal "${goal.name}".`);
                    }}
                    className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 tnum">
                    <span className="text-2xl leading-none text-[var(--text-primary)]">
                      {formatMoney(goal.currentAmount, currency)}
                    </span>
                    <span className="text-base text-[var(--text-muted)]">
                      of {formatMoney(goal.targetAmount, currency)}
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    label={`${goal.name} savings progress`}
                    accent={pct >= 100}
                    showBlocks
                    blockCount={14}
                  />
                </div>

                {/* Quick deposit / withdraw controls */}
                <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleAdjust(goal.id, goal.name, 1000)}
                  >
                    +{formatMoney(1000, currency)}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleAdjust(goal.id, goal.name, 5000)}
                  >
                    +{formatMoney(5000, currency)}
                  </Button>

                  <div className="flex items-center gap-1 flex-1 min-w-[160px]">
                    <input
                      type="number"
                      min="1"
                      step="100"
                      value={customAmounts[goal.id] ?? ''}
                      onChange={(e) =>
                        setCustomAmounts((prev) => ({
                          ...prev,
                          [goal.id]: e.target.value,
                        }))
                      }
                      placeholder={`Amount (${symbol})`}
                      aria-label={`Custom deposit or withdrawal for ${goal.name}`}
                      className="flex-1 min-w-0 min-h-[36px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
                    />
                    <Button
                      variant="primary"
                      size="icon"
                      aria-label={`Deposit custom amount to ${goal.name}`}
                      onClick={() => handleCustomSubmit(goal.id, goal.name, 1)}
                      className="min-h-[36px] min-w-[36px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label={`Withdraw custom amount from ${goal.name}`}
                      onClick={() => handleCustomSubmit(goal.id, goal.name, -1)}
                      className="min-h-[36px] min-w-[36px]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </TextmodeFrame>
  );
}
