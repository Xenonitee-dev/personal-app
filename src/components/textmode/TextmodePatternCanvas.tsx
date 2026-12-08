import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import type {
  PatternPerformanceMode,
  TextmodeDirection,
  TextmodePatternConfig,
  ThemeMode,
} from '../../types/life';
import { hexToRgb, resolveCharsetString } from '../../storage/appearanceStore';

export interface PatternPowerStatus {
  lowBattery: boolean;
  throttledFps: number;
  pausedByReducedMotion: boolean;
}

interface TextmodePatternCanvasProps {
  config: TextmodePatternConfig;
  theme: ThemeMode;
  accentHex: string;
  performanceMode?: PatternPerformanceMode;
  overrideReduceMotion?: boolean;
  /** Render transparent background so pattern can overlay uploaded wallpapers or headers */
  transparentBg?: boolean;
  /** Listen to global window pointer/touch events (needed for pointer-events-none full backdrop) */
  globalPointer?: boolean;
  /** Compact low-cost preview mode for pattern thumbnails */
  thumbnail?: boolean;
  /** Optional subtle glow intensity (0..100) applied directly to bright glyphs */
  glowIntensity?: number;
  /** Pause explicitly */
  paused?: boolean;
  className?: string;
  onPowerStatusChange?: (status: PatternPowerStatus) => void;
}

interface RipplePulse {
  x: number;
  y: number;
  born: number;
}

interface StarParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  glyphSeed: number;
}

interface RainDrop {
  y: number;
  speed: number;
  length: number;
  seed: number;
}

interface BatteryLike {
  level: number;
  charging: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function getDirVector(dir: TextmodeDirection): { dx: number; dy: number } {
  switch (dir) {
    case 'left':
      return { dx: -1, dy: 0 };
    case 'down':
      return { dx: 0, dy: 1 };
    case 'up':
      return { dx: 0, dy: -1 };
    case 'diagonal':
      return { dx: 0.72, dy: 0.72 };
    case 'radial':
      return { dx: 0, dy: 0 };
    case 'right':
    default:
      return { dx: 1, dy: 0 };
  }
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number): number {
  let val = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 3; i += 1) {
    val += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.48;
  }
  return val;
}

function lerpRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number
): { r: number; g: number; b: number } {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  };
}

function hslToRgbCss(h: number, s: number, l: number, alpha: number): string {
  return `hsla(${Math.round(((h % 360) + 360) % 360)}, ${s}%, ${l}%, ${alpha.toFixed(2)})`;
}

/**
 * Pure browser-generated procedural Textmode / ASCII pattern renderer inspired by
 * extension.textmode.art. Supports 10 live patterns, custom glyph ramps, color modes,
 * pointer/tap interaction, visibility pause, battery-aware frame throttling, and reduced motion.
 */
