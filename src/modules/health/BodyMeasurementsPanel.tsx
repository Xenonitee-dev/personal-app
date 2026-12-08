import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate, getTodayKey } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';

interface BodyMeasurementsPanelProps {
  onFeedback: (msg: string) => void;
}

export function BodyMeasurementsPanel({ onFeedback }: BodyMeasurementsPanelProps) {
  const { data, addBodyMeasurement, deleteBodyMeasurement } = useLifeStore();
  const measurements = [...data.health.measurements].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const [showAdd, setShowAdd] = useState(false);
  const [date, setDate] = useState(getTodayKey());
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [note, setNote] = useState('');

  const parseOpt = (val: string): number | null => {
    const n = Number.parseFloat(val);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number.parseFloat(weightKg);
    if (!Number.isFinite(w) || w <= 0) return;

    addBodyMeasurement({
      date: date || getTodayKey(),
      weightKg: w,
      waistCm: parseOpt(waistCm),
      chestCm: parseOpt(chestCm),
      armsCm: parseOpt(armsCm),
      hipsCm: parseOpt(hipsCm),
      bodyFatPct: parseOpt(bodyFatPct),
      note,
    });
    setWeightKg('');
    setWaistCm('');
    setChestCm('');
    setArmsCm('');
    setHipsCm('');
    setBodyFatPct('');
    setNote('');
    setShowAdd(false);
    onFeedback(`Logged body measurements (${w} kg).`);
  };

  const latest = measurements[0];

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="03"
        title="Body Measurements"
        meta={
          latest
            ? `Latest ${latest.weightKg} kg${latest.waistCm ? ` · Waist ${latest.waistCm} cm` : ''}`
            : 'No entries yet'
        }
        action={
          <Button
            variant={showAdd ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'Log check-in'}</span>
          </Button>
        }
      />

      {showAdd && (
        <form onSubmit={handleCreate} className="p-4 surface-subtle space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="m-date" className="block text-sm text-[var(--text-muted)]">
                Date
              </label>
              <input
                id="m-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-weight" className="block text-sm text-[var(--text-muted)]">
                Weight (kg)*
              </label>
              <input
                id="m-weight"
                type="number"
                step="0.1"
                min="1"
                autoFocus
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="71.5"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-waist" className="block text-sm text-[var(--text-muted)]">
                Waist (cm)
              </label>
              <input
                id="m-waist"
                type="number"
                step="0.1"
                min="1"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                placeholder="80.5"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-chest" className="block text-sm text-[var(--text-muted)]">
                Chest (cm)
              </label>
              <input
                id="m-chest"
                type="number"
                step="0.1"
                min="1"
                value={chestCm}
                onChange={(e) => setChestCm(e.target.value)}
                placeholder="99.0"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-arms" className="block text-sm text-[var(--text-muted)]">
                Arms (cm)
              </label>
              <input
                id="m-arms"
                type="number"
                step="0.1"
                min="1"
                value={armsCm}
                onChange={(e) => setArmsCm(e.target.value)}
                placeholder="35.4"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-hips" className="block text-sm text-[var(--text-muted)]">
                Hips (cm)
              </label>
              <input
                id="m-hips"
                type="number"
                step="0.1"
                min="1"
                value={hipsCm}
                onChange={(e) => setHipsCm(e.target.value)}
                placeholder="94.5"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-bf" className="block text-sm text-[var(--text-muted)]">
                Body Fat (%)
              </label>
              <input
                id="m-bf"
                type="number"
                step="0.1"
                min="1"
                max="70"
                value={bodyFatPct}
                onChange={(e) => setBodyFatPct(e.target.value)}
                placeholder="16.3"
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
              />
            </div>
            <div className="flex items-end">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="w-full min-h-[40px]"
                disabled={!weightKg}
              >
                Save check-in
              </Button>
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (e.g., Morning fasted check-in)"
            aria-label="Measurement note"
            className="w-full min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          />
        </form>
      )}

      {measurements.length === 0 ? (
        <p className="text-base text-[var(--text-muted)] py-4">
          No body measurements recorded yet. Log your first weight and measurements above.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {measurements.slice(0, 6).map((m) => {
            const extras = [
              m.waistCm ? `Waist ${m.waistCm} cm` : null,
              m.chestCm ? `Chest ${m.chestCm} cm` : null,
              m.armsCm ? `Arms ${m.armsCm} cm` : null,
              m.hipsCm ? `Hips ${m.hipsCm} cm` : null,
              m.bodyFatPct ? `BF ${m.bodyFatPct}%` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <li
                key={m.id}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-2xl leading-none text-[var(--text-primary)] tnum">
                      {m.weightKg} kg
                    </span>
                    <span className="text-sm text-[var(--text-muted)] tnum">
                      {formatShortDate(m.date)}
                    </span>
                  </div>
                  {extras && (
                    <p className="text-sm text-[var(--text-secondary)] tnum">{extras}</p>
                  )}
                  {m.note && (
                    <p className="text-sm text-[var(--text-muted)]">{m.note}</p>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete measurement from ${m.date}`}
                  onClick={() => {
                    deleteBodyMeasurement(m.id);
                    onFeedback(`Removed measurement from ${formatShortDate(m.date)}.`);
                  }}
                  className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </TextmodeFrame>
  );
}
