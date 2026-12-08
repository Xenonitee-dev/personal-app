import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Edit3,
  ExternalLink,
  FileText,
  GraduationCap,
  ImagePlus,
  PlaySquare,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  KNOWLEDGE_STATUSES,
  KNOWLEDGE_TYPES,
  type KnowledgeItem,
  type KnowledgeItemStatus,
  type KnowledgeItemType,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { normalizeSafeUrl, readFileAsDataUrl } from '../../storage/mediaUtils';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MediaAssetImage } from '../../components/ui/MediaAssetImage';
import { ImageCropperModal } from '../../components/ui/ImageCropperModal';

interface KnowledgeLibraryPanelProps {
  onFeedback: (msg: string) => void;
}

const TYPE_ICONS: Record<KnowledgeItemType, React.ComponentType<{ className?: string }>> = {
  article: FileText,
  course: GraduationCap,
  video: PlaySquare,
};

export function KnowledgeLibraryPanel({ onFeedback }: KnowledgeLibraryPanelProps) {
  const { data, addKnowledgeItem, updateKnowledgeItem, deleteKnowledgeItem } = useLifeStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | KnowledgeItemType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | KnowledgeItemStatus>('all');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KnowledgeItem | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<KnowledgeItemType>('article');
  const [status, setStatus] = useState<KnowledgeItemStatus>('todo');
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [thumbnailMediaId, setThumbnailMediaId] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<{ dataUrl: string; name: string } | null>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.reading.knowledgeItems.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.notes} ${item.tags.join(' ')} ${item.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.reading.knowledgeItems, search, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setUrl('');
    setType('article');
    setStatus('todo');
    setProgress(0);
    setNotes('');
    setTagsInput('');
    setThumbnailMediaId(null);
    setModalOpen(true);
  };

  const openEdit = (item: KnowledgeItem) => {
    setEditing(item);
    setTitle(item.title);
    setUrl(item.url);
    setType(item.type);
    setStatus(item.status);
    setProgress(item.progress);
    setNotes(item.notes);
    setTagsInput(item.tags.join(', '));
    setThumbnailMediaId(item.thumbnailMediaId);
    setModalOpen(true);
  };

  const handleThumbPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const dataUrl = await readFileAsDataUrl(file);
    setCropSource({ dataUrl, name: file.name || 'thumbnail.jpg' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      title,
      url,
      type,
      status,
      progress: status === 'done' ? 100 : progress,
      notes,
      tags,
      thumbnailMediaId,
    };
    if (editing) {
      updateKnowledgeItem(editing.id, payload);
      onFeedback(`Updated "${title.trim()}".`);
    } else {
      addKnowledgeItem(payload);
      onFeedback(`Saved "${title.trim()}" to Knowledge Library.`);
    }
    setModalOpen(false);
  };

  const statusLabel = (s: KnowledgeItemStatus) =>
    KNOWLEDGE_STATUSES.find((x) => x.id === s)?.label ?? s;

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <TextmodeFrame className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles, courses, videos, or tags..."
              className="w-full min-h-[40px] pl-9 pr-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | KnowledgeItemType)}
            aria-label="Filter by resource type"
            className="min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          >
            <option value="all">All types</option>
            {KNOWLEDGE_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}s
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | KnowledgeItemStatus)}
            aria-label="Filter by status"
            className="min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          >
            <option value="all">All statuses</option>
            {KNOWLEDGE_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <Button variant="accent" size="md" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          <span>Add resource</span>
        </Button>
      </TextmodeFrame>

      {/* Grid of Articles, Courses, Videos */}
      {filtered.length === 0 ? (
        <TextmodeFrame className="p-10 text-center space-y-3">
          <BookOpen className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
          <p className="text-xl text-[var(--text-secondary)]">
            {data.reading.knowledgeItems.length === 0
              ? 'Save articles, courses, and videos to build your Knowledge Library.'
              : 'No resources match your current filters.'}
          </p>
          <Button variant="accent" size="md" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            <span>Add first resource</span>
          </Button>
        </TextmodeFrame>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const Icon = TYPE_ICONS[item.type];
            const safeUrl = normalizeSafeUrl(item.url);

            return (
              <article
                key={item.id}
                className="border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* Optional 16:9 Thumbnail or clean typographic header strip */}
                  {item.thumbnailMediaId ? (
                    <div className="aspect-video w-full border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] overflow-hidden">
                      <MediaAssetImage
                        mediaId={item.thumbnailMediaId}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 flex items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        <Icon className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span>{KNOWLEDGE_TYPES.find((t) => t.id === item.type)?.label}</span>
                      </span>
                      <span
                        className={
                          item.status === 'done'
                            ? 'text-[var(--success)]'
                            : item.status === 'in-progress'
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)]'
                        }
                      >
                        {statusLabel(item.status)}
                      </span>
                    </div>
                  )}

                  <div className="p-4 space-y-2.5">
                    {item.thumbnailMediaId && (
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span>{KNOWLEDGE_TYPES.find((t) => t.id === item.type)?.label}</span>
                        </span>
                        <span
                          className={
                            item.status === 'done'
                              ? 'text-[var(--success)]'
                              : item.status === 'in-progress'
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-muted)]'
                          }
                        >
                          {statusLabel(item.status)}
                        </span>
                      </div>
                    )}

                    <h3 className="text-xl leading-tight text-[var(--text-primary)]">
                      {item.title}
                    </h3>

                    {item.notes && (
                      <p className="text-base text-[var(--text-secondary)] leading-snug line-clamp-3">
                        {item.notes}
                      </p>
                    )}

                    {item.tags.length > 0 && (
                      <p className="text-sm text-[var(--text-muted)]">
                        {item.tags.map((t) => `#${t}`).join(' · ')}
                      </p>
                    )}

                    {/* Progress bar + quick status cycle */}
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between text-sm text-[var(--text-muted)] tnum">
                        <span>Progress</span>
                        <span className="text-[var(--text-primary)]">{item.progress}%</span>
                      </div>
                      <ProgressBar
                        value={item.progress}
                        label={`${item.title} progress`}
                        accent={item.status === 'in-progress' || item.progress >= 100}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 flex items-center justify-between gap-2">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-2.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center gap-1.5 interactive-transition"
                    >
                      <span>Open link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">No link</span>
                  )}

                  <div className="flex items-center gap-1">
                    <select
                      value={item.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as KnowledgeItemStatus;
                        updateKnowledgeItem(item.id, {
                          ...item,
                          status: nextStatus,
                          progress:
                            nextStatus === 'done'
                              ? 100
                              : nextStatus === 'todo'
                                ? 0
                                : Math.max(10, item.progress),
                        });
                      }}
                      aria-label={`Change status for ${item.title}`}
                      className="min-h-[32px] px-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-xs text-[var(--text-primary)] cursor-pointer"
                    >
                      {KNOWLEDGE_STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        deleteKnowledgeItem(item.id);
                        onFeedback(`Removed "${item.title}".`);
                      }}
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Resource Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Knowledge Resource' : 'Add Knowledge Resource'}
        subtitle="Save articles, courses, and videos with notes, progress, and an optional thumbnail."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Crafting Interpreters"
              required
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Link (URL)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-base text-[var(--text-secondary)] mb-1">Type</span>
              <div className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {KNOWLEDGE_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id)}
                    className={`min-h-[38px] text-sm cursor-pointer interactive-transition ${
                      type === t.id
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-base text-[var(--text-secondary)] mb-1">Status</span>
              <div className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
                {KNOWLEDGE_STATUSES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStatus(s.id);
                      if (s.id === 'done') setProgress(100);
                      else if (s.id === 'todo') setProgress(0);
                    }}
                    className={`min-h-[38px] text-sm cursor-pointer interactive-transition ${
                      status === s.id
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-base text-[var(--text-secondary)] mb-1">
              <span>Progress</span>
              <span className="tnum text-[var(--text-primary)]">{progress}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => {
                const v = Number(e.target.value);
                setProgress(v);
                if (v === 100) setStatus('done');
                else if (v > 0 && status === 'todo') setStatus('in-progress');
              }}
              className="w-full accent-[var(--accent)] cursor-pointer"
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
              placeholder="Summary, timestamps, key takeaways..."
              className="w-full p-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="design, engineering, essay"
              className="w-full min-h-[40px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
            />
          </div>

          {/* Optional Thumbnail Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base text-[var(--text-secondary)]">
                Thumbnail (optional)
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleThumbPick}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => thumbInputRef.current?.click()}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{thumbnailMediaId ? 'Replace' : 'Upload'}</span>
                </Button>
                {thumbnailMediaId && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setThumbnailMediaId(null)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
            {thumbnailMediaId && (
              <div className="aspect-video max-w-[240px] border border-[var(--border-strong)] overflow-hidden">
                <MediaAssetImage mediaId={thumbnailMediaId} alt="Resource thumbnail preview" />
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="md" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="md">
              {editing ? 'Save changes' : 'Save resource'}
            </Button>
          </div>
        </form>
      </Modal>

      <ImageCropperModal
        open={Boolean(cropSource)}
        sourceDataUrl={cropSource?.dataUrl ?? null}
        fileName={cropSource?.name ?? 'thumbnail.jpg'}
        aspect="landscape"
        onClose={() => setCropSource(null)}
        onConfirm={({ mediaId }) => setThumbnailMediaId(mediaId)}
      />
    </div>
  );
}
