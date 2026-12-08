import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownUp,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import type { LifeMilestone, TimelineCategory } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import { TIMELINE_CATEGORIES } from '../../storage/reviewStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { PhotoAttachmentPicker, PhotoGalleryStrip } from '../../components/ui/PhotoAttachments';
import { MOTION_EASE } from '../../design/motion';

interface DisplayTimelineItem {
  id: string;
  title: string;
  date: string;
  year: string;
  category: string;
  description: string;
  reflection: string;
  major: boolean;
  photoIds?: string[];
  source: 'milestone' | 'goal';
  raw?: LifeMilestone;
}

export function LifeTimelineSection() {
  const {
    data,
    addLifeMilestone,
    updateLifeMilestone,
    deleteLifeMilestone,
    restoreLifeMilestone,
  } = useLifeStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [majorOnly, setMajorOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [includeGoalMilestones, setIncludeGoalMilestones] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LifeMilestone | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => getTodayKey());
  const [category, setCategory] = useState<TimelineCategory>('Personal');
  const [description, setDescription] = useState('');
  const [reflection, setReflection] = useState('');
  const [major, setMajor] = useState(false);
  const [photoIds, setPhotoIds] = useState<string[]>([]);

  const [lastDeleted, setLastDeleted] = useState<LifeMilestone | null>(null);

  const combinedItems = useMemo<DisplayTimelineItem[]>(() => {
    const items: DisplayTimelineItem[] = data.review.milestones.map((m) => ({
      id: m.id,
      title: m.title,
      date: m.date,
      year: m.date.slice(0, 4) || 'Unknown',
      category: m.category,
      description: m.description,
      reflection: m.reflection,
      major: m.major,
      photoIds: m.photoIds ?? [],
      source: 'milestone',
      raw: m,
    }));

    if (includeGoalMilestones) {
      for (const goal of data.longTermGoals) {
        for (const ms of goal.milestones) {
          if (!ms.completed) continue;
          const d = ms.completedAt || goal.createdAt.slice(0, 10) || getTodayKey();
          items.push({
            id: `goal_${goal.id}_${ms.id}`,
            title: ms.title,
            date: d,
            year: d.slice(0, 4) || 'Unknown',
            category: 'Personal',
            description: `Completed milestone from Long-Term Goal: ${goal.title}`,
            reflection: '',
            major: false,
            source: 'goal',
          });
        }
      }
    }

    const q = search.trim().toLowerCase();
    return items
      .filter((it) => {
        if (categoryFilter !== 'All' && it.category !== categoryFilter) return false;
        if (majorOnly && !it.major) return false;
        if (
          q &&
          !`${it.title} ${it.description} ${it.reflection} ${it.category} ${it.date}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)
      );
  }, [
    data.review.milestones,
    data.longTermGoals,
    includeGoalMilestones,
    categoryFilter,
    majorOnly,
    search,
    sortOrder,
  ]);

  const groupedByYear = useMemo(() => {
    const map = new Map<string, DisplayTimelineItem[]>();
    for (const item of combinedItems) {
      const list = map.get(item.year) ?? [];
      list.push(item);
      map.set(item.year, list);
    }
    return Array.from(map.entries());
  }, [combinedItems]);

  const openAddModal = () => {
    setEditing(null);
    setTitle('');
    setDate(getTodayKey());
    setCategory('Personal');
    setDescription('');
    setReflection('');
    setMajor(false);
    setPhotoIds([]);
    setModalOpen(true);
  };

  const openEditModal = (m: LifeMilestone) => {
    setEditing(m);
    setTitle(m.title);
    setDate(m.date);
    setCategory(m.category);
    setDescription(m.description);
    setReflection(m.reflection);
    setMajor(m.major);
    setPhotoIds(m.photoIds ?? []);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateLifeMilestone(editing.id, {
        title,
        date,
        category,
        description,
        reflection,
        major,
        photoIds,
      });
    } else {
      addLifeMilestone({
        title,
        date,
        category,
        description,
        reflection,
        major,
        photoIds,
      });
    }
    setModalOpen(false);
  };

  const handleDelete = (m: LifeMilestone) => {
    deleteLifeMilestone(m.id);
    setLastDeleted(m);
  };

  const handleUndo = () => {
    if (!lastDeleted) return;
    restoreLifeMilestone(lastDeleted);
    setLastDeleted(null);
  };

  const scrollToYear = (year: string) => {
    const el = document.getElementById(`timeline-year-${year}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <TextmodeFrame className="p-5 space-y-4">
        <SectionHeader
          index="01"
          title="Life Timeline"
          meta={`${combinedItems.length} ${combinedItems.length === 1 ? 'milestone' : 'milestones'}`}
          action={
            <Button variant="accent" size="sm" onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              <span>Add Milestone</span>
            </Button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search milestones, reflections, dates..."
              className="w-full pl-9 pr-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter milestones by category"
            className="md:col-span-3 px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {TIMELINE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2">
            <Button
              variant={majorOnly ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMajorOnly((v) => !v)}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Major Only</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
          <label className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeGoalMilestones}
              onChange={(e) => setIncludeGoalMilestones(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
            />
            <span>Include completed Long-Term Goal milestones</span>
          </label>

          {groupedByYear.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-[var(--text-muted)] mr-1">Jump:</span>
              {groupedByYear.map(([yr]) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => scrollToYear(yr)}
                  className="px-2 py-0.5 border border-[var(--border-rule)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer tnum interactive-transition"
                >
                  {yr}
                </button>
              ))}
            </div>
          )}
        </div>
      </TextmodeFrame>

      {/* Undo Banner */}
      {lastDeleted && (
        <TextmodeFrame className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]">
          <p className="text-base text-[var(--text-primary)]">
            Removed milestone <span className="italic">“{lastDeleted.title}”</span>.
          </p>
          <div className="flex items-center gap-2">
            <Button variant="accent" size="sm" onClick={handleUndo}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLastDeleted(null)}>
              Dismiss
            </Button>
          </div>
        </TextmodeFrame>
      )}

      {/* Chronological Timeline */}
      {groupedByYear.length === 0 ? (
        <TextmodeFrame>
          <PatternEmptyState className="p-10 text-center space-y-3">
            <p className="text-2xl text-[var(--text-primary)]">No milestones match your filters.</p>
            <p className="text-base text-[var(--text-muted)]">
              Capture turning points, achievements, moves, and chapters you never want to forget.
            </p>
            <div className="pt-2">
              <Button variant="primary" size="sm" onClick={openAddModal}>
                <Plus className="w-4 h-4" />
                <span>Add First Milestone</span>
              </Button>
            </div>
          </PatternEmptyState>
        </TextmodeFrame>
      ) : (
        <div className="space-y-8">
          {groupedByYear.map(([yr, items]) => (
            <section key={yr} id={`timeline-year-${yr}`} className="scroll-mt-16">
              <div className="flex items-baseline gap-3 mb-4">
                <h3 className="text-4xl leading-none text-[var(--accent)] tnum">{yr}</h3>
                <div className="flex-1 h-px bg-[var(--border-strong)]" />
                <span className="text-sm text-[var(--text-muted)] tnum">
                  {items.length} {items.length === 1 ? 'chapter' : 'chapters'}
                </span>
              </div>

              <div className="relative pl-6 sm:pl-8 border-l-2 border-[var(--border-strong)] space-y-4">
                {items.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.2), ease: MOTION_EASE }}
                    className="relative"
                  >
                    {/* Timeline Node Dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[31px] sm:-left-[39px] top-5 w-3.5 h-3.5 border-2 border-[var(--border-strong)] ${
                        item.major ? 'bg-[var(--accent)]' : 'bg-[var(--bg-surface)]'
                      }`}
                    />

                    <TextmodeFrame className="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--text-muted)] tnum">
                            <span>{item.date}</span>
                            <span>·</span>
                            <span className="text-[var(--text-secondary)]">{item.category}</span>
                            {item.major && (
                              <>
                                <span>·</span>
                                <span className="text-[var(--accent)] uppercase tracking-[0.06em]">
                                  Major Milestone
                                </span>
                              </>
                            )}
                            {item.source === 'goal' && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                                  <Target className="w-3 h-3" />
                                  From Goals
                                </span>
                              </>
                            )}
                          </div>

                          <h4 className="text-2xl leading-tight text-[var(--text-primary)]">
                            {item.title}
                          </h4>
                        </div>

                        {item.raw && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditModal(item.raw!)}
                              aria-label={`Edit ${item.title}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="danger"
                              size="icon"
                              onClick={() => handleDelete(item.raw!)}
                              aria-label={`Delete ${item.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-base text-[var(--text-secondary)] mt-2.5 whitespace-pre-line">
                          {item.description}
                        </p>
                      )}

                      {item.reflection && (
                        <div className="mt-3 pt-3 border-t border-[var(--border-hairline)]">
                          <p className="text-sm text-[var(--text-muted)] uppercase tracking-[0.04em]">
                            Reflection
                          </p>
                          <p className="text-base italic text-[var(--text-primary)] mt-0.5">
                            “{item.reflection}”
                          </p>
                        </div>
                      )}

                      {item.photoIds && item.photoIds.length > 0 && (
                        <PhotoGalleryStrip photoIds={item.photoIds} />
                      )}
                    </TextmodeFrame>
                  </motion.div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Add / Edit Milestone Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Life Milestone' : 'Add Life Milestone'}
        subtitle="Record a chapter, breakthrough, or turning point on your timeline."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Milestone title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Launched independent studio, Ran first 10K, Moved cities..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Date *</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base text-[var(--text-primary)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TimelineCategory)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {TIMELINE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">What happened?</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Context, people involved, details you want to remember..."
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base text-[var(--text-primary)]">Personal reflection</span>
            <textarea
              rows={2}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Why did this moment matter?"
              className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <PhotoAttachmentPicker
              photoIds={photoIds}
              onChange={setPhotoIds}
              label="Milestone Photos"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-base text-[var(--text-primary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={major}
              onChange={(e) => setMajor(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
            />
            <span>Mark as a Major Life Milestone</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Add Milestone'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
