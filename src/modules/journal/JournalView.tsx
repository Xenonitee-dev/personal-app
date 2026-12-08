import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getPromptForDate } from '../../storage/prompts';
import { formatLongDate, formatShortDate, getTodayKey } from '../../storage/localStore';
import { SUGGESTED_JOURNAL_TAGS, type JournalEntry } from '../../types/life';
import { Button } from '../../components/ui/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { ScrambleText } from '../../components/textmode/ScrambleText';
import { PhotoAttachmentPicker, PhotoGalleryStrip } from '../../components/ui/PhotoAttachments';
import { listItemVariants } from '../../design/motion';

export function JournalView() {
  const { data, saveJournalEntry, deleteJournalEntry } = useLifeStore();

  const today = getTodayKey();
  const [promptOffset, setPromptOffset] = useState(0);
  const dailyPrompt = useMemo(() => getPromptForDate(today, promptOffset), [today, promptOffset]);

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryDate, setEntryDate] = useState<string>(today);
  const [title, setTitle] = useState('');
  const [attachedPrompt, setAttachedPrompt] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Archive filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTagFilter, setActiveTagFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [content]);

  const allUsedTags = useMemo(() => {
    const set = new Set<string>();
    data.journalEntries.forEach((e) => e.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [data.journalEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...data.journalEntries]
      .sort((a, b) =>
        b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)
      )
      .filter((entry) => {
        if (activeTagFilter !== 'all' && !entry.tags.includes(activeTagFilter)) {
          return false;
        }
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          (entry.prompt && entry.prompt.toLowerCase().includes(q)) ||
          entry.tags.some((t) => t.includes(q))
        );
      });
  }, [data.journalEntries, activeTagFilter, searchQuery]);

  const resetComposer = () => {
    setEditingId(null);
    setEntryDate(today);
    setTitle('');
    setAttachedPrompt(null);
    setContent('');
    setTags([]);
    setTagInput('');
    setPhotoIds([]);
  };

  const handleUsePrompt = () => {
    setAttachedPrompt(dailyPrompt);
    setSavedNotice(null);
    textareaRef.current?.focus();
  };

  const addTag = (raw: string) => {
    const cleaned = raw.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-');
    if (!cleaned) return;
    setTags((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    setTagInput('');
  };

  const toggleSuggestedTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) return;

    const finalTags = tagInput.trim()
      ? [...tags, tagInput.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-')]
      : tags;

    saveJournalEntry({
      id: editingId ?? undefined,
      date: entryDate || today,
      title,
      prompt: attachedPrompt,
      content,
      tags: finalTags,
      photoIds,
    });

    setSavedNotice(editingId ? 'Entry updated' : 'Entry saved');
    resetComposer();
  };

  const loadEntryForEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEntryDate(entry.date);
    setTitle(entry.title);
    setAttachedPrompt(entry.prompt);
    setContent(entry.content);
    setTags(entry.tags);
    setTagInput('');
    setPhotoIds(entry.photoIds ?? []);
    setSavedNotice(null);
    textareaRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const wroteToday = data.journalEntries.some((e) => e.date === today);

  return (
    <div className="space-y-6">
      {/* Live ASCII Hero Stage */}
      <AsciiHeroBanner
        kicker={`${data.journalEntries.length} ${
          data.journalEntries.length === 1 ? 'entry' : 'entries'
        } archived locally`}
        title="Daily"
        italicSuffix="Journal"
        intensity={wroteToday ? 0.85 : 0.45}
        rightSlot={
          editingId ? (
            <Button variant="secondary" size="sm" onClick={resetComposer}>
              <Plus className="w-4 h-4" />
              <span>New blank entry</span>
            </Button>
          ) : undefined
        }
      />

      {/* Daily Prompt Strip */}
      <TextmodeFrame className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-base text-[var(--accent)]">
              Daily Prompt · {formatShortDate(today)}
            </p>
            <p className="text-2xl leading-[1.1] text-[var(--text-primary)] mt-1.5 text-balance italic">
              “<ScrambleText text={dailyPrompt} />”
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPromptOffset((n) => n + 1)}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Another prompt</span>
            </Button>
            <Button variant="primary" size="sm" onClick={handleUsePrompt}>
              <span>Use prompt</span>
            </Button>
          </div>
        </div>
      </TextmodeFrame>

      {/* Two-Column Workspace: Composer + Archive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Composer */}
        <TextmodeFrame className="p-5 lg:col-span-6">
          <SectionHeader
            index="01"
            title={editingId ? 'Edit Entry' : 'Write Entry'}
            meta={savedNotice ?? `${wordCount} words`}
          />

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="journal-title" className="block text-lg text-[var(--text-secondary)]">
                  Title
                </label>
                <input
                  id="journal-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setSavedNotice(null);
                  }}
                  placeholder="Headline for today's note..."
                  className="w-full min-h-[44px] px-3 py-2 text-lg leading-tight bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="journal-date" className="block text-lg text-[var(--text-secondary)]">
                  Date
                </label>
                <input
                  id="journal-date"
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full min-h-[44px] px-2.5 py-2 text-base bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition tnum"
                />
              </div>
            </div>

            {attachedPrompt && (
              <div className="p-3.5 bg-[var(--bg-subtle)] border border-[var(--border-rule)] flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-base text-[var(--accent)]">Prompt</span>
                  <p className="text-lg italic text-[var(--text-secondary)] mt-0.5 leading-tight">
                    {attachedPrompt}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setAttachedPrompt(null)}
                  aria-label="Remove attached prompt"
                  className="-mr-1.5 -mt-1.5"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="journal-body" className="block text-lg text-[var(--text-secondary)]">
                Entry
              </label>
              <textarea
                ref={textareaRef}
                id="journal-body"
                rows={7}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setSavedNotice(null);
                }}
                placeholder="Write freely. Capture observations, friction, wins, or ideas..."
                className="w-full p-3 text-xl leading-[1.2] bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none resize-y interactive-transition"
              />
            </div>

            {/* Tag Manager */}
            <div className="space-y-2.5">
              <label htmlFor="journal-tag-input" className="block text-lg text-[var(--text-secondary)]">
                Tags
              </label>

              <div className="flex items-center gap-2">
                <input
                  id="journal-tag-input"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  placeholder="Type a tag and press Enter..."
                  className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 text-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => addTag(tagInput)}
                  disabled={!tagInput.trim()}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add tag</span>
                </Button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-base leading-none bg-[var(--invert-bg)] text-[var(--invert-fg)] cursor-pointer hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] interactive-transition"
                    >
                      <span>#{tag}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-base text-[var(--text-muted)] mr-1">Quick:</span>
                {SUGGESTED_JOURNAL_TAGS.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSuggestedTag(tag)}
                      className={`min-h-[32px] px-2.5 py-0.5 text-base leading-none border cursor-pointer interactive-transition ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-rule)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Photo Attachments */}
            <div className="pt-2 border-t border-[var(--border-hairline)]">
              <PhotoAttachmentPicker
                photoIds={photoIds}
                onChange={(next) => {
                  setPhotoIds(next);
                  setSavedNotice(null);
                }}
                label="Entry Photos"
              />
            </div>

            <div className="pt-3 border-t border-[var(--border-rule)] flex items-center justify-between gap-2">
              {editingId ? (
                <Button type="button" variant="ghost" size="sm" onClick={resetComposer}>
                  Cancel edit
                </Button>
              ) : (
                <span className="text-base text-[var(--text-muted)]">
                  Saved locally in browser
                </span>
              )}

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!content.trim() && !title.trim()}
              >
                {editingId ? 'Update entry' : 'Save entry'}
              </Button>
            </div>
          </form>
        </TextmodeFrame>

        {/* Archive & Tag Filter */}
        <TextmodeFrame className="p-5 lg:col-span-6">
          <SectionHeader
            index="02"
            title="Past Entries"
            meta={`${filteredEntries.length} shown`}
          />

          <div className="space-y-3 mb-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, text, prompt, or tag..."
                aria-label="Search journal entries"
                className="w-full min-h-[42px] pl-9 pr-3 py-2 text-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-rule)] focus:border-[var(--border-strong)] focus:outline-none interactive-transition"
              />
            </div>

            {allUsedTags.length > 0 && (
              <div
                className="flex items-center overflow-x-auto border border-[var(--border-strong)] divide-x divide-[var(--border-rule)] w-fit max-w-full bg-[var(--bg-surface)]"
                role="tablist"
                aria-label="Filter journal by tag"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTagFilter === 'all'}
                  onClick={() => setActiveTagFilter('all')}
                  className={`min-h-[36px] px-3 py-1 text-base leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                    activeTagFilter === 'all'
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                  }`}
                >
                  All
                </button>
                {allUsedTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    role="tab"
                    aria-selected={activeTagFilter === tag}
                    onClick={() => setActiveTagFilter(tag)}
                    className={`min-h-[36px] px-3 py-1 text-base leading-none whitespace-nowrap shrink-0 cursor-pointer interactive-transition ${
                      activeTagFilter === tag
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredEntries.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[var(--border-rule)]">
              <p className="text-lg text-[var(--text-secondary)]">
                {data.journalEntries.length === 0
                  ? 'Your journal archive is empty.'
                  : 'No entries match your search or tag filter.'}
              </p>
              {(searchQuery || activeTagFilter !== 'all') && (
                <div className="mt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveTagFilter('all');
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              <AnimatePresence initial={false}>
                {filteredEntries.map((entry) => {
                  const isBeingEdited = editingId === entry.id;
                  const isConfirmingDelete = confirmDeleteId === entry.id;

                  return (
                    <motion.li
                      key={entry.id}
                      variants={listItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="py-4 first:pt-1 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-base text-[var(--text-muted)] tnum leading-none">
                            {formatLongDate(entry.date)}
                            {isBeingEdited && (
                              <span className="text-[var(--accent)]"> · Editing</span>
                            )}
                          </p>
                          <h3 className="text-2xl leading-[0.95] text-[var(--text-primary)] mt-1 break-words">
                            {entry.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isConfirmingDelete ? (
                            <>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  deleteJournalEntry(entry.id);
                                  if (editingId === entry.id) resetComposer();
                                  setConfirmDeleteId(null);
                                }}
                              >
                                Delete
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => loadEntryForEdit(entry)}
                                aria-label={`Edit "${entry.title}"`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setConfirmDeleteId(entry.id)}
                                aria-label={`Delete "${entry.title}"`}
                                className="hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] hover:border-[var(--accent)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>

                      {entry.prompt && (
                        <p className="text-base italic text-[var(--text-muted)] leading-tight">
                          Prompt: {entry.prompt}
                        </p>
                      )}

                      <p className="text-xl text-[var(--text-secondary)] leading-[1.2] whitespace-pre-wrap break-words">
                        {entry.content}
                      </p>

                      {entry.photoIds && entry.photoIds.length > 0 && (
                        <PhotoGalleryStrip photoIds={entry.photoIds} />
                      )}

                      {entry.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-base text-[var(--text-muted)]">
                          {entry.tags.map((tag, i) => (
                            <React.Fragment key={tag}>
                              {i > 0 && <span aria-hidden="true">·</span>}
                              <button
                                type="button"
                                onClick={() => setActiveTagFilter(tag)}
                                className="hover:text-[var(--accent)] cursor-pointer interactive-transition"
                              >
                                #{tag}
                              </button>
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </TextmodeFrame>
      </div>
    </div>
  );
}
