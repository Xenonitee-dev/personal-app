import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { TimeBlock } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  formatShortDate,
  minutesToTime,
  shiftDateKey,
  timeToMinutes,
} from '../../storage/localStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { getCategoryStyle } from './calendarHelpers';

interface MoveBlockModalProps {
  open: boolean;
  onClose: () => void;
  block: TimeBlock | null;
  fromDateKey: string;
  onMoved?: (message: string) => void;
}

export function MoveBlockModal({
  open,
  onClose,
  block,
  fromDateKey,
  onMoved,
}: MoveBlockModalProps) {
  const { moveTimeBlockOccurrence } = useLifeStore();

  const [toDate, setToDate] = useState(fromDateKey);
  const [toStart, setToStart] = useState('10:00');
  const [toEnd, setToEnd] = useState('11:00');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !block) return;
    setError(null);
    setToDate(fromDateKey);
    const startMins = timeToMinutes(block.startTime);
    const duration = Math.max(15, timeToMinutes(block.endTime) - startMins);
    // Default suggestion: +1 hour if fits today, otherwise tomorrow at same time
    if (startMins + 60 + duration <= 23 * 60 + 55) {
      setToStart(minutesToTime(startMins + 60));
      setToEnd(minutesToTime(startMins + 60 + duration));
    } else {
      setToDate(shiftDateKey(fromDateKey, 1));
      setToStart(block.startTime);
      setToEnd(block.endTime);
    }
  }, [open, block, fromDateKey]);

  if (!block) return null;

  const duration = Math.max(15, timeToMinutes(block.endTime) - timeToMinutes(block.startTime));
  const catStyle = getCategoryStyle(block.category);

  const handleStartChange = (nextStart: string) => {
    setToStart(nextStart);
    const nextStartMins = timeToMinutes(nextStart);
    setToEnd(minutesToTime(nextStartMins + duration));
    if (error) setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toDate) {
      setError('Choose a target date.');
      return;
    }
    if (timeToMinutes(toEnd) <= timeToMinutes(toStart)) {
      setError('End time must be after start time.');
      return;
    }
    if (
      toDate === fromDateKey &&
      toStart === block.startTime &&
      toEnd === block.endTime
    ) {
      setError('Pick a different date or time to move this block.');
      return;
    }

    moveTimeBlockOccurrence(block.id, fromDateKey, toDate, toStart, toEnd);
    onMoved?.(
      `Moved "${block.title}" to ${formatShortDate(toDate)} · ${toStart}–${toEnd}.`
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Move Time Block"
      subtitle="Marks this occurrence as moved and places a new block in the target slot."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Source Summary */}
        <div className="p-3.5 surface-subtle space-y-1">
          <div className="flex items-center gap-2 text-base text-[var(--text-muted)]">
            <span aria-hidden="true" className={`w-2.5 h-2.5 shrink-0 ${catStyle.swatchBg}`} />
            <span>{catStyle.label}</span>
            <span aria-hidden="true">·</span>
            <span className="tnum">
              {formatShortDate(fromDateKey)} · {block.startTime}–{block.endTime}
            </span>
          </div>
          <p className="text-xl text-[var(--text-primary)] leading-tight">{block.title}</p>
        </div>

        {/* Quick date shortcuts */}
        <div className="space-y-1.5">
          <span className="block text-base text-[var(--text-muted)]">Quick destination</span>
          <div className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
            {[
              { label: 'Same day', date: fromDateKey },
              { label: 'Tomorrow', date: shiftDateKey(fromDateKey, 1) },
              { label: '+1 week', date: shiftDateKey(fromDateKey, 7) },
            ].map((preset) => {
              const active = toDate === preset.date;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setToDate(preset.date);
                    if (error) setError(null);
                  }}
                  className={`min-h-[40px] px-2 text-base leading-none cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Date & Time */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="mv-date" className="block text-lg text-[var(--text-secondary)]">
              New Date
            </label>
            <input
              id="mv-date"
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                if (error) setError(null);
              }}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mv-start" className="block text-lg text-[var(--text-secondary)]">
              New Start
            </label>
            <input
              id="mv-start"
              type="time"
              value={toStart}
              onChange={(e) => handleStartChange(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mv-end" className="block text-lg text-[var(--text-secondary)]">
              New End
            </label>
            <input
              id="mv-end"
              type="time"
              value={toEnd}
              onChange={(e) => {
                setToEnd(e.target.value);
                if (error) setError(null);
              }}
              className="w-full min-h-[44px] px-3 py-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="text-base text-[var(--accent-fg)] bg-[var(--accent)] px-3 py-2"
          >
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" type="submit">
            <span>Move block</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
