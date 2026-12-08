import React, { useEffect, useRef, useState } from 'react';
import { Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import {
  formatFileSize,
  loadImageElement,
  renderCroppedCompressedImage,
  storeDataUrlMedia,
} from '../../storage/mediaUtils';

interface ImageCropperModalProps {
  open: boolean;
  sourceDataUrl: string | null;
  fileName: string;
  aspect: 'book' | 'landscape';
  onClose: () => void;
  onConfirm: (result: { mediaId: string; byteSize: number; dataUrl: string }) => void;
}

export function ImageCropperModal({
  open,
  sourceDataUrl,
  fileName,
  aspect,
  onClose,
  onConfirm,
}: ImageCropperModalProps) {
  const frameWidth = aspect === 'book' ? 220 : 320;
  const frameHeight = aspect === 'book' ? 330 : 180;
  const outputWidth = aspect === 'book' ? 480 : 960;
  const outputHeight = aspect === 'book' ? 720 : 540;

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  useEffect(() => {
    if (!open || !sourceDataUrl) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError(null);
    let cancelled = false;
    void loadImageElement(sourceDataUrl)
      .then((img) => {
        if (!cancelled) {
          setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load this image. Please try another file.');
      });
    return () => {
      cancelled = true;
    };
  }, [open, sourceDataUrl]);

  const computeBounds = (nextZoom: number) => {
    if (!naturalSize) return { maxX: 0, maxY: 0, drawnW: frameWidth, drawnH: frameHeight };
    const baseScale = Math.max(frameWidth / naturalSize.w, frameHeight / naturalSize.h);
    const scale = baseScale * nextZoom;
    const drawnW = naturalSize.w * scale;
    const drawnH = naturalSize.h * scale;
    const maxX = Math.max(0, (drawnW - frameWidth) / 2);
    const maxY = Math.max(0, (drawnH - frameHeight) / 2);
    return { maxX, maxY, drawnW, drawnH };
  };

  const clampOffset = (x: number, y: number, nextZoom: number) => {
    const { maxX, maxY } = computeBounds(nextZoom);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleSave = async () => {
    if (!sourceDataUrl) return;
    setSaving(true);
    setError(null);
    try {
      const { dataUrl, byteSize } = await renderCroppedCompressedImage(sourceDataUrl, {
        offsetX: offset.x,
        offsetY: offset.y,
        zoom,
        frameWidth,
        frameHeight,
        outputWidth,
        outputHeight,
        quality: 0.82,
      });
      const stored = await storeDataUrlMedia(dataUrl, fileName || 'cover.jpg', 'image/jpeg');
      onConfirm({ mediaId: stored.id, byteSize, dataUrl });
      onClose();
    } catch {
      setError('Unable to process this image. Please choose a different photo.');
    } finally {
      setSaving(false);
    }
  };

  const { drawnW, drawnH } = computeBounds(zoom);
  const imgLeft = (frameWidth - drawnW) / 2 + offset.x;
  const imgTop = (frameHeight - drawnH) / 2 + offset.y;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={aspect === 'book' ? 'Crop & Reposition Cover' : 'Crop & Reposition Thumbnail'}
      subtitle="Drag to frame your image. Large photos are compressed automatically before saving."
    >
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-3">
          {/* Interactive crop frame */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: frameWidth, height: frameHeight }}
            className="relative overflow-hidden border-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] cursor-grab active:cursor-grabbing select-none touch-none"
          >
            {sourceDataUrl && naturalSize && (
              <img
                src={sourceDataUrl}
                alt="Crop preview"
                draggable={false}
                style={{
                  width: drawnW,
                  height: drawnH,
                  transform: `translate3d(${imgLeft}px, ${imgTop}px, 0)`,
                }}
                className="absolute top-0 left-0 max-w-none pointer-events-none select-none"
              />
            )}

            {/* Rule-of-thirds hairline guide */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
            >
              <div className="border-r border-b border-white/25" />
              <div className="border-r border-b border-white/25" />
              <div className="border-b border-white/25" />
              <div className="border-r border-b border-white/25" />
              <div className="border-r border-b border-white/25" />
              <div className="border-b border-white/25" />
              <div className="border-r border-white/25" />
              <div className="border-r border-white/25" />
              <div />
            </div>
          </div>

          <p className="text-sm text-[var(--text-muted)] flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5" />
            <span>Drag image inside frame to reposition · Output {outputWidth}×{outputHeight}px</span>
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-3 px-1">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => handleZoomChange(zoom - 0.15)}
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            aria-label="Zoom image"
            className="flex-1 accent-[var(--accent)] cursor-pointer"
          />
          <Button
            variant="secondary"
            size="icon"
            onClick={() => handleZoomChange(zoom + 0.15)}
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
          <span className="text-base text-[var(--text-secondary)] tnum min-w-[44px] text-right">
            {zoom.toFixed(1)}×
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            aria-label="Reset crop position"
            title="Reset position"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>

        {error && (
          <p role="alert" className="text-base text-[var(--accent)]">
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-[var(--border-rule)] flex items-center justify-between gap-2">
          <span className="text-sm text-[var(--text-muted)] tnum">
            {naturalSize
              ? `Source ${naturalSize.w}×${naturalSize.h} · Saved compressed (${formatFileSize(
                  outputWidth * outputHeight * 0.25
                )} est.)`
              : 'Loading image...'}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="accent"
              size="md"
              onClick={handleSave}
              disabled={saving || !naturalSize}
            >
              {saving ? 'Compressing...' : 'Apply cover'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
