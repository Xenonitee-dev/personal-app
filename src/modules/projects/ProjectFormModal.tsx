import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  BUSINESS_MODEL_SUGGESTIONS,
  EFFORT_LABELS,
  POTENTIAL_LABELS,
  PROJECT_CATEGORIES,
  PROJECT_STAGES,
  type ProjectItem,
  type ProjectKind,
  type ProjectStage,
  type ScoreRating,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { evaluateEffortPotential } from '../../storage/projectsStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface ProjectFormModalProps {
  open: boolean;
  editingItem: ProjectItem | null;
  defaultKind?: ProjectKind;
  defaultStage?: ProjectStage;
  onClose: () => void;
  onSaved?: (item: ProjectItem | null, msg: string) => void;
  onRequestDelete?: (item: ProjectItem) => void;
}

const RATINGS: ScoreRating[] = [1, 2, 3, 4, 5];

export function ProjectFormModal({
  open,
  editingItem,
  defaultKind = 'project',
  defaultStage = 'idea',
  onClose,
  onSaved,
  onRequestDelete,
}: ProjectFormModalProps) {
  const { addProjectItem, updateProjectItem } = useLifeStore();

  const [kind, setKind] = useState<ProjectKind>(defaultKind);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [stage, setStage] = useState<ProjectStage>(defaultStage);
  const [category, setCategory] = useState('Product');
  const [deadline, setDeadline] = useState('');
  const [effort, setEffort] = useState<ScoreRating>(2);
  const [potential, setPotential] = useState<ScoreRating>(4);
  const [businessModel, setBusinessModel] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setKind(editingItem.kind);
      setTitle(editingItem.title);
      setSummary(editingItem.summary);
      setStage(editingItem.stage);
      setCategory(editingItem.category);
      setDeadline(editingItem.deadline ?? '');
      setEffort(editingItem.effort);
      setPotential(editingItem.potential);
      setBusinessModel(editingItem.businessModel);
      setTargetAudience(editingItem.targetAudience);
      setTagsInput(editingItem.tags.join(', '));
      setNotes(editingItem.notes);
    } else {
      setKind(defaultKind);
      setTitle('');
      setSummary('');
      setStage(defaultStage);
      setCategory(defaultKind === 'business' ? 'Product' : 'Software');
      setDeadline('');
      setEffort(2);
      setPotential(4);
      setBusinessModel(defaultKind === 'business' ? 'Digital Product' : '');
      setTargetAudience('');
      setTagsInput('');
      setNotes('');
    }
  }, [open, editingItem, defaultKind, defaultStage]);

  const evalScore = evaluateEffortPotential(effort, potential);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a title for this item.');
      return;
    }
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      kind,
      title,
      summary,
      stage,
      category,
      notes,
      deadline: deadline.trim() || null,
      effort,
      potential,
      businessModel: kind === 'business' ? businessModel : '',
      targetAudience: kind === 'business' ? targetAudience : '',
      tags,
    };

    if (editingItem) {
      updateProjectItem(editingItem.id, payload);
      onSaved?.(editingItem, `Updated "${title.trim()}".`);
    } else {
      const created = addProjectItem(payload);
      onSaved?.(
        created,
        `Added ${kind === 'business' ? 'business idea' : 'project'} "${title.trim()}".`
      );
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingItem
          ? 'Edit Item'
          : kind === 'business'
            ? 'New Business Idea'
            : 'New Idea / Project'
      }
      subtitle="Score effort vs. potential, set a deadline to sync with Calendar, and place it on the pipeline."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Kind Selector: Project vs Business Idea */}
        <div
          className="grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
          role="radiogroup"
          aria-label="Item type"
        >
          {(
            [
              { id: 'project', label: 'Project / Personal Idea' },
              { id: 'business', label: 'Business Idea' },
            ] as const
          ).map((opt) => {
            const active = kind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setKind(opt.id)}
                className={`min-h-[40px] px-3 text-base cursor-pointer interactive-transition ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Title & Summary */}
        <div className="space-y-3">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'business'
                  ? 'e.g., Fixed-Fee UX Audit Sprint for Indie Founders'
                  : 'e.g., Personal Knowledge Garden Site'
              }
              required
              autoFocus
              className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              One-line summary
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Core thesis, problem solved, or desired outcome..."
              className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        {/* Pipeline Stage */}
        <div>
          <span className="block text-base text-[var(--text-secondary)] mb-1.5">
            Pipeline stage
          </span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Pipeline stage"
          >
            {PROJECT_STAGES.map((st) => {
              const active = stage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStage(st.id)}
                  className={`min-h-[40px] px-2 text-base cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category & Deadline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Category
            </label>
            <input
              type="text"
              list="project-categories-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
            <datalist id="project-categories-list">
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Deadline (optional · shows on Calendar)
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        {/* Business Idea Specific Fields */}
        {kind === 'business' && (
          <div className="p-3.5 border border-[var(--border-rule)] bg-[var(--bg-subtle)]/40 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Business model
              </label>
              <input
                type="text"
                list="business-model-list"
                value={businessModel}
                onChange={(e) => setBusinessModel(e.target.value)}
                placeholder="e.g., SaaS, Digital Product, Service"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              />
              <datalist id="business-model-list">
                {BUSINESS_MODEL_SUGGESTIONS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Target audience
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Who pays for this?"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
              />
            </div>
          </div>
        )}

        {/* Effort vs. Potential Scorer */}
        <div className="p-3.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-base text-[var(--text-primary)]">
              Effort vs. Potential Score
            </span>
            <span className="text-sm tnum">
              <span
                className={
                  evalScore.quadrant === 'Quick Win'
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-secondary)]'
                }
              >
                {evalScore.quadrant}
              </span>
              <span className="text-[var(--text-muted)]">
                {' '}
                · Priority {evalScore.priorityScore}/100 · {evalScore.leverageRatio}x leverage
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-secondary)]">Effort</span>
                <span className="text-[var(--text-muted)] tnum">
                  {effort}/5 · {EFFORT_LABELS[effort]}
                </span>
              </div>
              <div className="grid grid-cols-5 border border-[var(--border-rule)] divide-x divide-[var(--border-rule)]">
                {RATINGS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setEffort(r)}
                    className={`min-h-[36px] text-base tnum cursor-pointer interactive-transition ${
                      effort === r
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-secondary)]">Potential</span>
                <span className="text-[var(--text-muted)] tnum">
                  {potential}/5 · {POTENTIAL_LABELS[potential]}
                </span>
              </div>
              <div className="grid grid-cols-5 border border-[var(--border-rule)] divide-x divide-[var(--border-rule)]">
                {RATINGS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPotential(r)}
                    className={`min-h-[36px] text-base tnum cursor-pointer interactive-transition ${
                      potential === r
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Tags & Notes */}
        <div className="space-y-3">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g., web, automation, revenue"
              className="w-full min-h-[40px] px-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Capture research links, open questions, specs, or validation ideas..."
              className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-base text-[var(--accent)]">
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          <div>
            {editingItem && onRequestDelete && (
              <button
                type="button"
                onClick={() => onRequestDelete(editingItem)}
                className="min-h-[40px] px-3.5 border border-[var(--accent)]/60 bg-[var(--bg-surface)] text-base text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1.5 cursor-pointer interactive-transition"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Delete</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="md">
              {editingItem ? 'Save changes' : 'Create item'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
