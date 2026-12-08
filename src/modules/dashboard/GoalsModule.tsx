import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { GoalItem } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { PatternEmptyState } from '../../components/textmode/PatternEmptyState';
import { TRANSITION_FAST, listItemVariants } from '../../design/motion';

type GoalFilter = 'all' | 'open' | 'done';

export function GoalsModule() {
  const {
    data,
    selectedDate,
    addGoal,
    toggleGoal,
    updateGoal,
    deleteGoal,
    restoreDeletedGoal,
  } = useLifeStore();
  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState<GoalFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [deletedGoal, setDeletedGoal] = useState<GoalItem | null>(null);

  useEffect(() => {
    if (!deletedGoal) return;
    const timer = window.setTimeout(() => setDeletedGoal(null), 5000);
    return () => window.clearTimeout(timer);
  }, [deletedGoal]);

  const dayGoals = data.goals.filter((g) => !g.archived && g.date === selectedDate);
  const completedCount = dayGoals.filter((g) => g.completed).length;

  const visibleGoals = dayGoals.filter((g) => {
    if (filter === 'open') return !g.completed;
    if (filter === 'done') return g.completed;
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addGoal(newTitle, selectedDate);
    setNewTitle('');
  };

  const startEdit = (id: string, title: string) => {
    setEditingId(id);
    setEditingTitle(title);
  };

  const saveEdit = () => {
    if (editingId && editingTitle.trim()) {
      updateGoal(editingId, editingTitle);
    }
    setEditingId(null);
    setEditingTitle('');
  };

  return (
    <TextmodeFrame className="p-5 flex flex-col">
      <SectionHeader
        index="02"
        title="Today's Goals"
        meta={`${completedCount}/${dayGoals.length}`}
        action={
          <div
            className="inline-flex items-center border border-[var(--border-strong)] divide-x divide-[var(--border-strong)]"
            role="tablist"
            aria-label="Filter goals"
          >
            {(['all', 'open', 'done'] as GoalFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-base leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                  filter === key
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                }`}
              >
                {key === 'all' ? 'All' : key === 'open' ? 'Open' : 'Done'}
              </button>
            ))}
          </div>
        }
      />

      <form onSubmit={handleAdd} className="flex items-center gap-2 mb-4">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a goal for this day..."
          aria-label="New goal title"
          className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
        />
        <Button type="submit" variant="primary" size="md" disabled={!newTitle.trim()}>
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </Button>
      </form>

      <AnimatePresence>
        {deletedGoal && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="mb-3 px-3 py-2 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex items-center justify-between gap-2"
          >
            <span className="text-base truncate">Deleted "{deletedGoal.title}".</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  restoreDeletedGoal(deletedGoal);
                  setDeletedGoal(null);
                }}
                className="px-2.5 py-1 border border-[var(--invert-fg)] text-sm leading-none hover:bg-[var(--accent)] hover:border-[var(--accent)] cursor-pointer interactive-transition"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => setDeletedGoal(null)}
                aria-label="Dismiss undo notification"
                className="p-0.5 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {visibleGoals.length === 0 ? (
        <PatternEmptyState className="py-8 text-center border border-dashed border-[var(--border-rule)]">
          <p className="text-lg text-[var(--text-secondary)]">
            {dayGoals.length === 0
              ? 'No goals logged for this date yet.'
              : `No ${filter} goals for this date.`}
          </p>
          <p className="text-base text-[var(--text-muted)] mt-1">
            {dayGoals.length === 0
              ? 'Enter a concrete outcome above to begin.'
              : 'Switch the filter or add another goal.'}
          </p>
        </PatternEmptyState>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          <AnimatePresence initial={false}>
            {visibleGoals.map((goal) => {
              const isEditing = editingId === goal.id;
              return (
                <motion.li
                  key={goal.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="py-3 flex items-center gap-3 group"
                >
                  <Checkbox
                    checked={goal.completed}
                    onChange={() => toggleGoal(goal.id)}
                    ariaLabel={`Mark "${goal.title}" as ${goal.completed ? 'incomplete' : 'complete'}`}
                  />

                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        aria-label="Edit goal title"
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] focus:outline-none"
                      />
                      <Button variant="primary" size="icon" onClick={saveEdit} aria-label="Save goal">
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel edit"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span
                        className={`flex-1 min-w-0 text-xl leading-[1.15] break-words interactive-transition ${
                          goal.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {goal.title}
                      </span>

                      <div className="flex items-center gap-0.5 shrink-0 sm:opacity-75 sm:group-hover:opacity-100 focus-within:opacity-100 interactive-transition">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEdit(goal.id, goal.title)}
                          aria-label={`Edit "${goal.title}"`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            deleteGoal(goal.id);
                            setDeletedGoal(goal);
                          }}
                          aria-label={`Delete "${goal.title}"`}
                          className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] hover:border-[var(--accent)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </TextmodeFrame>
  );
}
