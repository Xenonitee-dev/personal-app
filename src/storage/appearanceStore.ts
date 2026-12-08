import type {
  AccentPresetId,
  AppearanceSettings,
  BoxTransparencyPresetId,
  BoxTransparencySettings,
  CustomWebsiteStyle,
  PatternFavoritePreset,
  PatternPerformanceMode,
  PatternScope,
  TextmodeCharsetId,
  TextmodeColorMode,
  TextmodeDirection,
  TextmodeEffectsSettings,
  TextmodePatternConfig,
  TextmodePatternStyle,
  TextReadabilityMode,
  ThemeMode,
  WallpaperMode,
  WebsiteStyleId,
} from '../types/life';
import { type MediaAssetRecord, saveMediaAsset } from './idbStore';
import { loadImageElement, readFileAsDataUrl } from './mediaUtils';

const APPEARANCE_CACHE_KEY = 'anointed_appearance_v1';

export interface WallpaperPreset {
  id: string;
  name: string;
  category: 'gradient' | 'pattern';
  description: string;
  cssLight: string;
  cssDark: string;
  backgroundSize?: string;
  approxLumLight: number;
  approxLumDark: number;
}

export interface AccentPreset {
  id: Exclude<AccentPresetId, 'custom'>;
  name: string;
  lightHex: string;
  darkHex: string;
  lightHover: string;
  darkHover: string;
}

export interface SolidColorSwatch {
  name: string;
  hex: string;
}

export interface BoxTransparencyPreset {
  id: Exclude<BoxTransparencyPresetId, 'custom'>;
  label: string;
  description: string;
  boxTransparency: number;
  boxBlurPx: number;
  borderBrightness: number;
  navTransparency: number;
}

export interface TextmodePatternMeta {
  id: TextmodePatternStyle;
  name: string;
  description: string;
  recommendedCharset: TextmodeCharsetId;
}

export interface TextmodeCharsetOption {
  id: TextmodeCharsetId;
  label: string;
  sample: string;
  chars: string;
}

export interface WebsiteStyleDefinition {
  id: Exclude<WebsiteStyleId, 'custom'>;
  name: string;
  tagline: string;
  description: string;
  recommendedTheme: ThemeMode;
  previewBg: string;
  previewSurface: string;
  previewBorder: string;
  previewText: string;
  previewAccent: string;
  previewRadius: string;
  previewFont: string;
  buildAppearance: (current: AppearanceSettings) => AppearanceSettings;
}

const TOPO_SVG_LIGHT = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><g fill="none" stroke="#0a0a0a" stroke-opacity="0.09" stroke-width="1"><path d="M-20 40 C 60 10, 120 90, 200 60 C 260 40, 300 80, 340 50"/><path d="M-20 96 C 70 64, 130 140, 210 112 C 275 90, 305 130, 340 104"/><path d="M-20 156 C 55 128, 140 198, 224 166 C 280 144, 310 184, 340 160"/><path d="M-20 218 C 68 190, 132 260, 214 228 C 276 204, 304 246, 340 220"/><path d="M-20 280 C 62 252, 138 312, 220 286 C 280 266, 306 296, 340 278"/></g></svg>`
);

const TOPO_SVG_DARK = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><g fill="none" stroke="#f2f2ec" stroke-opacity="0.11" stroke-width="1"><path d="M-20 40 C 60 10, 120 90, 200 60 C 260 40, 300 80, 340 50"/><path d="M-20 96 C 70 64, 130 140, 210 112 C 275 90, 305 130, 340 104"/><path d="M-20 156 C 55 128, 140 198, 224 166 C 280 144, 310 184, 340 160"/><path d="M-20 218 C 68 190, 132 260, 214 228 C 276 204, 304 246, 340 220"/><path d="M-20 280 C 62 252, 138 312, 220 286 C 280 266, 306 296, 340 278"/></g></svg>`
);

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'editorial-fog',
    name: 'Editorial Fog',
    category: 'gradient',
    description: 'Cool slate mist with quiet architectural depth',
    cssLight:
      'radial-gradient(120% 90% at 15% 10%, #e4e8ec 0%, #cfd7df 48%, #bcc7d2 100%)',
    cssDark:
      'radial-gradient(120% 90% at 15% 10%, #242b33 0%, #14181d 52%, #0a0c0f 100%)',
    approxLumLight: 0.65,
    approxLumDark: 0.025,
  },
  {
    id: 'dusk-horizon',
    name: 'Dusk Horizon',
    category: 'gradient',
    description: 'Twilight indigo dissolving into midnight charcoal',
    cssLight:
      'linear-gradient(145deg, #d8dfee 0%, #c6cbe2 46%, #d9c9d4 100%)',
    cssDark:
      'linear-gradient(145deg, #161d31 0%, #1e1c30 48%, #101014 100%)',
    approxLumLight: 0.62,
    approxLumDark: 0.022,
  },
  {
    id: 'forest-canopy',
    name: 'Cedar Canopy',
    category: 'gradient',
    description: 'Deep pine and muted sage atmosphere',
    cssLight:
      'linear-gradient(140deg, #dde6df 0%, #c7d6cb 50%, #b8cabd 100%)',
    cssDark:
      'linear-gradient(140deg, #13221c 0%, #101b17 50%, #0a100e 100%)',
    approxLumLight: 0.64,
    approxLumDark: 0.018,
  },
  {
    id: 'warm-parchment',
    name: 'Warm Parchment',
    category: 'gradient',
    description: 'Soft bone paper tinted with warm travertine',
    cssLight:
      'linear-gradient(135deg, #f3ede2 0%, #e4dac8 52%, #d5c7b2 100%)',
    cssDark:
      'linear-gradient(135deg, #27211b 0%, #1a1612 52%, #100e0b 100%)',
    approxLumLight: 0.72,
    approxLumDark: 0.022,
  },
  {
    id: 'terracotta-clay',
    name: 'Terracotta Dusk',
    category: 'gradient',
    description: 'Muted sienna horizon grounded in stone',
    cssLight:
      'linear-gradient(145deg, #ebd8cf 0%, #d8bfb4 52%, #c3b4ab 100%)',
    cssDark:
      'linear-gradient(145deg, #321d18 0%, #211614 52%, #120f0f 100%)',
    approxLumLight: 0.58,
    approxLumDark: 0.024,
  },
  {
    id: 'midnight-ember',
    name: 'Midnight Ember',
    category: 'gradient',
    description: 'Obsidian studio light with a quiet warm glow',
    cssLight:
      'radial-gradient(95% 85% at 80% 18%, #e9d2d4 0%, #dcd9d4 52%, #c9c8c2 100%)',
    cssDark:
      'radial-gradient(95% 85% at 80% 18%, #3a141c 0%, #171215 52%, #09090a 100%)',
    approxLumLight: 0.66,
    approxLumDark: 0.02,
  },
  {
    id: 'oceanic-slate',
    name: 'Oceanic Slate',
    category: 'gradient',
    description: 'Deep coastal teal fading into mineral ink',
    cssLight:
      'linear-gradient(150deg, #d3e5e5 0%, #bed5d8 48%, #afc4cb 100%)',
    cssDark:
      'linear-gradient(150deg, #0f2529 0%, #111e24 50%, #090e12 100%)',
    approxLumLight: 0.62,
    approxLumDark: 0.02,
  },
  {
    id: 'blueprint-grid',
    name: 'Drafting Grid',
    category: 'pattern',
    description: 'Crisp architectural 28px engineering grid',
    cssLight:
      'linear-gradient(to right, rgba(10, 10, 10, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(10, 10, 10, 0.08) 1px, transparent 1px), linear-gradient(180deg, #ecece4 0%, #e1e1d7 100%)',
    cssDark:
      'linear-gradient(to right, rgba(242, 242, 236, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(242, 242, 236, 0.08) 1px, transparent 1px), linear-gradient(180deg, #121316 0%, #0a0b0d 100%)',
    backgroundSize: '28px 28px, 28px 28px, 100% 100%',
    approxLumLight: 0.78,
    approxLumDark: 0.015,
  },
  {
    id: 'dot-matrix',
    name: 'Textmode Matrix',
    category: 'pattern',
    description: 'Precision dot-matrix field inspired by TUI terminals',
    cssLight:
      'radial-gradient(rgba(10, 10, 10, 0.16) 1px, transparent 1px), linear-gradient(180deg, #efefe7 0%, #e4e4da 100%)',
    cssDark:
      'radial-gradient(rgba(242, 242, 236, 0.16) 1px, transparent 1px), linear-gradient(180deg, #131313 0%, #0a0a0a 100%)',
    backgroundSize: '18px 18px, 100% 100%',
    approxLumLight: 0.8,
    approxLumDark: 0.015,
  },
  {
    id: 'topographic-lines',
    name: 'Topographic Lines',
    category: 'pattern',
    description: 'Subtle contour elevation lines over calm matte paper',
    cssLight: `url("data:image/svg+xml,${TOPO_SVG_LIGHT}"), linear-gradient(160deg, #eceae2 0%, #dedbd0 100%)`,
    cssDark: `url("data:image/svg+xml,${TOPO_SVG_DARK}"), linear-gradient(160deg, #17191c 0%, #0c0d0f 100%)`,
    backgroundSize: '320px 320px, 100% 100%',
    approxLumLight: 0.76,
    approxLumDark: 0.018,
  },
];

