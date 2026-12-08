import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { CURRENCY_OPTIONS } from '../../types/life';

interface DataModalProps {
  open: boolean;
  onClose: () => void;
}

export function DataModal({ open, onClose }: DataModalProps) {
  const {
    data,
    setCurrency,
    setDailyPageGoal,
    exportDataJson,
    importDataJson,
    resetToSampleData,
    clearAllData,
  } = useLifeStore();

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const [busyAction, setBusyAction] = useState<'export' | 'import' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    setBusyAction('export');
    try {
      const json = await exportDataJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `anointed-backup-${getTodayKey()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMessage('Full IndexedDB backup (including covers & portfolio files) downloaded.');
    } catch {
      setStatusMessage('Could not export backup.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('import');
    try {
      const text = await file.text();
      const ok = await importDataJson(text);
      setStatusMessage(
        ok
          ? 'Backup and all embedded media restored successfully.'
          : 'Invalid backup file format.'
      );
    } catch {
      setStatusMessage('Could not read the selected file.');
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const totalPriorities = Object.values(data.prioritiesByDate).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const totalCheckIns = Object.keys(data.checkInsByDate).length;

  return (
    <Modal
      open={open}
      onClose={() => {
        setConfirmAction(null);
        setStatusMessage(null);
        onClose();
      }}
      title="Settings & Local Data"
      subtitle="Configure preferences and manage IndexedDB storage (data, covers, and portfolio files)."
    >
      <div className="space-y-5">
        {/* Currency Preference */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg text-[var(--text-secondary)]">Finance Currency</h3>
            <span className="text-sm text-[var(--text-muted)] tnum">
              Default: Philippine Peso (₱)
            </span>
          </div>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            role="radiogroup"
            aria-label="Select display currency"
          >
            {CURRENCY_OPTIONS.map((opt) => {
              const active = data.finance.currency === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setCurrency(opt.code);
                    setStatusMessage(`Currency set to ${opt.name} (${opt.symbol}).`);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 border text-left cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-1 leading-none">
                    <span className="text-xl tnum">{opt.symbol}</span>
                    <span
                      className={`text-sm tnum ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {opt.code}
                    </span>
                  </div>
                  <p
                    className={`text-xs truncate mt-1 ${
                      active ? 'text-[var(--invert-fg)]/80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {opt.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Reading Goal */}
        <div className="pt-4 border-t border-[var(--border-rule)] space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg text-[var(--text-secondary)]">Daily Reading Goal</h3>
            <span className="text-sm text-[var(--text-muted)] tnum">
              Shown on Dashboard & Reading
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              <input
                type="number"
                min={1}
                max={500}
                value={data.reading.dailyPageGoal}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(500, Math.round(Number(e.target.value) || 1)));
                  setDailyPageGoal(val);
                }}
                aria-label="Daily reading page goal"
                className="w-20 min-h-[40px] px-2.5 bg-transparent text-lg text-[var(--text-primary)] tnum"
              />
              <span className="px-2.5 text-sm text-[var(--text-muted)] border-l border-[var(--border-rule)]">
                pages / day
              </span>
            </div>
            {[15, 25, 40, 60].map((preset) => {
              const active = data.reading.dailyPageGoal === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDailyPageGoal(preset);
                    setStatusMessage(`Daily reading goal set to ${preset} pages.`);
                  }}
                  className={`min-h-[40px] px-3 border text-base tnum cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {preset}p
                </button>
              );
            })}
          </div>
        </div>

        {/* Inventory */}
        <div className="border border-[var(--border-strong)] grid grid-cols-4 divide-y divide-x divide-[var(--border-rule)] text-center">
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {data.goals.length + data.longTermGoals.length}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Goals</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {totalPriorities}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Focus</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {data.habits.length}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Habits</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {data.journalEntries.length + totalCheckIns}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Logs</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {data.timeBlocks.length}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Blocks</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--accent)] tnum">
              {data.inboxItems.length}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Inbox</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {data.reading.books.length}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Books</p>
          </div>
          <div className="p-2.5">
            <p className="text-2xl leading-none text-[var(--text-primary)] tnum">
              {data.skills.skills.length}
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Skills</p>
          </div>
        </div>

        {/* Backup / Restore */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg text-[var(--text-secondary)]">Backup & Restore</h3>
            <span className="text-xs text-[var(--text-muted)]">
              Includes IndexedDB covers & files
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleExport}
              disabled={busyAction !== null}
              className="w-full"
            >
              <Download className="w-4 h-4" />
              <span>{busyAction === 'export' ? 'Exporting...' : 'Export JSON'}</span>
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
              aria-label="Import JSON backup file"
            />
            <Button
              variant="secondary"
              size="md"
              onClick={() => fileInputRef.current?.click()}
              disabled={busyAction !== null}
              className="w-full"
            >
              <Upload className="w-4 h-4" />
              <span>{busyAction === 'import' ? 'Importing...' : 'Import JSON'}</span>
            </Button>
          </div>
        </div>

        {/* Reset / Clear */}
        <div className="pt-4 border-t border-[var(--border-rule)] space-y-3">
          <h3 className="text-lg text-[var(--text-secondary)]">Workspace Reset</h3>

          {confirmAction ? (
            <div className="p-3.5 surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-base text-[var(--text-primary)] leading-tight">
                {confirmAction === 'reset'
                  ? 'Replace current data with fresh sample entries?'
                  : 'Permanently clear all goals, habits, books, skills, and saved media?'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => setConfirmAction(null)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (confirmAction === 'reset') {
                      resetToSampleData();
                      setStatusMessage('Sample data restored.');
                    } else {
                      clearAllData();
                      setStatusMessage('All local data cleared.');
                    }
                    setConfirmAction(null);
                  }}
                >
                  Confirm
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setConfirmAction('reset')}
                className="w-full"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Load sample data</span>
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={() => setConfirmAction('clear')}
                className="w-full"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear all data</span>
              </Button>
            </div>
          )}
        </div>

        {statusMessage && (
          <p
            role="status"
            className="text-base text-[var(--invert-fg)] bg-[var(--invert-bg)] px-3 py-2"
          >
            {statusMessage}
          </p>
        )}
      </div>
    </Modal>
  );
}
