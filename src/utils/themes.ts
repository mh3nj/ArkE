// src/utils/themes.ts
export interface ThemeConfig {
  id: string;
  name: string;
  family: string;
  variant: 'dark' | 'light';
  bg: string;
  bg2: string;
  fg: string;
  fgMuted: string;
  accent: string;
  line: string;
  isCustom?: boolean;
  isEdited?: boolean;
}

// Exact palettes extracted from /themes/mh3nj-themes/*.json
export const MH3NJ_PRESETS: ThemeConfig[] = [
  // 1. Anar
  { id: 'anar-dark', family: 'Anar', name: 'Anar Dark', variant: 'dark', bg: '#43262b', bg2: '#3d2227', fg: '#f2e8e9', fgMuted: '#b19196', accent: '#ef8093', line: '#1d1113' },
  { id: 'anar-light', family: 'Anar', name: 'Anar Light', variant: 'light', bg: '#eed9dd', bg2: '#eaced3', fg: '#17080a', fgMuted: '#885d64', accent: '#c0203b', line: '#d0939d' },
  // 2. Baran
  { id: 'baran-dark', family: 'Baran', name: 'Baran Dark', variant: 'dark', bg: '#2e343b', bg2: '#292f36', fg: '#eaedef', fgMuted: '#9aa0a8', accent: '#8bbde4', line: '#14171a' },
  { id: 'baran-light', family: 'Baran', name: 'Baran Light', variant: 'light', bg: '#dfe3e9', bg2: '#d6dbe2', fg: '#0c0f13', fgMuted: '#68717d', accent: '#2f79b1', line: '#a3b0c0' },
  // 3. Ember
  { id: 'ember-dark', family: 'Ember', name: 'Ember Dark', variant: 'dark', bg: '#372c27', bg2: '#332924', fg: '#f2ebe8', fgMuted: '#b09b92', accent: '#d38a73', line: '#1d1714' },
  { id: 'ember-light', family: 'Ember', name: 'Ember Light', variant: 'light', bg: '#ede8e5', bg2: '#e9e2df', fg: '#170c08', fgMuted: '#876a5e', accent: '#994329', line: '#cfc0ba' },
  // 4. Firouzeh
  { id: 'firouzeh-dark', family: 'Firouzeh', name: 'Firouzeh Dark', variant: 'dark', bg: '#284141', bg2: '#243b3b', fg: '#e8f2f2', fgMuted: '#93afaf', accent: '#ef9180', line: '#111d1d' },
  { id: 'firouzeh-light', family: 'Firouzeh', name: 'Firouzeh Light', variant: 'light', bg: '#daeeed', bg2: '#d0e8e8', fg: '#081716', fgMuted: '#5f8685', accent: '#c03820', line: '#95cecd' },
  // 5. Harbor
  { id: 'harbor-dark', family: 'Harbor', name: 'Harbor Dark', variant: 'dark', bg: '#28323a', bg2: '#252f36', fg: '#e8eef2', fgMuted: '#92a3b0', accent: '#7fb9d2', line: '#14191d' },
  { id: 'harbor-light', family: 'Harbor', name: 'Harbor Light', variant: 'light', bg: '#e5e9ec', bg2: '#dfe3e7', fg: '#081017', fgMuted: '#5e7687', accent: '#2c6f8c', line: '#bac3cb' },
  // 6. Heather
  { id: 'heather-dark', family: 'Heather', name: 'Heather Dark', variant: 'dark', bg: '#352836', bg2: '#312531', fg: '#f1e8f2', fgMuted: '#ae92b0', accent: '#c28bd0', line: '#19131a' },
  { id: 'heather-light', family: 'Heather', name: 'Heather Light', variant: 'light', bg: '#ebe6eb', bg2: '#e6dfe6', fg: '#160817', fgMuted: '#855e87', accent: '#813993', line: '#c9bbc9' },
  // 7. Kahroba
  { id: 'kahroba-dark', family: 'Kahroba', name: 'Kahroba Dark', variant: 'dark', bg: '#423627', bg2: '#3c3123', fg: '#f2eee8', fgMuted: '#b0a392', accent: '#ecbe83', line: '#1d1811' },
  { id: 'kahroba-light', family: 'Kahroba', name: 'Kahroba Light', variant: 'light', bg: '#eee5da', bg2: '#e9decf', fg: '#171008', fgMuted: '#87755e', accent: '#bc7a24', line: '#cfb594' },
  // 8. Linen
  { id: 'linen-dark', family: 'Linen', name: 'Linen Dark', variant: 'dark', bg: '#383227', bg2: '#342e24', fg: '#f2eee8', fgMuted: '#b0a592', accent: '#d8a579', line: '#1d1a14' },
  { id: 'linen-light', family: 'Linen', name: 'Linen Light', variant: 'light', bg: '#efece7', bg2: '#ebe7e0', fg: '#171108', fgMuted: '#87785e', accent: '#995d29', line: '#d4ccbf' },
  // 9. Moss
  { id: 'moss-dark', family: 'Moss', name: 'Moss Dark', variant: 'dark', bg: '#2a3627', bg2: '#273224', fg: '#eaf2e8', fgMuted: '#98b092', accent: '#7dca8c', line: '#141a13' },
  { id: 'moss-light', family: 'Moss', name: 'Moss Light', variant: 'light', bg: '#e3e9e2', bg2: '#dde3db', fg: '#0b1708', fgMuted: '#66875e', accent: '#2c773b', line: '#b8c6b5' },
  // 10. Nilofar
  { id: 'nilofar-dark', family: 'Nilofar', name: 'Nilofar Dark', variant: 'dark', bg: '#293d40', bg2: '#25373a', fg: '#e9f0f1', fgMuted: '#94aaae', accent: '#86d4e9', line: '#121b1c' },
  { id: 'nilofar-light', family: 'Nilofar', name: 'Nilofar Light', variant: 'light', bg: '#dceaec', bg2: '#d1e4e7', fg: '#091416', fgMuted: '#617f84', accent: '#2899b8', line: '#98c3cb' },
  // 11. Quartz
  { id: 'quartz-dark', family: 'Quartz', name: 'Quartz Dark', variant: 'dark', bg: '#2d2f34', bg2: '#292b30', fg: '#e8ebf2', fgMuted: '#929cb0', accent: '#91a3d4', line: '#151618' },
  { id: 'quartz-light', family: 'Quartz', name: 'Quartz Light', variant: 'light', bg: '#e7e8e9', bg2: '#e0e1e3', fg: '#080d17', fgMuted: '#5e6c87', accent: '#375095', line: '#bdbfc3' },
  // 12. Sepehr
  { id: 'sepehr-dark', family: 'Sepehr', name: 'Sepehr Dark', variant: 'dark', bg: '#272c42', bg2: '#23283c', fg: '#e8eaf2', fgMuted: '#9298b0', accent: '#8398ec', line: '#11131d' },
  { id: 'sepehr-light', family: 'Sepehr', name: 'Sepehr Light', variant: 'light', bg: '#dadeee', bg2: '#cfd4e9', fg: '#080b17', fgMuted: '#5e6687', accent: '#2442bc', line: '#94a0cf' },
  // 13. Setareh
  { id: 'setareh-dark', family: 'Setareh', name: 'Setareh Dark', variant: 'dark', bg: '#2c2a35', bg2: '#27262f', fg: '#e6e5eb', fgMuted: '#9795a3', accent: '#a69dd2', line: '#111014' },
  { id: 'setareh-light', family: 'Setareh', name: 'Setareh Light', variant: 'light', bg: '#e1e0e8', bg2: '#d8d7e1', fg: '#0d0c13', fgMuted: '#6d6a7b', accent: '#574a96', line: '#a9a5be' },
  // 14. Simorgh
  { id: 'simorgh-dark', family: 'Simorgh', name: 'Simorgh Dark', variant: 'dark', bg: '#32233c', bg2: '#2d1f36', fg: '#e9e1ee', fgMuted: '#9f8cac', accent: '#efbf80', line: '#130d17' },
  { id: 'simorgh-light', family: 'Simorgh', name: 'Simorgh Light', variant: 'light', bg: '#e6daee', bg2: '#dfcfe9', fg: '#110817', fgMuted: '#775e87', accent: '#c07b20', line: '#b794cf' },
  // 15. Yasi
  { id: 'yasi-dark', family: 'Yasi', name: 'Yasi Dark', variant: 'dark', bg: '#2a2742', bg2: '#26233c', fg: '#e9e8f2', fgMuted: '#9592b0', accent: '#9383ec', line: '#12111d' },
  { id: 'yasi-light', family: 'Yasi', name: 'Yasi Light', variant: 'light', bg: '#dcdaee', bg2: '#d2cfe9', fg: '#0a0817', fgMuted: '#635e87', accent: '#3b24bc', line: '#9b94cf' },
  // 16. Zafaran
  { id: 'zafaran-dark', family: 'Zafaran', name: 'Zafaran Dark', variant: 'dark', bg: '#423a27', bg2: '#3c3523', fg: '#f2efe8', fgMuted: '#b0a892', accent: '#efc880', line: '#1d1a11' },
  { id: 'zafaran-light', family: 'Zafaran', name: 'Zafaran Light', variant: 'light', bg: '#f1ede1', bg2: '#ece6d6', fg: '#1f190b', fgMuted: '#8d8162', accent: '#c08820', line: '#d2c39b' },
  // 17. Zeytoon
  { id: 'zeytoon-dark', family: 'Zeytoon', name: 'Zeytoon Dark', variant: 'dark', bg: '#323f2a', bg2: '#2e3a26', fg: '#ecf1e9', fgMuted: '#9fad95', accent: '#a8e788', line: '#161c12' },
  { id: 'zeytoon-light', family: 'Zeytoon', name: 'Zeytoon Light', variant: 'light', bg: '#e2ecdc', bg2: '#dae6d2', fg: '#0e1609', fgMuted: '#6f8362', accent: '#59b42c', line: '#adc99a' },
];

