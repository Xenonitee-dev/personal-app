import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArchiveRestore,
  Briefcase,
  Calendar,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  PROJECT_STAGES,
  type ProjectItem,
  type ProjectKind,
  type ProjectStage,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatShortDate } from '../../storage/localStore';
import {
  evaluateEffortPotential,
  type EffortPotentialQuadrant,
} from '../../storage/projectsStore';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { TAP_PRESS, TRANSITION_FAST, pageVariants } from '../../design/motion';
import { PipelineBoardView } from './PipelineBoardView';
import { BusinessIdeasSection } from './BusinessIdeasSection';
import { EffortPotentialMatrix } from './EffortPotentialMatrix';
import { ProjectFormModal } from './ProjectFormModal';
import { ProjectDetailModal } from './ProjectDetailModal';

type ProjectsSection = 'pipeline' | 'business' | 'matrix' | 'archived';

interface ProjectsViewProps {
  onNavigateCalendar?: () => void;
}

export function ProjectsView({ onNavigateCalendar }: ProjectsViewProps) {
  const {
    data,
    moveProjectStage,
    archiveProjectItem,
    restoreProjectItem,
    deleteProjectItem,
    restoreDeletedProjectItem,
  } = useLifeStore();

  const [section, setSection] = useState<ProjectsSection>('pipeline');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | ProjectKind>('all');
  const [quadrantFilter, setQuadrantFilter] = useState<'all' | EffortPotentialQuadrant>('all');

  // Modals
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProjectItem | null>(null);
  const [defaultKind, setDefaultKind] = useState<ProjectKind>('project');
  const [defaultStage, setDefaultStage] = useState<ProjectStage>('idea');
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<ProjectItem | null>(null);

  // Feedback, Archive Undo & Delete Undo
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastArchived, setLastArchived] = useState<ProjectItem | null>(null);
  const [lastDeleted, setLastDeleted] = useState<ProjectItem | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!lastArchived) return;
    const t = window.setTimeout(() => setLastArchived(null), 8000);
    return () => window.clearTimeout(t);
  }, [lastArchived]);

  useEffect(() => {
    if (!lastDeleted) return;
    const t = window.setTimeout(() => setLastDeleted(null), 8000);
    return () => window.clearTimeout(t);
  }, [lastDeleted]);

  const activeItems = useMemo(
    () => data.projects.items.filter((i) => !i.archived),
    [data.projects.items]
  );
  const archivedItems = useMemo(
    () => data.projects.items.filter((i) => i.archived),
    [data.projects.items]
  );
  const businessItems = useMemo(
    () => activeItems.filter((i) => i.kind === 'business'),
    [activeItems]
  );

  const openItem = useMemo(
    () =>
      openItemId
        ? data.projects.items.find((i) => i.id === openItemId) ?? null
        : null,
    [openItemId, data.projects.items]
  );

  const filteredPipelineItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeItems.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (quadrantFilter !== 'all') {
        const { quadrant } = evaluateEffortPotential(item.effort, item.potential);
        if (quadrant !== quadrantFilter) return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.businessModel.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeItems, search, kindFilter, quadrantFilter]);

  const summary = useMemo(() => {
    const building = activeItems.filter((i) => i.stage === 'building').length;
    const launched = activeItems.filter((i) => i.stage === 'launched').length;
    const quickWins = activeItems.filter(
      (i) => evaluateEffortPotential(i.effort, i.potential).quadrant === 'Quick Win'
    ).length;
    const withDeadlines = activeItems.filter((i) => Boolean(i.deadline)).length;
    return { building, launched, quickWins, withDeadlines };
  }, [activeItems]);

  const openCreateForm = (kind: ProjectKind = 'project', stage: ProjectStage = 'idea') => {
    setEditingItem(null);
    setDefaultKind(kind);
    setDefaultStage(stage);
    setFormOpen(true);
  };

  const handleMoveStage = (item: ProjectItem, stage: ProjectStage) => {
    moveProjectStage(item.id, stage);
    const label = PROJECT_STAGES.find((s) => s.id === stage)?.label ?? stage;
    setFeedback(`Moved "${item.title}" to ${label}.`);
  };

  const handleArchive = (item: ProjectItem) => {
    archiveProjectItem(item.id);
    setLastDeleted(null);
    setLastArchived(item);
    setFeedback(`Archived "${item.title}".`);
  };

  const handleRestore = (item: ProjectItem) => {
    restoreProjectItem(item.id);
    if (lastArchived?.id === item.id) setLastArchived(null);
    setFeedback(`Restored "${item.title}" to active pipeline.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmItem) return;
    const target = deleteConfirmItem;
    deleteProjectItem(target.id);
    if (openItemId === target.id) setOpenItemId(null);
    if (editingItem?.id === target.id) {
      setEditingItem(null);
      setFormOpen(false);
    }
    setLastArchived(null);
    setLastDeleted(target);
    setDeleteConfirmItem(null);
    setFeedback(`Deleted "${target.title}".`);
  };

  const handleUndoDelete = (item: ProjectItem) => {
    restoreDeletedProjectItem(item);
    setLastDeleted(null);
    setFeedback(`Restored "${item.title}".`);
  };

  const bannerIntensity =
    activeItems.length > 0
      ? Math.max(0.28, Math.min(1, (summary.building + summary.launched) / activeItems.length))
      : 0.3;

  return (
    <div className="space-y-5">
      {/* Unified ASCII Hero Header */}
      <AsciiHeroBanner
        kicker={`PIPELINE · ${activeItems.length} ACTIVE · ${summary.launched} LAUNCHED`}
        title="Ideas"
        italicSuffix="& Projects"
        intensity={bannerIntensity}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => openCreateForm('business', 'idea')}
            >
              <Briefcase className="w-4 h-4" />
              <span>Business idea</span>
            </Button>
            <Button
              variant="accent"
              size="md"
              onClick={() => openCreateForm('project', 'idea')}
            >
              <Plus className="w-4 h-4" />
              <span>New project</span>
            </Button>
          </div>
        }
      />

      {/* 4-Column Summary Strip */}
      <TextmodeFrame className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-rule)]">
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Active pipeline</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {activeItems.length}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {summary.withDeadlines} on Calendar
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Building now</p>
          <p className="text-3xl leading-none text-[var(--accent)] tnum mt-1.5">
            {summary.building}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {summary.launched} launched
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Business ideas</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {businessItems.length}
          </p>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Dedicated venture board
          </p>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-muted)]">Quick wins</p>
          <p className="text-3xl leading-none text-[var(--text-primary)] tnum mt-1.5">
            {summary.quickWins}
          </p>
          <p className="text-sm text-[var(--text-muted)] tnum mt-1">
            {archivedItems.length} archived
          </p>
        </div>
      </TextmodeFrame>

      {/* Primary Section Switcher */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)]"
        role="tablist"
        aria-label="Ideas and Projects views"
      >
        {(
          [
            { id: 'pipeline', label: 'Pipeline Board', count: activeItems.length },
            { id: 'business', label: 'Business Ideas', count: businessItems.length },
            { id: 'matrix', label: 'Effort vs. Potential', count: activeItems.length },
            { id: 'archived', label: 'Archived', count: archivedItems.length },
          ] as { id: ProjectsSection; label: string; count: number }[]
        ).map((tab) => {
          const active = section === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              onClick={() => setSection(tab.id)}
              className={`min-h-[46px] px-3 sm:px-4 text-base sm:text-lg leading-none flex items-center justify-between gap-2 cursor-pointer interactive-transition ${
                active
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className="truncate">{tab.label}</span>
              <span
                className={`text-sm tnum shrink-0 ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {tab.count}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Feedback / Archive & Delete Undo Strip */}
      <AnimatePresence>
        {(feedback || lastArchived || lastDeleted) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-base">
              {feedback ||
                (lastDeleted
                  ? `Deleted "${lastDeleted.title}".`
                  : `Archived "${lastArchived?.title}".`)}
            </span>
            <div className="flex items-center gap-2">
              {lastDeleted && (
                <button
                  type="button"
                  onClick={() => handleUndoDelete(lastDeleted)}
                  className="min-h-[32px] px-3 bg-[var(--accent)] text-[var(--accent-fg)] text-base inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo delete</span>
                </button>
              )}
              {!lastDeleted && lastArchived && (
                <button
                  type="button"
                  onClick={() => handleRestore(lastArchived)}
                  className="min-h-[32px] px-3 bg-[var(--accent)] text-[var(--accent-fg)] text-base inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo archive</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setLastArchived(null);
                  setLastDeleted(null);
                }}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Section Content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={section}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-4"
        >
          {section === 'pipeline' && (
            <>
              {/* Pipeline Filter Bar */}
              <TextmodeFrame className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 min-w-0 max-w-md">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ideas, projects, models, or tags..."
                    aria-label="Search ideas and projects"
                    className="w-full min-h-[38px] pl-9 pr-3 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                    role="group"
                    aria-label="Filter by kind"
                  >
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'project', label: 'Projects' },
                        { id: 'business', label: 'Business' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={kindFilter === opt.id}
                        onClick={() => setKindFilter(opt.id)}
                        className={`min-h-[36px] px-2.5 text-sm cursor-pointer interactive-transition ${
                          kindFilter === opt.id
                            ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={quadrantFilter}
                    onChange={(e) =>
                      setQuadrantFilter(e.target.value as 'all' | EffortPotentialQuadrant)
                    }
                    aria-label="Filter by effort vs potential quadrant"
                    className="min-h-[36px] px-2.5 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">All scores</option>
                    <option value="Quick Win">Quick Wins</option>
                    <option value="Major Bet">Major Bets</option>
                    <option value="Fill-In">Fill-Ins</option>
                    <option value="Reconsider">Reconsider</option>
                  </select>

                  {onNavigateCalendar && (
                    <Button variant="secondary" size="sm" onClick={onNavigateCalendar}>
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Calendar</span>
                    </Button>
                  )}
                </div>
              </TextmodeFrame>

              <PipelineBoardView
                items={filteredPipelineItems}
                onMoveStage={handleMoveStage}
                onOpenItem={(item) => setOpenItemId(item.id)}
                onArchiveItem={handleArchive}
                onDeleteItem={(item) => setDeleteConfirmItem(item)}
                onAddInStage={(stage) =>
                  openCreateForm(kindFilter === 'business' ? 'business' : 'project', stage)
                }
              />
            </>
          )}

          {section === 'business' && (
            <BusinessIdeasSection
              items={data.projects.items}
              onOpenItem={(item) => setOpenItemId(item.id)}
              onEditItem={(item) => {
                setEditingItem(item);
                setFormOpen(true);
              }}
              onMoveStage={handleMoveStage}
              onArchiveItem={handleArchive}
              onDeleteItem={(item) => setDeleteConfirmItem(item)}
              onOpenNewModal={() => openCreateForm('business', 'idea')}
              onFeedback={setFeedback}
            />
          )}

          {section === 'matrix' && (
            <EffortPotentialMatrix
              items={activeItems}
              onOpenItem={(item) => setOpenItemId(item.id)}
            />
          )}

          {section === 'archived' && (
            <TextmodeFrame className="p-4 sm:p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                <div>
                  <h2 className="text-2xl leading-none text-[var(--text-primary)]">
                    Archived Ideas & Projects
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    Archived items are preserved safely so nothing is lost. Restore anytime.
                  </p>
                </div>
                <span className="text-base text-[var(--text-muted)] tnum">
                  {archivedItems.length}
                </span>
              </div>

              {archivedItems.length === 0 ? (
                <p className="text-base text-[var(--text-muted)] py-6 text-center">
                  No archived projects or business ideas yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {archivedItems.map((item) => {
                    const evalScore = evaluateEffortPotential(item.effort, item.potential);
                    const stageLabel =
                      PROJECT_STAGES.find((s) => s.id === item.stage)?.label ?? item.stage;
                    return (
                      <li
                        key={item.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setOpenItemId(item.id)}
                            className="text-left text-xl leading-tight text-[var(--text-primary)] hover:underline cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <p className="text-sm text-[var(--text-muted)] tnum mt-0.5">
                            {item.kind === 'business' ? 'Business Idea' : item.category} ·{' '}
                            {stageLabel} · E{item.effort}/P{item.potential} ({evalScore.quadrant})
                            {item.deadline ? ` · Due ${formatShortDate(item.deadline)}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setOpenItemId(item.id)}
                          >
                            View
                          </Button>
                          <Button
                            variant="accent"
                            size="sm"
                            onClick={() => handleRestore(item)}
                          >
                            <ArchiveRestore className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmItem(item)}
                            aria-label={`Delete ${item.title}`}
                            className="min-h-[34px] px-2.5 border border-[var(--accent)]/60 bg-[var(--bg-surface)] text-sm text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1 cursor-pointer interactive-transition"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TextmodeFrame>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modals */}
      <ProjectFormModal
        open={formOpen}
        editingItem={editingItem}
        defaultKind={defaultKind}
        defaultStage={defaultStage}
        onClose={() => setFormOpen(false)}
        onSaved={(_item, msg) => setFeedback(msg)}
        onRequestDelete={(item) => setDeleteConfirmItem(item)}
      />

      <ProjectDetailModal
        item={openItem}
        onClose={() => setOpenItemId(null)}
        onRequestEdit={(item) => {
          setOpenItemId(null);
          setEditingItem(item);
          setFormOpen(true);
        }}
        onRequestArchive={handleArchive}
        onRequestRestore={handleRestore}
        onRequestDelete={(item) => setDeleteConfirmItem(item)}
        onNavigateCalendar={onNavigateCalendar}
        onFeedback={setFeedback}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteConfirmItem)}
        onClose={() => setDeleteConfirmItem(null)}
        title="Delete item?"
        subtitle="This removes the item along with its notes and tasks. You can undo right after deleting."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          {deleteConfirmItem && (
            <div className="p-3 border border-[var(--border-rule)] bg-[var(--bg-subtle)]/40">
              <p className="text-lg text-[var(--text-primary)] leading-tight">
                {deleteConfirmItem.title}
              </p>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                {deleteConfirmItem.kind === 'business' ? 'Business Idea' : deleteConfirmItem.category}
                {' · '}
                {deleteConfirmItem.tasks.length} task
                {deleteConfirmItem.tasks.length === 1 ? '' : 's'}
              </p>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setDeleteConfirmItem(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="accent"
              size="md"
              onClick={handleConfirmDelete}
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
