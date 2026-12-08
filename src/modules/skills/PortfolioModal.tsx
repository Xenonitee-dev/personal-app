import React, { useEffect, useRef, useState } from 'react';
import { FileText, ImagePlus, Paperclip, Trash2 } from 'lucide-react';
import type { SkillPortfolioAttachment, SkillPortfolioItem } from '../../types/life';
import { generateId, getTodayKey } from '../../storage/localStore';
import { compressAndStoreMediaFile, formatFileSize } from '../../storage/mediaUtils';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { MediaAssetImage } from '../../components/ui/MediaAssetImage';

interface PortfolioModalProps {
  open: boolean;
  editingItem: SkillPortfolioItem | null;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    description: string;
    date: string;
    link: string;
    attachments: SkillPortfolioAttachment[];
  }) => void;
}

export function PortfolioModal({
  open,
  editingItem,
  onClose,
  onSave,
}: PortfolioModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [link, setLink] = useState('');
  const [attachments, setAttachments] = useState<SkillPortfolioAttachment[]>([]);
  const [uploading, setUploading] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setDescription(editingItem.description);
      setDate(editingItem.date);
      setLink(editingItem.link);
      setAttachments(editingItem.attachments);
    } else {
      setTitle('');
      setDescription('');
      setDate(getTodayKey());
      setLink('');
      setAttachments([]);
    }
    setUploading(false);
  }, [open, editingItem]);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    try {
      const added: SkillPortfolioAttachment[] = [];
      for (const file of files) {
        const stored = await compressAndStoreMediaFile(file, { maxDimension: 1600, quality: 0.84 });
        added.push({
          id: generateId('att'),
          mediaId: stored.id,
          name: stored.name,
          mimeType: stored.mimeType,
          size: stored.size,
          isImage: stored.mimeType.startsWith('image/'),
        });
      }
      setAttachments((prev) => [...prev, ...added]);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      date: date || getTodayKey(),
      link: link.trim(),
      attachments,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingItem ? 'Edit Portfolio Work' : 'Add Portfolio Work'}
      subtitle="Attach as many images or files as you like — stored locally in IndexedDB with no app limit."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Live Acoustic Recording #1"
              required
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)]"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-base text-[var(--text-secondary)] mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] tnum"
            />
          </div>
        </div>

        <div>
          <label className="block text-base text-[var(--text-secondary)] mb-1">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What did you build, learn, or experiment with?"
            className="w-full p-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label className="block text-base text-[var(--text-secondary)] mb-1">
            Link (optional)
          </label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[42px] px-3 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-base text-[var(--text-primary)]"
          />
        </div>

        {/* Unlimited Images & Files Upload */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-base text-[var(--text-secondary)] tnum">
              Images & files ({attachments.length})
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => imageInputRef.current?.click()}
                disabled={uploading}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add images</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>Add files</span>
              </Button>
            </div>
          </div>

          {uploading && (
            <p className="text-sm text-[var(--accent)]">Compressing & saving to IndexedDB...</p>
          )}

          {attachments.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="border border-[var(--border-rule)] bg-[var(--bg-subtle)]/40 p-2 flex flex-col justify-between gap-1.5"
                >
                  {att.isImage ? (
                    <div className="aspect-video w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                      <MediaAssetImage mediaId={att.mediaId} alt={att.name} />
                    </div>
                  ) : (
                    <div className="aspect-video w-full flex flex-col items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-center">
                      <FileText className="w-5 h-5 text-[var(--text-muted)]" />
                      <span className="text-xs text-[var(--text-secondary)] truncate w-full mt-1">
                        {att.name}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1 text-xs text-[var(--text-muted)] tnum">
                    <span className="truncate">{formatFileSize(att.size)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                      }
                      aria-label={`Remove ${att.name}`}
                      className="p-1 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[var(--border-rule)] flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" size="md" disabled={uploading}>
            {editingItem ? 'Save changes' : 'Add to portfolio'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
