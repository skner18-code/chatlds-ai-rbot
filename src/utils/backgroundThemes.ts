export type NeonBackgroundThemeId = 'matrix' | 'aurora' | 'synthwave' | 'galaxy-ocean';

export interface NeonBackgroundTheme {
  id: NeonBackgroundThemeId;
  name: string;
  subtitle: string;
  previewGradient: string;
  accentHex: string;
}

export const NEON_BG_STORAGE_KEY = 'chatld_neon_bg_theme_v1';
export const DEFAULT_NEON_BG_THEME: NeonBackgroundThemeId = 'matrix';

export const NEON_BACKGROUND_THEMES: NeonBackgroundTheme[] = [
  {
    id: 'matrix',
    name: 'Matrix Neon Core',
    subtitle: 'Lluvia digital verde/cian clásica y núcleo ChaTLD',
    previewGradient: 'linear-gradient(135deg, #041512 0%, #062b22 50%, #020911 100%)',
    accentHex: '#39FF14',
  },
  {
    id: 'aurora',
    name: 'Neón Aurora',
    subtitle: 'Ondas boreales luminosas en esmeralda, cian y violeta',
    previewGradient: 'linear-gradient(135deg, #041b24 0%, #0d4a48 45%, #3b1c68 100%)',
    accentHex: '#00E5FF',
  },
  {
    id: 'synthwave',
    name: 'Neón Synthwave Grid',
    subtitle: 'Horizonte retrowave con cuadrícula perspectiva y sol neón',
    previewGradient: 'linear-gradient(135deg, #1b0630 0%, #581c87 48%, #071e38 100%)',
    accentHex: '#FF2A85',
  },
  {
    id: 'galaxy-ocean',
    name: 'Neón Galaxia / Océano',
    subtitle: 'Campo estelar profundo con corrientes bioluminiscentes',
    previewGradient: 'linear-gradient(135deg, #020b1f 0%, #062854 52%, #064e4b 100%)',
    accentHex: '#34D399',
  },
];

export function isValidNeonTheme(value: unknown): value is NeonBackgroundThemeId {
  return (
    value === 'matrix' ||
    value === 'aurora' ||
    value === 'synthwave' ||
    value === 'galaxy-ocean'
  );
}

export function getNeonThemeMeta(id: NeonBackgroundThemeId): NeonBackgroundTheme {
  return (
    NEON_BACKGROUND_THEMES.find((t) => t.id === id) ?? NEON_BACKGROUND_THEMES[0]
  );
}

export function loadSavedNeonTheme(): NeonBackgroundThemeId {
  try {
    const raw = localStorage.getItem(NEON_BG_STORAGE_KEY);
    if (isValidNeonTheme(raw)) return raw;
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return DEFAULT_NEON_BG_THEME;
}

export function saveNeonTheme(theme: NeonBackgroundThemeId): void {
  try {
    localStorage.setItem(NEON_BG_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / privacy errors
  }
}
