import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { CoreValueItem, PrincipleItem } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { PRINCIPLE_CATEGORIES } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';

export function ValuesPrinciplesSection() {
  const {
    data,
    addCoreValue,
    updateCoreValue,
    moveCoreValue,
    deleteCoreValue,
    restoreCoreValue,
    addPrinciple,
    updatePrinciple,
    togglePrinciplePin,
    deletePrinciple,
    restorePrinciple,
  } = useLifeStore();

  // Core Value modal state
  const [valueModalOpen, setValueModalOpen] = useState(false);
  const [editingValue, setEditingValue] = useState<CoreValueItem | null>(null);
  const [valName, setValName] = useState('');
  const [valDef, setValDef] = useState('');
  const [valAlign, setValAlign] = useState<1 | 2 | 3 | 4 | 5>(4);

  // Principle modal state
  const [principleModalOpen, setPrincipleModalOpen] = useState(false);
  const [editingPrinciple, setEditingPrinciple] = useState<PrincipleItem | null>(null);
  const [prnStatement, setPrnStatement] = useState('');
  const [prnContext, setPrnContext] = useState('');
  const [prnCategory, setPrnCategory] = useState('Focus');
  const [prnPinned, setPrnPinned] = useState(false);

  const [principleCategoryFilter, setPrincipleCategoryFilter] = useState('All');
  const [deletedValue, setDeletedValue] = useState<CoreValueItem | null>(null);
  const [deletedPrinciple, setDeletedPrinciple] = useState<PrincipleItem | null>(null);

  const avgAlignment = useMemo(() => {
    if (data.review.values.length === 0) return null;
    const sum = data.review.values.reduce((acc, v) => acc + v.alignment, 0);
    return Math.round((sum / data.review.values.length) * 10) / 10;
  }, [data.review.values]);

  const sortedPrinciples = useMemo(() => {
    return data.review.principles
      .filter((p) => principleCategoryFilter === 'All' || p.category === principleCategoryFilter)
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.review.principles, principleCategoryFilter]);

  const openAddValue = () => {
    setEditingValue(null);
    setValName('');
    setValDef('');
    setValAlign(4);
    setValueModalOpen(true);
  };

  const openEditValue = (item: CoreValueItem) => {
    setEditingValue(item);
    setValName(item.name);
    setValDef(item.definition);
    const clampedAlign = Math.min(5, Math.max(1, Math.round(item.alignment))) as 1 | 2 | 3 | 4 | 5;
    setValAlign(clampedAlign);
    setValueModalOpen(true);
  };

  const handleSaveValue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valName.trim()) return;
    if (editingValue) {
      updateCoreValue(editingValue.id, {
        name: valName,
        definition: valDef,
        alignment: valAlign,
      });
    } else {
      addCoreValue({
        name: valName,
        definition: valDef,
        alignment: valAlign,
      });
    }
    setValueModalOpen(false);
  };

  const openAddPrinciple = () => {
    setEditingPrinciple(null);
    setPrnStatement('');
    setPrnContext('');
    setPrnCategory('Focus');
    setPrnPinned(false);
    setPrincipleModalOpen(true);
  };

  const openEditPrinciple = (item: PrincipleItem) => {
    setEditingPrinciple(item);
    setPrnStatement(item.statement);
    setPrnContext(item.context);
    setPrnCategory(item.category);
    setPrnPinned(item.pinned);
    setPrincipleModalOpen(true);
  };

  const handleSavePrinciple = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prnStatement.trim()) return;
    if (editingPrinciple) {
      updatePrinciple(editingPrinciple.id, {
        statement: prnStatement,
        context: prnContext,
        category: prnCategory,
        pinned: prnPinned,
      });
    } else {
      addPrinciple({
        statement: prnStatement,
        context: prnContext,
        category: prnCategory,
        pinned: prnPinned,
      });
    }
    setPrincipleModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Undo banners */}
      {deletedValue && (
        <TextmodeFrame className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]">
          <p className="text-base text-[var(--text-primary)]">
            Removed value <span className="italic">“{deletedValue.name}”</span>.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                restoreCoreValue(deletedValue);
                setDeletedValue(null);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDeletedValue(null)}>
              Dismiss
            </Button>
          </div>
        </TextmodeFrame>
      )}

      {deletedPrinciple && (
        <TextmodeFrame className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]">
          <p className="text-base text-[var(--text-primary)]">
            Removed principle <span className="italic">“{deletedPrinciple.statement}”</span>.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                restorePrinciple(deletedPrinciple);
                setDeletedPrinciple(null);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDeletedPrinciple(null)}>
              Dismiss
            </Button>
          </div>
        </TextmodeFrame>
      )}

      {/* Section 1: Ranked Core Values */}
      <TextmodeFrame className="p-5">
        <SectionHeader
          index="01"
          title="Core Values"
          meta={
            avgAlignment !== null
              ? `${data.review.values.length} ranked · Avg alignment ${avgAlignment}/5`
              : `${data.review.values.length} values`
          }
          action={
            <Button variant="accent" size="sm" onClick={openAddValue}>
              <Plus className="w-4 h-4" />
              <span>Add Value</span>
            </Button>
          }
        />

        {data.review.values.length === 0 ? (
          <PatternEmptyState className="p-8 text-center border border-[var(--border-hairline)] space-y-2">
            <p className="text-xl text-[var(--text-primary)]">No core values defined yet.</p>
            <p className="text-base text-[var(--text-muted)]">
              Rank the 3–6 non-negotiable values that guide your choices and score how closely you are living them.
            </p>
          </PatternEmptyState>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)]">
            {data.review.values.map((val, idx) => (
              <div
                key={val.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="text-2xl leading-none text-[var(--accent)] tnum shrink-0 pt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-2xl leading-tight text-[var(--text-primary)]">
                      {val.name}
                    </h3>
                    {val.definition && (
                      <p className="text-base text-[var(--text-secondary)] mt-1">
                        {val.definition}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {/* Interactive Living-Alignment 1..5 Rating */}
                  <div className="flex items-center gap-1" aria-label={`Alignment for ${val.name}`}>
                    <span className="text-xs uppercase tracking-[0.05em] text-[var(--text-muted)] mr-1">
                      Living it
                    </span>
                    {([1, 2, 3, 4, 5] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          updateCoreValue(val.id, {
                            name: val.name,
                            definition: val.definition,
                            alignment: lvl,
                          })
                        }
                        aria-label={`Set ${val.name} alignment to ${lvl} out of 5`}
                        className={`w-7 h-7 text-sm tnum border cursor-pointer interactive-transition ${
                          lvl <= val.alignment
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>

                  {/* Rank Reorder + Edit + Delete */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0}
                      onClick={() => moveCoreValue(val.id, 'up')}
                      aria-label={`Move ${val.name} up`}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={idx === data.review.values.length - 1}
                      onClick={() => moveCoreValue(val.id, 'down')}
                      aria-label={`Move ${val.name} down`}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditValue(val)}
                      aria-label={`Edit ${val.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="icon"
                      onClick={() => {
                        deleteCoreValue(val.id);
                        setDeletedValue(val);
                      }}
                      aria-label={`Delete ${val.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </TextmodeFrame>

      {/* Section 2: Operating Principles */}
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="02"
          title="Guiding Principles"
          meta={`${sortedPrinciples.length} shown`}
          action={
            <Button variant="primary" size="sm" onClick={openAddPrinciple}>
              <Plus className="w-4 h-4" />
              <span>Add Principle</span>
            </Button>
          }
        />

        <div className="flex flex-wrap gap-1.5">
          {['All', ...PRINCIPLE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setPrincipleCategoryFilter(cat)}
              className={`px-3 py-1.5 text-sm border cursor-pointer interactive-transition ${
                principleCategoryFilter === cat
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {sortedPrinciples.length === 0 ? (
          <PatternEmptyState className="p-8 text-center border border-[var(--border-hairline)]">
            <p className="text-lg text-[var(--text-secondary)]">
              No principles in this category yet.
            </p>
          </PatternEmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedPrinciples.map((prn) => (
              <div
                key={prn.id}
                className={`p-4 border flex flex-col justify-between gap-3 ${
                  prn.pinned
                    ? 'border-[var(--accent)] bg-[var(--bg-subtle)]'
                    : 'border-[var(--border-rule)] bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    <span>{prn.category}</span>
                    {prn.pinned && <span className="text-[var(--accent)]">Pinned</span>}
                  </div>
                  <p className="text-xl leading-snug text-[var(--text-primary)]">
                    “{prn.statement}”
                  </p>
                  {prn.context && (
                    <p className="text-base text-[var(--text-secondary)]">{prn.context}</p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-1 pt-2 border-t border-[var(--border-hairline)]">
                  <Button
                    variant={prn.pinned ? 'accent' : 'ghost'}
                    size="icon"
                    onClick={() => togglePrinciplePin(prn.id)}
                    aria-label={prn.pinned ? 'Unpin principle' : 'Pin principle'}
                  >
                    <Pin className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditPrinciple(prn)}
                    aria-label="Edit principle"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="danger"
                    size="icon"
                    onClick={() => {
                      deletePrinciple(prn.id);
                      setDeletedPrinciple(prn);
                    }}
                    aria-label="Delete principle"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TextmodeFrame>

      {/* Core Value Modal */}
      <Modal
        open={valueModalOpen}
        onClose={() => setValueModalOpen(false)}
        title={editingValue ? 'Edit Core Value' : 'Add Core Value'}
        subtitle="Name what matters most and define what it looks like in practice."
      >
        <form onSubmit={handleSaveValue} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Value name *</span>
            <input
              type="text"
              required
              value={valName}
              onChange={(e) => setValName(e.target.value)}
              placeholder="e.g. Integrity, Curiosity, Family First, Craft..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">
              What does living this value look like?
            </span>
            <textarea
              rows={3}
              value={valDef}
              onChange={(e) => setValDef(e.target.value)}
              placeholder="Concrete daily behaviors that prove this value is real..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-base text-[var(--text-primary)] block">
              Current alignment ({valAlign}/5)
            </span>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setValAlign(lvl)}
                  className={`py-2 border text-base tnum cursor-pointer interactive-transition ${
                    valAlign === lvl
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button variant="secondary" onClick={() => setValueModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingValue ? 'Save Value' : 'Add Value'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Principle Modal */}
      <Modal
        open={principleModalOpen}
        onClose={() => setPrincipleModalOpen(false)}
        title={editingPrinciple ? 'Edit Principle' : 'Add Guiding Principle'}
        subtitle="A repeatable rule you rely on when facing tough choices."
      >
        <form onSubmit={handleSavePrinciple} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Principle statement *</span>
            <textarea
              rows={2}
              required
              value={prnStatement}
              onChange={(e) => setPrnStatement(e.target.value)}
              placeholder="e.g. Never make permanent decisions on temporary emotions."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">When to apply it</span>
            <textarea
              rows={2}
              value={prnContext}
              onChange={(e) => setPrnContext(e.target.value)}
              placeholder="Context, exceptions, or reminders..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Category</span>
            <select
              value={prnCategory}
              onChange={(e) => setPrnCategory(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              {PRINCIPLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-base text-[var(--text-primary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={prnPinned}
              onChange={(e) => setPrnPinned(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
            />
            <span>Pin to top of principles</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button variant="secondary" onClick={() => setPrincipleModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingPrinciple ? 'Save Principle' : 'Add Principle'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
