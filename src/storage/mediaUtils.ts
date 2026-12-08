/**
 * Client-side image compression, cropping, and safe URL/file helpers.
 * Compresses large camera/gallery photos cleanly before persisting to IndexedDB.
 */

import { generateId } from './localStore';
import { type MediaAssetRecord, saveMediaAsset } from './idbStore';

export interface CropParams {
  /** Normalized pan offset X in pixels relative to viewport preview */
  offsetX: number;
  /** Normalized pan offset Y in pixels relative to viewport preview */
  offsetY: number;
  /** Zoom multiplier >= 1 */
  zoom: number;
  /** Preview frame width in px */
  frameWidth: number;
  /** Preview frame height in px */
  frameHeight: number;
  /** Output max width in px */
  outputWidth: number;
  /** Output max height in px */
  outputHeight: number;
  /** JPEG quality 0.1..0.95 */
  quality?: number;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

/**
 * Renders a cropped and repositioned image onto an offscreen canvas and compresses it
 * into a lightweight JPEG (or WebP fallback) Data URL before saving to IndexedDB.
 */
export async function renderCroppedCompressedImage(
  sourceDataUrl: string,
  params: CropParams
): Promise<{ dataUrl: string; byteSize: number }> {
  const img = await loadImageElement(sourceDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = params.outputWidth;
  canvas.height = params.outputHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Cover-fit scale inside preview frame
  const baseScale = Math.max(
    params.frameWidth / img.naturalWidth,
    params.frameHeight / img.naturalHeight
  );
  const effectiveScale = baseScale * Math.max(1, params.zoom);

  const drawnWInFrame = img.naturalWidth * effectiveScale;
  const drawnHInFrame = img.naturalHeight * effectiveScale;

  // Top-left of drawn image in preview frame coordinates
  const imgLeftInFrame = (params.frameWidth - drawnWInFrame) / 2 + params.offsetX;
  const imgTopInFrame = (params.frameHeight - drawnHInFrame) / 2 + params.offsetY;

  // Map frame rect [0..frameWidth, 0..frameHeight] to output canvas [0..outputWidth, 0..outputHeight]
  const scaleX = params.outputWidth / params.frameWidth;
  const scaleY = params.outputHeight / params.frameHeight;

  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    imgLeftInFrame * scaleX,
    imgTopInFrame * scaleY,
    drawnWInFrame * scaleX,
    drawnHInFrame * scaleY
  );

  const quality = params.quality ?? 0.82;
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const byteSize = Math.round((dataUrl.length * 3) / 4);
  return { dataUrl, byteSize };
}

/**
 * Compresses any uploaded image automatically if it exceeds maxDimension or target size.
 * Non-image files are stored verbatim in IndexedDB with no app-imposed cap.
 */
export async function compressAndStoreMediaFile(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<MediaAssetRecord> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const isImage = file.type.startsWith('image/');

  let finalDataUrl = rawDataUrl;
  let finalMime = file.type || 'application/octet-stream';
  let finalSize = file.size;

  if (isImage && !file.type.includes('svg') && !file.type.includes('gif')) {
    try {
      const img = await loadImageElement(rawDataUrl);
      const maxDim = options?.maxDimension ?? 1280;
      const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      if (ratio < 1 || file.size > 350 * 1024) {
        const w = Math.max(1, Math.round(img.naturalWidth * ratio));
        const h = Math.max(1, Math.round(img.naturalHeight * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', options?.quality ?? 0.82);
          if (compressed.length < rawDataUrl.length) {
            finalDataUrl = compressed;
            finalMime = 'image/jpeg';
            finalSize = Math.round((compressed.length * 3) / 4);
          }
        }
      }
    } catch {
      // Fallback to original dataUrl if image decoding fails
    }
  }

  const record: MediaAssetRecord = {
    id: generateId('med'),
    name: file.name || 'attachment',
    mimeType: finalMime,
    size: finalSize,
    dataUrl: finalDataUrl,
    createdAt: new Date().toISOString(),
  };

  await saveMediaAsset(record);
  return record;
}

export async function storeDataUrlMedia(
  dataUrl: string,
  name: string,
  mimeType = 'image/jpeg'
): Promise<MediaAssetRecord> {
  const record: MediaAssetRecord = {
    id: generateId('med'),
    name,
    mimeType,
    size: Math.round((dataUrl.length * 3) / 4),
    dataUrl,
    createdAt: new Date().toISOString(),
  };
  await saveMediaAsset(record);
  return record;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Sanitizes user-entered URLs so only safe http/https links can be opened */
export function normalizeSafeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
