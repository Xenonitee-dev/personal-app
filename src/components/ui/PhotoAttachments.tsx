import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Image as ImageIcon, X } from 'lucide-react';
import {
  getCachedMediaAsset,
  getMediaAsset,
  type MediaAssetRecord,
} from '../../storage/idbStore';
import { compressAndStoreMediaFile, formatFileSize } from '../../storage/mediaUtils';
import { Button } from './Button';
import { Modal } from './Modal';

function useResolvedMediaAssets(photoIds: string[]) {
  const [assets, setAssets] = useState<Record<string, MediaAssetRecord | null>>(() => {
    const initial: Record<string, MediaAssetRecord | null> = {};
    photoIds.forEach((id) => {
      const cached = getCachedMediaAsset(id);
      if (cached) initial[id] = cached;
    });
    return initial;
  });

  useEffect(() => {
    let cancelled = false;
    photoIds.forEach((id) => {
      const cached = getCachedMediaAsset(id);
      if (cached) {
        setAssets((prev) => (prev[id] ? prev : { ...prev, [id]: cached }));
        return;
      }
      getMediaAsset(id).then((rec) => {
        if (cancelled) return;
        setAssets((prev) => ({ ...prev, [id]: rec }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [photoIds]);

  return assets;
}

interface PhotoAttachmentPickerProps {
  photoIds: string[];
  onChange: (nextIds: string[]) => void;
  maxPhotos?: number;
  label?: string;
}

export function PhotoAttachmentPicker({
  photoIds,
  onChange,
  maxPhotos = 6,
  label = 'Photos',
}: PhotoAttachmentPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const assets = useResolvedMediaAssets(photoIds);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    const remaining = Math.max(0, maxPhotos - photoIds.length);
    if (remaining === 0) {
      setError(`Maximum of ${maxPhotos} photos attached.`);
      return;
    }

    const picked = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remaining);

    if (picked.length === 0) {
      setError('Please select image files (JPG, PNG, WebP).');
      return;
    }

    setUploading(true);
    try {
      const addedIds: string[] = [];
      for (const file of picked) {
        const rec = await compressAndStoreMediaFile(file, {
          maxDimension: 1440,
          quality: 0.82,
        });
        addedIds.push(rec.id);
      }
      onChange([...photoIds, ...addedIds]);
    } catch {
      setError('Could not process one or more photos.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = (id: string) => {
    onChange(photoIds.filter((pid) => pid !== id));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-base text-[var(--text-secondary)] inline-flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-[var(--accent)]" />
          <span>
            {label} ({photoIds.length}/{maxPhotos})
          </span>
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
          aria-label="Attach photos"
        />

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={uploading || photoIds.length >= maxPhotos}
          onClick={() => fileInputRef.current?.click()}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>{uploading ? 'Compressing...' : 'Attach photos'}</span>
        </Button>
      </div>

      {error && (
        <p className="text-xs text-[var(--accent)]" role="alert">
          {error}
        </p>
      )}

      {photoIds.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {photoIds.map((id) => {
            const rec = assets[id];
            return (
              <div
                key={id}
                className="relative group aspect-square border border-[var(--border-strong)] bg-[var(--bg-subtle)] overflow-hidden"
              >
                {rec?.dataUrl ? (
                  <img
                    src={rec.dataUrl}
                    alt={rec.name || 'Attached photo'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)] font-code">
                    Loading...
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(id)}
                  aria-label="Remove attached photo"
                  className="absolute top-1 right-1 w-6 h-6 bg-[var(--invert-bg)]/90 text-[var(--invert-fg)] border border-[var(--border-strong)] inline-flex items-center justify-center cursor-pointer hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                {rec?.size ? (
                  <span className="absolute bottom-0 inset-x-0 px-1 py-0.5 bg-black/60 text-white text-[10px] font-code tnum truncate">
                    {formatFileSize(rec.size)}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface PhotoGalleryStripProps {
  photoIds?: string[];
  compact?: boolean;
}

export function PhotoGalleryStrip({ photoIds, compact = false }: PhotoGalleryStripProps) {
  const ids = photoIds ?? [];
  const assets = useResolvedMediaAssets(ids);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (ids.length === 0) return null;

  const activeId = lightboxIndex !== null ? ids[lightboxIndex] : null;
  const activeAsset = activeId ? assets[activeId] : null;

  return (
    <>
      <div
        className={`grid gap-2 mt-2.5 ${
          compact
            ? 'grid-cols-3 sm:grid-cols-4'
            : ids.length === 1
              ? 'grid-cols-1 max-w-sm'
              : 'grid-cols-2 sm:grid-cols-3'
        }`}
      >
        {ids.map((id, idx) => {
          const rec = assets[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              aria-label={`View photo ${idx + 1} of ${ids.length}`}
              className="relative aspect-[4/3] border border-[var(--border-strong)] bg-[var(--bg-subtle)] overflow-hidden cursor-pointer group hover:border-[var(--accent)] interactive-transition"
            >
              {rec?.dataUrl ? (
                <img
                  src={rec.dataUrl}
                  alt={rec.name || `Photo ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] interactive-transition"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-code text-[var(--text-muted)]">
                  Photo
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Lightbox Viewer Modal */}
      <Modal
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        title={activeAsset?.name || 'Attached Photo'}
        subtitle={
          lightboxIndex !== null ? `Photo ${lightboxIndex + 1} of ${ids.length}` : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {activeAsset?.dataUrl ? (
          <div className="space-y-3">
            <div className="border border-[var(--border-strong)] bg-black/90 flex items-center justify-center max-h-[65vh] overflow-hidden">
              <img
                src={activeAsset.dataUrl}
                alt={activeAsset.name || 'Full-size photo'}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[65vh] object-contain"
              />
            </div>

            {ids.length > 1 && lightboxIndex !== null && (
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + ids.length) % ids.length)
                  }
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </Button>
                <span className="text-sm font-code text-[var(--text-muted)] tnum">
                  {lightboxIndex + 1} / {ids.length}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % ids.length)}
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)] py-6 text-center">
            Loading photo from local storage...
          </p>
        )}
      </Modal>
    </>
  );
}