export const SOLID_COLOR_SWATCHES: SolidColorSwatch[] = [
  { name: 'Obsidian Ink', hex: '#0d0e11' },
  { name: 'Graphite Slate', hex: '#1c2128' },
  { name: 'Midnight Navy', hex: '#111b2e' },
  { name: 'Deep Cedar', hex: '#11211b' },
  { name: 'Plum Charcoal', hex: '#211626' },
  { name: 'Espresso Umber', hex: '#211915' },
  { name: 'Bone Paper', hex: '#f2f2ec' },
  { name: 'Warm Sand', hex: '#e8e0d1' },
  { name: 'Cool Mist', hex: '#dfe5ea' },
  { name: 'Sage Linen', hex: '#dce5dd' },
  { name: 'Blush Chalk', hex: '#ebe0e1' },
  { name: 'Stone Gray', hex: '#d4d4ce' },
];

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'crimson',
    name: 'Crimson',
    lightHex: '#b11226',
    darkHex: '#ef4960',
    lightHover: '#8f0d1d',
    darkHover: '#ff6479',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    lightHex: '#1d4ed8',
    darkHex: '#60a5fa',
    lightHover: '#1e40af',
    darkHover: '#93c5fd',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    lightHex: '#15803d',
    darkHex: '#4ade80',
    lightHover: '#166534',
    darkHover: '#86efac',
  },
  {
    id: 'amber',
    name: 'Amber',
    lightHex: '#b45309',
    darkHex: '#fbbf24',
    lightHover: '#92400e',
    darkHover: '#fcd34d',
  },
  {
    id: 'violet',
    name: 'Violet',
    lightHex: '#6d28d9',
    darkHex: '#c084fc',
    lightHover: '#5b21b6',
    darkHover: '#d8b4fe',
  },
  {
    id: 'teal',
    name: 'Teal',
    lightHex: '#0f766e',
    darkHex: '#2dd4bf',
    lightHover: '#115e59',
    darkHover: '#5eead4',
  },
  {
    id: 'copper',
    name: 'Copper',
    lightHex: '#c2410c',
    darkHex: '#fb923c',
    lightHover: '#9a3412',
    darkHover: '#fdba74',
  },
  {
    id: 'rosewood',
    name: 'Rosewood',
    lightHex: '#be185d',
    darkHex: '#f472b6',
    lightHover: '#9d174d',
    darkHover: '#f9a8d4',
  },
];

export const BOX_TRANSPARENCY_PRESETS: BoxTransparencyPreset[] = [
  {
    id: 'solid',
    label: 'Solid',
    description: '100% opaque boxes, classic crisp legibility',
    boxTransparency: 0,
    boxBlurPx: 0,
    borderBrightness: 100,
    navTransparency: 0,
  },
  {
    id: 'soft',
    label: 'Soft',
    description: 'Subtle veil lets colors breathe through',
    boxTransparency: 20,
    boxBlurPx: 8,
    borderBrightness: 90,
    navTransparency: 16,
  },
  {
    id: 'glass',
    label: 'Glass',
    description: 'Frosted translucent panels with deep backdrop blur',
    boxTransparency: 55,
    boxBlurPx: 16,
    borderBrightness: 82,
    navTransparency: 46,
  },
  {
    id: 'clear',
    label: 'Clear',
    description: 'Ultra see-through frames revealing full wallpaper motion',
    boxTransparency: 92,
    boxBlurPx: 4,
    borderBrightness: 92,
    navTransparency: 78,
  },
];

