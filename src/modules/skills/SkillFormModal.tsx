import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CALENDAR_CATEGORIES,
  SKILL_CATEGORIES,
  SKILL_ICON_OPTIONS,
  SKILL_LEVELS,
  type CalendarCategory,
  type SkillIconKey,
  type SkillItem,
  type SkillLevel,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { SKILL_COLOR_CLASSES, SkillIcon } from './SkillIcon';

interface SkillFormModalProps {
  open: boolean;
  editingSkill: SkillItem | null;
  onClose: () => void;
  onRequestDelete?: (skill: SkillItem) => void;
  onSaved?: (skill: SkillItem | null, msg: string) => void;
}

export function SkillFormModal({
  open,
  editingSkill,
  onClose,
  onRequestDelete,
  onSaved,
}: SkillFormModalProps) {
  const { addSkill, updateSkill } = useLifeStore();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [iconKey, setIconKey] = useState<SkillIconKey>('code');
  const [colorKey, setColorKey] = useState<CalendarCategory>('projects');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [goal, setGoal] = useState('');
  const [targetHours, setTargetHours] = useState('25');

  useEffect(() => {
    if (!open) return;
    if (editingSkill) {
      setName(editingSkill.name);
      setCategory(editingSkill.category);
      setIconKey(editingSkill.iconKey);
      setColorKey(editingSkill.colorKey);
      setLevel(editingSkill.level);
      setGoal(editingSkill.goal);
      setTargetHours(String(editingSkill.targetHours));
    } else {
      setName('');
      setCategory('Engineering');
      setIconKey('code');
      setColorKey('projects');
      setLevel('Beginner');
      setGoal('');
      setTargetHours('25');
    }
  }, [open, editingSkill]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const hours = Math.max(1, Math.round(Number(targetHours) || 20));
    if (editingSkill) {
      updateSkill(editingSkill.id, {
        name: trimmed,
        category: category.trim() || 'Craft',
        iconKey,
        colorKey,
        level,
        goal,
        targetHours: hours,
      });
      onSaved?.(null, `Updated skill "${trimmed}".`);
    } else {
      const created = addSkill({
        name: trimmed,
        category: category.trim() || 'Craft',
        iconKey,
        colorKey,
        level,
        goal,
        targetHours: hours,
      });
      onSaved?.(created, `Added skill "${created.name}".`);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSkill ? 'Edit Skill' : 'Add Skill'}
      subtitle="Define your craft, current level, target hours, and long-term goal."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Skill name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Piano Improvisation"
              required
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Category
            </label>
            <input
              type="text"
              list="skill-category-options"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)]"
            />
            <datalist id="skill-category-options">
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Current level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as SkillLevel)}
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)]"
            >
              {SKILL_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Practice hour target
            </label>
            <input
              type="number"
              min={1}
              max={10000}
              value={targetHours}
              onChange={(e) => setTargetHours(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        <div>
          <label className="block text-base text-[var(--text-secondary)] mb-1">
            Skill goal
          </label>
          <textarea
            rows={2}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="What concrete capability or outcome are you building toward?"
            className="w-full p-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          />
        </div>

        {/* Icon Picker */}
        <div>
          <span className="block text-base text-[var(--text-secondary)] mb-1.5">Icon</span>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Skill icon">
            {SKILL_ICON_OPTIONS.map((opt) => {
              const active = iconKey === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setIconKey(opt.id)}
                  className={`min-h-[44px] px-2 py-1.5 border flex flex-col items-center justify-center gap-1 cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <SkillIcon iconKey={opt.id} className="w-4 h-4" />
                  <span className="text-xs leading-none">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Color Swatch Picker */}
        <div>
          <span className="block text-base text-[var(--text-secondary)] mb-1.5">Accent color</span>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Skill accent color">
            {CALENDAR_CATEGORIES.map((cat) => {
              const style = SKILL_COLOR_CLASSES[cat.id];
              const active = colorKey === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setColorKey(cat.id)}
                  className={`min-h-[38px] px-2 border flex items-center justify-center gap-1.5 text-sm cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 shrink-0 ${style.bg}`} aria-hidden="true" />
                  <span className="truncate">{style.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          <div>
            {editingSkill && onRequestDelete && (
              <Button
                type="button"
                variant="danger"
                size="md"
                onClick={() => onRequestDelete(editingSkill)}
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete skill</span>
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="md">
              {editingSkill ? 'Save changes' : 'Add skill'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
