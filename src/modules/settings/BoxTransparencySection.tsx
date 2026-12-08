import React from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Eye, RotateCcw, ShieldCheck } from 'lucide-react';
import type { TextReadabilityMode } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  BOX_TRANSPARENCY_PRESETS,
  WALLPAPER_PRESETS,
  estimateBoxContrast,
  resolveAccentTokens,
} from '../../storage/appearanceStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { TextmodePatternCanvas } from '../../components/textmode/TextmodePatternCanvas';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface BoxTransparencySectionProps {
  imagePreviewUrl: string | null;
  onFeedback: (msg: string) => void;
}

const READABILITY_OPTIONS: { id: TextReadabilityMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'subtle', label: 'Subtle' },
  { id: 'strong', label: 'Strong' },
  { id: 'off', label: 'Off' },
];

export function BoxTransparencySection({
  imagePreviewUrl,
  onFeedback,
}: BoxTransparencySectionProps) {
  const { data, theme, updateBoxTransparency, resetBoxTransparency, updateWallpaper } =
    useLifeStore();

  const appearance = data.appearance;
  const wp = appearance.wallpaper;
  const box = appearance.box;
  const accentTokens = resolveAccentTokens(appearance, theme);
  const contrast = estimateBoxContrast(appearance, theme);

  const activePreset =
    WALLPAPER_PRESETS.find((p) => p.id === wp.presetId) ?? WALLPAPER_PRESETS[0];

  const effectiveNavTransparency = box.linkNavTransparency
    ? box.boxTransparency
    : box.navTransparency;

  const isCustomBox =
    box.boxTransparency !== 0 ||
    box.boxBlurPx !== 0 ||
    box.borderBrightness !== 100 ||
    !box.linkNavTransparency ||
    box.textReadability !== 'auto';

  const handleQuickFixReadability = () => {
    updateBoxTransparency({
      textReadability: 'strong',
      boxBlurPx: Math.max(box.boxBlurPx, 12),
      boxTransparency: Math.min(box.boxTransparency, 72),
    });
    if (wp.mode !== 'default') {
      updateWallpaper({ overlayOpacity: Math.max(wp.overlayOpacity, 38) });
    }
    onFeedback('Boosted text readability, backdrop blur, and wallpaper overlay.');
  };

  return (
    <TextmodeFrame className="p-4 sm:p-5 space-y-5">
      <SectionHeader
        index="03"
        title="Box Transparency"
        meta={`Boxes ${box.boxTransparency}% · Nav ${effectiveNavTransparency}% · Blur ${box.boxBlurPx}px`}
        action={
          <Button
            variant="secondary"
            size="sm"
            disabled={!isCustomBox}
            onClick={() => {
              resetBoxTransparency();
              onFeedback('Box transparency reset to solid default.');
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to default</span>
          </Button>
        }
      />

      {/* Quick Presets: Solid, Soft, Glass, Clear */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {BOX_TRANSPARENCY_PRESETS.map((preset) => {
          const isMatch =
            box.boxTransparency === preset.boxTransparency &&
            box.boxBlurPx === preset.boxBlurPx;
          return (
            <motion.button
              key={preset.id}
              type="button"
              whileTap={TAP_PRESS}
              transition={TRANSITION_FAST}
              aria-pressed={isMatch}
              onClick={() => {
                updateBoxTransparency({
                  boxTransparency: preset.boxTransparency,
                  boxBlurPx: preset.boxBlurPx,
                  borderBrightness: preset.borderBrightness,
                  navTransparency: preset.navTransparency,
                });
                onFeedback(`Box transparency set to "${preset.label}".`);
              }}
              className={`p-3 border text-left cursor-pointer interactive-transition ${
                isMatch
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg leading-none">{preset.label}</span>
                <span
                  className={`text-xs font-code tnum ${
                    isMatch ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {preset.boxTransparency}%
                </span>
              </div>
              <p
                className={`text-xs mt-1 leading-snug ${
                  isMatch ? 'text-[var(--invert-fg)]/75' : 'text-[var(--text-muted)]'
                }`}
              >
                {preset.description}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Live Box & Sidebar Preview + Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Live Preview Window */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="relative flex-1 min-h-[220px] border border-[var(--border-strong)] overflow-hidden bg-[var(--bg-canvas)]">
            {/* Show current active wallpaper / pattern behind preview */}
            {wp.mode === 'preset' && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: theme === 'dark' ? activePreset.cssDark : activePreset.cssLight,
                  backgroundSize: activePreset.backgroundSize ?? 'cover',
                }}
              />
            )}
            {wp.mode === 'solid' && (
              <div className="absolute inset-0" style={{ backgroundColor: wp.solidColor }} />
            )}
            {wp.mode === 'image' && imagePreviewUrl && (
              <img
                src={imagePreviewUrl}
                alt="Wallpaper behind transparent boxes"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            {wp.mode === 'pattern' && (
              <div className="absolute inset-0">
                <TextmodePatternCanvas
                  config={appearance.pattern}
                  theme={theme}
                  accentHex={accentTokens.accent}
                  thumbnail
                />
              </div>
            )}
            {wp.mode === 'default' && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    theme === 'dark'
                      ? 'linear-gradient(135deg, #1b2230 0%, #2a1822 50%, #0f2521 100%)'
                      : 'linear-gradient(135deg, #d7e2ec 0%, #e7d6dc 50%, #d4e3db 100%)',
                }}
              />
            )}

            {wp.mode !== 'default' && wp.overlayOpacity > 0 && (
              <div
                className="absolute inset-0"
                style={{ backgroundColor: `rgba(10, 10, 10, ${wp.overlayOpacity / 100})` }}
              />
            )}

            {/* Simulated App Frame: Mini Sidebar + Main Box */}
            <div className="relative z-10 h-full p-3 flex gap-2.5">
              {/* Mini Nav Rail */}
              <div className="w-20 shrink-0 wallpaper-chrome border border-[var(--border-strong)] p-2 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-[var(--text-primary)] truncate">
                    ANOINTED
                  </div>
                  <div className="h-3.5 bg-[var(--invert-bg)]" />
                  <div className="h-2.5 bg-[var(--text-muted)]/35 w-4/5" />
                  <div className="h-2.5 bg-[var(--text-muted)]/35 w-3/4" />
                </div>
                <span className="text-[10px] text-[var(--text-muted)] tnum">
                  Nav {effectiveNavTransparency}%
                </span>
              </div>

              {/* Mini Main Cards */}
              <div className="flex-1 flex flex-col justify-between gap-2 min-w-0">
                <div className="surface-panel p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-[var(--text-primary)] truncate">
                      Daily Goals
                    </span>
                    <span className="text-[11px] text-[var(--accent)] tnum">
                      {box.boxTransparency}% clear
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-snug">
                    Cards, modals, habits, and books all share this live glass opacity.
                  </p>
                  <ProgressBar value={68} label="Preview progress" accent />
                </div>

                <div className="surface-subtle p-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Border brightness</span>
                  <span className="tnum text-[var(--text-primary)]">{box.borderBrightness}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contrast Readability Meter + Warning */}
          <div
            role="status"
            className={`p-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
              contrast.level === 'warn'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {contrast.level === 'warn' ? (
                <AlertTriangle className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-sm text-[var(--text-primary)] leading-tight tnum">
                  {contrast.message}
                </p>
                {contrast.level === 'warn' && (
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Text may be harder to read on busy backgrounds at current transparency.
                  </p>
                )}
              </div>
            </div>
            {contrast.level === 'warn' && (
              <Button variant="accent" size="sm" onClick={handleQuickFixReadability}>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Fix readability</span>
              </Button>
            )}
          </div>
        </div>

        {/* Sliders & Toggles */}
        <div className="lg:col-span-7 p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-4">
          {/* Main Box Transparency Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-base">
              <label htmlFor="box-transparency-slider" className="text-[var(--text-secondary)]">
                Main box transparency
              </label>
              <span className="text-[var(--text-primary)] tnum">
                {box.boxTransparency}%{' '}
                <span className="text-xs text-[var(--text-muted)]">
                  ({box.boxTransparency === 0 ? 'Solid' : box.boxTransparency === 100 ? 'Clear' : 'Translucent'})
                </span>
              </span>
            </div>
            <input
              id="box-transparency-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={box.boxTransparency}
              onChange={(e) => updateBoxTransparency({ boxTransparency: Number(e.target.value) })}
              className="textmode-slider"
            />
          </div>

          {/* Blur Behind Boxes Slider (0..30px) */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-base">
              <label htmlFor="box-blur-slider" className="text-[var(--text-secondary)]">
                Blur behind boxes (frosted glass)
              </label>
              <span className="text-[var(--text-primary)] tnum">{box.boxBlurPx}px</span>
            </div>
            <input
              id="box-blur-slider"
              type="range"
              min={0}
              max={30}
              step={1}
              value={box.boxBlurPx}
              onChange={(e) => updateBoxTransparency({ boxBlurPx: Number(e.target.value) })}
              className="textmode-slider"
            />
          </div>

          {/* Border / Outline Brightness Slider */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-base">
              <label htmlFor="border-brightness-slider" className="text-[var(--text-secondary)]">
                Border / outline brightness
              </label>
              <span className="text-[var(--text-primary)] tnum">{box.borderBrightness}%</span>
            </div>
            <input
              id="border-brightness-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={box.borderBrightness}
              onChange={(e) =>
                updateBoxTransparency({ borderBrightness: Number(e.target.value) })
              }
              className="textmode-slider"
            />
          </div>

          {/* Independent Sidebar & Navigation Transparency */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-base text-[var(--text-secondary)]">
                Sidebar & navigation bar transparency
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={!box.linkNavTransparency}
                onClick={() =>
                  updateBoxTransparency({ linkNavTransparency: !box.linkNavTransparency })
                }
                className={`min-h-[32px] px-3 text-xs border cursor-pointer interactive-transition ${
                  !box.linkNavTransparency
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                }`}
              >
                {box.linkNavTransparency ? 'Linked to main boxes' : 'Custom nav opacity'}
              </button>
            </div>

            {!box.linkNavTransparency && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="nav-transparency-slider" className="text-[var(--text-muted)]">
                    Navigation transparency
                  </label>
                  <span className="text-[var(--text-primary)] tnum">{box.navTransparency}%</span>
                </div>
                <input
                  id="nav-transparency-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={box.navTransparency}
                  onChange={(e) =>
                    updateBoxTransparency({ navTransparency: Number(e.target.value) })
                  }
                  className="textmode-slider"
                />
              </div>
            )}
          </div>

          {/* Text Readability Protection */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-base text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[var(--accent)]" />
                <span>Text readability protection</span>
              </span>
              <div
                className="inline-grid grid-cols-4 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                role="radiogroup"
                aria-label="Text readability protection"
              >
                {READABILITY_OPTIONS.map((opt) => {
                  const active = box.textReadability === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateBoxTransparency({ textReadability: opt.id })}
                      className={`min-h-[34px] px-2.5 text-xs cursor-pointer interactive-transition ${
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
            <p className="text-xs text-[var(--text-muted)]">
              Auto adds a subtle adaptive shadow and contrast tint behind text whenever boxes go
              above 60% transparency.
            </p>
          </div>
        </div>
      </div>
    </TextmodeFrame>
  );
}
