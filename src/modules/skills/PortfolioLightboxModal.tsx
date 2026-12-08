import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Trash2,
} from 'lucide-react';
import type { SkillPortfolioAttachment, SkillPortfolioItem } from '../../types/life';
import { formatShortDate } from '../../storage/localStore';
import { getMediaAsset } from '../../storage/idbStore';
import { formatFileSize, normalizeSafeUrl } from '../../storage/mediaUtils';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { MediaAssetImage } from '../../components/ui/MediaAssetImage';

interface PortfolioLightboxModalProps {
  item: SkillPortfolioItem | null;
  onClose: () => void;
  onEdit: (item: SkillPortfolioItem) => void;
  onDelete: (item: SkillPortfolioItem) => void;
}

export function PortfolioLightboxModal({
  item,
  onClose,
  onEdit,
  onDelete,
}: PortfolioLightboxModalProps) {
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    setImageIndex(0);
  }, [item?.id]);

  if (!item) return null;

  const images = item.attachments.filter((a) => a.isImage);
  const files = item.attachments.filter((a) => !a.isImage);
  const currentImage = images[imageIndex] ?? null;
  const safeUrl = normalizeSafeUrl(item.link);

  const handleDownloadAttachment = async (att: SkillPortfolioAttachment) => {
    const asset = await getMediaAsset(att.mediaId);
    if (!asset) return;
    const link = document.createElement('a');
    link.href = asset.dataUrl;
    link.download = att.name || 'attachment';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={item.title}
      subtitle={`${formatShortDate(item.date)} · ${item.attachments.length} attachment${
        item.attachments.length === 1 ? '' : 's'
      }`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Full-View Image Showcase */}
        {currentImage && (
          <div className="space-y-2">
            <div className="relative border border-[var(--border-strong)] bg-[var(--bg-subtle)] max-h-[56dvh] flex items-center justify-center overflow-hidden">
              <MediaAssetImage
                mediaId={currentImage.mediaId}
                alt={currentImage.name}
                className="max-h-[56dvh] w-auto max-w-full object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setImageIndex((i) => (i - 1 + images.length) % images.length)
                    }
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center bg-[var(--bg-surface)]/90 border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageIndex((i) => (i + 1) % images.length)}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center bg-[var(--bg-surface)]/90 border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-sm text-[var(--text-muted)] tnum">
              <span className="truncate">
                {currentImage.name} ({formatFileSize(currentImage.size)})
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {images.length > 1 && (
                  <span>
                    {imageIndex + 1} / {images.length}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleDownloadAttachment(currentImage)}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </Button>
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setImageIndex(idx)}
                    className={`w-16 h-12 shrink-0 border overflow-hidden cursor-pointer ${
                      idx === imageIndex
                        ? 'border-2 border-[var(--accent)]'
                        : 'border-[var(--border-rule)] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <MediaAssetImage mediaId={img.mediaId} alt={img.name} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Description */}
        {item.description && (
          <p className="text-lg text-[var(--text-secondary)] leading-snug whitespace-pre-wrap">
            {item.description}
          </p>
        )}

        {/* Non-image File Attachments */}
        {files.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-base text-[var(--text-muted)]">Attached files</h4>
            <ul className="divide-y divide-[var(--border-hairline)] border border-[var(--border-rule)]">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    <span className="text-base text-[var(--text-primary)] truncate">
                      {file.name}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] tnum shrink-0">
                      ({formatFileSize(file.size)})
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleDownloadAttachment(file)}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
          <div>
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-base text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] inline-flex items-center gap-1.5 interactive-transition"
              >
                <span>Open project link</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onDelete(item);
                onClose();
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
