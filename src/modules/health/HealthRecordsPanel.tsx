import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  CalendarDays,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  HEALTH_RECORD_KINDS,
  type HealthRecord,
  type HealthRecordKind,
  type HealthReminderFrequency,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getHealthFrequencyLabel } from '../../storage/healthStore';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface HealthRecordsPanelProps {
  dateKey: string;
  onNavigateCalendar: () => void;
  onFeedback: (msg: string) => void;
}

export function HealthRecordsPanel({
  dateKey,
  onNavigateCalendar,
  onFeedback,
}: HealthRecordsPanelProps) {
  const {
    data,
    addHealthRecord,
    updateHealthRecord,
    toggleHealthRecordDate,
    toggleHealthRecordCalendar,
    deleteHealthRecord,
  } = useLifeStore();

  const [kindFilter, setKindFilter] = useState<'all' | HealthRecordKind>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [kind, setKind] = useState<HealthRecordKind>('appointment');
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [details, setDetails] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [time, setTime] = useState('09:00');
  const [frequency, setFrequency] = useState<HealthReminderFrequency>('once');
  const [showOnCalendar, setShowOnCalendar] = useState(true);
  const [note, setNote] = useState('');

  const filteredRecords = useMemo(() => {
    return [...data.health.records]
      .filter((r) => kindFilter === 'all' || r.kind === kindFilter)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [data.health.records, kindFilter]);

  const calendarCount = data.health.records.filter((r) => r.showOnCalendar).length;

  const resetForm = () => {
    setEditingId(null);
    setKind('appointment');
    setTitle('');
    setProvider('');
    setDetails('');
    setDate(getTodayKey());
    setTime('09:00');
    setFrequency('once');
    setShowOnCalendar(true);
    setNote('');
  };

  const openEdit = (rec: HealthRecord) => {
    setEditingId(rec.id);
    setKind(rec.kind);
    setTitle(rec.title);
    setProvider(rec.provider);
    setDetails(rec.details);
    setDate(rec.date);
    setTime(rec.time);
    setFrequency(rec.frequency);
    setShowOnCalendar(rec.showOnCalendar);
    setNote(rec.note);
    setShowForm(true);
  };

  const handleKindPreset = (nextKind: HealthRecordKind) => {
    setKind(nextKind);
    if (!editingId) {
      if (nextKind === 'medication') setFrequency('daily');
      else if (nextKind === 'checkup' || nextKind === 'vaccination') setFrequency('yearly');
      else setFrequency('once');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !date) return;

    if (editingId) {
      updateHealthRecord(editingId, {
        kind,
        title: trimmed,
        provider,
        details,
        date,
        time,
        frequency,
        showOnCalendar,
        note,
      });
      onFeedback(`Updated health record "${trimmed}".`);
    } else {
      addHealthRecord({
        kind,
        title: trimmed,
        provider,
        details,
        date,
        time,
        frequency,
        showOnCalendar,
        note,
      });
      onFeedback(
        `Saved "${trimmed}"${showOnCalendar ? ' — reminder synced to Calendar.' : '.'}`
      );
    }

    resetForm();
    setShowForm(false);
  };

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="08"
        title="Health Records & Reminders"
        meta={`${data.health.records.length} records · ${calendarCount} on Calendar`}
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={onNavigateCalendar}>
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Calendar</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant={showForm ? 'ghost' : 'primary'}
              size="sm"
              onClick={() => {
                if (showForm) {
                  resetForm();
                  setShowForm(false);
                } else {
                  resetForm();
                  setShowForm(true);
                }
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showForm ? 'Close' : 'Add record'}</span>
            </Button>
          </div>
        }
      />

      {/* Category Filter */}
      <div
        className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[var(--border-hairline)]"
        role="group"
        aria-label="Filter health records by type"
      >
        <motion.button
          type="button"
          whileTap={TAP_PRESS}
          transition={TRANSITION_FAST}
          aria-pressed={kindFilter === 'all'}
          onClick={() => setKindFilter('all')}
          className={`min-h-[34px] px-3 text-base leading-none border cursor-pointer interactive-transition ${
            kindFilter === 'all'
              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          All ({data.health.records.length})
        </motion.button>
        {HEALTH_RECORD_KINDS.map((k) => {
          const active = kindFilter === k.id;
          const count = data.health.records.filter((r) => r.kind === k.id).length;
          return (
            <motion.button
              key={k.id}
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              aria-pressed={active}
              onClick={() => setKindFilter(k.id)}
              className={`min-h-[34px] px-3 text-base leading-none border cursor-pointer interactive-transition ${
                active
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {k.label} ({count})
            </motion.button>
          );
        })}
      </div>

      {/* Add / Edit Record Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="p-4 surface-subtle space-y-3">
          <div
            className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-x divide-y sm:divide-y-0 divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Health record category"
          >
            {HEALTH_RECORD_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={kind === k.id}
                onClick={() => handleKindPreset(k.id)}
                className={`min-h-[38px] px-2 text-sm sm:text-base leading-none cursor-pointer interactive-transition ${
                  kind === k.id
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {k.shortLabel}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'medication'
                  ? 'e.g., Vitamin D3 + Omega-3'
                  : kind === 'vaccination'
                    ? 'e.g., Annual Flu Shot, Tdap Booster'
                    : kind === 'checkup'
                      ? 'e.g., Annual Physical & Blood Panel'
                      : 'e.g., Dental Cleaning, Eye Exam'
              }
              aria-label="Health record title"
              className="min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="Doctor, clinic, or brand (optional)"
              aria-label="Doctor, clinic, or brand"
              className="min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Dosage, tests, or lot details"
              aria-label="Record details or dosage"
              className="sm:col-span-5 min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Reminder or scheduled date"
              className="sm:col-span-3 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label="Reminder time"
              className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
            />
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as HealthReminderFrequency)}
              aria-label="Reminder frequency"
              className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            >
              <option value="once">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={showOnCalendar}
                onChange={() => setShowOnCalendar((v) => !v)}
                ariaLabel="Show reminder on Calendar"
                accent
              />
              <span className="text-base text-[var(--text-secondary)]">
                Show reminder on Calendar
              </span>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:max-w-md justify-end">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Preparation note..."
                aria-label="Health record note"
                className="flex-1 min-w-0 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!title.trim() || !date}
              >
                {editingId ? 'Save' : 'Add record'}
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Records List */}
      {filteredRecords.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            No health records in this category yet.
          </p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Add appointments, daily medications/supplements, checkups, or vaccinations to sync reminders to your Calendar.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {filteredRecords.map((rec) => {
            const checkDate = rec.frequency === 'once' ? rec.date : dateKey;
            const isDone = rec.completedDates.includes(checkDate);
            const kindMeta =
              HEALTH_RECORD_KINDS.find((k) => k.id === rec.kind) ?? HEALTH_RECORD_KINDS[0];

            return (
              <li
                key={rec.id}
                className="py-3.5 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Checkbox
                    checked={isDone}
                    onChange={() => {
                      toggleHealthRecordDate(rec.id, checkDate);
                      onFeedback(
                        isDone
                          ? `Marked "${rec.title}" pending.`
                          : `Marked "${rec.title}" ${
                              rec.kind === 'medication' ? 'taken' : 'completed'
                            } (${formatShortDate(checkDate)}).`
                      );
                    }}
                    ariaLabel={`Mark ${rec.title} ${
                      rec.kind === 'medication' ? 'taken' : 'completed'
                    }`}
                    accent
                  />

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 text-sm text-[var(--text-muted)] tnum">
                      <span className="text-[var(--cat-health)]">{kindMeta.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {formatShortDate(rec.date)}
                        {rec.time ? ` ${rec.time}` : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getHealthFrequencyLabel(rec)}</span>
                      {rec.showOnCalendar && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--text-secondary)]">On Calendar</span>
                        </>
                      )}
                    </div>

                    <p
                      className={`text-xl leading-tight ${
                        isDone
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {rec.title}
                    </p>

                    {(rec.provider || rec.details) && (
                      <p className="text-base text-[var(--text-secondary)]">
                        {[rec.provider, rec.details].filter(Boolean).join(' · ')}
                      </p>
                    )}

                    {rec.note && (
                      <p className="text-sm text-[var(--text-muted)]">{rec.note}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={
                      rec.showOnCalendar
                        ? `Hide ${rec.title} from Calendar`
                        : `Show ${rec.title} on Calendar`
                    }
                    title={
                      rec.showOnCalendar
                        ? 'Showing on Calendar (click to hide)'
                        : 'Hidden from Calendar (click to show)'
                    }
                    onClick={() => {
                      toggleHealthRecordCalendar(rec.id);
                      onFeedback(
                        rec.showOnCalendar
                          ? `Hid "${rec.title}" from Calendar.`
                          : `Synced "${rec.title}" reminder to Calendar.`
                      );
                    }}
                  >
                    {rec.showOnCalendar ? (
                      <Eye className="w-3.5 h-3.5 text-[var(--cat-health)]" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${rec.title}`}
                    onClick={() => openEdit(rec)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${rec.title}`}
                    onClick={() => {
                      deleteHealthRecord(rec.id);
                      onFeedback(`Deleted health record "${rec.title}".`);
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
  );
}
