import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Lightbulb,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  DecisionCategory,
  DecisionLogEntry,
  DecisionVerdict,
  LessonCategory,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { DECISION_CATEGORIES, DECISION_VERDICTS } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { TRANSITION_BASE } from '../../design/motion';

type StatusFilter = 'all' | 'pending' | 'due' | 'reviewed';

function mapDecisionToLessonCategory(cat: DecisionCategory): LessonCategory {
  if (cat === 'Finance') return 'Money';
  if (cat === 'Health') return 'Health';
  if (cat === 'Relationships') return 'Relationships';
  if (cat === 'Career' || cat === 'Projects') return 'Work';
  return 'Life';
}

function getVerdictLabel(verdict: DecisionVerdict): string {
  return DECISION_VERDICTS.find((v) => v.id === verdict)?.label ?? 'Pending Review';
}

export function DecisionsLogSection() {
  const {
    data,
    addDecisionEntry,
    updateDecisionEntry,
    reviewDecisionOutcome,
    deleteDecisionEntry,
    restoreDecisionEntry,
    addLearnedLesson,
  } = useLifeStore();

  const today = getTodayKey();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  // Add / Edit Decision Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DecisionLogEntry | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState<DecisionCategory>('Career');
  const [context, setContext] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [reviewDate, setReviewDate] = useState('');

  // Review Outcome Modal
  const [reviewingEntry, setReviewingEntry] = useState<DecisionLogEntry | null>(null);
  const [actualOutcome, setActualOutcome] = useState('');
  const [verdict, setVerdict] = useState<DecisionVerdict>('right-call');
  const [lessonExtracted, setLessonExtracted] = useState('');

  const [lastDeleted, setLastDeleted] = useState<DecisionLogEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const counts = useMemo(() => {
    const all = data.review.decisions;
    const reviewed = all.filter((d) => d.reviewed).length;
    const due = all.filter((d) => !d.reviewed && d.reviewDate && d.reviewDate <= today).length;
    const pending = all.length - reviewed;
    return { total: all.length, pending, due, reviewed };
  }, [data.review.decisions, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.review.decisions
      .filter((d) => {
        if (statusFilter === 'pending' && d.reviewed) return false;
        if (statusFilter === 'reviewed' && !d.reviewed) return false;
        if (statusFilter === 'due' && (d.reviewed || !d.reviewDate || d.reviewDate > today)) {
          return false;
        }
        if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
        if (
          q &&
          !`${d.title} ${d.context} ${d.reasoning} ${d.expectedOutcome} ${d.actualOutcome} ${d.lessonExtracted}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.review.decisions, statusFilter, categoryFilter, search, today]);

  const openAddModal = () => {
    setEditing(null);
    setTitle('');
    setDate(today);
    setCategory('Career');
    setContext('');
    setReasoning('');
    setExpectedOutcome('');
    setConfidence(4);
    const defaultReview = new Date();
    defaultReview.setDate(defaultReview.getDate() + 30);
    setReviewDate(
      `${defaultReview.getFullYear()}-${String(defaultReview.getMonth() + 1).padStart(2, '0')}-${String(defaultReview.getDate()).padStart(2, '0')}`
    );
    setFormOpen(true);
  };

  const openEditModal = (entry: DecisionLogEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setDate(entry.date);
    setCategory(entry.category);
    setContext(entry.context);
    setReasoning(entry.reasoning);
    setExpectedOutcome(entry.expectedOutcome);
    const clampedConf = Math.min(5, Math.max(1, Math.round(entry.confidence))) as 1 | 2 | 3 | 4 | 5;
    setConfidence(clampedConf);
    setReviewDate(entry.reviewDate ?? '');
    setFormOpen(true);
  };

  const openReviewModal = (entry: DecisionLogEntry) => {
    setReviewingEntry(entry);
    setActualOutcome(entry.actualOutcome);
    setVerdict(entry.verdict === 'pending' ? 'right-call' : entry.verdict);
    setLessonExtracted(entry.lessonExtracted);
  };

  const handleSaveDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateDecisionEntry(editing.id, {
        title,
        date,
        category,
        context,
        reasoning,
        expectedOutcome,
        confidence,
        reviewDate: reviewDate || null,
      });
      showToast('Decision updated.');
    } else {
      addDecisionEntry({
        title,
        date,
        category,
        context,
        reasoning,
        expectedOutcome,
        confidence,
        reviewDate: reviewDate || null,
      });
      showToast('Decision recorded.');
    }
    setFormOpen(false);
  };

  const handleSaveOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingEntry) return;
    reviewDecisionOutcome(reviewingEntry.id, {
      actualOutcome,
      verdict,
      lessonExtracted,
      reviewed: true,
    });
    setReviewingEntry(null);
    showToast('Decision outcome logged.');
  };

  const handleSendToLessons = (entry: DecisionLogEntry) => {
    const lessonTitle = entry.lessonExtracted.trim() || `From decision: ${entry.title}`;
    addLearnedLesson({
      title: lessonTitle,
      details: [
        `Decision: ${entry.title}`,
        entry.reasoning ? `Reasoning: ${entry.reasoning}` : '',
        entry.actualOutcome ? `Actual outcome: ${entry.actualOutcome}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      category: mapDecisionToLessonCategory(entry.category),
      source: `Decisions Log (${entry.date})`,
      date: today,
      tags: ['decision', entry.category.toLowerCase()],
      pinned: false,
    });
    showToast('Saved lesson to "What I\'ve Learned".');
  };

  const handleDelete = (entry: DecisionLogEntry) => {
    deleteDecisionEntry(entry.id);
    setLastDeleted(entry);
  };

  return (
    <div className="space-y-6">
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="01"
          title="Decisions Log"
          meta={`${counts.total} logged · ${counts.reviewed} reviewed`}
          action={
            <Button variant="accent" size="sm" onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              <span>Log Decision</span>
            </Button>
          }
        />

        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]">
            {(
              [
                { id: 'all', label: `All (${counts.total})` },
                { id: 'pending', label: `Pending (${counts.pending})` },
                { id: 'due', label: `Due (${counts.due})` },
                { id: 'reviewed', label: `Reviewed (${counts.reviewed})` },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-sm cursor-pointer tnum interactive-transition ${
                  statusFilter === tab.id
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {toast && (
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={TRANSITION_BASE}
              className="inline-flex items-center gap-1 text-base text-[var(--accent)]"
            >
              <Check className="w-4 h-4" />
              {toast}
            </motion.span>
          )}
        </div>

        {/* Search + Category */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search decisions, reasoning, outcomes..."
              className="w-full pl-9 pr-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter decisions by category"
            className="sm:col-span-4 px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {DECISION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </TextmodeFrame>

      {/* Undo Banner */}
      {lastDeleted && (
        <TextmodeFrame className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]">
          <p className="text-base text-[var(--text-primary)]">
            Deleted decision <span className="italic">“{lastDeleted.title}”</span>.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                restoreDecisionEntry(lastDeleted);
                setLastDeleted(null);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLastDeleted(null)}>
              Dismiss
            </Button>
          </div>
        </TextmodeFrame>
      )}

      {/* Decision Cards */}
      {filtered.length === 0 ? (
        <TextmodeFrame>
          <PatternEmptyState className="p-10 text-center space-y-3">
            <p className="text-2xl text-[var(--text-primary)]">No decisions found.</p>
            <p className="text-base text-[var(--text-muted)]">
              Record important bets and reasoning before the outcome is known so you sharpen judgment over time.
            </p>
            <div className="pt-2">
              <Button variant="primary" size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                <span>Log a Decision</span>
              </Button>
            </div>
          </PatternEmptyState>
        </TextmodeFrame>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const isDue = !entry.reviewed && Boolean(entry.reviewDate && entry.reviewDate <= today);
            return (
              <TextmodeFrame key={entry.id} className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--text-muted)] tnum">
                      <span>{entry.date}</span>
                      <span>·</span>
                      <span className="text-[var(--text-secondary)]">{entry.category}</span>
                      <span>·</span>
                      <span>Confidence {entry.confidence}/5</span>
                      <span>·</span>
                      <span
                        className={
                          entry.reviewed
                            ? 'text-[var(--text-primary)]'
                            : isDue
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)]'
                        }
                      >
                        {entry.reviewed
                          ? getVerdictLabel(entry.verdict)
                          : isDue
                            ? `Due for review (${entry.reviewDate})`
                            : entry.reviewDate
                              ? `Review on ${entry.reviewDate}`
                              : 'Pending review'}
                      </span>
                    </div>
                    <h3 className="text-2xl leading-tight text-[var(--text-primary)]">
                      {entry.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      variant={entry.reviewed ? 'secondary' : 'accent'}
                      size="sm"
                      onClick={() => openReviewModal(entry)}
                    >
                      {entry.reviewed ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Edit Outcome</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>Review Outcome</span>
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditModal(entry)}
                      aria-label={`Edit ${entry.title}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="icon"
                      onClick={() => handleDelete(entry)}
                      aria-label={`Delete ${entry.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Before Outcome Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-hairline)]">
                  <div>
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      Context
                    </p>
                    <p className="text-base text-[var(--text-secondary)] mt-1 whitespace-pre-line">
                      {entry.context || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      Reasoning
                    </p>
                    <p className="text-base text-[var(--text-primary)] mt-1 whitespace-pre-line">
                      {entry.reasoning || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      Expected Outcome
                    </p>
                    <p className="text-base text-[var(--text-secondary)] mt-1 whitespace-pre-line">
                      {entry.expectedOutcome || '—'}
                    </p>
                  </div>
                </div>

                {/* Reviewed Outcome Box */}
                {entry.reviewed && (
                  <div className="p-4 bg-[var(--bg-subtle)] border border-[var(--border-rule)] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm uppercase tracking-[0.05em] text-[var(--accent)] tnum">
                        Outcome Review · {getVerdictLabel(entry.verdict)}
                        {entry.reviewedAt ? ` (${entry.reviewedAt})` : ''}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleSendToLessons(entry)}
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>Save to "What I've Learned"</span>
                      </Button>
                    </div>
                    {entry.actualOutcome && (
                      <p className="text-base text-[var(--text-primary)] whitespace-pre-line">
                        {entry.actualOutcome}
                      </p>
                    )}
                    {entry.lessonExtracted && (
                      <p className="text-base italic text-[var(--text-secondary)]">
                        Lesson: “{entry.lessonExtracted}”
                      </p>
                    )}
                  </div>
                )}
              </TextmodeFrame>
            );
          })}
        </div>
      )}

      {/* Add / Edit Decision Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Decision' : 'Record New Decision'}
        subtitle="Capture your thinking clearly before the result plays out."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveDecision} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Decision *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What did you decide to do (or not do)?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Decision Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DecisionCategory)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {DECISION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Review Date</span>
              <input
                type="date"
                value={reviewDate}
                onChange={(e) => setReviewDate(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Context / situation</span>
            <textarea
              rows={2}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="What options were on the table and what constraints mattered?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Your reasoning</span>
            <textarea
              rows={3}
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              placeholder="Why is this the best bet given what you know today?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Expected outcome</span>
            <textarea
              rows={2}
              value={expectedOutcome}
              onChange={(e) => setExpectedOutcome(e.target.value)}
              placeholder="What do you expect to happen over the next 30–90 days?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-base text-[var(--text-primary)] block">
              Confidence at decision time ({confidence}/5)
            </span>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setConfidence(lvl)}
                  className={`py-2 border text-base tnum cursor-pointer interactive-transition ${
                    confidence === lvl
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Save Decision'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Review Outcome Modal */}
      <Modal
        open={Boolean(reviewingEntry)}
        onClose={() => setReviewingEntry(null)}
        title="Review Decision Outcome"
        subtitle={reviewingEntry ? reviewingEntry.title : undefined}
      >
        <form onSubmit={handleSaveOutcome} className="space-y-4">
          {reviewingEntry?.expectedOutcome && (
            <div className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              <p className="text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Your original expectation
              </p>
              <p className="text-base text-[var(--text-secondary)] mt-1">
                {reviewingEntry.expectedOutcome}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="text-base text-[var(--text-primary)] block">Verdict</span>
            <div className="grid grid-cols-3 gap-2">
              {DECISION_VERDICTS.filter((v) => v.id !== 'pending').map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVerdict(v.id)}
                  className={`py-2 px-2 border text-sm cursor-pointer interactive-transition ${
                    verdict === v.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">What actually happened? *</span>
            <textarea
              rows={3}
              required
              value={actualOutcome}
              onChange={(e) => setActualOutcome(e.target.value)}
              placeholder="Compare reality with your original expectation..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Lesson extracted</span>
            <textarea
              rows={2}
              value={lessonExtracted}
              onChange={(e) => setLessonExtracted(e.target.value)}
              placeholder="What rule or principle does this outcome teach you?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button variant="secondary" onClick={() => setReviewingEntry(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Outcome
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
