import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  computeNetWorthSummary,
  formatMoney,
  getCurrencySymbol,
} from '../../storage/financeStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';

interface NetWorthPanelProps {
  onFeedback: (msg: string) => void;
}

export function NetWorthPanel({ onFeedback }: NetWorthPanelProps) {
  const {
    data,
    addNetWorthAccount,
    updateNetWorthAccount,
    deleteNetWorthAccount,
  } = useLifeStore();

  const { finance } = data;
  const { currency } = finance;
  const symbol = getCurrencySymbol(currency);
  const summary = computeNetWorthSummary(finance);

  const [showAdd, setShowAdd] = useState(false);
  const [kind, setKind] = useState<'asset' | 'liability'>('asset');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Cash');
  const [balance, setBalance] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBalance, setEditBalance] = useState('');

  const assetAccounts = finance.netWorthAccounts.filter((a) => a.kind === 'asset');
  const liabilityAccounts = finance.netWorthAccounts.filter(
    (a) => a.kind === 'liability'
  );

  const grossVolume = summary.totalAssets + summary.totalLiabilities;
  const assetRatioPct =
    grossVolume > 0 ? Math.round((summary.totalAssets / grossVolume) * 100) : 100;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const bal = Number.parseFloat(balance);
    if (!trimmed || !Number.isFinite(bal) || bal < 0) return;

    addNetWorthAccount({ name: trimmed, kind, category, balance: bal });
    setName('');
    setBalance('');
    setShowAdd(false);
    onFeedback(`Added ${kind} "${trimmed}".`);
  };

  return (
    <TextmodeFrame className="p-5 space-y-5">
      <SectionHeader
        index="08"
        title="Net Worth Snapshot"
        meta={`Assets minus liabilities · Synced live with savings & debts`}
        action={
          <Button
            variant={showAdd ? 'ghost' : 'primary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'Add account'}</span>
          </Button>
        }
      />

      {/* Top Net Worth Numbers */}
      <div className="border border-[var(--border-strong)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-rule)]">
        <div className="p-4">
          <p className="text-base text-[var(--text-muted)]">Total Assets</p>
          <p className="text-3xl leading-none text-[var(--success)] tnum mt-1.5">
            {formatMoney(summary.totalAssets, currency)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-base text-[var(--text-muted)]">Total Liabilities</p>
          <p className="text-3xl leading-none text-[var(--accent)] tnum mt-1.5">
            {formatMoney(summary.totalLiabilities, currency)}
          </p>
        </div>
        <div className="p-4 bg-[var(--bg-subtle)]/50">
          <p className="text-base text-[var(--text-muted)]">Net Worth</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {formatMoney(summary.netWorth, currency)}
          </p>
        </div>
      </div>

      {/* Asset vs Liability Ratio */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-sm text-[var(--text-muted)] tnum">
          <span>Assets share ({assetRatioPct}%)</span>
          <span>Liabilities share ({100 - assetRatioPct}%)</span>
        </div>
        <ProgressBar
          value={assetRatioPct}
          label="Assets to liabilities ratio"
          showBlocks
          blockCount={16}
        />
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="p-4 surface-subtle space-y-3">
          <div className="grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
            <button
              type="button"
              onClick={() => {
                setKind('asset');
                setCategory('Cash');
              }}
              className={`min-h-[38px] text-base leading-none cursor-pointer interactive-transition ${
                kind === 'asset'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Asset (+)
            </button>
            <button
              type="button"
              onClick={() => {
                setKind('liability');
                setCategory('Loan');
              }}
              className={`min-h-[38px] text-base leading-none cursor-pointer interactive-transition ${
                kind === 'liability'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Liability (-)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                kind === 'asset'
                  ? 'e.g., Checking Bank, Stocks, MP2'
                  : 'e.g., Mortgage, Personal Loan'
              }
              aria-label="Account name"
              className="sm:col-span-5 min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              aria-label="Account category"
              className="sm:col-span-3 min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
            <input
              type="number"
              min="0"
              step="100"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder={`Balance (${symbol})`}
              aria-label="Account balance"
              className="sm:col-span-2 min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="sm:col-span-2 min-h-[40px]"
              disabled={!name.trim() || !balance}
            >
              Save
            </Button>
          </div>
        </form>
      )}

      {/* Assets & Liabilities Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Assets */}
        <div className="space-y-2">
          <h3 className="text-lg text-[var(--text-secondary)] pb-1.5 border-b border-[var(--border-rule)]">
            Assets
          </h3>
          <ul className="divide-y divide-[var(--border-hairline)]">
            <li className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg text-[var(--text-primary)] leading-tight">
                  Savings Goals Total
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Synced live · {finance.savingsGoals.length} goals
                </p>
              </div>
              <span className="text-lg text-[var(--success)] tnum shrink-0">
                {formatMoney(summary.savingsTotal, currency)}
              </span>
            </li>

            {assetAccounts.map((acc) => (
              <li key={acc.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-lg text-[var(--text-primary)] leading-tight truncate">
                    {acc.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{acc.category}</p>
                </div>

                {editingId === acc.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={editBalance}
                      onChange={(e) => setEditBalance(e.target.value)}
                      autoFocus
                      aria-label={`Update balance for ${acc.name}`}
                      className="w-28 min-h-[34px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
                    />
                    <Button
                      variant="primary"
                      size="icon"
                      aria-label="Save balance"
                      onClick={() => {
                        const val = Number.parseFloat(editBalance);
                        if (Number.isFinite(val) && val >= 0) {
                          updateNetWorthAccount(acc.id, { ...acc, balance: val });
                          onFeedback(`Updated "${acc.name}" balance.`);
                        }
                        setEditingId(null);
                      }}
                      className="min-h-[34px] min-w-[34px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Cancel balance edit"
                      onClick={() => setEditingId(null)}
                      className="min-h-[34px] min-w-[34px]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-lg text-[var(--text-primary)] tnum mr-1">
                      {formatMoney(acc.balance, currency)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${acc.name} balance`}
                      onClick={() => {
                        setEditingId(acc.id);
                        setEditBalance(String(acc.balance));
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${acc.name}`}
                      onClick={() => {
                        deleteNetWorthAccount(acc.id);
                        onFeedback(`Removed "${acc.name}".`);
                      }}
                      className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Liabilities */}
        <div className="space-y-2">
          <h3 className="text-lg text-[var(--text-secondary)] pb-1.5 border-b border-[var(--border-rule)]">
            Liabilities
          </h3>
          <ul className="divide-y divide-[var(--border-hairline)]">
            <li className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg text-[var(--text-primary)] leading-tight">
                  Tracked Debts Total
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Synced live · {finance.debts.length} debt accounts
                </p>
              </div>
              <span className="text-lg text-[var(--accent)] tnum shrink-0">
                {formatMoney(summary.trackedDebts, currency)}
              </span>
            </li>

            {liabilityAccounts.map((acc) => (
              <li key={acc.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-lg text-[var(--text-primary)] leading-tight truncate">
                    {acc.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{acc.category}</p>
                </div>

                {editingId === acc.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={editBalance}
                      onChange={(e) => setEditBalance(e.target.value)}
                      autoFocus
                      aria-label={`Update balance for ${acc.name}`}
                      className="w-28 min-h-[34px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
                    />
                    <Button
                      variant="primary"
                      size="icon"
                      aria-label="Save balance"
                      onClick={() => {
                        const val = Number.parseFloat(editBalance);
                        if (Number.isFinite(val) && val >= 0) {
                          updateNetWorthAccount(acc.id, { ...acc, balance: val });
                          onFeedback(`Updated "${acc.name}" balance.`);
                        }
                        setEditingId(null);
                      }}
                      className="min-h-[34px] min-w-[34px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Cancel balance edit"
                      onClick={() => setEditingId(null)}
                      className="min-h-[34px] min-w-[34px]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-lg text-[var(--accent)] tnum mr-1">
                      {formatMoney(acc.balance, currency)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${acc.name} balance`}
                      onClick={() => {
                        setEditingId(acc.id);
                        setEditBalance(String(acc.balance));
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${acc.name}`}
                      onClick={() => {
                        deleteNetWorthAccount(acc.id);
                        onFeedback(`Removed "${acc.name}".`);
                      }}
                      className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </TextmodeFrame>
  );
}