export function TextmodePatternCanvas({
  config,
  theme,
  accentHex,
  performanceMode = 'medium',
  overrideReduceMotion = false,
  transparentBg = false,
  globalPointer = false,
  thumbnail = false,
  glowIntensity = 0,
  paused = false,
  className = '',
  onPowerStatusChange,
}: TextmodePatternCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const pointerRef = useRef<{
    nx: number;
    ny: number;
    vx: number;
    vy: number;
    active: boolean;
  }>({ nx: 0.5, ny: 0.5, vx: 0, vy: 0, active: false });

  const ripplesRef = useRef<RipplePulse[]>([
    { x: 0.35, y: 0.45, born: -1.2 },
    { x: 0.72, y: 0.58, born: -2.4 },
  ]);

  const timeRef = useRef<number>(1.8);
  const lowBatteryRef = useRef<boolean>(false);

  // Respect OS reduce-motion unless explicitly overridden by user
  const pausedByReducedMotion = Boolean(prefersReducedMotion && !overrideReduceMotion);
  const shouldAnimate = !paused && !pausedByReducedMotion;

  // Monitor low battery when Battery Status API is available
  useEffect(() => {
    if (thumbnail || typeof navigator === 'undefined') return;
    let batteryObj: BatteryLike | null = null;
    let cancelled = false;

    const updateBattery = () => {
      if (!batteryObj || cancelled) return;
      lowBatteryRef.current = !batteryObj.charging && batteryObj.level <= 0.2;
    };

    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> };
    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((b) => {
          if (cancelled) return;
          batteryObj = b;
          updateBattery();
          b.addEventListener?.('levelchange', updateBattery);
          b.addEventListener?.('chargingchange', updateBattery);
        })
        .catch(() => {
          // ignore unsupported battery API
        });
    }

    return () => {
      cancelled = true;
      batteryObj?.removeEventListener?.('levelchange', updateBattery);
      batteryObj?.removeEventListener?.('chargingchange', updateBattery);
    };
  }, [thumbnail]);

  // Global pointer & tap listeners for full-screen background interactivity
  useEffect(() => {
    if (!globalPointer || thumbnail) return;
    const onMove = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const nx = e.clientX / w;
      const ny = e.clientY / h;
      const prev = pointerRef.current;
      pointerRef.current = {
        nx,
        ny,
        vx: (nx - prev.nx) * 18,
        vy: (ny - prev.ny) * 18,
        active: true,
      };
    };
    const onDown = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      ripplesRef.current.push({
        x: e.clientX / w,
        y: e.clientY / h,
        born: timeRef.current,
      });
      if (ripplesRef.current.length > 7) {
        ripplesRef.current.shift();
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [globalPointer, thumbnail]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chars = resolveCharsetString(config.charset, config.customChars);
    const charLen = Math.max(1, chars.length);
    const bgHex = config.matchThemeBg
      ? theme === 'dark'
        ? '#0a0a0a'
        : '#f2f2ec'
      : config.backgroundColor;

    const accentRgb = hexToRgb(accentHex);
    const singleRgb = hexToRgb(config.singleColor);
    const gradARgb = hexToRgb(config.gradientColorA);
    const gradBRgb = hexToRgb(config.gradientColorB);
    const neutralRgb = theme === 'dark' ? { r: 242, g: 242, b: 236 } : { r: 10, g: 10, b: 10 };

    // Performance tier tuning
    const isSlowHardware =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 2;

    const effectivePerf: PatternPerformanceMode =
      thumbnail
        ? 'low'
        : lowBatteryRef.current || isSlowHardware
          ? 'low'
          : performanceMode;

    const targetFps = thumbnail
      ? 14
      : effectivePerf === 'low'
        ? 14
        : effectivePerf === 'medium'
          ? 26
          : 48;

    const frameIntervalMs = 1000 / targetFps;
    const dprCap = thumbnail ? 1 : effectivePerf === 'low' ? 1 : effectivePerf === 'medium' ? 1.25 : 1.75;
    const cellScale = thumbnail
      ? 0.72
      : effectivePerf === 'low'
        ? 1.32
        : effectivePerf === 'medium'
          ? 1.08
          : 1.0;

    onPowerStatusChange?.({
      lowBattery: lowBatteryRef.current,
      throttledFps: targetFps,
      pausedByReducedMotion,
    });

    let width = 1;
    let height = 1;
    let cols = 1;
    let rows = 1;
    let cellW = 12;
    let cellH = 16;
    let fontSize = 16;

    // Stateful pattern buffers
    let rainDrops: RainDrop[] = [];
    let stars: StarParticle[] = [];
    let caGrid: Uint8Array = new Uint8Array(0);
    let caNext: Uint8Array = new Uint8Array(0);
    let caAge: Float32Array = new Float32Array(0);
    let caStepAccum = 0;

    const initBuffers = () => {
      rainDrops = Array.from({ length: cols }, (_, c) => ({
        y: (hash2D(c, 1.3) * rows) % Math.max(1, rows),
        speed: 0.45 + hash2D(c, 4.7) * 1.15,
        length: 5 + Math.floor(hash2D(c, 8.2) * Math.min(18, Math.max(6, rows * 0.65))),
        seed: Math.floor(hash2D(c, 13.1) * 1000),
      }));

      const starCount = Math.max(24, Math.min(160, Math.round((cols * rows) / 14)));
      stars = Array.from({ length: starCount }, (_, i) => ({
        x: hash2D(i, 2.1),
        y: hash2D(i, 5.7),
        z: 0.15 + hash2D(i, 9.3) * 0.85,
        speed: 0.12 + hash2D(i, 11.4) * 0.45,
        glyphSeed: Math.floor(hash2D(i, 17.9) * charLen),
      }));

      const size = cols * rows;
      caGrid = new Uint8Array(size);
      caNext = new Uint8Array(size);
      caAge = new Float32Array(size);
      for (let i = 0; i < size; i += 1) {
        const alive = hash2D(i % cols, Math.floor(i / cols)) > 0.72 ? 1 : 0;
        caGrid[i] = alive;
        caAge[i] = alive ? 1 : 0;
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fontSize = Math.max(9, Math.round((thumbnail ? 12 : config.charSize) * cellScale));
      cellW = Math.max(7, Math.round(fontSize * 0.66));
      cellH = Math.max(9, Math.round(fontSize * 0.96));
      cols = Math.max(4, Math.ceil(width / cellW));
      rows = Math.max(3, Math.ceil(height / cellH));
      initBuffers();
    };

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      renderFrame(timeRef.current, 0);
    });
    observer.observe(canvas);

    const fontFamily =
      config.charset === 'blocks' || config.charset === 'dots' || config.charset === 'katakana'
        ? '"JetBrains Mono", ui-monospace, monospace'
        : '"Monogram Extended", "JetBrains Mono", ui-monospace, monospace';

    const dirVec = getDirVector(config.direction);
    const brightnessMul = config.brightness / 100;
    const contrastMul = config.contrast / 100;

    // Color lookup helper
    const colorForValue = (val: number, nx: number, ny: number, t: number): string => {
      const alpha = Math.max(0.14, Math.min(0.98, 0.22 + val * 0.78));
      if (config.colorMode === 'rainbow') {
        const hue = (nx * 190 + ny * 110 + t * 38 + val * 85) % 360;
        const light = theme === 'dark' ? 54 + val * 18 : 34 + (1 - val) * 16;
        return hslToRgbCss(hue, 78, light, alpha);
      }
      if (config.colorMode === 'gradient') {
        const mix =
          config.direction === 'down' || config.direction === 'up'
            ? ny
            : config.direction === 'radial'
              ? Math.min(1, Math.hypot(nx - 0.5, ny - 0.5) * 1.55)
              : (nx * 0.65 + val * 0.35);
        const rgb = lerpRgb(gradARgb, gradBRgb, mix);
        return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha.toFixed(2)})`;
      }
      if (config.colorMode === 'single') {
        return `rgba(${singleRgb.r}, ${singleRgb.g}, ${singleRgb.b}, ${alpha.toFixed(2)})`;
      }
      // 'accent': neutral monochrome body with vibrant accent peaks (textmode.art signature)
      if (val > 0.72) {
        return `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${Math.min(0.98, alpha + 0.12).toFixed(2)})`;
      }
      const blend = Math.max(0, (val - 0.35) / 0.45);
      const rgb = lerpRgb(neutralRgb, accentRgb, blend * 0.38);
      return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(alpha * 0.85).toFixed(2)})`;
    };

    const stepCellular = () => {
      let aliveCount = 0;
      for (let r = 0; r < rows; r += 1) {
        const rUp = (r - 1 + rows) % rows;
        const rDn = (r + 1) % rows;
        for (let c = 0; c < cols; c += 1) {
          const cLt = (c - 1 + cols) % cols;
          const cRt = (c + 1) % cols;
          const neighbors =
            caGrid[rUp * cols + cLt] +
            caGrid[rUp * cols + c] +
            caGrid[rUp * cols + cRt] +
            caGrid[r * cols + cLt] +
            caGrid[r * cols + cRt] +
            caGrid[rDn * cols + cLt] +
            caGrid[rDn * cols + c] +
            caGrid[rDn * cols + cRt];
          const idx = r * cols + c;
          const cur = caGrid[idx];
          const next = cur ? (neighbors === 2 || neighbors === 3 ? 1 : 0) : neighbors === 3 ? 1 : 0;
          caNext[idx] = next;
          if (next) {
            aliveCount += 1;
            caAge[idx] = Math.min(1, caAge[idx] + 0.45);
          } else {
            caAge[idx] = Math.max(0, caAge[idx] * 0.78);
          }
        }
      }
      const swap = caGrid;
      caGrid = caNext;
      caNext = swap;

      // Keep life thriving if population drops too low
      if (aliveCount < Math.max(4, Math.floor(cols * rows * 0.05))) {
        for (let i = 0; i < Math.min(28, cols * rows); i += 1) {
          const idx = Math.floor(Math.random() * cols * rows);
          caGrid[idx] = 1;
          caAge[idx] = 1;
        }
      }
    };

    const renderFrame = (t: number, dt: number) => {
      if (transparentBg) {
        ctx.clearRect(0, 0, width, height);
      } else {
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.font = `400 ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const applyGlow = !thumbnail && glowIntensity > 4;
      if (applyGlow) {
        ctx.shadowColor =
          config.colorMode === 'single'
            ? config.singleColor
            : config.colorMode === 'gradient'
              ? config.gradientColorA
              : accentHex;
        ctx.shadowBlur = Math.round((glowIntensity / 100) * 14);
      } else {
        ctx.shadowBlur = 0;
      }

      const speedT = t * config.speed;
      const ptr = pointerRef.current;

      // Special fast-path: Starfield
      if (config.style === 'starfield') {
        const moveX = config.direction === 'radial' ? 0 : dirVec.dx || 0.25;
        const moveY = config.direction === 'radial' ? 0 : dirVec.dy;
        for (let i = 0; i < stars.length; i += 1) {
          const s = stars[i];
          if (dt > 0) {
            if (config.direction === 'radial') {
              const dx = s.x - 0.5;
              const dy = s.y - 0.5;
              s.x += dx * dt * config.speed * (0.35 + s.z * 0.9);
              s.y += dy * dt * config.speed * (0.35 + s.z * 0.9);
              s.z = Math.min(1, s.z + dt * 0.22 * config.speed);
              if (s.x < -0.05 || s.x > 1.05 || s.y < -0.05 || s.y > 1.05) {
                s.x = 0.5 + (Math.random() - 0.5) * 0.16;
                s.y = 0.5 + (Math.random() - 0.5) * 0.16;
                s.z = 0.12;
              }
            } else {
              s.x = (s.x + moveX * dt * s.speed * config.speed * 0.45 + 1) % 1;
              s.y = (s.y + moveY * dt * s.speed * config.speed * 0.45 + 1) % 1;
            }
          }
          const twinkle = 0.72 + 0.28 * Math.sin(speedT * 3.1 + i * 1.7);
          const rawVal = s.z * twinkle;
          const adj = Math.max(0, Math.min(0.999, (rawVal - 0.5) * contrastMul + 0.5) * brightnessMul);
          const chIdx = Math.max(1, Math.min(charLen - 1, Math.floor(adj * charLen)));
          const ch = chars[chIdx];
          if (ch === ' ') continue;
          const col = Math.floor(s.x * cols);
          const row = Math.floor(s.y * rows);
          ctx.fillStyle = colorForValue(Math.min(1, adj), s.x, s.y, speedT);
          ctx.fillText(ch, col * cellW + cellW * 0.5, row * cellH + cellH * 0.5);
        }
        return;
      }

      // Special fast-path: Digital Rain
      if (config.style === 'rain') {
        const upward = config.direction === 'up';
        const horizontal = config.direction === 'right' || config.direction === 'left';
        const rev = config.direction === 'left' || upward;
        const laneCount = horizontal ? rows : cols;
        const depthCount = horizontal ? cols : rows;

        if (rainDrops.length !== laneCount) {
          rainDrops = Array.from({ length: laneCount }, (_, idx) => ({
            y: (hash2D(idx, 2.7) * depthCount) % Math.max(1, depthCount),
            speed: 0.45 + hash2D(idx, 5.1) * 1.15,
            length: 5 + Math.floor(hash2D(idx, 7.9) * Math.min(18, Math.max(6, depthCount * 0.65))),
            seed: Math.floor(hash2D(idx, 11.2) * 900),
          }));
        }

        for (let lane = 0; lane < laneCount; lane += 1) {
          const drop = rainDrops[lane];
          if (dt > 0) {
            const delta = dt * drop.speed * config.speed * 11;
            drop.y = rev
              ? (drop.y - delta + depthCount + drop.length) % (depthCount + drop.length)
              : (drop.y + delta) % (depthCount + drop.length);
          }

          const head = Math.floor(drop.y);
          for (let step = 0; step < drop.length; step += 1) {
            const pos = rev ? head + step : head - step;
            if (pos < 0 || pos >= depthCount) continue;
            const fade = 1 - step / drop.length;
            const rawVal = step === 0 ? 1 : fade * fade * 0.92;
            const val = Math.max(
              0,
              Math.min(0.999, ((rawVal - 0.5) * contrastMul + 0.5) * brightnessMul)
            );
            const glyphRoll = Math.floor(speedT * 4 + drop.seed + pos * 3 + step) % Math.max(1, charLen - 1);
            const ch = chars[Math.min(charLen - 1, 1 + Math.abs(glyphRoll))];
            if (!ch || ch === ' ') continue;

            const c = horizontal ? pos : lane;
            const r = horizontal ? lane : pos;
            const nx = c / Math.max(1, cols);
            const ny = r / Math.max(1, rows);
            ctx.fillStyle = colorForValue(val, nx, ny, speedT);
            ctx.fillText(ch, c * cellW + cellW * 0.5, r * cellH + cellH * 0.5);
          }
        }
        return;
      }

      // Cellular Automaton step
      if (config.style === 'cellular') {
        if (dt > 0) {
          caStepAccum += dt * config.speed;
          if (caStepAccum >= 0.24) {
            caStepAccum = 0;
            stepCellular();
          }
        }
        if (ptr.active) {
          const pc = Math.floor(ptr.nx * cols);
          const pr = Math.floor(ptr.ny * rows);
          if (pc >= 0 && pc < cols && pr >= 0 && pr < rows) {
            caGrid[pr * cols + pc] = 1;
            caAge[pr * cols + pc] = 1;
          }
        }
      }

      // Ambient periodic ripple if none recent
      if (config.style === 'ripples' && dt > 0) {
        const newest = ripplesRef.current[ripplesRef.current.length - 1];
        if (!newest || t - newest.born > 2.2 / Math.max(0.3, config.speed)) {
          ripplesRef.current.push({
            x: 0.18 + Math.random() * 0.64,
            y: 0.18 + Math.random() * 0.64,
            born: t,
          });
          if (ripplesRef.current.length > 6) ripplesRef.current.shift();
        }
      }

      // General field grid renderer (waves, plasma, ripples, cellular, gradient-scan, mouse-flow, contour, tunnel)
      const shiftX = dirVec.dx * speedT;
      const shiftY = dirVec.dy * speedT;

      for (let r = 0; r < rows; r += 1) {
        const y = r * cellH + cellH * 0.5;
        const ny = r / Math.max(1, rows);

        for (let c = 0; c < cols; c += 1) {
          const x = c * cellW + cellW * 0.5;
          const nx = c / Math.max(1, cols);
          let rawVal = 0;

          switch (config.style) {
            case 'waves': {
              const u = nx * 6.5 - shiftX * 1.1;
              const v = ny * 4.5 - shiftY * 1.1;
              const w1 = Math.sin(u + Math.cos(v + speedT * 0.55));
              const w2 = Math.cos((u * 0.7 - v * 0.9) * 1.3 + speedT * 0.7);
              const w3 =
                config.direction === 'radial'
                  ? Math.sin(Math.hypot(nx - 0.5, ny - 0.5) * 14 - speedT * 1.9)
                  : Math.sin((nx + ny) * 5.2 - speedT * 0.95);
              rawVal = (w1 * 0.44 + w2 * 0.31 + w3 * 0.25 + 1) * 0.5;
              break;
            }
            case 'plasma': {
              const px = nx * 3.6 - shiftX * 0.38;
              const py = ny * 3.6 - shiftY * 0.38;
              const n1 = fbm2D(px, py + Math.sin(speedT * 0.35) * 0.5);
              const n2 = fbm2D(px + n1 * 1.4 + speedT * 0.15, py - n1 * 1.1);
              rawVal = n2;
              break;
            }
            case 'ripples': {
              let sum = 0;
              const pulses = ripplesRef.current;
              for (let p = 0; p < pulses.length; p += 1) {
                const pulse = pulses[p];
                const age = Math.max(0, (t - pulse.born) * config.speed);
                if (age > 6.5) continue;
                const d = Math.hypot((nx - pulse.x) * (width / Math.max(1, height)), ny - pulse.y);
                const wave = Math.sin(d * 22 - age * 5.2);
                const env = Math.exp(-Math.abs(d - age * 0.24) * 5.5) * Math.max(0, 1 - age / 6.5);
                sum += wave * env;
              }
              const baseRipple =
                Math.sin(Math.hypot(nx - ptr.nx, ny - ptr.ny) * 18 - speedT * 3.2) * 0.25;
              rawVal = Math.max(0, Math.min(1, 0.32 + sum * 0.85 + baseRipple));
              break;
            }
            case 'cellular': {
              rawVal = caAge[r * cols + c] ?? 0;
              break;
            }
            case 'gradient-scan': {
              let proj = nx * dirVec.dx + ny * dirVec.dy;
              if (config.direction === 'radial') {
                proj = Math.hypot(nx - 0.5, ny - 0.5) * 1.8;
              }
              const band = (proj * 1.45 - speedT * 0.35) % 1;
              const wrapped = band < 0 ? band + 1 : band;
              rawVal = 0.5 + 0.5 * Math.sin(wrapped * Math.PI * 2);
              break;
            }
            case 'mouse-flow': {
              const px = ptr.active ? ptr.nx : 0.5 + Math.cos(speedT * 0.7) * 0.25;
              const py = ptr.active ? ptr.ny : 0.5 + Math.sin(speedT * 0.55) * 0.22;
              const dx = nx - px;
              const dy = ny - py;
              const dist = Math.hypot(dx, dy);
              const angle = Math.atan2(dy, dx);
              const swirl = Math.sin(angle * 4 + dist * 13 - speedT * 2.1);
              const pull = Math.exp(-dist * 3.4);
              const flow = fbm2D(nx * 3.2 - shiftX * 0.35, ny * 3.2 - shiftY * 0.35);
              rawVal = Math.max(0, Math.min(1, flow * 0.55 + (swirl * 0.5 + 0.5) * pull * 0.85));
              break;
            }
            case 'contour': {
              const field = fbm2D(nx * 2.8 - shiftX * 0.22, ny * 2.8 - shiftY * 0.22);
              const bands = Math.abs(Math.sin(field * 18 + speedT * 0.6));
              // Highlight sharp topographic contour ridges (extension.textmode.art style)
              rawVal = bands > 0.86 ? 0.95 : bands > 0.72 ? 0.52 : field * 0.22;
              break;
            }
            case 'tunnel': {
              const dx = (nx - 0.5) * (width / Math.max(1, height));
              const dy = ny - 0.5;
              const dist = Math.max(0.04, Math.hypot(dx, dy));
              const ang = Math.atan2(dy, dx);
              const depth = 0.55 / dist - speedT * 1.1;
              const ring = Math.sin(depth * 7.5) * 0.5 + 0.5;
              const spokes = Math.cos(ang * 6 + depth * 1.4) * 0.5 + 0.5;
              const fade = Math.min(1, dist * 2.6);
              rawVal = (ring * 0.65 + spokes * 0.35) * fade;
              break;
            }
            default:
              rawVal = 0;
          }

          // Brightness & contrast curve
          const adj = ((rawVal - 0.5) * contrastMul + 0.5) * brightnessMul;
          const clamped = Math.max(0, Math.min(0.999, adj));
          const idx = Math.floor(clamped * charLen);
          const ch = chars[idx];
          if (!ch || ch === ' ') continue;

          ctx.fillStyle = colorForValue(clamped, nx, ny, speedT);
          ctx.fillText(ch, x, y);
        }
      }
    };

    let rafId = 0;
    let lastDrawTs = 0;
    let lastSimTs = performance.now();
    let hidden = typeof document !== 'undefined' && document.hidden;

    const handleVisibility = () => {
      hidden = document.hidden;
      if (!hidden) {
        lastSimTs = performance.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    const tick = (now: number) => {
      if (!shouldAnimate) return;
      rafId = requestAnimationFrame(tick);
      if (hidden) return;
      if (now - lastDrawTs < frameIntervalMs) return;

      const dt = Math.min(0.08, (now - lastSimTs) / 1000);
      lastSimTs = now;
      lastDrawTs = now;
      timeRef.current += dt;
      renderFrame(timeRef.current, dt);
    };

    // Draw initial crisp frame immediately
    renderFrame(timeRef.current, 0);

    if (shouldAnimate) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      observer.disconnect();
    };
  }, [
    config.style,
    config.charset,
    config.customChars,
    config.charSize,
    config.speed,
    config.colorMode,
    config.singleColor,
    config.gradientColorA,
    config.gradientColorB,
    config.backgroundColor,
    config.matchThemeBg,
    config.brightness,
    config.contrast,
    config.direction,
    theme,
    accentHex,
    performanceMode,
    overrideReduceMotion,
    transparentBg,
    thumbnail,
    glowIntensity,
    shouldAnimate,
    pausedByReducedMotion,
    onPowerStatusChange,
  ]);

  const handleLocalMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (globalPointer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    pointerRef.current = { nx, ny, vx: 0, vy: 0, active: true };
  };

  const handleLocalDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (globalPointer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    ripplesRef.current.push({
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
      born: timeRef.current,
    });
    if (ripplesRef.current.length > 6) ripplesRef.current.shift();
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handleLocalMove}
      onPointerDown={handleLocalDown}
      onPointerLeave={() => {
        if (!globalPointer) pointerRef.current.active = false;
      }}
      aria-hidden="true"
      className={`block w-full h-full ${className}`}
    />
  );
}
