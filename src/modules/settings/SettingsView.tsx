import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Download,
  Image as ImageIcon,
  Lock,
  Moon,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CURRENCY_OPTIONS,
  type AppearanceSettings,
  type WallpaperMode,
} from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import { getTodayKey } from '../../storage/localStore';
import {
  ACCENT_PRESETS,
  SOLID_COLOR_SWATCHES,
  TEXTMODE_PATTERN_STYLES,
  WALLPAPER_PRESETS,
  hexToRgb,
  normalizeHexColor,
  resizeAndStoreWallpaperImage,
  resolveAccentTokens,
} from '../../storage/appearanceStore';
import { getCachedMediaAsset, getMediaAsset } from '../../storage/idbStore';
import { formatFileSize } from '../../storage/mediaUtils';
import { AsciiHeroBanner } from '../../components/textmode/AsciiHeroBanner';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { TextmodePatternCanvas } from '../../components/textmode/TextmodePatternCanvas';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { WebsiteStyleSection } from './WebsiteStyleSection';
import { BoxTransparencySection } from './BoxTransparencySection';
import { AnimatedPatternSection } from './AnimatedPatternSection';
import { RetroEffectsSection } from './RetroEffectsSection';
import { ModulesSettingsSection } from './ModulesSettingsSection';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

const WALLPAPER_MODES: { id: WallpaperMode; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'preset', label: 'Presets' },
  { id: 'solid', label: 'Solid Color' },
  { id: 'image', label: 'Upload Image' },
  { id: 'pattern', label: 'Animated Patterns' },
];

interface SettingsViewProps {
  onOpenLockScreen?: () => void;
}

