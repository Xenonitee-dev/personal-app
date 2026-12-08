import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  Check,
  Gauge,
  Lock,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  PatternPerformanceMode,
  PatternScope,
  TextmodeColorMode,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  TEXTMODE_CHARSETS,
  TEXTMODE_DIRECTIONS,
  TEXTMODE_PATTERN_STYLES,
  createRandomPatternConfig,
  normalizeHexColor,
  resolveAccentTokens,
} from '../../storage/appearanceStore';
import {
  TextmodePatternCanvas,
  type PatternPowerStatus,
} from '../../components/textmode/TextmodePatternCanvas';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface AnimatedPatternSectionProps {
  onOpenLockScreen: () => void;
  onFeedback: (msg: string) => void;
}

const COLOR_MODES: { id: TextmodeColorMode; label: string }[] = [
  { id: 'accent', label: 'App Accent' },
  { id: 'single', label: 'Single Color' },
  { id: 'gradient', label: 'Two-Color' },
  { id: 'rainbow', label: 'Rainbow' },
];

const PERF_MODES: { id: PatternPerformanceMode; label: string; hint: string }[] = [
  { id: 'low', label: 'Low', hint: '14 fps · Battery friendly' },
  { id: 'medium', label: 'Medium', hint: '26 fps · Balanced' },
  { id: 'high', label: 'High', hint: '48 fps · Crisp' },
];

const SCOPE_MODES: { id: PatternScope; label: string }[] = [
  { id: 'app', label: 'Whole App' },
  { id: 'dashboard', label: 'Dashboard Only' },
  { id: 'lockscreen', label: 'Lock Screen Only' },
];