export const TEXTMODE_PATTERN_STYLES: TextmodePatternMeta[] = [
  {
    id: 'waves',
    name: 'Waves',
    description: 'Flowing multi-harmonic sine waves of ASCII glyphs',
    recommendedCharset: 'symbols',
  },
  {
    id: 'plasma',
    name: 'Plasma / Noise',
    description: 'Smooth drifting organic noise clouds and thermal pockets',
    recommendedCharset: 'blocks',
  },
  {
    id: 'rain',
    name: 'Rain',
    description: 'Falling terminal glyph streams with glowing heads',
    recommendedCharset: 'katakana',
  },
  {
    id: 'ripples',
    name: 'Ripples',
    description: 'Concentric character rings radiating from pointer or tap',
    recommendedCharset: 'dots',
  },
  {
    id: 'cellular',
    name: 'Cellular',
    description: 'Slow-evolving Conway Game of Life automaton trails',
    recommendedCharset: 'blocks',
  },
  {
    id: 'starfield',
    name: 'Starfield',
    description: 'Drifting multi-depth parallax stars, dots, and symbols',
    recommendedCharset: 'dots',
  },
  {
    id: 'gradient-scan',
    name: 'Gradient Scan',
    description: 'Sweeping directional tonal bands quantized to characters',
    recommendedCharset: 'blocks',
  },
  {
    id: 'mouse-flow',
    name: 'Mouse Flow',
    description: 'Live directional flow field bending around cursor or touch',
    recommendedCharset: 'symbols',
  },
  {
    id: 'contour',
    name: 'Contour',
    description: 'Topographic edge-detection isolines inspired by textmode.art',
    recommendedCharset: 'symbols',
  },
  {
    id: 'tunnel',
    name: 'Warp Tunnel',
    description: 'Hypnotic radial polar depth vortex in monospace characters',
    recommendedCharset: 'letters',
  },
];

export const TEXTMODE_CHARSETS: TextmodeCharsetOption[] = [
  { id: 'symbols', label: 'Symbols', sample: '.:-=+*#%@', chars: ' .:-=+*#%@' },
  { id: 'blocks', label: 'Blocks', sample: '░▒▓█', chars: ' ·░▒▓█' },
  { id: 'dots', label: 'Dots', sample: '·∙•◦○◉●', chars: ' ·∙•◦○◉●' },
  { id: 'letters', label: 'Letters', sample: 'aekmnwAEKMNW', chars: ' .:-aekmnwAEKMNW' },
  { id: 'numbers', label: 'Numbers', sample: '0123456789', chars: ' .0123456789' },
  { id: 'binary', label: 'Binary', sample: '01', chars: ' 01' },
  {
    id: 'katakana',
    label: 'Terminal',
    sample: 'ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵ',
    chars: ' ·ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺ',
  },
  { id: 'custom', label: 'Custom', sample: 'Your chars', chars: ' .:-=+*#%@' },
];

export const TEXTMODE_DIRECTIONS: { id: TextmodeDirection; label: string }[] = [
  { id: 'right', label: 'Right' },
  { id: 'left', label: 'Left' },
  { id: 'down', label: 'Down' },
  { id: 'up', label: 'Up' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'radial', label: 'Radial' },
];

export function resolveCharsetString(charset: TextmodeCharsetId, customChars: string): string {
  if (charset === 'custom') {
    const cleaned = customChars.replace(/\r?\n/g, '');
    if (cleaned.trim().length > 0) {
      return cleaned.startsWith(' ') ? cleaned : ` ${cleaned}`;
    }
    return ' .:-=+*#%@';
  }
  return TEXTMODE_CHARSETS.find((c) => c.id === charset)?.chars ?? ' .:-=+*#%@';
}

