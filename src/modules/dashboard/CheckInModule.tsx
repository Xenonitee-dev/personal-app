import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { ENERGY_SCALE, MOOD_SCALE, type EnergyLevel, type MoodLevel } from '../../types/life';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

export function CheckInModule() {
  const { data, selectedDate, saveCheckIn } = useLifeStore();
  const existing = data.checkInsByDate[selectedDate];

  const [mood, setMood] = useState<MoodLevel>(existing?.mood ?? 3);
  const [energy, setEnergy] = useState<EnergyLevel>(existing?.energy ?? 3);
  const [note, setNote] = useState<string>(existing?.note ?? '');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setMood(existing?.mood ?? 3);
    setEnergy(existing?.energy ?? 3);
    setNote(existing?.note ?? '');
  }, [selectedDate, existing?.date, existing?.mood, existing?.energy, existing?.note]);

  useEffect(() => {
    setJustSaved(false);
  }, [selectedDate]);

  const handleSelectMood = (nextMood: MoodLevel) => {
    setMood(nextMood);
    saveCheckIn({ date: selectedDate, mood: nextMood, energy, note });
    setJustSaved(true);
  };

  const handleSelectEnergy = (nextEnergy: EnergyLevel) => {
    setEnergy(nextEnergy);
    saveCheckIn({ date: selectedDate, mood, energy: nextEnergy, note });
    setJustSaved(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    saveCheckIn({ date: selectedDate, mood, energy, note: note.trim() });
    setJustSaved(true);
  };

  const activeMood = MOOD_SCALE.find((m) => m.level === mood)!;
  const activeEnergy = ENERGY_SCALE.find((e) => e.level === energy)!;

  return (
    <TextmodeFrame className="p-5 flex flex-col">
      <SectionHeader
        index="04"
        title="Mood & Energy"
        meta={
          justSaved
            ? 'Saved'
            : existing
              ? `${activeMood.label} · ${energy}/5`
              : 'Not logged'
        }
      />

      {/* Mood Selector */}
      <div className="mb-5">
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <span className="text-lg text-[var(--text-secondary)]">Mood</span>
          <span className="text-base text-[var(--text-muted)]">
            {activeMood.label} · {activeMood.description}
          </span>
        </div>
        <div
          className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Select mood"
        >
          {MOOD_SCALE.map((item) => {
            const active = mood === item.level && Boolean(existing || justSaved);
            const selected = mood === item.level;
            return (
              <motion.button
                key={item.level}
                type="button"
                role="radio"
                aria-checked={selected}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => handleSelectMood(item.level)}
                className={`min-h-[58px] px-1 py-2 flex flex-col items-center justify-center gap-1 cursor-pointer interactive-transition ${
                  selected && active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : selected
                      ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                <span className="text-base leading-none">{item.glyph}</span>
                <span className="text-base leading-none">{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Energy Meter */}
      <div className="mb-5">
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <span className="text-lg text-[var(--text-secondary)]">Energy</span>
          <span className="text-base text-[var(--text-muted)] tnum">
            {energy}/5 · {activeEnergy.label}
          </span>
        </div>
        <div
          className="grid grid-cols-5 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Select energy level"
        >
          {ENERGY_SCALE.map((item) => {
            const filled = item.level <= energy;
            const selected = item.level === energy;
            return (
              <motion.button
                key={item.level}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`Energy ${item.level} of 5, ${item.label}`}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => handleSelectEnergy(item.level)}
                className={`min-h-[46px] flex items-center justify-center gap-1.5 text-lg tnum cursor-pointer interactive-transition ${
                  selected
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : filled
                      ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                <span className="font-code text-xs">{item.glyph}</span>
                <span>{item.level}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Check-in note */}
      <form onSubmit={handleSaveNote} className="mt-auto flex flex-col gap-2">
        <label htmlFor="checkin-note" className="text-lg text-[var(--text-secondary)]">
          Quick note
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="checkin-note"
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setJustSaved(false);
            }}
            placeholder="How does today feel in one sentence?"
            className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
          />
          <Button type="submit" variant="secondary" size="md">
            {justSaved ? 'Saved' : 'Save note'}
          </Button>
        </div>
      </form>
    </TextmodeFrame>
  );
}
