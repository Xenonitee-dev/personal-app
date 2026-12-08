import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BookmarkPlus, Check, Layers, Trash2 } from 'lucide-react';
import type { AppearanceSettings, WebsiteStyleId } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  WEBSITE_STYLES,
  createDefaultPatternConfig,
  resolveAccentTokens,
} from '../../storage/appearanceStore';
import { TextmodeFrame } from '../../components/textmode/TextmodeFrame';
import { TextmodePatternCanvas } from '../../components/textmode/TextmodePatternCanvas';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Button } from '../../components/ui/Button';
import { TAP_PRESS, TRANSITION_FAST } from '../../design/motion';

interface WebsiteStyleSectionProps {
  onSnapshotBeforeChange: (snapshot: AppearanceSettings) => void;
  onFeedback: (msg: string) => void;
}

const TEXTMODE_PREVIEW_PATTERN = {
  ...createDefaultPatternConfig(),
  style: 'waves' as const,
  charset: 'symbols' as const,
  charSize: 12,
  speed: 0.75,
  colorMode: 'single' as const,
  singleColor: '#4ade80',
  backgroundColor: '#080c0a',
  matchThemeBg: false,
};

export function WebsiteStyleSection({
  onSnapshotBeforeChange,
  onFeedback,
}: WebsiteStyleSectionProps) {
  const {
    data,
    theme,
    applyWebsiteStyle,
    saveCustomWebsiteStyle,
    applyCustomWebsiteStyle,
    deleteCustomWebsiteStyle,
  } = useLifeStore();

  const [customStyleName, setCustomStyleName] = useState('');
  const [previewingId, setPreviewingId] = useState<Exclude<WebsiteStyleId, 'custom'> | null>(null);

  const appearance = data.appearance;
  const activeTokens = resolveAccentTokens(appearance, theme);

  const handleApplyBuiltIn = (styleId: Exclude<WebsiteStyleId, 'custom'>, label: string) => {
    onSnapshotBeforeChange(appearance);
    applyWebsiteStyle(styleId);
    setPreviewingId(null);
    onFeedback(`Applied "${label}" website style. You can still fine-tune any setting below.`);
  };

  const handleSaveCustomStyle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customStyleName.trim();
    const created = saveCustomWebsiteStyle(
      trimmed || `Custom ${appearance.savedWebsiteStyles.length + 1}`
    );
    setCustomStyleName('');
    onFeedback(`Saved custom style "${created.name}".`);
  };

  return (
    <TextmodeFrame className="p-4 sm:p-5 space-y-5">
      <SectionHeader
        index="01"
        title="Website Style"
        meta={`Active: ${
          appearance.websiteStyle === 'custom'
            ? `Custom (${appearance.styleDesignBase} base)`
            : WEBSITE_STYLES.find((s) => s.id === appearance.websiteStyle)?.name ?? 'Classic'
        }`}
      />

      <p className="text-sm text-[var(--text-muted)]">
        Switch the complete look of the whole app at once — wallpaper, box transparency, typography,
        accent color, and motion feel — then keep customizing any individual control below.
      </p>

      {/* Built-in Style Cards with Interactive Previews */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {WEBSITE_STYLES.map((style) => {
          const isActive = appearance.websiteStyle === style.id;
          const isPreview = previewingId === style.id;
          return (
            <div
              key={style.id}
              className={`border flex flex-col overflow-hidden interactive-transition ${
                isActive
                  ? 'border-[var(--accent)] outline-1 outline-[var(--accent)]'
                  : 'border-[var(--border-rule)] hover:border-[var(--border-strong)]'
              }`}
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              {/* Live Mini Visual Preview */}
              <div
                className="relative h-32 p-3 flex flex-col justify-between overflow-hidden border-b border-[var(--border-hairline)]"
                style={{ background: style.previewBg }}
              >
                {style.id === 'textmode' && (
                  <div className="absolute inset-0 opacity-80">
                    <TextmodePatternCanvas
                      config={TEXTMODE_PREVIEW_PATTERN}
                      theme="dark"
                      accentHex="#4ade80"
                      thumbnail
                    />
                  </div>
                )}

                <div className="relative z-10 flex items-center justify-between text-[11px]">
                  <span
                    className="px-1.5 py-0.5 uppercase tracking-wider"
                    style={{
                      backgroundColor: style.previewAccent,
                      color: '#0a0a0a',
                      borderRadius: style.previewRadius === '0px' ? '0px' : '4px',
                      fontFamily: style.previewFont,
                    }}
                  >
                    {style.name}
                  </span>
                  {isActive && (
                    <span className="px-1.5 py-0.5 bg-black/75 text-white inline-flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>Active</span>
                    </span>
                  )}
                </div>

                {/* Mini Mock Window */}
                <div
                  className="relative z-10 p-2.5 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: style.previewSurface,
                    border: `1px solid ${style.previewBorder}`,
                    borderRadius: style.previewRadius,
                    backdropFilter: style.id === 'glass' ? 'blur(10px)' : undefined,
                    fontFamily: style.previewFont,
                    color: style.previewText,
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-xs leading-tight truncate">Today's Focus</p>
                    <p className="text-[10px] opacity-70 truncate">{style.tagline}</p>
                  </div>
                  <div
                    className="w-10 h-2 shrink-0"
                    style={{
                      backgroundColor: style.previewAccent,
                      borderRadius: style.previewRadius === '0px' ? '0px' : '3px',
                    }}
                  />
                </div>
              </div>

              {/* Description & Actions */}
              <div className="p-3.5 bg-[var(--bg-surface)] flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xl leading-none text-[var(--text-primary)]">{style.name}</h3>
                    <span className="text-xs text-[var(--text-muted)] capitalize">
                      {style.recommendedTheme} look
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-snug">
                    {style.description}
                  </p>
                </div>

                {isPreview && (
                  <div className="p-2 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                    <p>
                      {style.id === 'classic'
                        ? 'Sets: Default canvas · 0% box transparency · Monogram Extended · Crimson accent'
                        : style.id === 'glass'
                          ? 'Sets: Dusk Horizon wallpaper · 52% glass boxes + 18px blur · Plus Jakarta Sans · Cobalt accent'
                          : 'Sets: Animated Waves pattern · 40% boxes + scanlines/glow · Monospace · Emerald accent'}
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <motion.button
                    type="button"
                    whileTap={TAP_PRESS}
                    transition={TRANSITION_FAST}
                    onClick={() => handleApplyBuiltIn(style.id, style.name)}
                    className={`flex-1 min-h-[38px] px-3 text-sm border cursor-pointer interactive-transition inline-flex items-center justify-center gap-1.5 ${
                      isActive
                        ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
                        : 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--border-strong)] hover:opacity-90'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{isActive ? 'Re-apply style' : `Apply ${style.name}`}</span>
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => setPreviewingId(isPreview ? null : style.id)}
                    aria-expanded={isPreview}
                    className="min-h-[38px] px-2.5 text-xs border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer interactive-transition"
                  >
                    {isPreview ? 'Hide details' : 'Details'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Save My Own Custom Style */}
      <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
        <form
          onSubmit={handleSaveCustomStyle}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <h3 className="text-lg leading-none text-[var(--text-primary)]">
              Save your current look as a custom style
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Captures your active wallpaper, pattern, box transparency, effects, theme, and accent.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customStyleName}
              onChange={(e) => setCustomStyleName(e.target.value)}
              placeholder="e.g. Midnight Glass"
              maxLength={48}
              aria-label="Custom website style name"
              className="w-44 sm:w-52 min-h-[38px] px-3 bg-[var(--bg-canvas)] border border-[var(--border-rule)] text-sm text-[var(--text-primary)]"
            />
            <Button type="submit" variant="secondary" size="sm">
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save style</span>
            </Button>
          </div>
        </form>

        {/* Saved Custom Styles Shelf */}
        {appearance.savedWebsiteStyles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {appearance.savedWebsiteStyles.map((saved) => {
              const savedAccent = resolveAccentTokens(
                { ...appearance, ...saved.appearance },
                saved.theme
              );
              return (
                <div
                  key={saved.id}
                  className="p-3 border border-[var(--border-rule)] bg-[var(--bg-surface)] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 shrink-0 border border-[var(--border-strong)] flex items-center justify-center"
                      style={{
                        backgroundColor: saved.theme === 'dark' ? '#101010' : '#f2f2ec',
                      }}
                    >
                      <span
                        className="w-3.5 h-3.5 block"
                        style={{ backgroundColor: savedAccent.accent || activeTokens.accent }}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-base leading-tight text-[var(--text-primary)] truncate">
                        {saved.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate tnum">
                        {saved.baseStyle} · {saved.theme} · {saved.appearance.box.boxTransparency}%
                        clear
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        onSnapshotBeforeChange(appearance);
                        applyCustomWebsiteStyle(saved.id);
                        onFeedback(`Applied custom style "${saved.name}".`);
                      }}
                    >
                      Apply
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteCustomWebsiteStyle(saved.id);
                        onFeedback(`Deleted saved style "${saved.name}".`);
                      }}
                      aria-label={`Delete custom style ${saved.name}`}
                      className="min-h-[34px] min-w-[34px] border border-[var(--border-rule)] text-[var(--text-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] flex items-center justify-center cursor-pointer interactive-transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </TextmodeFrame>
  );
}