export function normalizeHexColor(raw: string, fallback = '#b11226'): string {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHexColor(hex, '#b11226').slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns high-contrast foreground text color (#0a0a0a or #f2f2ec) for any accent hex.
 */
export function getAccessibleForeground(bgHex: string): '#0a0a0a' | '#f2f2ec' {
  const lum = getRelativeLuminance(bgHex);
  const contrastWithWhite = (1.0 + 0.05) / (lum + 0.05);
  const contrastWithBlack = (lum + 0.05) / (0.005 + 0.05);
  return contrastWithBlack > contrastWithWhite ? '#0a0a0a' : '#f2f2ec';
}

export function adjustHexBrightness(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clampByte(r + delta);
  const ng = clampByte(g + delta);
  const nb = clampByte(b + delta);
  const toHex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

export interface ResolvedAccentTokens {
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentFg: '#0a0a0a' | '#f2f2ec';
  asciiHot: string;
}

export function resolveAccentTokens(
  appearance: AppearanceSettings,
  theme: ThemeMode
): ResolvedAccentTokens {
  let accent: string;
  let accentHover: string;

  if (appearance.accentPreset === 'custom') {
    accent = normalizeHexColor(appearance.customAccentHex, '#b11226');
    accentHover =
      theme === 'dark'
        ? adjustHexBrightness(accent, 22)
        : adjustHexBrightness(accent, -24);
  } else {
    const preset =
      ACCENT_PRESETS.find((p) => p.id === appearance.accentPreset) ?? ACCENT_PRESETS[0];
    accent = theme === 'dark' ? preset.darkHex : preset.lightHex;
    accentHover = theme === 'dark' ? preset.darkHover : preset.lightHover;
  }

  const { r, g, b } = hexToRgb(accent);
  const accentSoft = `rgba(${r}, ${g}, ${b}, ${theme === 'dark' ? 0.16 : 0.11})`;
  const asciiHot = `rgba(${r}, ${g}, ${b}, ${theme === 'dark' ? 0.95 : 0.92})`;
  const accentFg = getAccessibleForeground(accent);

  return {
    accent,
    accentHover,
    accentSoft,
    accentFg,
    asciiHot,
  };
}

export function createDefaultBoxSettings(): BoxTransparencySettings {
  return {
    boxTransparency: 0,
    boxBlurPx: 0,
    borderBrightness: 100,
    linkNavTransparency: true,
    navTransparency: 0,
    textReadability: 'auto',
  };
}

export function createDefaultPatternConfig(): TextmodePatternConfig {
  return {
    style: 'waves',
    charset: 'symbols',
    customChars: ' .:-=+*#%@',
    charSize: 18,
    speed: 0.9,
    colorMode: 'accent',
    singleColor: '#4ade80',
    gradientColorA: '#ef4960',
    gradientColorB: '#60a5fa',
    backgroundColor: '#0a0a0a',
    matchThemeBg: true,
    brightness: 100,
    contrast: 110,
    direction: 'right',
    overlayOnImage: false,
    overlayPatternOpacity: 55,
  };
}

export function createDefaultEffectsSettings(): TextmodeEffectsSettings {
  return {
    scanlines: false,
    scanlinesIntensity: 35,
    glow: false,
    glowIntensity: 35,
    grain: false,
    grainIntensity: 24,
    crtCurve: false,
    crtIntensity: 35,
    colorTint: false,
    tintColor: '#0f766e',
    tintOpacity: 18,
  };
}

export function createDefaultAppearanceSettings(): AppearanceSettings {
  return {
    wallpaper: {
      mode: 'default',
      presetId: 'editorial-fog',
      solidColor: '#1c2128',
      imageMediaId: null,
      imageName: null,
      overlayOpacity: 30,
      blurPx: 0,
    },
    accentPreset: 'crimson',
    customAccentHex: '#b11226',
    box: createDefaultBoxSettings(),
    pattern: createDefaultPatternConfig(),
    effects: createDefaultEffectsSettings(),
    performanceMode: 'medium',
    overrideReduceMotion: false,
    patternScope: 'app',
    usePatternInHeaders: false,
    usePatternInEmptyStates: true,
    websiteStyle: 'classic',
    styleDesignBase: 'classic',
    savedPatternFavorites: [],
    savedWebsiteStyles: [],
  };
}

export const WEBSITE_STYLES: WebsiteStyleDefinition[] = [
  {
    id: 'classic',
    name: 'Classic',
    tagline: 'Crisp editorial ink & bone paper',
    description:
      'Solid architectural frames, sharp 0px corners, Monogram Extended typography, and Crimson accent.',
    recommendedTheme: 'dark',
    previewBg: '#0a0a0a',
    previewSurface: '#101010',
    previewBorder: '#f2f2ec',
    previewText: '#f2f2ec',
    previewAccent: '#ef4960',
    previewRadius: '0px',
    previewFont: "'Monogram Extended', monospace",
    buildAppearance: (current) => ({
      ...current,
      wallpaper: {
        ...current.wallpaper,
        mode: 'default',
        overlayOpacity: 30,
        blurPx: 0,
      },
      accentPreset: 'crimson',
      box: {
        boxTransparency: 0,
        boxBlurPx: 0,
        borderBrightness: 100,
        linkNavTransparency: true,
        navTransparency: 0,
        textReadability: 'auto',
      },
      effects: createDefaultEffectsSettings(),
      usePatternInHeaders: false,
      websiteStyle: 'classic',
      styleDesignBase: 'classic',
    }),
  },
  {
    id: 'glass',
    name: 'Glass',
    tagline: 'Frosted translucent depth over gradients',
    description:
      'Translucent blurred panels, soft 10px corners, Plus Jakarta Sans display type, Cobalt accent, and fluid motion.',
    recommendedTheme: 'dark',
    previewBg: 'linear-gradient(145deg, #161d31 0%, #1e1c30 48%, #0f2529 100%)',
    previewSurface: 'rgba(20, 24, 34, 0.52)',
    previewBorder: 'rgba(255, 255, 255, 0.28)',
    previewText: '#f2f2ec',
    previewAccent: '#60a5fa',
    previewRadius: '10px',
    previewFont: "'Plus Jakarta Sans', sans-serif",
    buildAppearance: (current) => ({
      ...current,
      wallpaper: {
        ...current.wallpaper,
        mode: current.wallpaper.mode === 'image' && current.wallpaper.imageMediaId ? 'image' : 'preset',
        presetId: 'dusk-horizon',
        overlayOpacity: 22,
        blurPx: 6,
      },
      accentPreset: 'cobalt',
      box: {
        boxTransparency: 52,
        boxBlurPx: 18,
        borderBrightness: 78,
        linkNavTransparency: false,
        navTransparency: 42,
        textReadability: 'auto',
      },
      effects: {
        ...createDefaultEffectsSettings(),
        grain: true,
        grainIntensity: 14,
      },
      usePatternInHeaders: false,
      websiteStyle: 'glass',
      styleDesignBase: 'glass',
    }),
  },
  {
    id: 'textmode',
    name: 'Textmode',
    tagline: 'Living ASCII terminal & phosphor grid',
    description:
      'Dark monospace terminal styling with corner reticles, animated textmode waves behind translucent panels, and subtle scanlines.',
    recommendedTheme: 'dark',
    previewBg: '#080c0a',
    previewSurface: 'rgba(12, 16, 14, 0.62)',
    previewBorder: '#4ade80',
    previewText: '#f2f2ec',
    previewAccent: '#4ade80',
    previewRadius: '0px',
    previewFont: "'JetBrains Mono', monospace",
    buildAppearance: (current) => ({
      ...current,
      wallpaper: {
        ...current.wallpaper,
        mode: 'pattern',
        overlayOpacity: 24,
        blurPx: 0,
      },
      accentPreset: 'emerald',
      box: {
        boxTransparency: 40,
        boxBlurPx: 6,
        borderBrightness: 92,
        linkNavTransparency: false,
        navTransparency: 28,
        textReadability: 'auto',
      },
      pattern: {
        ...current.pattern,
        style: 'waves',
        charset: 'symbols',
        charSize: 18,
        speed: 0.85,
        colorMode: 'accent',
        matchThemeBg: true,
        brightness: 105,
        contrast: 120,
        direction: 'right',
      },
      effects: {
        scanlines: true,
        scanlinesIntensity: 26,
        glow: true,
        glowIntensity: 32,
        grain: false,
        grainIntensity: 18,
        crtCurve: true,
        crtIntensity: 25,
        colorTint: false,
        tintColor: '#15803d',
        tintOpacity: 12,
      },
      patternScope: 'app',
      usePatternInHeaders: true,
      usePatternInEmptyStates: true,
      websiteStyle: 'textmode',
      styleDesignBase: 'textmode',
    }),
  },
];

export function createRandomPatternConfig(
  current?: TextmodePatternConfig
): TextmodePatternConfig {
  const styles = TEXTMODE_PATTERN_STYLES.map((p) => p.id);
  const charsets: TextmodeCharsetId[] = [
    'symbols',
    'blocks',
    'dots',
    'letters',
    'numbers',
    'binary',
    'katakana',
  ];
  const colorModes: TextmodeColorMode[] = ['accent', 'single', 'gradient', 'rainbow'];
  const directions: TextmodeDirection[] = ['right', 'left', 'down', 'up', 'diagonal', 'radial'];
  const paletteHexes = ['#ef4960', '#60a5fa', '#4ade80', '#fbbf24', '#c084fc', '#2dd4bf', '#fb923c'];

  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const style = pick(styles);
  const colorA = pick(paletteHexes);
  const colorB = pick(paletteHexes.filter((c) => c !== colorA));

  return {
    ...(current ?? createDefaultPatternConfig()),
    style,
    charset: pick(charsets),
    charSize: Math.round(13 + Math.random() * 14),
    speed: Math.round((0.45 + Math.random() * 1.25) * 10) / 10,
    colorMode: pick(colorModes),
    singleColor: colorA,
    gradientColorA: colorA,
    gradientColorB: colorB,
    brightness: Math.round(85 + Math.random() * 45),
    contrast: Math.round(95 + Math.random() * 50),
    direction: pick(directions),
  };
}

export function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function clampOverlayOpacity(val: number): number {
  return Math.round(clampNumber(val, 0, 85, 30));
}

export function clampBlurPx(val: number): number {
  return Math.round(clampNumber(val, 0, 24, 0));
}

const VALID_WALLPAPER_MODES: WallpaperMode[] = ['default', 'preset', 'solid', 'image', 'pattern'];
const VALID_ACCENT_PRESETS: AccentPresetId[] = [
  'crimson',
  'cobalt',
  'emerald',
  'amber',
  'violet',
  'teal',
  'copper',
  'rosewood',
  'custom',
];
const VALID_READABILITY_MODES: TextReadabilityMode[] = ['auto', 'subtle', 'strong', 'off'];
const VALID_PATTERN_STYLES: TextmodePatternStyle[] = TEXTMODE_PATTERN_STYLES.map((p) => p.id);
const VALID_CHARSETS: TextmodeCharsetId[] = TEXTMODE_CHARSETS.map((c) => c.id);
const VALID_COLOR_MODES: TextmodeColorMode[] = ['accent', 'single', 'gradient', 'rainbow'];
const VALID_DIRECTIONS: TextmodeDirection[] = ['right', 'left', 'down', 'up', 'diagonal', 'radial'];
const VALID_PERF_MODES: PatternPerformanceMode[] = ['low', 'medium', 'high'];
const VALID_SCOPES: PatternScope[] = ['app', 'dashboard', 'lockscreen'];
const VALID_WEBSITE_STYLES: WebsiteStyleId[] = ['classic', 'glass', 'textmode', 'custom'];
const VALID_STYLE_BASES: Exclude<WebsiteStyleId, 'custom'>[] = ['classic', 'glass', 'textmode'];

export function hydrateBoxSettings(raw: unknown): BoxTransparencySettings {
  const d = createDefaultBoxSettings();
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Partial<BoxTransparencySettings>;
  const textReadability = VALID_READABILITY_MODES.includes(
    o.textReadability as TextReadabilityMode
  )
    ? (o.textReadability as TextReadabilityMode)
    : d.textReadability;

  return {
    boxTransparency: Math.round(clampNumber(o.boxTransparency, 0, 100, d.boxTransparency)),
    boxBlurPx: Math.round(clampNumber(o.boxBlurPx, 0, 30, d.boxBlurPx)),
    borderBrightness: Math.round(clampNumber(o.borderBrightness, 0, 100, d.borderBrightness)),
    linkNavTransparency:
      typeof o.linkNavTransparency === 'boolean' ? o.linkNavTransparency : d.linkNavTransparency,
    navTransparency: Math.round(clampNumber(o.navTransparency, 0, 100, d.navTransparency)),
    textReadability,
  };
}

export function hydratePatternConfig(raw: unknown): TextmodePatternConfig {
  const d = createDefaultPatternConfig();
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Partial<TextmodePatternConfig>;
  return {
    style: VALID_PATTERN_STYLES.includes(o.style as TextmodePatternStyle)
      ? (o.style as TextmodePatternStyle)
      : d.style,
    charset: VALID_CHARSETS.includes(o.charset as TextmodeCharsetId)
      ? (o.charset as TextmodeCharsetId)
      : d.charset,
    customChars: typeof o.customChars === 'string' ? o.customChars.slice(0, 64) : d.customChars,
    charSize: Math.round(clampNumber(o.charSize, 10, 34, d.charSize)),
    speed: Math.round(clampNumber(o.speed, 0.1, 2.5, d.speed) * 10) / 10,
    colorMode: VALID_COLOR_MODES.includes(o.colorMode as TextmodeColorMode)
      ? (o.colorMode as TextmodeColorMode)
      : d.colorMode,
    singleColor: normalizeHexColor(
      typeof o.singleColor === 'string' ? o.singleColor : d.singleColor,
      d.singleColor
    ),
    gradientColorA: normalizeHexColor(
      typeof o.gradientColorA === 'string' ? o.gradientColorA : d.gradientColorA,
      d.gradientColorA
    ),
    gradientColorB: normalizeHexColor(
      typeof o.gradientColorB === 'string' ? o.gradientColorB : d.gradientColorB,
      d.gradientColorB
    ),
    backgroundColor: normalizeHexColor(
      typeof o.backgroundColor === 'string' ? o.backgroundColor : d.backgroundColor,
      d.backgroundColor
    ),
    matchThemeBg: typeof o.matchThemeBg === 'boolean' ? o.matchThemeBg : d.matchThemeBg,
    brightness: Math.round(clampNumber(o.brightness, 40, 180, d.brightness)),
    contrast: Math.round(clampNumber(o.contrast, 50, 180, d.contrast)),
    direction: VALID_DIRECTIONS.includes(o.direction as TextmodeDirection)
      ? (o.direction as TextmodeDirection)
      : d.direction,
    overlayOnImage: typeof o.overlayOnImage === 'boolean' ? o.overlayOnImage : d.overlayOnImage,
    overlayPatternOpacity: Math.round(
      clampNumber(o.overlayPatternOpacity, 10, 100, d.overlayPatternOpacity)
    ),
  };
}

export function hydrateEffectsSettings(raw: unknown): TextmodeEffectsSettings {
  const d = createDefaultEffectsSettings();
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Partial<TextmodeEffectsSettings>;
  return {
    scanlines: Boolean(o.scanlines),
    scanlinesIntensity: Math.round(clampNumber(o.scanlinesIntensity, 0, 100, d.scanlinesIntensity)),
    glow: Boolean(o.glow),
    glowIntensity: Math.round(clampNumber(o.glowIntensity, 0, 100, d.glowIntensity)),
    grain: Boolean(o.grain),
    grainIntensity: Math.round(clampNumber(o.grainIntensity, 0, 100, d.grainIntensity)),
    crtCurve: Boolean(o.crtCurve),
    crtIntensity: Math.round(clampNumber(o.crtIntensity, 0, 100, d.crtIntensity)),
    colorTint: Boolean(o.colorTint),
    tintColor: normalizeHexColor(
      typeof o.tintColor === 'string' ? o.tintColor : d.tintColor,
      d.tintColor
    ),
    tintOpacity: Math.round(clampNumber(o.tintOpacity, 0, 65, d.tintOpacity)),
  };
}

function hydratePatternFavorites(raw: unknown): PatternFavoritePreset[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 16)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `pat_fav_${idx}`,
      name:
        typeof item.name === 'string' && item.name.trim()
          ? item.name.trim().slice(0, 48)
          : `Preset ${idx + 1}`,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      config: hydratePatternConfig(item.config),
      effects: hydrateEffectsSettings(item.effects),
    }));
}

