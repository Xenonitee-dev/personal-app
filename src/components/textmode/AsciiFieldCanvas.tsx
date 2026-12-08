import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import type { ThemeMode } from '../../types/life';

export type AsciiDensity = 16 | 20 | 26;
export type AsciiRampMode = 'classic' | 'blocks';

const RAMPS: Record<AsciiRampMode, string> = {
  classic: ' .:-=+*#%@',
  blocks: ' .:-=+▓█',
};

interface AsciiFieldCanvasProps {
  theme: ThemeMode;
  accentKey?: string;
  /** 0..1 intensity driven by real daily completion */
  intensity?: number;
  density?: AsciiDensity;
  rampMode?: AsciiRampMode;
  paused?: boolean;
  className?: string;
}

/**
 * Real-time interactive textmode ASCII wave canvas rendered in Monogram Extended,
 * modeled directly after extension.textmode.art. Automatically renders a crisp
 * static frame when prefers-reduced-motion is enabled or paused.
 */
export function AsciiFieldCanvas({
  theme,
  accentKey,
  intensity = 0.5,
  density = 20,
  rampMode = 'classic',
  paused = false,
  className = '',
}: AsciiFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });
  const timeRef = useRef<number>(0);
  const prefersReducedMotion = useReducedMotion();

  const shouldAnimate = !paused && !prefersReducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ramp = RAMPS[rampMode];
    const styles = getComputedStyle(document.documentElement);
    const dimColor = styles.getPropertyValue('--ascii-glyph-dim').trim() || 'rgba(242,242,236,0.16)';
    const midColor = styles.getPropertyValue('--ascii-glyph-mid').trim() || 'rgba(242,242,236,0.48)';
    const hotColor = styles.getPropertyValue('--ascii-glyph-hot').trim() || 'rgba(239,73,96,0.95)';

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (!shouldAnimate) renderFrame(timeRef.current);
    });
    observer.observe(canvas);

    const fontFamily =
      rampMode === 'classic'
        ? '"Monogram Extended", "JetBrains Mono", monospace'
        : '"JetBrains Mono", monospace';

    const renderFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const cellW = Math.round(density * 0.62);
      const cellH = Math.round(density * 0.85);
      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);

      ctx.font = `400 ${density}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const ptr = pointerRef.current;
      const energyBoost = 0.25 + intensity * 0.45;

      for (let r = 0; r < rows; r += 1) {
        const y = r * cellH + cellH * 0.5;
        const ny = r / Math.max(1, rows);

        for (let c = 0; c < cols; c += 1) {
          const x = c * cellW + cellW * 0.5;
          const nx = c / Math.max(1, cols);

          const wave1 = Math.sin(nx * 6.5 + t * 0.9 + Math.cos(ny * 4.2 - t * 0.5));
          const wave2 = Math.cos((nx * 4.0 - ny * 5.0) * 1.35 - t * 0.7);
          const wave3 = Math.sin(Math.hypot(nx - 0.5, ny - 0.5) * 9.0 - t * 1.1);

          let val = (wave1 * 0.42 + wave2 * 0.33 + wave3 * 0.25 + 1) * 0.5;
          val = val * (0.65 + energyBoost * 0.55);

          let pointerHit = 0;
          if (ptr.active) {
            const dx = x - ptr.x;
            const dy = y - ptr.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 130) {
              pointerHit = (1 - dist / 130) * 0.65;
              val = Math.min(1, val + pointerHit);
            }
          }

          const clamped = Math.max(0, Math.min(0.999, val));
          const idx = Math.floor(clamped * ramp.length);
          const ch = ramp[idx];
          if (ch === ' ') continue;

          if (clamped > 0.82 || pointerHit > 0.28) {
            ctx.fillStyle = hotColor;
          } else if (clamped > 0.54) {
            ctx.fillStyle = midColor;
          } else {
            ctx.fillStyle = dimColor;
          }

          ctx.fillText(ch, x, y);
        }
      }
    };

    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timeRef.current += dt;
      renderFrame(timeRef.current);
      if (shouldAnimate) {
        rafId = requestAnimationFrame(tick);
      }
    };

    renderFrame(timeRef.current);
    if (shouldAnimate) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [theme, accentKey, intensity, density, rampMode, shouldAnimate]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      className={`block w-full h-full ${className}`}
    />
  );
}
