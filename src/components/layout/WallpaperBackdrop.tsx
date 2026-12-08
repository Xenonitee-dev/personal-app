import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AppTab } from '../../types/life';
import { useLifeStore } from '../../state/LifeStoreContext';
import {
  WALLPAPER_PRESETS,
  hexToRgb,
  resolveAccentTokens,
} from '../../storage/appearanceStore';
import { getCachedMediaAsset, getMediaAsset } from '../../storage/idbStore';
import { TextmodePatternCanvas } from '../textmode/TextmodePatternCanvas';
import { MOTION_EASE } from '../../design/motion';

interface WallpaperBackdropProps {
  activeTab: AppTab;
  lockScreenOpen?: boolean;
}

/**
 * Full-viewport fixed wallpaper & animated textmode pattern layer rendered behind all pages.
 * Smoothly crossfades presets, solid colors, resized uploaded images, and browser-generated
 * ASCII/textmode patterns, plus optional retro terminal effects (scanlines, glow, grain, CRT, tint)
 * and dark scrim overlay.
 */
export function WallpaperBackdrop({
  activeTab,
  lockScreenOpen = false,
}: WallpaperBackdropProps) {
  const { data, theme } = useLifeStore();
  const prefersReduced = useReducedMotion();
  const appearance = data.appearance;
  const wp = appearance.wallpaper;
  const fx = appearance.effects;
  const pat = appearance.pattern;
  const accentTokens = resolveAccentTokens(appearance, theme);

  const [imageUrl, setImageUrl] = useState<string | null>(() =>
    wp.imageMediaId ? getCachedMediaAsset(wp.imageMediaId)?.dataUrl ?? null : null
  );

  useEffect(() => {
    let cancelled = false;
    if (!wp.imageMediaId) {
      setImageUrl(null);
      return;
    }
    const cached = getCachedMediaAsset(wp.imageMediaId);
    if (cached) {
      setImageUrl(cached.dataUrl);
      return;
    }
    void getMediaAsset(wp.imageMediaId).then((asset) => {
      if (!cancelled) {
        setImageUrl(asset?.dataUrl ?? null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [wp.imageMediaId]);

  // Pattern visibility scope: Whole App | Dashboard Only | Lock Screen Only
  const patternScopeMatches =
    appearance.patternScope === 'app' ||
    (appearance.patternScope === 'dashboard' && activeTab === 'dashboard') ||
    (appearance.patternScope === 'lockscreen' && lockScreenOpen);

  const showPrimaryPattern = wp.mode === 'pattern' && patternScopeMatches;
  const showOverlayPatternOnImage =
    wp.mode === 'image' && Boolean(imageUrl) && pat.overlayOnImage && patternScopeMatches;

  const isActive =
    wp.mode === 'preset' ||
    wp.mode === 'solid' ||
    showPrimaryPattern ||
    (wp.mode === 'image' && Boolean(imageUrl));

  const preset =
    WALLPAPER_PRESETS.find((p) => p.id === wp.presetId) ?? WALLPAPER_PRESETS[0];

  const layerKey =
    wp.mode === 'preset'
      ? `preset_${preset.id}_${theme}`
      : wp.mode === 'solid'
        ? `solid_${wp.solidColor}`
        : wp.mode === 'image'
          ? `image_${wp.imageMediaId ?? 'none'}`
          : showPrimaryPattern
            ? `pattern_${pat.style}`
            : 'default';

  const blurStyle: React.CSSProperties =
    wp.blurPx > 0
      ? {
          filter: `blur(${wp.blurPx}px)`,
          transform: 'scale(1.06)',
        }
      : {
          filter: 'blur(0px)',
          transform: 'scale(1)',
        };

  const tintRgb = hexToRgb(fx.tintColor);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[var(--bg-canvas)] transition-colors duration-200"
    >
      <AnimatePresence mode="sync" initial={false}>
        {isActive && (
          <motion.div
            key={layerKey}
            initial={{ opacity: prefersReduced ? 1 : 0 }}
            animate={{
              opacity: 1,
              transition: { duration: prefersReduced ? 0.01 : 0.28, ease: MOTION_EASE },
            }}
            exit={{
              opacity: 0,
              transition: { duration: prefersReduced ? 0.01 : 0.24, ease: MOTION_EASE },
            }}
            className="absolute inset-0"
          >
            {wp.mode === 'preset' && (
              <div
                className="w-full h-full transition-[filter,transform] duration-200"
                style={{
                  backgroundImage: theme === 'dark' ? preset.cssDark : preset.cssLight,
                  backgroundSize: preset.backgroundSize ?? 'cover',
                  backgroundPosition: 'center',
                  ...blurStyle,
                }}
              />
            )}

            {wp.mode === 'solid' && (
              <div
                className="w-full h-full transition-[background-color,filter,transform] duration-200"
                style={{
                  backgroundColor: wp.solidColor,
                  ...blurStyle,
                }}
              />
            )}

            {wp.mode === 'image' && imageUrl && (
              <img
                src={imageUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-[filter,transform] duration-200"
                style={blurStyle}
              />
            )}

            {showPrimaryPattern && (
              <div
                className="w-full h-full transition-[filter,transform] duration-200"
                style={blurStyle}
              >
                <TextmodePatternCanvas
                  config={pat}
                  theme={theme}
                  accentHex={accentTokens.accent}
                  performanceMode={appearance.performanceMode}
                  overrideReduceMotion={appearance.overrideReduceMotion}
                  glowIntensity={fx.glow ? fx.glowIntensity : 0}
                  globalPointer
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optional Animated Pattern layered smoothly over an Uploaded Image Wallpaper */}
      {showOverlayPatternOnImage && (
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{ opacity: Math.max(0.1, Math.min(1, pat.overlayPatternOpacity / 100)) }}
        >
          <TextmodePatternCanvas
            config={pat}
            theme={theme}
            accentHex={accentTokens.accent}
            performanceMode={appearance.performanceMode}
            overrideReduceMotion={appearance.overrideReduceMotion}
            glowIntensity={fx.glow ? fx.glowIntensity : 0}
            transparentBg
            globalPointer
          />
        </div>
      )}

      {/* Optional Soft Glow / Bloom atmosphere for non-pattern wallpapers */}
      {fx.glow && fx.glowIntensity > 0 && wp.mode !== 'pattern' && isActive && (
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: (fx.glowIntensity / 100) * 0.42,
            background: `radial-gradient(circle at 50% 40%, ${accentTokens.accentSoft} 0%, transparent 72%)`,
            mixBlendMode: theme === 'dark' ? 'screen' : 'soft-light',
          }}
        />
      )}

      {/* Optional Color Tint overlay (works on patterns AND uploaded/preset/solid wallpapers) */}
      {fx.colorTint && fx.tintOpacity > 0 && (
        <div
          className="absolute inset-0 transition-[background-color] duration-200"
          style={{
            backgroundColor: `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${Math.max(0, Math.min(65, fx.tintOpacity)) / 100})`,
          }}
        />
      )}

      {/* Optional Retro Scanlines */}
      {fx.scanlines && fx.scanlinesIntensity > 0 && (
        <div
          className="absolute inset-0 fx-scanlines-layer transition-opacity duration-200"
          style={{ opacity: (fx.scanlinesIntensity / 100) * 0.55 }}
        />
      )}

      {/* Optional Lightweight Film Grain */}
      {fx.grain && fx.grainIntensity > 0 && (
        <div
          className="absolute inset-0 fx-grain-layer transition-opacity duration-200"
          style={{
            opacity: (fx.grainIntensity / 100) * 0.34,
            mixBlendMode: theme === 'dark' ? 'overlay' : 'multiply',
          }}
        />
      )}

      {/* Optional Subtle CRT Vignette / Curvature framing */}
      {fx.crtCurve && fx.crtIntensity > 0 && (
        <div
          className="absolute inset-0 fx-crt-layer transition-opacity duration-200"
          style={{
            opacity: (fx.crtIntensity / 100) * 0.85,
            borderRadius: `${Math.round((fx.crtIntensity / 100) * 28)}px`,
          }}
        />
      )}

      {/* Dark Readability Overlay Scrim */}
      {isActive && wp.overlayOpacity > 0 && (
        <div
          className="absolute inset-0 transition-[background-color] duration-200"
          style={{
            backgroundColor: `rgba(10, 10, 10, ${Math.max(0, Math.min(85, wp.overlayOpacity)) / 100})`,
          }}
        />
      )}
    </div>
  );
}