function hydrateSavedWebsiteStyles(raw: unknown): CustomWebsiteStyle[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 12)
    .map((item, idx) => {
      const hydrated = hydrateAppearanceSettings(item.appearance);
      const { savedWebsiteStyles: _w, savedPatternFavorites: _p, ...rest } = hydrated;
      const baseStyle: Exclude<WebsiteStyleId, 'custom'> = VALID_STYLE_BASES.includes(
        item.baseStyle as Exclude<WebsiteStyleId, 'custom'>
      )
        ? (item.baseStyle as Exclude<WebsiteStyleId, 'custom'>)
        : rest.styleDesignBase;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : `style_custom_${idx}`,
        name:
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim().slice(0, 48)
            : `Custom Style ${idx + 1}`,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        theme: item.theme === 'light' ? 'light' : 'dark',
        baseStyle,
        appearance: rest,
      };
    });
}

export function hydrateAppearanceSettings(raw: unknown): AppearanceSettings {
  const defaults = createDefaultAppearanceSettings();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const obj = raw as Partial<AppearanceSettings>;
  const wp =
    obj.wallpaper && typeof obj.wallpaper === 'object' ? obj.wallpaper : defaults.wallpaper;

  const mode: WallpaperMode = VALID_WALLPAPER_MODES.includes(wp.mode as WallpaperMode)
    ? (wp.mode as WallpaperMode)
    : 'default';

  const presetExists = WALLPAPER_PRESETS.some((p) => p.id === wp.presetId);
  const presetId = presetExists ? String(wp.presetId) : defaults.wallpaper.presetId;

  const accentPreset: AccentPresetId = VALID_ACCENT_PRESETS.includes(
    obj.accentPreset as AccentPresetId
  )
    ? (obj.accentPreset as AccentPresetId)
    : 'crimson';

  const websiteStyle: WebsiteStyleId = VALID_WEBSITE_STYLES.includes(
    obj.websiteStyle as WebsiteStyleId
  )
    ? (obj.websiteStyle as WebsiteStyleId)
    : 'classic';

  const styleDesignBase: Exclude<WebsiteStyleId, 'custom'> = VALID_STYLE_BASES.includes(
    obj.styleDesignBase as Exclude<WebsiteStyleId, 'custom'>
  )
    ? (obj.styleDesignBase as Exclude<WebsiteStyleId, 'custom'>)
    : websiteStyle === 'custom'
      ? 'classic'
      : websiteStyle;

  return {
    wallpaper: {
      mode: mode === 'image' && !wp.imageMediaId ? 'default' : mode,
      presetId,
      solidColor: normalizeHexColor(
        typeof wp.solidColor === 'string' ? wp.solidColor : defaults.wallpaper.solidColor,
        defaults.wallpaper.solidColor
      ),
      imageMediaId: typeof wp.imageMediaId === 'string' && wp.imageMediaId ? wp.imageMediaId : null,
      imageName: typeof wp.imageName === 'string' && wp.imageName ? wp.imageName : null,
      overlayOpacity: clampOverlayOpacity(wp.overlayOpacity ?? defaults.wallpaper.overlayOpacity),
      blurPx: clampBlurPx(wp.blurPx ?? defaults.wallpaper.blurPx),
    },
    accentPreset,
    customAccentHex: normalizeHexColor(
      typeof obj.customAccentHex === 'string' ? obj.customAccentHex : defaults.customAccentHex,
      defaults.customAccentHex
    ),
    box: hydrateBoxSettings(obj.box),
    pattern: hydratePatternConfig(obj.pattern),
    effects: hydrateEffectsSettings(obj.effects),
    performanceMode: VALID_PERF_MODES.includes(obj.performanceMode as PatternPerformanceMode)
      ? (obj.performanceMode as PatternPerformanceMode)
      : defaults.performanceMode,
    overrideReduceMotion: Boolean(obj.overrideReduceMotion),
    patternScope: VALID_SCOPES.includes(obj.patternScope as PatternScope)
      ? (obj.patternScope as PatternScope)
      : defaults.patternScope,
    usePatternInHeaders: Boolean(obj.usePatternInHeaders),
    usePatternInEmptyStates:
      typeof obj.usePatternInEmptyStates === 'boolean'
        ? obj.usePatternInEmptyStates
        : defaults.usePatternInEmptyStates,
    websiteStyle,
    styleDesignBase,
    savedPatternFavorites: hydratePatternFavorites(obj.savedPatternFavorites),
    savedWebsiteStyles: hydrateSavedWebsiteStyles(obj.savedWebsiteStyles),
  };
}

