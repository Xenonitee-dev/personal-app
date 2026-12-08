import React, { useEffect, useState } from 'react';
import { Moon, Pause, Play, Sun } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import { resolveAccentTokens } from '../../storage/appearanceStore';
import {
  AsciiFieldCanvas,
  type AsciiDensity,
  type AsciiRampMode,
} from './AsciiFieldCanvas';
import { TextmodePatternCanvas } from './TextmodePatternCanvas';
import { ScrambleText } from './ScrambleText';
import { TextmodeFrame } from './TextmodeFrame';

const PREFS_KEY = 'anointed_ascii_prefs_v1';

interface AsciiPrefs {
  density: AsciiDensity;
  rampMode: AsciiRampMode;
  paused: boolean;
}

function loadAsciiPrefs(): AsciiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AsciiPrefs>;
      const density =
        parsed.density === 16 || parsed.density === 20 || parsed.density === 26
          ? parsed.density
          : 20;
      const rampMode = parsed.rampMode === 'blocks' ? 'blocks' : 'classic';
      const paused = Boolean(parsed.paused);
      return { density, rampMode, paused };
    }
  } catch {
    // fallback
  }
  return { density: 20, rampMode: 'classic', paused: false };
}

interface AsciiHeroBannerProps {
  kicker: string;
  title: string;
  italicSuffix?: string;
  /** 0..1 intensity driven by live user progress */
  intensity?: number;
  rightSlot?: React.ReactNode;
}

/**
 * Modeled directly on extension.textmode.art's .demo-stage-wrap + .demo-controls:
 * crisp 1px framed live ASCII stage with a seamless inverted control rail underneath.
 */
export function AsciiHeroBanner({
  kicker,
  title,
  italicSuffix,
  intensity = 0.5,
  rightSlot,
}: AsciiHeroBannerProps) {
  const { data, theme, toggleTheme } = useLifeStore();
  const [prefs, setPrefs] = useState<AsciiPrefs>(() => loadAsciiPrefs());
  const accentKey = `${data.appearance.accentPreset}:${data.appearance.customAccentHex}`;
  const accentTokens = resolveAccentTokens(data.appearance, theme);
  const useCustomPatternBanner = data.appearance.usePatternInHeaders;

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const cycleDensity = () => {
    setPrefs((p) => ({
      ...p,
      density: p.density === 16 ? 20 : p.density === 20 ? 26 : 16,
    }));
  };

  const toggleRamp = () => {
    setPrefs((p) => ({
      ...p,
      rampMode: p.rampMode === 'classic' ? 'blocks' : 'classic',
    }));
  };

  return (
    <TextmodeFrame as="section">
      {/* Stage Viewport */}
      <div className="relative min-h-[156px] sm:min-h-[176px] flex flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          {useCustomPatternBanner ? (
            <TextmodePatternCanvas
              config={{
                ...data.appearance.pattern,
                charSize: prefs.density,
              }}
              theme={theme}
              accentHex={accentTokens.accent}
              performanceMode={data.appearance.performanceMode}
              overrideReduceMotion={data.appearance.overrideReduceMotion}
              transparentBg
              paused={prefs.paused}
            />
          ) : (
            <AsciiFieldCanvas
              theme={theme}
              accentKey={accentKey}
              intensity={intensity}
              density={prefs.density}
              rampMode={prefs.rampMode}
              paused={prefs.paused}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 textmode-scanlines"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--bg-surface)]/92 via-[var(--bg-surface)]/72 to-[var(--bg-surface)]/35"
          />
        </div>

        {/* Stage Overlay Header */}
        <div className="relative z-10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 my-auto">
          <div className="min-w-0">
            <p className="text-base sm:text-lg text-[var(--text-muted)] tracking-[0.04em] tnum">
              {kicker}
            </p>
            <h1 className="text-4xl sm:text-6xl leading-[0.78] tracking-[-0.02em] text-[var(--text-primary)] mt-2 text-balance">
              <ScrambleText text={title} />
              {italicSuffix && (
                <span className="italic text-[var(--accent)] ml-2">{italicSuffix}</span>
              )}
              <span
                aria-hidden="true"
                className="inline-block w-[0.4ch] h-[0.72em] align-[-0.05em] ml-2 bg-[var(--accent)] textmode-cursor"
              />
            </h1>
          </div>

          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>
      </div>

      {/* Exact extension.textmode.art .demo-controls 4-cell inverted control rail */}
      <div className="border-t border-[var(--border-strong)] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)] bg-[var(--bg-surface)]">
        <button
          type="button"
          onClick={cycleDensity}
          className="group min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer interactive-transition hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]"
        >
          <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]/75">
            Grid
          </span>
          <span className="text-xl leading-none tnum">{prefs.density}px</span>
        </button>

        <button
          type="button"
          onClick={toggleRamp}
          className="group min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer interactive-transition hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]"
        >
          <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]/75">
            Ramp
          </span>
          <span className="text-xl leading-none">
            {prefs.rampMode === 'classic' ? 'ASCII' : 'Blocks'}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={theme === 'light'}
          className="group min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer interactive-transition hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]"
        >
          <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]/75">
            Theme
          </span>
          <span className="inline-flex items-center gap-1.5 text-xl leading-none">
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPrefs((p) => ({ ...p, paused: !p.paused }))}
          aria-pressed={prefs.paused}
          className={`group min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer interactive-transition ${
            prefs.paused
              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
              : 'hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)]'
          }`}
        >
          <span
            className={`text-sm ${
              prefs.paused
                ? 'text-[var(--invert-fg)]/75'
                : 'text-[var(--text-muted)] group-hover:text-[var(--invert-fg)]/75'
            }`}
          >
            Motion
          </span>
          <span className="inline-flex items-center gap-1.5 text-xl leading-none">
            {prefs.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{prefs.paused ? 'Paused' : 'Live'}</span>
          </span>
        </button>
      </div>
    </TextmodeFrame>
  );
}