export function SettingsView({ onOpenLockScreen }: SettingsViewProps) {
  const {
    data,
    theme,
    setThemeMode,
    updateWallpaper,
    removeWallpaperImage,
    setAccentColor,
    resetAppearanceToDefault,
    restoreAppearanceSnapshot,
    setCurrency,
    setDailyPageGoal,
    exportDataJson,
    importDataJson,
    resetToSampleData,
    clearAllData,
  } = useLifeStore();

  const appearance = data.appearance;
  const wp = appearance.wallpaper;
  const pat = appearance.pattern;
  const fx = appearance.effects;
  const accentTokens = resolveAccentTokens(appearance, theme);

  const [presetCategory, setPresetCategory] = useState<'all' | 'gradient' | 'pattern'>('all');
  const [solidHexDraft, setSolidHexDraft] = useState(wp.solidColor);
  const [customAccentDraft, setCustomAccentDraft] = useState(appearance.customAccentHex);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(() =>
    wp.imageMediaId ? getCachedMediaAsset(wp.imageMediaId)?.dataUrl ?? null : null
  );
  const [imageMeta, setImageMeta] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Feedback & Reset Undo
  const [feedback, setFeedback] = useState<string | null>(null);
  const [resetUndoSnapshot, setResetUndoSnapshot] = useState<AppearanceSettings | null>(null);

  // Backup / Reset controls
  const [confirmWorkspaceAction, setConfirmWorkspaceAction] = useState<'reset' | 'clear' | null>(
    null
  );
  const [busyAction, setBusyAction] = useState<'export' | 'import' | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSolidHexDraft(wp.solidColor);
  }, [wp.solidColor]);

  useEffect(() => {
    setCustomAccentDraft(appearance.customAccentHex);
  }, [appearance.customAccentHex]);

  useEffect(() => {
    let cancelled = false;
    if (!wp.imageMediaId) {
      setImagePreviewUrl(null);
      return;
    }
    const cached = getCachedMediaAsset(wp.imageMediaId);
    if (cached) {
      setImagePreviewUrl(cached.dataUrl);
      if (!imageMeta) setImageMeta(formatFileSize(cached.size));
      return;
    }
    void getMediaAsset(wp.imageMediaId).then((asset) => {
      if (!cancelled) {
        setImagePreviewUrl(asset?.dataUrl ?? null);
        if (asset) setImageMeta(formatFileSize(asset.size));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [wp.imageMediaId]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!resetUndoSnapshot) return;
    const t = window.setTimeout(() => setResetUndoSnapshot(null), 9000);
    return () => window.clearTimeout(t);
  }, [resetUndoSnapshot]);

  const filteredPresets = WALLPAPER_PRESETS.filter(
    (p) => presetCategory === 'all' || p.category === presetCategory
  );

  const activePreset =
    WALLPAPER_PRESETS.find((p) => p.id === wp.presetId) ?? WALLPAPER_PRESETS[0];

  const activePatternMeta =
    TEXTMODE_PATTERN_STYLES.find((p) => p.id === pat.style) ?? TEXTMODE_PATTERN_STYLES[0];

  const isCustomAppearance =
    wp.mode !== 'default' ||
    appearance.accentPreset !== 'crimson' ||
    wp.overlayOpacity !== 30 ||
    wp.blurPx !== 0 ||
    appearance.box.boxTransparency !== 0 ||
    appearance.box.boxBlurPx !== 0 ||
    appearance.box.borderBrightness !== 100 ||
    appearance.websiteStyle !== 'classic' ||
    fx.scanlines ||
    fx.glow ||
    fx.grain ||
    fx.crtCurve ||
    fx.colorTint;

  const handleWallpaperFile = async (file: File | null | undefined) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const result = await resizeAndStoreWallpaperImage(file, 1920, 0.84);
      setImagePreviewUrl(result.asset.dataUrl);
      const savedSize = formatFileSize(result.asset.size);
      const origSize = formatFileSize(result.originalSize);
      setImageMeta(`${result.width}×${result.height} · ${savedSize}`);
      updateWallpaper({
        mode: 'image',
        imageMediaId: result.asset.id,
        imageName: result.asset.name,
        overlayOpacity: wp.overlayOpacity === 0 ? 35 : wp.overlayOpacity,
      });
      setFeedback(
        result.asset.size < result.originalSize
          ? `Wallpaper saved & resized (${result.width}×${result.height}, ${origSize} → ${savedSize}).`
          : `Wallpaper "${result.asset.name}" applied (${result.width}×${result.height}).`
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Could not process the selected image.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSolidHexCommit = () => {
    const normalized = normalizeHexColor(solidHexDraft, wp.solidColor);
    setSolidHexDraft(normalized);
    updateWallpaper({ mode: 'solid', solidColor: normalized });
  };

  const handleCustomAccentCommit = () => {
    const normalized = normalizeHexColor(customAccentDraft, appearance.customAccentHex);
    setCustomAccentDraft(normalized);
    setAccentColor('custom', normalized);
  };

  const handleResetToDefault = () => {
    setResetUndoSnapshot(appearance);
    resetAppearanceToDefault();
    setFeedback('Appearance reset to Classic default wallpaper, solid boxes, and Crimson accent.');
  };

  const handleUndoReset = () => {
    if (!resetUndoSnapshot) return;
    restoreAppearanceSnapshot(resetUndoSnapshot);
    setResetUndoSnapshot(null);
    setFeedback('Restored your previous appearance configuration.');
  };

  const handleExport = async () => {
    setBusyAction('export');
    try {
      const json = await exportDataJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `anointed-backup-${getTodayKey()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setFeedback(
        'Full backup (including wallpaper, animated pattern presets, transparency, covers & files) downloaded.'
      );
    } catch {
      setFeedback('Could not export backup.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('import');
    try {
      const text = await file.text();
      const ok = await importDataJson(text);
      setFeedback(
        ok
          ? 'Backup, appearance settings, and all embedded media restored successfully.'
          : 'Invalid backup file format.'
      );
    } catch {
      setFeedback('Could not read the selected file.');
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const totalPriorities = Object.values(data.prioritiesByDate).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const totalCheckIns = Object.keys(data.checkInsByDate).length;
  const tintRgb = hexToRgb(fx.tintColor);

  return (
    <div className="space-y-5">
      {/* Unified ASCII Hero Banner */}
      <AsciiHeroBanner
        kicker="APPEARANCE · STYLES, PATTERNS, TRANSPARENCY & STORAGE"
        title="Settings"
        italicSuffix="& Theme"
        intensity={0.55}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenLockScreen && (
              <Button variant="secondary" size="md" onClick={onOpenLockScreen}>
                <Lock className="w-4 h-4" />
                <span>Lock Screen</span>
              </Button>
            )}
            <Button
              variant="secondary"
              size="md"
              onClick={handleResetToDefault}
              disabled={!isCustomAppearance}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to default</span>
            </Button>
          </div>
        }
      />

      {/* Live Feedback & Undo Banner */}
      <AnimatePresence>
        {(feedback || resetUndoSnapshot) && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: TRANSITION_FAST }}
            exit={{ opacity: 0, y: -4, transition: TRANSITION_FAST }}
            className="px-4 py-2.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-base">{feedback}</span>
            <div className="flex items-center gap-2">
              {resetUndoSnapshot && (
                <button
                  type="button"
                  onClick={handleUndoReset}
                  className="min-h-[32px] px-3 bg-[var(--accent)] text-[var(--accent-fg)] text-base inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo change</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setResetUndoSnapshot(null);
                }}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SECTION 01: WEBSITE STYLE (CLASSIC / GLASS / TEXTMODE + CUSTOM STYLES) */}
      <WebsiteStyleSection
        onSnapshotBeforeChange={(snap) => setResetUndoSnapshot(snap)}
        onFeedback={(msg) => setFeedback(msg)}
      />

      {/* SECTION 02: WALLPAPER & ANIMATED TEXTMODE PATTERNS STUDIO */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-5">
        <SectionHeader
          index="02"
          title="Wallpaper & Animated Patterns"
          meta={
            wp.mode === 'default'
              ? 'Default canvas active'
              : wp.mode === 'preset'
                ? `Preset: ${activePreset.name}`
                : wp.mode === 'solid'
                  ? `Solid: ${wp.solidColor.toUpperCase()}`
                  : wp.mode === 'pattern'
                    ? `Textmode Pattern: ${activePatternMeta.name}`
                    : `Custom image${wp.imageName ? `: ${wp.imageName}` : ''}`
          }
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetToDefault}
              disabled={!isCustomAppearance}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to default</span>
            </Button>
          }
        />

        {/* Mode Switcher (5 Modes including Animated Patterns) */}
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[var(--border-strong)] divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)]"
          role="tablist"
          aria-label="Wallpaper source mode"
        >
          {WALLPAPER_MODES.map((m) => {
            const active = wp.mode === m.id;
            return (
              <motion.button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={TAP_PRESS}
                transition={TRANSITION_FAST}
                onClick={() => updateWallpaper({ mode: m.id })}
                className={`min-h-[42px] px-3 text-base leading-none cursor-pointer interactive-transition whitespace-nowrap ${
                  active
                    ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {m.label}
              </motion.button>
            );
          })}
        </div>

        {/* Live Preview + Readability Sliders (Dark Overlay & Background Blur) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Live Miniature Preview Card */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative flex-1 min-h-[200px] border border-[var(--border-strong)] overflow-hidden bg-[var(--bg-canvas)]">
              {/* Preview Background Layer */}
              {wp.mode === 'preset' && (
                <div
                  className="absolute inset-0 transition-[filter,transform] duration-200"
                  style={{
                    backgroundImage:
                      theme === 'dark' ? activePreset.cssDark : activePreset.cssLight,
                    backgroundSize: activePreset.backgroundSize ?? 'cover',
                    backgroundPosition: 'center',
                    filter: `blur(${wp.blurPx}px)`,
                    transform: wp.blurPx > 0 ? 'scale(1.08)' : 'scale(1)',
                  }}
                />
              )}
              {wp.mode === 'solid' && (
                <div
                  className="absolute inset-0 transition-[background-color,filter,transform] duration-200"
                  style={{
                    backgroundColor: wp.solidColor,
                    filter: `blur(${wp.blurPx}px)`,
                    transform: wp.blurPx > 0 ? 'scale(1.08)' : 'scale(1)',
                  }}
                />
              )}
              {wp.mode === 'image' && imagePreviewUrl && (
                <img
                  src={imagePreviewUrl}
                  alt="Selected wallpaper preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center transition-[filter,transform] duration-200"
                  style={{
                    filter: `blur(${wp.blurPx}px)`,
                    transform: wp.blurPx > 0 ? 'scale(1.08)' : 'scale(1)',
                  }}
                />
              )}
              {wp.mode === 'pattern' && (
                <div
                  className="absolute inset-0"
                  style={{
                    filter: `blur(${wp.blurPx}px)`,
                    transform: wp.blurPx > 0 ? 'scale(1.08)' : 'scale(1)',
                  }}
                >
                  <TextmodePatternCanvas
                    config={pat}
                    theme={theme}
                    accentHex={accentTokens.accent}
                    performanceMode={appearance.performanceMode}
                    overrideReduceMotion={appearance.overrideReduceMotion}
                    glowIntensity={fx.glow ? fx.glowIntensity : 0}
                  />
                </div>
              )}

              {/* Optional pattern layered over uploaded image in preview */}
              {wp.mode === 'image' && imagePreviewUrl && pat.overlayOnImage && (
                <div
                  className="absolute inset-0"
                  style={{ opacity: pat.overlayPatternOpacity / 100 }}
                >
                  <TextmodePatternCanvas
                    config={pat}
                    theme={theme}
                    accentHex={accentTokens.accent}
                    overrideReduceMotion={appearance.overrideReduceMotion}
                    transparentBg
                    thumbnail
                  />
                </div>
              )}

              {/* Retro Effects inside Live Preview */}
              {fx.colorTint && fx.tintOpacity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${fx.tintOpacity / 100})`,
                  }}
                />
              )}
              {fx.scanlines && fx.scanlinesIntensity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none fx-scanlines-layer"
                  style={{ opacity: (fx.scanlinesIntensity / 100) * 0.55 }}
                />
              )}
              {fx.grain && fx.grainIntensity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none fx-grain-layer"
                  style={{ opacity: (fx.grainIntensity / 100) * 0.34 }}
                />
              )}
              {fx.crtCurve && fx.crtIntensity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none fx-crt-layer"
                  style={{ opacity: (fx.crtIntensity / 100) * 0.8 }}
                />
              )}

              {/* Preview Dark Overlay Scrim */}
              {wp.mode !== 'default' && (
                <div
                  className="absolute inset-0 transition-[background-color] duration-200 pointer-events-none"
                  style={{
                    backgroundColor: `rgba(10, 10, 10, ${wp.overlayOpacity / 100})`,
                  }}
                />
              )}

              {/* Sample Legibility Card inside preview */}
              <div className="relative z-10 p-4 h-full flex flex-col justify-between gap-3 pointer-events-none">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 bg-[var(--invert-bg)] text-[var(--invert-fg)] tnum">
                    LIVE PREVIEW
                  </span>
                  <span className="px-2 py-0.5 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-rule)] tnum">
                    {wp.mode === 'default'
                      ? 'Default'
                      : `Overlay ${wp.overlayOpacity}% · Blur ${wp.blurPx}px`}
                  </span>
                </div>

                <div className="surface-panel p-3 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-lg leading-none text-[var(--text-primary)]">
                      Readability Check
                    </span>
                    <span className="text-xs text-[var(--accent)] tnum">
                      Box {appearance.box.boxTransparency}%
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-snug">
                    Cards stay legible over patterns, gradients, and uploaded photos.
                  </p>
                  <ProgressBar
                    value={72}
                    label="Accent progress preview"
                    accent
                    showBlocks
                    blockCount={10}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Readability Sliders Panel */}
          <div className="lg:col-span-7 p-4 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-col justify-between gap-4">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <h3 className="text-xl leading-none text-[var(--text-primary)]">
                  Overlay & Blur Controls
                </h3>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {wp.mode === 'default'
                  ? 'Pick a preset, pattern, color, or image to apply'
                  : 'Applied live across all pages'}
              </span>
            </div>

            {/* Dark Overlay Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-base">
                <label htmlFor="wallpaper-overlay-slider" className="text-[var(--text-secondary)]">
                  Dark overlay
                </label>
                <span className="text-[var(--text-primary)] tnum">{wp.overlayOpacity}%</span>
              </div>
              <input
                id="wallpaper-overlay-slider"
                type="range"
                min={0}
                max={85}
                step={1}
                value={wp.overlayOpacity}
                onChange={(e) => updateWallpaper({ overlayOpacity: Number(e.target.value) })}
                className="textmode-slider"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {[0, 20, 35, 55, 75].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => updateWallpaper({ overlayOpacity: pct })}
                    className={`min-h-[30px] px-2.5 text-xs tnum border cursor-pointer interactive-transition ${
                      wp.overlayOpacity === pct
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Background Blur Slider */}
            <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between gap-2 text-base">
                <label htmlFor="wallpaper-blur-slider" className="text-[var(--text-secondary)]">
                  Background blur
                </label>
                <span className="text-[var(--text-primary)] tnum">{wp.blurPx}px</span>
              </div>
              <input
                id="wallpaper-blur-slider"
                type="range"
                min={0}
                max={24}
                step={1}
                value={wp.blurPx}
                onChange={(e) => updateWallpaper({ blurPx: Number(e.target.value) })}
                className="textmode-slider"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {[0, 4, 8, 14, 20].map((px) => (
                  <button
                    key={px}
                    type="button"
                    onClick={() => updateWallpaper({ blurPx: px })}
                    className={`min-h-[30px] px-2.5 text-xs tnum border cursor-pointer interactive-transition ${
                      wp.blurPx === px
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {px}px
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mode-Specific Controls */}
        {wp.mode === 'default' && (
          <div className="p-4 border border-[var(--border-rule)] bg-[var(--bg-subtle)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-lg text-[var(--text-primary)]">
                Using the default bone paper / obsidian ink canvas
              </p>
              <p className="text-sm text-[var(--text-muted)] mt-0.5">
                Choose a preset gradient, solid color, uploaded photo, or animated ASCII textmode
                pattern above.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => updateWallpaper({ mode: 'preset' })}
              >
                <span>Browse presets</span>
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => updateWallpaper({ mode: 'pattern' })}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Try Animated Patterns</span>
              </Button>
            </div>
          </div>
        )}

        {wp.mode === 'preset' && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-base text-[var(--text-secondary)]">
                Preset backgrounds & gradients
              </span>
              <div
                className="inline-grid grid-cols-3 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
                role="group"
                aria-label="Filter wallpaper presets"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'gradient', label: 'Gradients' },
                    { id: 'pattern', label: 'Patterns' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={presetCategory === cat.id}
                    onClick={() => setPresetCategory(cat.id)}
                    className={`min-h-[34px] px-3 text-sm cursor-pointer interactive-transition ${
                      presetCategory === cat.id
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {filteredPresets.map((preset) => {
                const selected = wp.mode === 'preset' && wp.presetId === preset.id;
                return (
                  <motion.button
                    key={preset.id}
                    type="button"
                    whileTap={TAP_PRESS}
                    transition={TRANSITION_FAST}
                    onClick={() => {
                      updateWallpaper({ mode: 'preset', presetId: preset.id });
                      setFeedback(`Wallpaper set to "${preset.name}".`);
                    }}
                    aria-pressed={selected}
                    className={`group text-left border cursor-pointer interactive-transition overflow-hidden flex flex-col ${
                      selected
                        ? 'border-[var(--accent)] outline-1 outline-[var(--accent)]'
                        : 'border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div
                      className="h-20 w-full relative border-b border-[var(--border-hairline)]"
                      style={{
                        backgroundImage:
                          theme === 'dark' ? preset.cssDark : preset.cssLight,
                        backgroundSize: preset.backgroundSize ?? 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 bg-[var(--bg-surface)] flex-1">
                      <p className="text-base leading-tight text-[var(--text-primary)] truncate">
                        {preset.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 capitalize">
                        {preset.category}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {wp.mode === 'solid' && (
          <div className="space-y-4 pt-1">
            <div className="p-3.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="relative block w-12 h-10 border border-[var(--border-strong)] cursor-pointer overflow-hidden shrink-0">
                  <input
                    type="color"
                    value={wp.solidColor}
                    onChange={(e) => {
                      const hex = normalizeHexColor(e.target.value, wp.solidColor);
                      setSolidHexDraft(hex);
                      updateWallpaper({ mode: 'solid', solidColor: hex });
                    }}
                    aria-label="Pick solid wallpaper color"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span
                    className="block w-full h-full"
                    style={{ backgroundColor: wp.solidColor }}
                  />
                </label>
                <div>
                  <p className="text-base text-[var(--text-primary)]">Custom solid color</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Click swatch or enter any hex code
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={solidHexDraft}
                  onChange={(e) => setSolidHexDraft(e.target.value)}
                  onBlur={handleSolidHexCommit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSolidHexCommit();
                    }
                  }}
                  aria-label="Solid wallpaper hex color"
                  placeholder="#1c2128"
                  className="w-28 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] font-code uppercase tnum"
                />
                <Button variant="secondary" size="sm" onClick={handleSolidHexCommit}>
                  Apply
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {SOLID_COLOR_SWATCHES.map((swatch) => {
                const selected = wp.solidColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => {
                      updateWallpaper({ mode: 'solid', solidColor: swatch.hex });
                      setFeedback(`Solid wallpaper set to ${swatch.name}.`);
                    }}
                    aria-pressed={selected}
                    className={`p-2 border text-left cursor-pointer interactive-transition flex items-center gap-2.5 ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                        : 'border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className="w-7 h-7 shrink-0 border border-[var(--border-strong)] flex items-center justify-center"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm leading-tight truncate">{swatch.name}</span>
                      <span
                        className={`block text-xs font-code tnum ${
                          selected ? 'text-[var(--invert-fg)]/70' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {swatch.hex.toUpperCase()}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {wp.mode === 'image' && (
          <div className="space-y-3 pt-1">
            <input
              ref={wallpaperInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                void handleWallpaperFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
              aria-label="Upload wallpaper image from device"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                void handleWallpaperFile(e.dataTransfer.files?.[0]);
              }}
              className={`p-5 border border-dashed text-center space-y-3 interactive-transition ${
                dragActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-subtle)]/35'
              }`}
            >
              {imagePreviewUrl ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={imagePreviewUrl}
                      alt={wp.imageName || 'Uploaded wallpaper'}
                      referrerPolicy="no-referrer"
                      className="w-24 h-16 object-cover border border-[var(--border-strong)] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-lg text-[var(--text-primary)] truncate">
                        {wp.imageName || 'Custom wallpaper'}
                      </p>
                      <p className="text-sm text-[var(--text-muted)] tnum">
                        Stored in IndexedDB{imageMeta ? ` · ${imageMeta}` : ''} · Auto-resized ≤
                        1920px
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={uploadingImage}
                      onClick={() => wallpaperInputRef.current?.click()}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImage ? 'Resizing...' : 'Replace image'}</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        removeWallpaperImage();
                        setImagePreviewUrl(null);
                        setImageMeta(null);
                        setFeedback('Custom wallpaper removed.');
                      }}
                      className="min-h-[34px] px-3 border border-[var(--accent)]/60 bg-[var(--bg-surface)] text-sm text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1.5 cursor-pointer interactive-transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <ImageIcon className="w-7 h-7 mx-auto text-[var(--text-muted)]" />
                  <div>
                    <p className="text-lg text-[var(--text-primary)]">
                      Upload a wallpaper from your device
                    </p>
                    <p className="text-sm text-[var(--text-muted)] mt-0.5">
                      Drag & drop or choose any JPG, PNG, or WebP. Works with box transparency,
                      retro effects, and pattern overlays.
                    </p>
                  </div>
                  <Button
                    variant="accent"
                    size="md"
                    disabled={uploadingImage}
                    onClick={() => wallpaperInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4" />
                    <span>{uploadingImage ? 'Resizing & saving...' : 'Choose image'}</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {wp.mode === 'pattern' && (
          <AnimatedPatternSection
            onOpenLockScreen={() => onOpenLockScreen?.()}
            onFeedback={(msg) => setFeedback(msg)}
          />
        )}

        {/* Retro Terminal Effects (Available for Animated Patterns, Uploaded Images, Presets & Solid) */}
        <RetroEffectsSection onFeedback={(msg) => setFeedback(msg)} />
      </TextmodeFrame>

      {/* SECTION 03: BOX TRANSPARENCY & TEXT READABILITY */}
      <BoxTransparencySection
        imagePreviewUrl={imagePreviewUrl}
        onFeedback={(msg) => setFeedback(msg)}
      />

      {/* SECTION 04: THEME MODE & ACCENT COLOR */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-5">
        <SectionHeader
          index="04"
          title="Theme & Accent Color"
          meta="Updates buttons, charts, progress bars, patterns, and highlights app-wide"
        />

        {/* Light / Dark Mode Switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-xl leading-none text-[var(--text-primary)]">Surface Theme</h3>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Switch between light bone paper and dark obsidian surfaces.
            </p>
          </div>
          <div
            className="inline-grid grid-cols-2 border border-[var(--border-strong)] divide-x divide-[var(--border-rule)]"
            role="group"
            aria-label="Surface theme mode"
          >
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-[42px] px-4 text-base inline-flex items-center justify-center gap-2 cursor-pointer interactive-transition ${
                theme === 'light'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-[42px] px-4 text-base inline-flex items-center justify-center gap-2 cursor-pointer interactive-transition ${
                theme === 'dark'
                  ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        {/* Accent Color Swatches */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-[var(--accent)]" />
              <span>Accent color presets</span>
            </span>
            <span className="text-sm font-code text-[var(--text-muted)] tnum">
              Active: {accentTokens.accent.toUpperCase()}
            </span>
          </div>

          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            role="radiogroup"
            aria-label="Accent color presets"
          >
            {ACCENT_PRESETS.map((preset) => {
              const selected = appearance.accentPreset === preset.id;
              const displayHex = theme === 'dark' ? preset.darkHex : preset.lightHex;
              return (
                <motion.button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  whileTap={TAP_PRESS}
                  transition={TRANSITION_FAST}
                  onClick={() => {
                    setAccentColor(preset.id);
                    setFeedback(`Accent color switched to ${preset.name}.`);
                  }}
                  className={`p-3 border text-left cursor-pointer interactive-transition flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 shrink-0 border border-[var(--border-strong)] flex items-center justify-center"
                      style={{ backgroundColor: displayHex }}
                    >
                      {selected && (
                        <Check
                          className="w-3.5 h-3.5"
                          style={{ color: accentTokens.accentFg }}
                        />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-base leading-tight truncate">
                        {preset.name}
                        {preset.id === 'crimson' ? ' (Default)' : ''}
                      </p>
                      <p
                        className={`text-xs font-code tnum ${
                          selected ? 'text-[var(--invert-fg)]/70' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {displayHex.toUpperCase()}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Custom Accent Picker */}
          <div className="p-3.5 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="relative block w-12 h-10 border border-[var(--border-strong)] cursor-pointer overflow-hidden shrink-0">
                <input
                  type="color"
                  value={appearance.customAccentHex}
                  onChange={(e) => {
                    const hex = normalizeHexColor(
                      e.target.value,
                      appearance.customAccentHex
                    );
                    setCustomAccentDraft(hex);
                    setAccentColor('custom', hex);
                  }}
                  aria-label="Pick custom accent color"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span
                  className="block w-full h-full"
                  style={{ backgroundColor: appearance.customAccentHex }}
                />
              </label>
              <div>
                <p className="text-base text-[var(--text-primary)]">
                  Custom accent color
                  {appearance.accentPreset === 'custom' && (
                    <span className="text-sm text-[var(--accent)] ml-2">· Active</span>
                  )}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Button text contrast adjusts automatically for legibility
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customAccentDraft}
                onChange={(e) => setCustomAccentDraft(e.target.value)}
                onBlur={handleCustomAccentCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCustomAccentCommit();
                  }
                }}
                aria-label="Custom accent hex color"
                placeholder="#b11226"
                className="w-28 min-h-[38px] px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-base text-[var(--text-primary)] font-code uppercase tnum"
              />
              <Button variant="accent" size="sm" onClick={handleCustomAccentCommit}>
                Use custom
              </Button>
            </div>
          </div>
        </div>
      </TextmodeFrame>

      {/* SECTION 05: APP PREFERENCES (CURRENCY & DAILY READING GOAL) */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-5">
        <SectionHeader
          index="05"
          title="App Preferences"
          meta="Currency and daily reading target synced across Dashboard, Finance & Reading"
        />

        {/* Currency Preference */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg text-[var(--text-secondary)]">Finance Currency</h3>
            <span className="text-sm text-[var(--text-muted)] tnum">
              Default: Philippine Peso (₱)
            </span>
          </div>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            role="radiogroup"
            aria-label="Select display currency"
          >
            {CURRENCY_OPTIONS.map((opt) => {
              const active = data.finance.currency === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setCurrency(opt.code);
                    setFeedback(`Currency set to ${opt.name} (${opt.symbol}).`);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 border text-left cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-1 leading-none">
                    <span className="text-xl tnum">{opt.symbol}</span>
                    <span
                      className={`text-sm tnum ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {opt.code}
                    </span>
                  </div>
                  <p
                    className={`text-xs truncate mt-1 ${
                      active ? 'text-[var(--invert-fg)]/80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {opt.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Reading Goal */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg text-[var(--text-secondary)]">Daily Reading Goal</h3>
            <span className="text-sm text-[var(--text-muted)] tnum">
              Shown on Dashboard & Reading
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              <input
                type="number"
                min={1}
                max={500}
                value={data.reading.dailyPageGoal}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(500, Math.round(Number(e.target.value) || 1)));
                  setDailyPageGoal(val);
                }}
                aria-label="Daily reading page goal"
                className="w-20 min-h-[40px] px-2.5 bg-transparent text-lg text-[var(--text-primary)] tnum"
              />
              <span className="px-2.5 text-sm text-[var(--text-muted)] border-l border-[var(--border-rule)]">
                pages / day
              </span>
            </div>
            {[15, 25, 40, 60].map((preset) => {
              const active = data.reading.dailyPageGoal === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDailyPageGoal(preset);
                    setFeedback(`Daily reading goal set to ${preset} pages.`);
                  }}
                  className={`min-h-[40px] px-3 border text-base tnum cursor-pointer interactive-transition ${
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {preset}p
                </button>
              );
            })}
          </div>
        </div>
      </TextmodeFrame>

      {/* SECTIONS 06 & 07: LIFE MODES, MINIMAL MODE, GENTLE STREAKS & MODULES */}
      <ModulesSettingsSection onFeedback={(msg) => setFeedback(msg)} />

      {/* SECTION 08: LOCAL DATA, BACKUP & RESET */}
      <TextmodeFrame className="p-4 sm:p-5 space-y-5">
        <SectionHeader
          index="08"
          title="IndexedDB Backup & Data"
          meta="Exports all records, modes, trackers, letters, encrypted vault, covers & photos"
        />

        {/* Workspace Inventory */}
        <div className="border border-[var(--border-strong)] grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 divide-y sm:divide-y-0 divide-x divide-[var(--border-rule)] text-center">
          {[
            { label: 'Goals', val: data.goals.length + data.longTermGoals.length },
            { label: 'Focus', val: totalPriorities },
            { label: 'Habits', val: data.habits.length },
            { label: 'Logs', val: data.journalEntries.length + totalCheckIns },
            { label: 'Blocks', val: data.timeBlocks.length },
            { label: 'Inbox', val: data.inboxItems.length, accent: true },
            { label: 'Books', val: data.reading.books.length },
            { label: 'Skills', val: data.skills.skills.length },
            { label: 'Projects', val: data.projects.items.length },
          ].map((stat) => (
            <div key={stat.label} className="p-2.5">
              <p
                className={`text-2xl leading-none tnum ${
                  stat.accent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {stat.val}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Export / Import */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            variant="secondary"
            size="md"
            onClick={handleExport}
            disabled={busyAction !== null}
            className="w-full"
          >
            <Download className="w-4 h-4" />
            <span>{busyAction === 'export' ? 'Exporting...' : 'Export JSON backup'}</span>
          </Button>

          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import JSON backup file"
          />
          <Button
            variant="secondary"
            size="md"
            onClick={() => backupInputRef.current?.click()}
            disabled={busyAction !== null}
            className="w-full"
          >
            <Upload className="w-4 h-4" />
            <span>{busyAction === 'import' ? 'Importing...' : 'Import JSON backup'}</span>
          </Button>
        </div>

        {/* Workspace Reset */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
          <h3 className="text-lg text-[var(--text-secondary)]">Workspace Reset</h3>
          {confirmWorkspaceAction ? (
            <div className="p-3.5 surface-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-base text-[var(--text-primary)] leading-tight">
                {confirmWorkspaceAction === 'reset'
                  ? 'Replace current data with fresh sample entries?'
                  : 'Permanently clear all goals, habits, books, skills, projects, and saved media?'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmWorkspaceAction(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (confirmWorkspaceAction === 'reset') {
                      resetToSampleData();
                      setFeedback('Sample data restored.');
                    } else {
                      clearAllData();
                      setFeedback('All local data cleared.');
                    }
                    setConfirmWorkspaceAction(null);
                  }}
                >
                  Confirm
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                variant="secondary"
                size="md"
                onClick={handleResetToDefault}
                disabled={!isCustomAppearance}
                className="w-full"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset theme & wallpaper</span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => setConfirmWorkspaceAction('reset')}
                className="w-full"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Load sample data</span>
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={() => setConfirmWorkspaceAction('clear')}
                className="w-full"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear all data</span>
              </Button>
            </div>
          )}
        </div>
      </TextmodeFrame>
    </div>
  );
}
