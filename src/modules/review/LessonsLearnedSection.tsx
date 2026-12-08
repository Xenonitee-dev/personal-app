import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Edit3,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { LearnedLessonItem, LessonCategory } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { LESSON_CATEGORIES } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { TRANSITION_BASE } from '../../design/motion';

export function LessonsLearnedSection() {
  const {
    data,
    addLearnedLesson,
    updateLearnedLesson,
    toggleLessonPin,
    deleteLearnedLesson,
    restoreLearnedLesson,
  } = useLifeStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [spotlightId, setSpotlightId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LearnedLessonItem | null>(null);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<LessonCategory>('Life');
  const [source, setSource] = useState('');
  const [date, setDate] = useState(() => getTodayKey());
  const [tagsText, setTagsText] = useState('');
  const [pinned, setPinned] = useState(false);

  const [lastDeleted, setLastDeleted] = useState<LearnedLessonItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.review.lessons
      .filter((l) => {
        if (categoryFilter !== 'All' && l.category !== categoryFilter) return false;
        if (pinnedOnly && !l.pinned) return false;
        if (
          q &&
          !`${l.title} ${l.details} ${l.source} ${l.category} ${l.tags.join(' ')}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'oldest') return a.date.localeCompare(b.date);
        return b.date.localeCompare(a.date);
      });
  }, [data.review.lessons, categoryFilter, pinnedOnly, search, sortBy]);

  const spotlightLesson = useMemo(
    () => (spotlightId ? data.review.lessons.find((l) => l.id === spotlightId) ?? null : null),
    [spotlightId, data.review.lessons]
  );

  const handleRandomLesson = () => {
    const pool = data.review.lessons;
    if (pool.length === 0) return;
    const candidates = pool.length > 1 ? pool.filter((l) => l.id !== spotlightId) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setSpotlightId(picked.id);
  };

  const openAddModal = () => {
    setEditing(null);
    setTitle('');
    setDetails('');
    setCategory('Life');
    setSource('');
    setDate(getTodayKey());
    setTagsText('');
    setPinned(false);
    setModalOpen(true);
  };

  const openEditModal = (item: LearnedLessonItem) => {
    setEditing(item);
    setTitle(item.title);
    setDetails(item.details);
    setCategory(item.category);
    setSource(item.source);
    setDate(item.date);
    setTagsText(item.tags.join(', '));
    setPinned(item.pinned);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editing) {
      updateLearnedLesson(editing.id, {
        title,
        details,
        category,
        source,
        date,
        tags,
        pinned,
      });
    } else {
      addLearnedLesson({
        title,
        details,
        category,
        source,
        date,
        tags,
        pinned,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="01"
          title="What I've Learned"
          meta={`${data.review.lessons.length} ${data.review.lessons.length === 1 ? 'lesson' : 'lessons'}`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRandomLesson}
                disabled={data.review.lessons.length === 0}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Random Lesson</span>
              </Button>
              <Button variant="accent" size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                <span>Add Lesson</span>
              </Button>
            </div>
          }
        />

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lessons, sources, tags..."
              className="w-full pl-9 pr-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter lessons by category"
            className="md:col-span-3 px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {LESSON_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'title')}
            aria-label="Sort lessons"
            className="md:col-span-2 px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title">A–Z</option>
          </select>

          <Button
            variant={pinnedOnly ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setPinnedOnly((v) => !v)}
            className="md:col-span-2"
          >
            <Pin className="w-3.5 h-3.5" />
            <span>Pinned</span>
          </Button>
        </div>
      </TextmodeFrame>

      {/* Random Lesson Spotlight */}
      {spotlightLesson && (
        <motion.div
          key={spotlightLesson.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION_BASE}
        >
          <TextmodeFrame className="p-5 border-[var(--accent)] bg-[var(--bg-subtle)]">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-xs uppercase tracking-[0.06em] text-[var(--accent)]">
                  Random Lesson Reminder · {spotlightLesson.category}
                  {spotlightLesson.source ? ` · ${spotlightLesson.source}` : ''}
                </p>
                <h3 className="text-2xl text-[var(--text-primary)]">{spotlightLesson.title}</h3>
                {spotlightLesson.details && (
                  <p className="text-base text-[var(--text-secondary)] whitespace-pre-line">
                    {spotlightLesson.details}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button variant="secondary" size="sm" onClick={handleRandomLesson}>
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Another</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSpotlightId(null)}
                  aria-label="Close reminder"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </TextmodeFrame>
        </motion.div>
      )}

      {/* Undo Banner */}
      {lastDeleted && (
        <TextmodeFrame className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]">
          <p className="text-base text-[var(--text-primary)]">
            Deleted lesson <span className="italic">“{lastDeleted.title}”</span>.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                restoreLearnedLesson(lastDeleted);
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

      {/* Lessons Grid */}
      {filtered.length === 0 ? (
        <TextmodeFrame>
          <PatternEmptyState className="p-10 text-center space-y-3">
            <p className="text-2xl text-[var(--text-primary)]">No lessons found.</p>
            <p className="text-base text-[var(--text-muted)]">
              Build your personal field guide of hard-won insights from life, books, work, and decisions.
            </p>
            <div className="pt-2">
              <Button variant="primary" size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                <span>Add First Lesson</span>
              </Button>
            </div>
          </PatternEmptyState>
        </TextmodeFrame>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((lesson) => (
            <TextmodeFrame
              key={lesson.id}
              className={`p-5 flex flex-col justify-between gap-3 ${
                lesson.pinned ? 'border-[var(--accent)]' : ''
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-muted)] tnum">
                  <span>
                    {lesson.category}
                    {lesson.source ? ` · ${lesson.source}` : ''}
                  </span>
                  <span>{lesson.date}</span>
                </div>

                <h3 className="text-2xl leading-snug text-[var(--text-primary)]">
                  {lesson.title}
                </h3>

                {lesson.details && (
                  <p className="text-base text-[var(--text-secondary)] whitespace-pre-line">
                    {lesson.details}
                  </p>
                )}

                {lesson.tags.length > 0 && (
                  <p className="text-sm text-[var(--text-muted)] pt-1">
                    {lesson.tags.map((t) => `#${t}`).join('  ')}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                <span className="text-xs uppercase tracking-[0.06em] text-[var(--accent)]">
                  {lesson.pinned ? 'Pinned Lesson' : ''}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant={lesson.pinned ? 'accent' : 'ghost'}
                    size="icon"
                    onClick={() => toggleLessonPin(lesson.id)}
                    aria-label={lesson.pinned ? 'Unpin lesson' : 'Pin lesson'}
                  >
                    <Pin className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditModal(lesson)}
                    aria-label={`Edit ${lesson.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="danger"
                    size="icon"
                    onClick={() => {
                      deleteLearnedLesson(lesson.id);
                      setLastDeleted(lesson);
                    }}
                    aria-label={`Delete ${lesson.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </TextmodeFrame>
          ))}
        </div>
      )}

      {/* Add / Edit Lesson Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Lesson' : 'Add What I\'ve Learned'}
        subtitle="Distill an insight clearly so your future self can revisit it."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Lesson headline *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Consistency compounds faster than intensity"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Notes & context</span>
            <textarea
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="What happened that taught you this, and how should you apply it?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LessonCategory)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {LESSON_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Source (optional)</span>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Book, mentor, project, mistake..."
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Tags (comma separated)</span>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="focus, money, habits"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-base text-[var(--text-primary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
            />
            <span>Pin this lesson</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Save Lesson'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
