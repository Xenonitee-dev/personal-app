import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button } from '../../components/ui/Button';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { listItemVariants } from '../../design/motion';

export function PrioritiesModule() {
  const {
    data,
    selectedDate,
    addPriority,
    togglePriority,
    updatePriority,
    deletePriority,
    movePriority,
  } = useLifeStore();

  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const priorities = data.prioritiesByDate[selectedDate] ?? [];
  const completedCount = priorities.filter((p) => p.completed).length;
  const remainingSlots = Math.max(0, 3 - priorities.length);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || remainingSlots === 0) return;
    addPriority(newTitle, selectedDate);
    setNewTitle('');
  };

  const startEdit = (id: string, title: string) => {
    setEditingId(id);
    setEditingTitle(title);
  };

  const saveEdit = () => {
    if (editingId && editingTitle.trim()) {
      updatePriority(editingId, editingTitle, selectedDate);
    }
    setEditingId(null);
    setEditingTitle('');
  };

  return (
    <TextmodeFrame className="p-5 flex flex-col">
      <SectionHeader index="01" title="Top 3 Priorities" meta={`${completedCount}/3 done`} />

      {priorities.length > 0 && (
        <ol className="divide-y divide-[var(--border-hairline)] mb-3">
          <AnimatePresence initial={false}>
            {priorities.map((item, idx) => {
              const isEditing = editingId === item.id;
              return (
                <motion.li
                  key={item.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="py-3 flex items-center gap-3 group"
                >
                  <span
                    className={`text-xl leading-none tnum w-9 shrink-0 ${
                      item.completed ? 'text-[var(--text-muted)]' : 'text-[var(--accent)]'
                    }`}
                  >
                    [0{idx + 1}]
                  </span>

                  <Checkbox
                    checked={item.completed}
                    onChange={() => togglePriority(item.id, selectedDate)}
                    ariaLabel={`Mark priority ${idx + 1} "${item.title}" as ${
                      item.completed ? 'incomplete' : 'complete'
                    }`}
                    accent
                  />

                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-1.5 min-w-0">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        aria-label="Edit priority title"
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] focus:outline-none"
                      />
                      <Button variant="primary" size="icon" onClick={saveEdit} aria-label="Save">
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span
                        className={`flex-1 min-w-0 text-xl leading-[1.15] break-words interactive-transition ${
                          item.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {item.title}
                      </span>

                      <div className="flex items-center gap-0.5 shrink-0 sm:opacity-75 sm:group-hover:opacity-100 focus-within:opacity-100 interactive-transition">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => movePriority(item.id, 'up', selectedDate)}
                          disabled={idx === 0}
                          aria-label={`Move "${item.title}" up`}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => movePriority(item.id, 'down', selectedDate)}
                          disabled={idx === priorities.length - 1}
                          aria-label={`Move "${item.title}" down`}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEdit(item.id, item.title)}
                          aria-label={`Edit "${item.title}"`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deletePriority(item.id, selectedDate)}
                          aria-label={`Remove "${item.title}"`}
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
        </ol>
      )}

      {remainingSlots > 0 ? (
        <form onSubmit={handleAdd} className="flex items-center gap-2 mt-auto">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={`Set priority #${priorities.length + 1} (${remainingSlots} slot${
              remainingSlots > 1 ? 's' : ''
            } open)...`}
            aria-label="New top priority"
            className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
          />
          <Button type="submit" variant="primary" size="md" disabled={!newTitle.trim()}>
            <Plus className="w-4 h-4" />
            <span>Set</span>
          </Button>
        </form>
      ) : (
        <div className="mt-auto pt-3 border-t border-[var(--border-rule)] flex items-center justify-between gap-2 text-base">
          <span className="text-[var(--text-muted)]">
            {completedCount === 3
              ? 'All 3 focus priorities completed.'
              : '3/3 focus slots locked. Finish or remove one to swap.'}
          </span>
          {completedCount === 3 && (
            <span className="text-[var(--success)] whitespace-nowrap">[DONE]</span>
          )}
        </div>
      )}
    </TextmodeFrame>
  );
}