export function saveCachedAppearance(appearance: AppearanceSettings): void {
  try {
    localStorage.setItem(APPEARANCE_CACHE_KEY, JSON.stringify(appearance));
  } catch {
    // ignore storage errors
  }
}

export function loadCachedAppearance(): AppearanceSettings | null {
  try {
    const raw = localStorage.getItem(APPEARANCE_CACHE_KEY);
    if (!raw) return null;
    return hydrateAppearanceSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

export interface ContrastEstimate {
  ratio: number;
  level: 'aaa' | 'aa' | 'warn';
  message: string;
}

/**
 * Estimates WCAG contrast between primary text and the composited box surface
 * over the active wallpaper/pattern + dark overlay scrim.
 */
export function estimateBoxContrast(
  appearance: AppearanceSettings,
  theme: ThemeMode
): ContrastEstimate {
  const wp = appearance.wallpaper;
  const box = appearance.box;

  // Approximate backdrop luminance (0..1)
  let backdropLum = theme === 'dark' ? 0.015 : 0.88;
  if (wp.mode === 'solid') {
    backdropLum = getRelativeLuminance(wp.solidColor);
  } else if (wp.mode === 'preset') {
    const preset = WALLPAPER_PRESETS.find((p) => p.id === wp.presetId) ?? WALLPAPER_PRESETS[0];
    backdropLum = theme === 'dark' ? preset.approxLumDark : preset.approxLumLight;
  } else if (wp.mode === 'image') {
    // Unknown photo can have bright highlights (~0.55)
    backdropLum = theme === 'dark' ? 0.45 : 0.35;
  } else if (wp.mode === 'pattern') {
    const patBg = appearance.pattern.matchThemeBg
      ? theme === 'dark'
        ? '#0a0a0a'
        : '#f2f2ec'
      : appearance.pattern.backgroundColor;
    const baseLum = getRelativeLuminance(patBg);
    const brightBoost = (appearance.pattern.brightness / 100) * 0.16;
    backdropLum = theme === 'dark' ? Math.min(0.55, baseLum + brightBoost) : Math.max(0.18, baseLum - brightBoost);
  }

  // Apply dark overlay scrim to backdrop
  if (wp.mode !== 'default') {
    const scrimAlpha = clampOverlayOpacity(wp.overlayOpacity) / 100;
    backdropLum = backdropLum * (1 - scrimAlpha) + 0.005 * scrimAlpha;
  }

  // Composite box surface alpha over backdrop
  const boxAlpha = Math.max(0, Math.min(1, 1 - box.boxTransparency / 100));
  const surfaceLum = theme === 'dark' ? 0.016 : 0.89;
  let effectiveLum = surfaceLum * boxAlpha + backdropLum * (1 - boxAlpha);

  // Adaptive readability veil boosts local contrast slightly when active
  const veilActive =
    box.textReadability === 'strong' ||
    (box.textReadability === 'auto' && box.boxTransparency >= 60);
  if (veilActive) {
    const veilAlpha = theme === 'dark' ? 0.24 : 0.16;
    const veilLum = theme === 'dark' ? 0.005 : 0.92;
    effectiveLum = veilLum * veilAlpha + effectiveLum * (1 - veilAlpha);
  }

  const textLum = theme === 'dark' ? 0.89 : 0.005;
  const ratio = Math.round(getContrastRatio(textLum, effectiveLum) * 10) / 10;

  if (ratio >= 7) {
    return { ratio, level: 'aaa', message: `Strong readability (${ratio}:1)` };
  }
  if (ratio >= 4.5) {
    return { ratio, level: 'aa', message: `Good contrast (${ratio}:1)` };
  }
  return {
    ratio,
    level: 'warn',
    message: `Low contrast (${ratio}:1) — increase Dark Overlay, Blur, or lower Box Transparency`,
  };
}

/**
 * Applies active accent tokens, box transparency, backdrop blur, border brightness,
 * text readability protections, and Website Style tokens directly to <html>.
 */
export function applyAppearanceToDocument(
  appearance: AppearanceSettings,
  theme: ThemeMode
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const tokens = resolveAccentTokens(appearance, theme);

  root.style.setProperty('--accent', tokens.accent);
  root.style.setProperty('--accent-hover', tokens.accentHover);
  root.style.setProperty('--accent-soft', tokens.accentSoft);
  root.style.setProperty('--accent-fg', tokens.accentFg);
  root.style.setProperty('--ascii-glyph-hot', tokens.asciiHot);

  const wp = appearance.wallpaper;
  const hasWallpaper =
    wp.mode === 'preset' ||
    wp.mode === 'solid' ||
    wp.mode === 'pattern' ||
    (wp.mode === 'image' && Boolean(wp.imageMediaId));

  root.dataset.wallpaperActive = hasWallpaper ? 'true' : 'false';
  root.dataset.styleBase = appearance.styleDesignBase;

  // Box & Navigation Transparency
  const box = appearance.box;
  const surfaceRgb = theme === 'dark' ? '16, 16, 16' : '242, 242, 236';
  const subtleRgb = theme === 'dark' ? '26, 26, 26' : '231, 231, 223';
  const navRgb = theme === 'dark' ? '12, 12, 12' : '242, 242, 236';

  const boxAlpha = Math.max(0, Math.min(1, 1 - box.boxTransparency / 100));
  const subtleAlpha = Math.max(0, Math.min(1, boxAlpha * 0.88));
  const effectiveNavTransparency = box.linkNavTransparency
    ? box.boxTransparency
    : box.navTransparency;
  const navAlpha = Math.max(0, Math.min(1, 1 - effectiveNavTransparency / 100));

  const surfaceCss =
    boxAlpha >= 0.995
      ? theme === 'dark'
        ? '#101010'
        : '#f2f2ec'
      : `rgba(${surfaceRgb}, ${boxAlpha.toFixed(3)})`;
  const subtleCss =
    subtleAlpha >= 0.99
      ? theme === 'dark'
        ? '#171717'
        : '#e7e7df'
      : `rgba(${subtleRgb}, ${subtleAlpha.toFixed(3)})`;
  const navCss =
    navAlpha >= 0.995
      ? theme === 'dark'
        ? '#101010'
        : '#f2f2ec'
      : `rgba(${navRgb}, ${navAlpha.toFixed(3)})`;

  root.style.setProperty('--bg-surface', surfaceCss);
  root.style.setProperty('--box-surface-bg', surfaceCss);
  root.style.setProperty('--bg-subtle', subtleCss);
  root.style.setProperty('--box-subtle-bg', subtleCss);
  root.style.setProperty('--nav-surface-bg', navCss);

  // Backdrop blur behind boxes & nav
  const blurVal = box.boxBlurPx > 0 ? `${box.boxBlurPx}px` : '0px';
  const navBlurVal =
    box.boxBlurPx > 0
      ? `${Math.min(30, box.boxBlurPx + 2)}px`
      : effectiveNavTransparency > 5
        ? '8px'
        : '0px';
  root.style.setProperty('--box-backdrop-blur', blurVal);
  root.style.setProperty('--nav-backdrop-blur', navBlurVal);

  // Border / outline brightness (0..100%)
  const borderScale = Math.max(0.08, Math.min(1, box.borderBrightness / 100));
  if (theme === 'dark') {
    const strongA = (0.14 + borderScale * 0.86).toFixed(3);
    const ruleA = (0.12 + borderScale * 0.56).toFixed(3);
    const hairA = (0.08 + borderScale * 0.28).toFixed(3);
    root.style.setProperty('--border-strong', `rgba(242, 242, 236, ${strongA})`);
    root.style.setProperty('--border-rule', `rgba(180, 180, 174, ${ruleA})`);
    root.style.setProperty('--border-hairline', `rgba(145, 145, 138, ${hairA})`);
  } else {
    const strongA = (0.14 + borderScale * 0.86).toFixed(3);
    const ruleA = (0.12 + borderScale * 0.56).toFixed(3);
    const hairA = (0.08 + borderScale * 0.28).toFixed(3);
    root.style.setProperty('--border-strong', `rgba(10, 10, 10, ${strongA})`);
    root.style.setProperty('--border-rule', `rgba(52, 52, 50, ${ruleA})`);
    root.style.setProperty('--border-hairline', `rgba(90, 90, 86, ${hairA})`);
  }

  // Text Readability Protection
  const maxTransparency = Math.max(box.boxTransparency, effectiveNavTransparency);
  let shadowCss = 'none';
  let useVeil = false;

  if (box.textReadability === 'strong') {
    shadowCss =
      theme === 'dark'
        ? '0 1px 3px rgba(0, 0, 0, 0.92), 0 0 12px rgba(0, 0, 0, 0.72)'
        : '0 1px 3px rgba(242, 242, 236, 0.95), 0 0 10px rgba(242, 242, 236, 0.8)';
    useVeil = maxTransparency >= 40;
  } else if (box.textReadability === 'subtle') {
    shadowCss =
      theme === 'dark'
        ? '0 1px 2px rgba(0, 0, 0, 0.68)'
        : '0 1px 2px rgba(242, 242, 236, 0.75)';
  } else if (box.textReadability === 'auto') {
    if (maxTransparency >= 65) {
      shadowCss =
        theme === 'dark'
          ? '0 1px 3px rgba(0, 0, 0, 0.85), 0 0 8px rgba(0, 0, 0, 0.55)'
          : '0 1px 3px rgba(242, 242, 236, 0.92), 0 0 8px rgba(242, 242, 236, 0.65)';
      useVeil = true;
    } else if (maxTransparency >= 38) {
      shadowCss =
        theme === 'dark'
          ? '0 1px 2px rgba(0, 0, 0, 0.55)'
          : '0 1px 2px rgba(242, 242, 236, 0.65)';
    }
  }

  root.style.setProperty('--text-readability-shadow', shadowCss);
  root.dataset.readabilityVeil = useVeil ? 'true' : 'false';
}

export interface ResizedWallpaperResult {
  asset: MediaAssetRecord;
  width: number;
  height: number;
  originalSize: number;
}

/**
 * Resizes large uploaded wallpaper images (max 1920px longest side) and compresses to JPEG
 * before storing in IndexedDB so wallpaper loading stays fast and storage stays compact.
 */
export async function resizeAndStoreWallpaperImage(
  file: File,
  maxDimension = 1920,
  quality = 0.84
): Promise<ResizedWallpaperResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const ratio = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const targetW = Math.max(1, Math.round(img.naturalWidth * ratio));
  const targetH = Math.max(1, Math.round(img.naturalHeight * ratio));

  let finalDataUrl = rawDataUrl;
  let finalMime = file.type || 'image/jpeg';

  if (ratio < 1 || file.size > 450 * 1024 || !file.type.includes('jpeg')) {
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      if (compressed.length < rawDataUrl.length || ratio < 1) {
        finalDataUrl = compressed;
        finalMime = 'image/jpeg';
      }
    }
  }

  const byteSize = Math.round((finalDataUrl.length * 3) / 4);
  const asset: MediaAssetRecord = {
    id: `wp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || 'wallpaper.jpg',
    mimeType: finalMime,
    size: byteSize,
    dataUrl: finalDataUrl,
    createdAt: new Date().toISOString(),
  };

  await saveMediaAsset(asset);
  return {
    asset,
    width: targetW,
    height: targetH,
    originalSize: file.size,
  };
}
