import React, { useEffect, useRef, useState } from 'react';
import { Camera, Crop, ImagePlus, Trash2 } from 'lucide-react';
import {
  BOOK_GENRE_SUGGESTIONS,
  BOOK_STATUS_OPTIONS,
  type BookItem,
  type BookStatus,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { formatFileSize, readFileAsDataUrl } from '../../storage/mediaUtils';
import { getMediaAsset } from '../../storage/idbStore';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { ImageCropperModal } from '../../components/ui/ImageCropperModal';
import { BookCoverArt } from './BookCoverArt';
import { StarRating } from './StarRating';

interface BookFormModalProps {
  open: boolean;
  editingBook: BookItem | null;
  defaultStatus?: BookStatus;
  onClose: () => void;
  onRequestDelete?: (book: BookItem) => void;
  onSaved?: (book: BookItem | null, msg: string) => void;
}

export function BookFormModal({
  open,
  editingBook,
  defaultStatus = 'to-read',
  onClose,
  onRequestDelete,
  onSaved,
}: BookFormModalProps) {
  const { addBook, updateBook } = useLifeStore();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState('280');
  const [genre, setGenre] = useState('Philosophy');
  const [status, setStatus] = useState<BookStatus>(defaultStatus);
  const [rating, setRating] = useState(0);
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [coverSizeNote, setCoverSizeNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cropper state
  const [cropSource, setCropSource] = useState<{ dataUrl: string; name: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingBook) {
      setTitle(editingBook.title);
      setAuthor(editingBook.author);
      setTotalPages(String(editingBook.totalPages));
      setGenre(editingBook.genre);
      setStatus(editingBook.status);
      setRating(editingBook.rating);
      setCoverMediaId(editingBook.coverMediaId);
      setCoverSizeNote(null);
    } else {
      setTitle('');
      setAuthor('');
      setTotalPages('280');
      setGenre('Design & Craft');
      setStatus(defaultStatus);
      setRating(0);
      setCoverMediaId(null);
      setCoverSizeNote(null);
    }
    setError(null);
    setCropSource(null);
  }, [open, editingBook, defaultStatus]);

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file for the cover.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setCropSource({ dataUrl, name: file.name || 'book-cover.jpg' });
      setError(null);
    } catch {
      setError('Could not read the selected image.');
    }
  };

  const handleRecropCurrent = async () => {
    if (!coverMediaId) return;
    const existing = await getMediaAsset(coverMediaId);
    if (!existing) {
      setError('Could not load the current cover for repositioning.');
      return;
    }
    setCropSource({ dataUrl: existing.dataUrl, name: existing.name });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a book title.');
      return;
    }
    const pagesNum = Math.max(1, Math.round(Number(totalPages) || 0));
    if (!pagesNum) {
      setError('Total pages must be at least 1.');
      return;
    }

    if (editingBook) {
      updateBook(editingBook.id, {
        title: trimmedTitle,
        author: author.trim() || 'Unknown Author',
        totalPages: pagesNum,
        genre: genre.trim() || 'General',
        status,
        rating,
        coverMediaId,
      });
      onSaved?.(null, `Updated "${trimmedTitle}".`);
    } else {
      const created = addBook({
        title: trimmedTitle,
        author: author.trim() || 'Unknown Author',
        totalPages: pagesNum,
        genre: genre.trim() || 'General',
        status,
        rating,
        coverMediaId,
      });
      onSaved?.(created, `Added "${created.title}" to library.`);
    }
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editingBook ? 'Edit Book' : 'Add Book'}
        subtitle="Upload, crop, or replace a cover image — compressed and saved in IndexedDB."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            {/* Cover column */}
            <div className="sm:col-span-4 space-y-2.5">
              <div className="max-w-[168px] mx-auto sm:max-w-none">
                <BookCoverArt
                  book={{
                    title: title.trim() || 'Untitled Book',
                    author: author.trim() || 'Author',
                    genre: genre.trim() || 'Library',
                    coverMediaId,
                    status,
                  }}
                  size="md"
                />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFilePicked}
                className="hidden"
                aria-label="Upload book cover from gallery or files"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFilePicked}
                className="hidden"
                aria-label="Capture book cover with camera"
              />

              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{coverMediaId ? 'Replace' : 'Upload'}</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-full"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera</span>
                </Button>
              </div>

              {coverMediaId && (
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRecropCurrent}
                    className="w-full border border-[var(--border-rule)]"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Crop</span>
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setCoverMediaId(null);
                      setCoverSizeNote(null);
                    }}
                    className="w-full"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </Button>
                </div>
              )}

              {coverSizeNote && (
                <p className="text-xs text-[var(--success)] tnum text-center">
                  {coverSizeNote}
                </p>
              )}
            </div>

            {/* Book metadata fields */}
            <div className="sm:col-span-8 space-y-3.5">
              <div>
                <label className="block text-base text-[var(--text-secondary)] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., The Timeless Way of Building"
                  required
                  className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div>
                <label className="block text-base text-[var(--text-secondary)] mb-1">
                  Author
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g., Christopher Alexander"
                  className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-base text-[var(--text-secondary)] mb-1">
                    Total pages
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={totalPages}
                    onChange={(e) => setTotalPages(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)] tnum"
                  />
                </div>
                <div>
                  <label className="block text-base text-[var(--text-secondary)] mb-1">
                    Genre
                  </label>
                  <input
                    type="text"
                    list="book-genre-suggestions"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="Genre"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-rule)] text-lg text-[var(--text-primary)]"
                  />
                  <datalist id="book-genre-suggestions">
                    {BOOK_GENRE_SUGGESTIONS.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <span className="block text-base text-[var(--text-secondary)] mb-1.5">
                  Shelf status
                </span>
                <div
                  className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                  role="radiogroup"
                  aria-label="Book shelf"
                >
                  {BOOK_STATUS_OPTIONS.map((opt) => {
                    const active = status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setStatus(opt.id)}
                        className={`min-h-[40px] px-2 text-base leading-none cursor-pointer interactive-transition ${
                          active
                            ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-base text-[var(--text-secondary)]">
                  Rating {rating > 0 ? `(${rating}/5)` : '(optional)'}
                </span>
                <StarRating value={rating} onChange={setRating} size="md" />
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-base text-[var(--accent)]">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[var(--border-rule)] flex flex-wrap items-center justify-between gap-2">
            <div>
              {editingBook && onRequestDelete && (
                <Button
                  type="button"
                  variant="danger"
                  size="md"
                  onClick={() => onRequestDelete(editingBook)}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete book</span>
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="md" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" size="md">
                {editingBook ? 'Save changes' : 'Add to library'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <ImageCropperModal
        open={Boolean(cropSource)}
        sourceDataUrl={cropSource?.dataUrl ?? null}
        fileName={cropSource?.name ?? 'book-cover.jpg'}
        aspect="book"
        onClose={() => setCropSource(null)}
        onConfirm={({ mediaId, byteSize }) => {
          setCoverMediaId(mediaId);
          setCoverSizeNote(`Compressed & saved (${formatFileSize(byteSize)})`);
        }}
      />
    </>
  );
}