export function AnimatedPatternSection({
  onOpenLockScreen,
  onFeedback,
}: AnimatedPatternSectionProps) {
  const {
    data,
    theme,
    updateWallpaper,
    updatePatternConfig,
    updateAppearanceOptions,
    savePatternFavorite,
    applyPatternFavorite,
    deletePatternFavorite,
  } = useLifeStore();

  const appearance = data.appearance;
  const pat = appearance.pattern;
  const accentTokens = resolveAccentTokens(appearance, theme);

  const [favoriteName, setFavoriteName] = useState('');
  const [powerStatus, setPowerStatus] = useState<PatternPowerStatus | null>(null);

  const handleRandomize = () => {
    const next = createRandomPatternConfig(pat);
    updatePatternConfig(next);
    if (appearance.wallpaper.mode !== 'pattern') {
      updateWallpaper({ mode: 'pattern' });
    }
    const meta = TEXTMODE_PATTERN_STYLES.find((p) => p.id === next.style);
    onFeedback(`Randomized pattern: ${meta?.name ?? next.style} (${next.charset}, ${next.colorMode}).`);
  };

  const handleSaveFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = TEXTMODE_PATTERN_STYLES.find((p) => p.id === pat.style);
    const created = savePatternFavorite(favoriteName.trim() || `${meta?.name ?? 'Pattern'} Mix`);
    setFavoriteName('');
    onFeedback(`Saved favorite pattern preset "${created.name}".`);
  };

  return (
    <div className="space-y-5 pt-1">
      {/* Top Action Bar: Randomize + Save Favorite */}
      <div className="p-3.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="accent" size="sm" onClick={handleRandomize}>
            <Shuffle className="w-3.5 h-3.5" />
            <span>Randomize</span>
          </Button>
          {appearance.box.boxTransparency < 15 && (
            <span className="text-xs text-[var(--text-muted)]">
              Tip: Raise Box Transparency below to see this moving pattern through every card.
            </span>
          )}
        </div>

        <form onSubmit={handleSaveFavorite} className="flex items-center gap-2">
          <input
            type="text"
            value={favoriteName}
            onChange={(e) => setFavoriteName(e.target.value)}
            placeholder="Name favorite preset..."
            maxLength={48}
            aria-label="Favorite pattern preset name"
            className="w-44 sm:w-52 min-h-[36px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)]"
          />
          <Button type="submit" variant="secondary" size="sm">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save favorite</span>
          </Button>
        </form>
      </div>

      {/* Saved Favorite Pattern Presets */}
      {appearance.savedPatternFavorites.length > 0 && (
        <div className="space-y-2">
          <span className="text-sm text-[var(--text-secondary)]">Saved favorite patterns</span>
          <div className="flex flex-wrap gap-2">
            {appearance.savedPatternFavorites.map((fav) => (
              <div
                key={fav.id}
                className="inline-flex items-center border border-[var(--border-rule)] bg-[var(--bg-surface)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    applyPatternFavorite(fav.id);
                    onFeedback(`Applied favorite pattern "${fav.name}".`);
                  }}
                  className="min-h-[34px] px-3 text-sm text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3 h-3 text-[var(--accent)]" />
                  <span>{fav.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deletePatternFavorite(fav.id);
                    onFeedback(`Removed favorite "${fav.name}".`);
                  }}
                  aria-label={`Delete favorite ${fav.name}`}
                  className="min-h-[34px] px-2 border-l border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer interactive-transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10 Animated Pattern Style Thumbnails (each live-moving!) */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-base text-[var(--text-secondary)]">
            Pattern style (live previews)
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            Generated in-browser · Inspired by extension.textmode.art
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {TEXTMODE_PATTERN_STYLES.map((styleMeta) => {
            const selected = pat.style === styleMeta.id;
            return (
              <motion.button
                key={styleMeta.id}
                type="button"
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                aria-pressed={selected}
                onClick={() => {
                  updateWallpaper({ mode: 'pattern' });
                  updatePatternConfig({ style: styleMeta.id });
                  onFeedback(`Animated pattern set to ${styleMeta.name}.`);
                }}
                className={`group text-left border overflow-hidden flex flex-col cursor-pointer interactive-transition ${
                  selected
                    ? 'border-[var(--accent)] outline-1 outline-[var(--accent)]'
                    : 'border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="relative h-20 w-full border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
                  <TextmodePatternCanvas
                    config={{
                      ...pat,
                      style: styleMeta.id,
                    }}
                    theme={theme}
                    accentHex={accentTokens.accent}
                    overrideReduceMotion={appearance.overrideReduceMotion}
                    thumbnail
                    onPowerStatusChange={selected ? setPowerStatus : undefined}
                  />
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <div className="p-2 bg-[var(--bg-surface)] flex-1">
                  <p className="text-sm leading-tight text-[var(--text-primary)] truncate">
                    {styleMeta.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 line-clamp-1">
                    {styleMeta.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Pattern Customization Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Column A: Character Set, Custom Chars, Size, Speed, Direction */}
        <div className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-4">
          <div className="space-y-2">
            <span className="text-sm text-[var(--text-secondary)]">Character set</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {TEXTMODE_CHARSETS.map((cs) => {
                const active = pat.charset === cs.id;
                return (
                  <button
                    key={cs.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updatePatternConfig({ charset: cs.id })}
                    className={`p-2 border text-left cursor-pointer interactive-transition ${
                      active
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="block text-xs leading-none">{cs.label}</span>
                    <span
                      className={`block text-[11px] font-code truncate mt-1 ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {cs.sample}
                    </span>
                  </button>
                );
              })}
            </div>

            {pat.charset === 'custom' && (
              <div className="pt-1.5 space-y-1">
                <label htmlFor="custom-pattern-chars" className="text-xs text-[var(--text-muted)]">
                  Custom character ramp (darkest → brightest)
                </label>
                <input
                  id="custom-pattern-chars"
                  type="text"
                  value={pat.customChars}
                  onChange={(e) => updatePatternConfig({ customChars: e.target.value })}
                  placeholder=" .:-=+*#%@"
                  maxLength={64}
                  className="w-full min-h-[38px] px-3 bg-[var(--bg-canvas)] border border-[var(--border-rule)] font-code text-sm text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>

          {/* Character Size / Density */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="pattern-size-slider" className="text-[var(--text-secondary)]">
                Character size / density
              </label>
              <span className="text-[var(--text-primary)] tnum">{pat.charSize}px</span>
            </div>
            <input
              id="pattern-size-slider"
              type="range"
              min={10}
              max={34}
              step={1}
              value={pat.charSize}
              onChange={(e) => updatePatternConfig({ charSize: Number(e.target.value) })}
              className="textmode-slider"
            />
          </div>

          {/* Speed */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="pattern-speed-slider" className="text-[var(--text-secondary)]">
                Animation speed
              </label>
              <span className="text-[var(--text-primary)] tnum">{pat.speed.toFixed(1)}×</span>
            </div>
            <input
              id="pattern-speed-slider"
              type="range"
              min={0.1}
              max={2.5}
              step={0.1}
              value={pat.speed}
              onChange={(e) => updatePatternConfig({ speed: Number(e.target.value) })}
              className="textmode-slider"
            />
          </div>

          {/* Direction */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <span className="text-sm text-[var(--text-secondary)]">Flow direction</span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {TEXTMODE_DIRECTIONS.map((dir) => {
                const active = pat.direction === dir.id;
                return (
                  <button
                    key={dir.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updatePatternConfig({ direction: dir.id })}
                    className={`min-h-[34px] px-2 text-xs border cursor-pointer interactive-transition ${
                      active
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {dir.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column B: Color Mode, Background, Brightness, Contrast */}
        <div className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-4">
          {/* Color Mode */}
          <div className="space-y-2.5">
            <span className="text-sm text-[var(--text-secondary)]">Glyph color mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]">
              {COLOR_MODES.map((cm) => {
                const active = pat.colorMode === cm.id;
                return (
                  <button
                    key={cm.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updatePatternConfig({ colorMode: cm.id })}
                    className={`min-h-[36px] px-2 text-xs cursor-pointer interactive-transition ${
                      active
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {cm.label}
                  </button>
                );
              })}
            </div>

            {pat.colorMode === 'single' && (
              <div className="flex items-center gap-3 pt-1">
                <label className="relative block w-10 h-9 border border-[var(--border-strong)] cursor-pointer shrink-0">
                  <input
                    type="color"
                    value={pat.singleColor}
                    onChange={(e) =>
                      updatePatternConfig({
                        singleColor: normalizeHexColor(e.target.value, pat.singleColor),
                      })
                    }
                    aria-label="Single glyph color"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span className="block w-full h-full" style={{ backgroundColor: pat.singleColor }} />
                </label>
                <span className="text-xs font-code text-[var(--text-secondary)] uppercase tnum">
                  Glyph color: {pat.singleColor}
                </span>
              </div>
            )}

            {pat.colorMode === 'gradient' && (
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div className="flex items-center gap-2">
                  <label className="relative block w-9 h-8 border border-[var(--border-strong)] cursor-pointer shrink-0">
                    <input
                      type="color"
                      value={pat.gradientColorA}
                      onChange={(e) =>
                        updatePatternConfig({
                          gradientColorA: normalizeHexColor(e.target.value, pat.gradientColorA),
                        })
                      }
                      aria-label="Gradient start color"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span
                      className="block w-full h-full"
                      style={{ backgroundColor: pat.gradientColorA }}
                    />
                  </label>
                  <span className="text-xs text-[var(--text-secondary)]">Color A</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="relative block w-9 h-8 border border-[var(--border-strong)] cursor-pointer shrink-0">
                    <input
                      type="color"
                      value={pat.gradientColorB}
                      onChange={(e) =>
                        updatePatternConfig({
                          gradientColorB: normalizeHexColor(e.target.value, pat.gradientColorB),
                        })
                      }
                      aria-label="Gradient end color"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span
                      className="block w-full h-full"
                      style={{ backgroundColor: pat.gradientColorB }}
                    />
                  </label>
                  <span className="text-xs text-[var(--text-secondary)]">Color B</span>
                </div>
              </div>
            )}
          </div>

          {/* Pattern Background Color */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-[var(--text-secondary)]">Pattern background</span>
              <button
                type="button"
                role="switch"
                aria-checked={pat.matchThemeBg}
                onClick={() => updatePatternConfig({ matchThemeBg: !pat.matchThemeBg })}
                className={`min-h-[30px] px-2.5 text-xs border cursor-pointer interactive-transition ${
                  pat.matchThemeBg
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-rule)]'
                }`}
              >
                {pat.matchThemeBg ? 'Matches Light/Dark theme' : 'Custom background'}
              </button>
            </div>

            {!pat.matchThemeBg && (
              <div className="flex items-center gap-3">
                <label className="relative block w-10 h-9 border border-[var(--border-strong)] cursor-pointer shrink-0">
                  <input
                    type="color"
                    value={pat.backgroundColor}
                    onChange={(e) =>
                      updatePatternConfig({
                        backgroundColor: normalizeHexColor(e.target.value, pat.backgroundColor),
                      })
                    }
                    aria-label="Pattern background color"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span
                    className="block w-full h-full"
                    style={{ backgroundColor: pat.backgroundColor }}
                  />
                </label>
                <span className="text-xs font-code text-[var(--text-secondary)] uppercase tnum">
                  {pat.backgroundColor}
                </span>
              </div>
            )}
          </div>

          {/* Brightness */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="pattern-brightness-slider" className="text-[var(--text-secondary)]">
                Brightness
              </label>
              <span className="text-[var(--text-primary)] tnum">{pat.brightness}%</span>
            </div>
            <input
              id="pattern-brightness-slider"
              type="range"
              min={40}
              max={180}
              step={2}
              value={pat.brightness}
              onChange={(e) => updatePatternConfig({ brightness: Number(e.target.value) })}
              className="textmode-slider"
            />
          </div>

          {/* Contrast */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="pattern-contrast-slider" className="text-[var(--text-secondary)]">
                Contrast
              </label>
              <span className="text-[var(--text-primary)] tnum">{pat.contrast}%</span>
            </div>
            <input
              id="pattern-contrast-slider"
              type="range"
              min={50}
              max={180}
              step={2}
              value={pat.contrast}
              onChange={(e) => updatePatternConfig({ contrast: Number(e.target.value) })}
              className="textmode-slider"
            />
          </div>
        </div>
      </div>

      {/* Placement Scope + Performance & Reduce Motion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Where Pattern Shows */}
        <div className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base text-[var(--text-primary)]">Where the pattern shows</h4>
            <Button variant="secondary" size="sm" onClick={onOpenLockScreen}>
              <Lock className="w-3.5 h-3.5" />
              <span>Preview Lock Screen</span>
            </Button>
          </div>

          <div
            className="grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
            role="radiogroup"
            aria-label="Pattern visibility scope"
          >
            {SCOPE_MODES.map((sc) => {
              const active = appearance.patternScope === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateAppearanceOptions({ patternScope: sc.id })}
                  className={`min-h-[38px] px-2 text-xs cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-[var(--text-secondary)]">
                Use pattern in page header banners
              </span>
              <input
                type="checkbox"
                checked={appearance.usePatternInHeaders}
                onChange={(e) =>
                  updateAppearanceOptions({ usePatternInHeaders: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-[var(--text-secondary)]">
                Use subtle pattern in empty states
              </span>
              <input
                type="checkbox"
                checked={appearance.usePatternInEmptyStates}
                onChange={(e) =>
                  updateAppearanceOptions({ usePatternInEmptyStates: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Performance Mode & Reduced Motion */}
        <div className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base text-[var(--text-primary)] inline-flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-[var(--accent)]" />
              <span>Performance & Motion</span>
            </h4>
            {powerStatus && (
              <span className="text-xs text-[var(--text-muted)] tnum">
                {powerStatus.lowBattery ? 'Battery saver · ' : ''}
                Target {powerStatus.throttledFps} fps
              </span>
            )}
          </div>

          <div
            className="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Pattern performance quality"
          >
            {PERF_MODES.map((pm) => {
              const active = appearance.performanceMode === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateAppearanceOptions({ performanceMode: pm.id })}
                  className={`p-2 border text-left cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="block text-sm leading-none">{pm.label}</span>
                  <span
                    className={`block text-[11px] mt-1 ${
                      active ? 'text-[var(--invert-fg)]/75' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {pm.hint}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-1 space-y-1.5">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-[var(--text-secondary)]">
                Animate pattern even if "Reduce Motion" is on
              </span>
              <input
                type="checkbox"
                checked={appearance.overrideReduceMotion}
                onChange={(e) =>
                  updateAppearanceOptions({ overrideReduceMotion: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
            </label>
            <p className="text-xs text-[var(--text-muted)]">
              Automatically pauses when this browser tab is hidden and lowers FPS on low battery.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
