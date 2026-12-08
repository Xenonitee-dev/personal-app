import React from 'react';
import { Monitor, RotateCcw, Sparkles } from 'lucide-react';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  TEXTMODE_PATTERN_STYLES,
  createDefaultEffectsSettings,
  normalizeHexColor,
} from '../../storage/appearanceStore';

interface RetroEffectsSectionProps {
  onFeedback: (msg: string) => void;
}

/**
 * Lightweight retro terminal post-processing effects inspired by extension.textmode.art.
 * Works smoothly over Animated Patterns, Uploaded Images, Presets, and Solid Colors.
 */
export function RetroEffectsSection({ onFeedback }: RetroEffectsSectionProps) {
  const { data, updateEffectsSettings, updatePatternConfig } = useLifeStore();
  const fx = data.appearance.effects;
  const wp = data.appearance.wallpaper;
  const pat = data.appearance.pattern;

  const hasAnyEffect =
    fx.scanlines || fx.glow || fx.grain || fx.crtCurve || fx.colorTint || pat.overlayOnImage;

  return (
    <div className="p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <div>
            <h3 className="text-lg leading-none text-[var(--text-primary)]">
              Retro Terminal Effects
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Works on animated patterns, uploaded images, presets, and solid wallpapers
            </p>
          </div>
        </div>

        {hasAnyEffect && (
          <button
            type="button"
            onClick={() => {
              updateEffectsSettings(createDefaultEffectsSettings());
              if (pat.overlayOnImage) {
                updatePatternConfig({ overlayOnImage: false });
              }
              onFeedback('Retro effects cleared.');
            }}
            className="min-h-[32px] px-2.5 border border-[var(--border-rule)] text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] inline-flex items-center gap-1.5 cursor-pointer interactive-transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear effects</span>
          </button>
        )}
      </div>

      {/* Special bridge when using an Uploaded Image: allow layering the animated pattern over it */}
      {wp.mode === 'image' && wp.imageMediaId && (
        <div className="p-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={pat.overlayOnImage}
                onChange={(e) => updatePatternConfig({ overlayOnImage: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Layer animated textmode pattern over uploaded wallpaper</span>
            </label>
            {pat.overlayOnImage && (
              <span className="text-xs text-[var(--text-muted)] tnum">
                Opacity {pat.overlayPatternOpacity}%
              </span>
            )}
          </div>

          {pat.overlayOnImage && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="image-overlay-pattern-style"
                  className="text-xs text-[var(--text-muted)]"
                >
                  Pattern style
                </label>
                <select
                  id="image-overlay-pattern-style"
                  value={pat.style}
                  onChange={(e) =>
                    updatePatternConfig({
                      style: e.target.value as typeof pat.style,
                    })
                  }
                  className="w-full min-h-[34px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)]"
                >
                  {TEXTMODE_PATTERN_STYLES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <label htmlFor="image-overlay-pattern-opacity">Pattern visibility</label>
                  <span className="tnum">{pat.overlayPatternOpacity}%</span>
                </div>
                <input
                  id="image-overlay-pattern-opacity"
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={pat.overlayPatternOpacity}
                  onChange={(e) =>
                    updatePatternConfig({ overlayPatternOpacity: Number(e.target.value) })
                  }
                  className="textmode-slider"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5 Toggleable & Adjustable Retro Effects */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {/* Scanlines */}
        <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={fx.scanlines}
                onChange={(e) => updateEffectsSettings({ scanlines: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
              <span>Scanlines</span>
            </label>
            <span className="text-xs text-[var(--text-muted)] tnum">
              {fx.scanlines ? `${fx.scanlinesIntensity}%` : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            disabled={!fx.scanlines}
            value={fx.scanlinesIntensity}
            onChange={(e) => updateEffectsSettings({ scanlinesIntensity: Number(e.target.value) })}
            aria-label="Scanlines intensity"
            className="textmode-slider disabled:opacity-40"
          />
        </div>

        {/* Soft Glow / Bloom */}
        <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={fx.glow}
                onChange={(e) => updateEffectsSettings({ glow: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
              <span>Soft Glow / Bloom</span>
            </label>
            <span className="text-xs text-[var(--text-muted)] tnum">
              {fx.glow ? `${fx.glowIntensity}%` : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            disabled={!fx.glow}
            value={fx.glowIntensity}
            onChange={(e) => updateEffectsSettings({ glowIntensity: Number(e.target.value) })}
            aria-label="Glow intensity"
            className="textmode-slider disabled:opacity-40"
          />
        </div>

        {/* Film Grain */}
        <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={fx.grain}
                onChange={(e) => updateEffectsSettings({ grain: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
              <span>Film Grain</span>
            </label>
            <span className="text-xs text-[var(--text-muted)] tnum">
              {fx.grain ? `${fx.grainIntensity}%` : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            disabled={!fx.grain}
            value={fx.grainIntensity}
            onChange={(e) => updateEffectsSettings({ grainIntensity: Number(e.target.value) })}
            aria-label="Film grain intensity"
            className="textmode-slider disabled:opacity-40"
          />
        </div>

        {/* CRT Curve / Vignette */}
        <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={fx.crtCurve}
                onChange={(e) => updateEffectsSettings({ crtCurve: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
              <span>CRT Curve & Vignette</span>
            </label>
            <span className="text-xs text-[var(--text-muted)] tnum">
              {fx.crtCurve ? `${fx.crtIntensity}%` : 'Off'}
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            disabled={!fx.crtCurve}
            value={fx.crtIntensity}
            onChange={(e) => updateEffectsSettings({ crtIntensity: Number(e.target.value) })}
            aria-label="CRT curve intensity"
            className="textmode-slider disabled:opacity-40"
          />
        </div>

        {/* Color Tint */}
        <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 space-y-2 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={fx.colorTint}
                onChange={(e) => updateEffectsSettings({ colorTint: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
              <span>Color Tint</span>
            </label>
            <div className="flex items-center gap-2">
              <label className="relative block w-7 h-6 border border-[var(--border-strong)] cursor-pointer shrink-0">
                <input
                  type="color"
                  value={fx.tintColor}
                  onChange={(e) =>
                    updateEffectsSettings({
                      colorTint: true,
                      tintColor: normalizeHexColor(e.target.value, fx.tintColor),
                    })
                  }
                  aria-label="Pick tint color"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span className="block w-full h-full" style={{ backgroundColor: fx.tintColor }} />
              </label>
              <span className="text-xs text-[var(--text-muted)] tnum">
                {fx.colorTint ? `${fx.tintOpacity}%` : 'Off'}
              </span>
            </div>
          </div>
          <input
            type="range"
            min={4}
            max={65}
            step={1}
            disabled={!fx.colorTint}
            value={fx.tintOpacity}
            onChange={(e) => updateEffectsSettings({ tintOpacity: Number(e.target.value) })}
            aria-label="Color tint opacity"
            className="textmode-slider disabled:opacity-40"
          />
        </div>
      </div>
    </div>
  );
}
