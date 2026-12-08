import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MEAL_TYPES, type MealType } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';

interface MealNotesPanelProps {
  dateKey: string;
  onFeedback: (msg: string) => void;
}

export function MealNotesPanel({ dateKey, onFeedback }: MealNotesPanelProps) {
  const { data, addMealNote, deleteMealNote } = useLifeStore();

  const dayMeals = useMemo(
    () =>
      data.health.mealNotes
        .filter((m) => m.date === dateKey)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [data.health.mealNotes, dateKey]
  );

  const totalCalories = dayMeals.reduce((s, m) => s + (m.calories ?? 0), 0);
  const totalProtein = dayMeals.reduce((s, m) => s + (m.proteinG ?? 0), 0);

  const [showAdd, setShowAdd] = useState(false);
  const [mealType, setMealType] = useState<MealType>('Lunch');
  const [time, setTime] = useState('12:30');
  const [title, setTitle] = useState('');
  const [calories, setCalories] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [note, setNote] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const cal = calories ? Number.parseInt(calories, 10) : null;
    const prot = proteinG ? Number.parseInt(proteinG, 10) : null;

    addMealNote({
      date: dateKey,
      mealType,
      time: time || '12:00',
      title: trimmed,
      calories: cal !== null && Number.isFinite(cal) ? cal : null,
      proteinG: prot !== null && Number.isFinite(prot) ? prot : null,
      note,
    });
    setTitle('');
    setCalories('');
    setProteinG('');
    setNote('');
    setShowAdd(false);
    onFeedback(`Logged ${mealType.toLowerCase()} note for ${formatShortDate(dateKey)}.`);
  };

  const summaryParts = [
    `${dayMeals.length} meal${dayMeals.length === 1 ? '' : 's'}`,
    totalCalories > 0 ? `${totalCalories.toLocaleString()} kcal` : null,
    totalProtein > 0 ? `${totalProtein}g protein` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <TextmodeFrame className="p-5 space-y-4">
      <SectionHeader
        index="06"
        title="Meal Notes"
        meta={summaryParts}
        action={
          <Button
            variant={showAdd ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAdd ? 'Close' : 'Add meal'}</span>
          </Button>
        }
      />

      {showAdd && (
        <form onSubmit={handleAdd} className="p-4 surface-subtle space-y-3">
          <div
            className="grid grid-cols-4 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Meal type"
          >
            {MEAL_TYPES.map((mt) => (
              <button
                key={mt}
                type="button"
                role="radio"
                aria-checked={mealType === mt}
                onClick={() => setMealType(mt)}
                className={`min-h-[38px] text-sm sm:text-base leading-none cursor-pointer interactive-transition ${
                  mealType === mt
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {mt}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What did you eat? (e.g., Salmon bowl with greens)"
              aria-label="Meal description"
              className="sm:col-span-6 min-h-[40px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-base text-[var(--text-primary)]"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label="Meal time"
              className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
            />
            <input
              type="number"
              min="0"
              step="10"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              placeholder="kcal"
              aria-label="Estimated calories"
              className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
            />
            <input
              type="number"
              min="0"
              step="1"
              value={proteinG}
              onChange={(e) => setProteinG(e.target.value)}
              placeholder="Protein (g)"
              aria-label="Estimated protein in grams"
              className="sm:col-span-2 min-h-[40px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Energy / digestion note (optional)"
              aria-label="Meal note"
              className="flex-1 min-h-[38px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
            <Button type="submit" variant="primary" size="sm" disabled={!title.trim()}>
              Save meal
            </Button>
          </div>
        </form>
      )}

      {dayMeals.length === 0 ? (
        <div className="py-7 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            No meal notes recorded for {formatShortDate(dateKey)}.
          </p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            Capture meals, protein, or how food affected your energy.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {dayMeals.map((m) => {
            const metaText = [
              m.mealType,
              m.time,
              m.calories ? `${m.calories} kcal` : null,
              m.proteinG ? `${m.proteinG}g protein` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <li
                key={m.id}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm text-[var(--text-muted)] tnum">{metaText}</p>
                  <p className="text-xl leading-tight text-[var(--text-primary)]">
                    {m.title}
                  </p>
                  {m.note && (
                    <p className="text-sm text-[var(--text-muted)]">{m.note}</p>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete meal ${m.title}`}
                  onClick={() => {
                    deleteMealNote(m.id);
                    onFeedback(`Removed meal note "${m.title}".`);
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
