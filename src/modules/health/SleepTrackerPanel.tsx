import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Moon, Trash2 } from 'lucide-react';
import {
  DAY_LABELS,
  SLEEP_QUALITY_SCALE,
  type SleepQuality,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { computeSleepHours } from '../../storage/healthStore';
import { formatShortDate, getLastNDays, parseDateKey } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_BASE, TRANSITION_FAST } from '../../design/motion';

interface SleepTrackerPanelProps {
  dateKey: string;
  onSelectDate: (dk: string) => void;
  onFeedback: (msg: string) => void;
}

export function SleepTrackerPanel({
  dateKey,
  onSelectDate,
  onFeedback,
}: SleepTrackerPanelProps) {
  const { data, saveSleepLog, deleteSleepLog } = useLifeStore();
  const existing = data.health.sleepByDate[dateKey];

  const [bedtime, setBedtime] = useState(existing?.bedtime ?? '23:00');
  const [wakeTime, setWakeTime] = useState(existing?.wakeTime ?? '06:30');
  const [hours, setHours] = useState(
    existing ? String(existing.hours) : String(computeSleepHours('23:00', '06:30'))
  );
  const [quality, setQuality] = useState<SleepQuality>(existing?.quality ?? 4);
  const [note, setNote] = useState(existing?.note ?? '');

  useEffect(() => {
    const log = data.health.sleepByDate[dateKey];
    if (log) {
      setBedtime(log.bedtime);
      setWakeTime(log.wakeTime);
      setHours(String(log.hours));
      setQuality(log.quality);
      setNote(log.note);
    } else {
      setBedtime('23:00');
      setWakeTime('06:30');
      setHours(String(computeSleepHours('23:00', '06:30')));
      setQuality(4);
      setNote('');
    }
  }, [dateKey, data.health.sleepByDate]);

  const last7Days = useMemo(() => getLastNDays(dateKey, 7), [dateKey]);
  const logged7 = last7Days
    .map((dk) => data.health.sleepByDate[dk])
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const avgHours =
    logged7.length > 0
      ? Math.round((logged7.reduce((s, item) => s + item.hours, 0) / logged7.length) * 10) /
        10
      : 0;

  const handleTimeChange = (nextBed: string, nextWake: string) => {
    setBedtime(nextBed);
    setWakeTime(nextWake);
    if (nextBed && nextWake) {
      setHours(String(computeSleepHours(nextBed, nextWake)));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedHours = Number.parseFloat(hours);
    if (!Number.isFinite(parsedHours) || parsedHours <= 0) return;

    saveSleepLog({
      date: dateKey,
      bedtime,
      wakeTime,
      hours: parsedHours,
      quality,
      note,
    });
    onFeedback(`Saved sleep log for ${formatShortDate(dateKey)} (${parsedHours} hrs).`);
  };

  return (
    <TextmodeFrame className="p-5 flex flex-col justify-between gap-4">
      <SectionHeader
        index="05"
        title="Sleep Tracking"
        meta={avgHours > 0 ? `7-day avg ${avgHours} hrs` : 'No logs yet'}
        action={
          existing ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Clear sleep log for ${dateKey}`}
              onClick={() => {
                deleteSleepLog(dateKey);
                onFeedback(`Cleared sleep log for ${formatShortDate(dateKey)}.`);
              }}
              className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          ) : undefined
        }
      />

      {/* 7-Day Sleep Bar Strip */}
      <div className="grid grid-cols-7 gap-1.5 items-end h-[112px] pt-2 pb-1 border-b border-[var(--border-hairline)]">
        {last7Days.map((dk) => {
          const log = data.health.sleepByDate[dk];
          const dayLabel = DAY_LABELS[parseDateKey(dk).getDay()].slice(0, 2);
          const ratio = log ? Math.max(0.08, Math.min(1, log.hours / 10)) : 0;
          const isSelected = dk === dateKey;

          return (
            <button
              key={dk}
              type="button"
              onClick={() => onSelectDate(dk)}
              aria-pressed={isSelected}
              aria-label={`${formatShortDate(dk)}: ${log ? `${log.hours} hours sleep` : 'no sleep logged'}`}
              className={`h-full flex flex-col items-center justify-end gap-1 p-1 cursor-pointer interactive-transition ${
                isSelected
                  ? 'bg-[var(--bg-subtle)] outline-1 outline-[var(--border-strong)]'
                  : 'hover:bg-[var(--bg-subtle)]/60'
              }`}
            >
              <span className="text-xs text-[var(--text-muted)] tnum leading-none">
                {log ? `${log.hours}h` : '—'}
              </span>
              <div className="w-full flex-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-end overflow-hidden">
                {log && (
                  <motion.div
                    initial={false}
                    animate={{ scaleY: ratio }}
                    transition={TRANSITION_BASE}
                    className={`w-full h-full origin-bottom ${
                      log.hours >= 7
                        ? 'bg-[var(--cat-health)]'
                        : 'bg-[var(--accent)]'
                    }`}
                  />
                )}
              </div>
              <span
                className={`text-xs leading-none ${
                  isSelected ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {dayLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sleep Entry Form */}
      <form onSubmit={handleSave} className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <label htmlFor="slp-bed" className="block text-sm text-[var(--text-muted)]">
              Bedtime
            </label>
            <input
              id="slp-bed"
              type="time"
              value={bedtime}
              onChange={(e) => handleTimeChange(e.target.value, wakeTime)}
              className="w-full min-h-[40px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="slp-wake" className="block text-sm text-[var(--text-muted)]">
              Wake Time
            </label>
            <input
              id="slp-wake"
              type="time"
              value={wakeTime}
              onChange={(e) => handleTimeChange(bedtime, e.target.value)}
              className="w-full min-h-[40px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="slp-hrs" className="block text-sm text-[var(--text-muted)]">
              Hours
            </label>
            <input
              id="slp-hrs"
              type="number"
              step="0.1"
              min="0.5"
              max="24"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full min-h-[40px] px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Quality Selector */}
        <div className="space-y-1">
          <span className="block text-sm text-[var(--text-muted)]">Sleep Quality</span>
          <div
            className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Sleep quality"
          >
            {SLEEP_QUALITY_SCALE.map((q) => {
              const active = quality === q.level;
              return (
                <motion.button
                  key={q.level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => setQuality(q.level)}
                  className={`min-h-[36px] px-1 text-xs sm:text-sm leading-none cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {q.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Sleep note (e.g., No caffeine after 2 PM)"
            aria-label="Sleep note"
            className="flex-1 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          />
          <Button type="submit" variant="primary" size="sm" className="min-h-[38px]">
            {existing ? <Check className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{existing ? 'Update sleep' : 'Save sleep'}</span>
          </Button>
        </div>
      </form>
    </TextmodeFrame>
  );
}