export const DEFAULT_THEME_ID = 'anar-dark';
export const STORAGE_CUSTOM_THEMES = 'arke-custom-themes';
export const STORAGE_OVERRIDDEN_PRESETS = 'arke-overridden-themes';
export const STORAGE_ACTIVE_THEME_ID = 'arke-active-theme-id';
export const STORAGE_ACTIVE_THEME = 'arke-current-theme';

export function isValidHex(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

export function normalizeHex(hex: string, fallback: string): string {
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toLowerCase()}`;
  return fallback;
}

export function contrastOnAccent(hex: string): string {
  const norm = normalizeHex(hex, '#000000').slice(1);
  const r = parseInt(norm.slice(0, 2), 16);
  const g = parseInt(norm.slice(2, 4), 16);
  const b = parseInt(norm.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#111111' : '#ffffff';
}

export interface ThemeStoreState {
  presets: ThemeConfig[];
  customThemes: ThemeConfig[];
  activeThemeId: string;
}

export function mergeAllThemes(
  overrides: Record<string, ThemeConfig>,
  customThemes: ThemeConfig[]
): ThemeConfig[] {
  const mergedPresets = MH3NJ_PRESETS.map((preset) =>
    overrides[preset.id]
      ? { ...overrides[preset.id], id: preset.id, family: preset.family, isCustom: false, isEdited: true }
      : preset
  );
  return [...mergedPresets, ...customThemes.map((c) => ({ ...c, isCustom: true }))];
}

export function createCustomTheme(
  draft: Omit<ThemeConfig, 'id' | 'isCustom' | 'family'> & { family?: string },
  idOverride?: string
): ThemeConfig {
  const name = draft.name.trim() || 'Untitled Theme';
  return {
    id: idOverride || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    family: draft.family?.trim() || 'Custom',
    variant: draft.variant,
    bg: normalizeHex(draft.bg, '#43262b'),
    bg2: normalizeHex(draft.bg2, '#3d2227'),
    fg: normalizeHex(draft.fg, '#f2e8e9'),
    fgMuted: normalizeHex(draft.fgMuted, '#b19196'),
    accent: normalizeHex(draft.accent, '#ef8093'),
    line: normalizeHex(draft.line, '#1d1113'),
    isCustom: true,
  };
}

export function updateThemeInCollection(
  overrides: Record<string, ThemeConfig>,
  customThemes: ThemeConfig[],
  edited: ThemeConfig
): { overrides: Record<string, ThemeConfig>; customThemes: ThemeConfig[]; updated: ThemeConfig } {
  const normalized: ThemeConfig = {
    ...edited,
    name: edited.name.trim() || 'Untitled Theme',
    bg: normalizeHex(edited.bg, '#43262b'),
    bg2: normalizeHex(edited.bg2, '#3d2227'),
    fg: normalizeHex(edited.fg, '#f2e8e9'),
    fgMuted: normalizeHex(edited.fgMuted, '#b19196'),
    accent: normalizeHex(edited.accent, '#ef8093'),
    line: normalizeHex(edited.line, '#1d1113'),
  };

  const isPreset = MH3NJ_PRESETS.some((p) => p.id === normalized.id);
  if (isPreset) {
    const nextOverrides = {
      ...overrides,
      [normalized.id]: { ...normalized, isCustom: false, isEdited: true },
    };
    return { overrides: nextOverrides, customThemes, updated: nextOverrides[normalized.id] };
  }

  const exists = customThemes.some((c) => c.id === normalized.id);
  const nextCustom = exists
    ? customThemes.map((c) => (c.id === normalized.id ? { ...normalized, isCustom: true } : c))
    : [...customThemes, { ...normalized, isCustom: true }];

  return { overrides, customThemes: nextCustom, updated: { ...normalized, isCustom: true } };
}

export function deleteThemeFromCollection(
  overrides: Record<string, ThemeConfig>,
  customThemes: ThemeConfig[],
  activeThemeId: string,
  targetId: string
): {
  overrides: Record<string, ThemeConfig>;
  customThemes: ThemeConfig[];
  nextActiveId: string;
} {
  const isPreset = MH3NJ_PRESETS.some((p) => p.id === targetId);
  if (isPreset) {
    const nextOverrides = { ...overrides };
    delete nextOverrides[targetId];
    return { overrides: nextOverrides, customThemes, nextActiveId: activeThemeId };
  }

  const nextCustom = customThemes.filter((c) => c.id !== targetId);
  const nextActiveId = activeThemeId === targetId ? DEFAULT_THEME_ID : activeThemeId;
  return { overrides, customThemes: nextCustom, nextActiveId };
}

export function applyThemeToDocument(theme: ThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--arke-bg', theme.bg);
  root.style.setProperty('--arke-bg2', theme.bg2);
  root.style.setProperty('--arke-fg', theme.fg);
  root.style.setProperty('--arke-fg-muted', theme.fgMuted);
  root.style.setProperty('--arke-accent', theme.accent);
  root.style.setProperty('--arke-accent-fg', contrastOnAccent(theme.accent));
  root.style.setProperty('--arke-line', theme.line);
  root.dataset.arkeTheme = theme.id;
  root.dataset.arkeVariant = theme.variant;
}

export function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadSavedThemeState(): {
  themes: ThemeConfig[];
  activeTheme: ThemeConfig;
  overrides: Record<string, ThemeConfig>;
  customThemes: ThemeConfig[];
} {
  const overrides = readJsonStorage<Record<string, ThemeConfig>>(STORAGE_OVERRIDDEN_PRESETS, {});
  const customThemes = readJsonStorage<ThemeConfig[]>(STORAGE_CUSTOM_THEMES, []);
  const themes = mergeAllThemes(overrides, customThemes);
  let savedId: string | null = null;
  try {
    savedId = localStorage.getItem(STORAGE_ACTIVE_THEME_ID);
  } catch {
    savedId = null;
  }
  const savedObj = readJsonStorage<ThemeConfig | null>(STORAGE_ACTIVE_THEME, null);
  const activeTheme =
    themes.find((th) => th.id === savedId) ||
    (savedObj ? themes.find((th) => th.id === savedObj.id) || savedObj : undefined) ||
    themes.find((th) => th.id === DEFAULT_THEME_ID) ||
    MH3NJ_PRESETS[0];
  return { themes, activeTheme, overrides, customThemes };
}

