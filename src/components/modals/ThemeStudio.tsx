// src/components/modals/ThemeStudio.tsx
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  contrastOnAccent,
  createCustomTheme,
  deleteThemeFromCollection,
  mergeAllThemes,
  MH3NJ_PRESETS,
  readJsonStorage,
  STORAGE_CUSTOM_THEMES,
  STORAGE_OVERRIDDEN_PRESETS,
  updateThemeInCollection,
  type ThemeConfig,
} from '../../utils/themes';

interface ThemeStudioProps {
  isOpen: boolean;
  onClose: () => void;
  currentThemeId: string;
  onApplyTheme: (theme: ThemeConfig, persistSelection: boolean) => void;
  onToast?: (msg: string, type?: 'ok' | 'err') => void;
}

type StudioFilter = 'all' | 'dark' | 'light' | 'custom';

export function ThemeStudio({
  isOpen,
  onClose,
  currentThemeId,
  onApplyTheme,
  onToast,
}: ThemeStudioProps) {
  const { t } = useTranslation();

  const [overrides, setOverrides] = useState<Record<string, ThemeConfig>>(() =>
    readJsonStorage<Record<string, ThemeConfig>>(STORAGE_OVERRIDDEN_PRESETS, {})
  );
  const [customThemes, setCustomThemes] = useState<ThemeConfig[]>(() =>
    readJsonStorage<ThemeConfig[]>(STORAGE_CUSTOM_THEMES, [])
  );

  const allThemes = useMemo(
    () => mergeAllThemes(overrides, customThemes),
    [overrides, customThemes]
  );

  const [mode, setMode] = useState<'browse' | 'edit'>('browse');
  const [filter, setFilter] = useState<StudioFilter>('all');
  const [search, setSearch] = useState('');
  const [editingTheme, setEditingTheme] = useState<ThemeConfig | null>(null);
  const [isNewDraft, setIsNewDraft] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_OVERRIDDEN_PRESETS, JSON.stringify(overrides));
      localStorage.setItem(STORAGE_CUSTOM_THEMES, JSON.stringify(customThemes));
    } catch {
      // ignore storage quota errors
    }
  }, [overrides, customThemes]);

  useEffect(() => {
    const reload = () => {
      setOverrides(readJsonStorage<Record<string, ThemeConfig>>(STORAGE_OVERRIDDEN_PRESETS, {}));
      setCustomThemes(readJsonStorage<ThemeConfig[]>(STORAGE_CUSTOM_THEMES, []));
    };
    window.addEventListener('arke-sync', reload);
    return () => window.removeEventListener('arke-sync', reload);
  }, []);

  const filteredThemes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allThemes.filter((th) => {
      if (filter === 'dark' && th.variant !== 'dark') return false;
      if (filter === 'light' && th.variant !== 'light') return false;
      if (filter === 'custom' && !th.isCustom && !th.isEdited) return false;
      if (q && !th.name.toLowerCase().includes(q) && !th.family.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allThemes, filter, search]);

  const activeTheme = allThemes.find((th) => th.id === currentThemeId) || allThemes[0];

  const startNewTheme = () => {
    const base = activeTheme || MH3NJ_PRESETS[0];
    setEditingTheme({
      ...base,
      id: `draft-${Date.now()}`,
      name: `${base.family} Remix`,
      family: 'Custom',
      isCustom: true,
      isEdited: false,
    });
    setIsNewDraft(true);
    setMode('edit');
  };

  const startEditTheme = (theme: ThemeConfig) => {
    setEditingTheme({ ...theme });
    setIsNewDraft(false);
    setMode('edit');
  };

  const handleDuplicate = (theme: ThemeConfig) => {
    const created = createCustomTheme({
      name: `${theme.name} Copy`,
      family: 'Custom',
      variant: theme.variant,
      bg: theme.bg,
      bg2: theme.bg2,
      fg: theme.fg,
      fgMuted: theme.fgMuted,
      accent: theme.accent,
      line: theme.line,
    });
    setCustomThemes((prev) => [...prev, created]);
    onToast?.(t('app.themeStudio.savedToast', { name: created.name }));
  };

  const handleDelete = (theme: ThemeConfig) => {
    const res = deleteThemeFromCollection(overrides, customThemes, currentThemeId, theme.id);
    setOverrides(res.overrides);
    setCustomThemes(res.customThemes);
    if (res.nextActiveId !== currentThemeId) {
      const nextAll = mergeAllThemes(res.overrides, res.customThemes);
      const fallback = nextAll.find((x) => x.id === res.nextActiveId) || MH3NJ_PRESETS[0];
      onApplyTheme(fallback, true);
    } else if (theme.isEdited) {
      const resetPreset = MH3NJ_PRESETS.find((p) => p.id === theme.id);
      if (resetPreset && currentThemeId === theme.id) {
        onApplyTheme(resetPreset, true);
      }
    }
    onToast?.(
      theme.isCustom
        ? t('app.themeStudio.deletedToast', { name: theme.name })
        : t('app.themeStudio.resetToast', { name: theme.name })
    );
  };

  const persistEditedTheme = (): ThemeConfig | null => {
    if (!editingTheme) return null;
    if (isNewDraft) {
      const created = createCustomTheme({
        name: editingTheme.name,
        family: editingTheme.family || 'Custom',
        variant: editingTheme.variant,
        bg: editingTheme.bg,
        bg2: editingTheme.bg2,
        fg: editingTheme.fg,
        fgMuted: editingTheme.fgMuted,
        accent: editingTheme.accent,
        line: editingTheme.line,
      });
      setCustomThemes((prev) => [...prev, created]);
      setEditingTheme(created);
      setIsNewDraft(false);
      return created;
    }
    const res = updateThemeInCollection(overrides, customThemes, editingTheme);
    setOverrides(res.overrides);
    setCustomThemes(res.customThemes);
    setEditingTheme(res.updated);
    return res.updated;
  };

  const handleEditorApplyOnly = () => {
    if (!editingTheme) return;
    onApplyTheme(editingTheme, false);
    onToast?.(t('app.themeStudio.appliedPreviewToast', { name: editingTheme.name }));
  };

  const handleEditorSaveOnly = () => {
    const saved = persistEditedTheme();
    if (!saved) return;
    if (saved.id === currentThemeId) {
      onApplyTheme(saved, true);
    }
    onToast?.(t('app.themeStudio.savedToast', { name: saved.name }));
  };

  const handleEditorApplyAndSave = () => {
    const saved = persistEditedTheme();
    if (!saved) return;
    onApplyTheme(saved, true);
    onToast?.(t('app.themeStudio.appliedAndSavedToast', { name: saved.name }));
    setMode('browse');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] border"
            style={{
              backgroundColor: activeTheme.bg,
              color: activeTheme.fg,
              borderColor: activeTheme.line,
            }}
            role="dialog"
            aria-label={t('app.themeStudio.title')}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 border-b"
              style={{ borderColor: activeTheme.line, backgroundColor: activeTheme.bg2 }}
            >
              <div>
                <h2 className="font-mono text-sm tracking-widest uppercase">
                  {t('app.themeStudio.title')}
                </h2>
                <p className="text-xs font-mono mt-0.5" style={{ color: activeTheme.fgMuted }}>
                  {t('app.themeStudio.subtitle', { count: allThemes.length })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {mode === 'browse' ? (
                  <button
                    type="button"
                    onClick={startNewTheme}
                    className="px-3.5 py-2 rounded-lg font-mono text-xs font-medium transition"
                    style={{ backgroundColor: activeTheme.accent, color: contrastOnAccent(activeTheme.accent) }}
                  >
                    + {t('app.themeStudio.newTheme')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMode('browse')}
                    className="px-3.5 py-2 rounded-lg font-mono text-xs border transition"
                    style={{ borderColor: activeTheme.line, color: activeTheme.fg }}
                  >
                    {t('common.back')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Theme Studio"
                  className="w-8 h-8 flex items-center justify-center rounded-full border transition"
                  style={{ borderColor: activeTheme.line, color: activeTheme.fgMuted }}
                >
                  ✕
                </button>
              </div>
            </div>

            {mode === 'browse' ? (
              <>
                {/* Filter & Search Bar */}
                <div
                  className="px-5 py-3 border-b flex flex-wrap items-center gap-3"
                  style={{ borderColor: activeTheme.line }}
                >
                  <div className="flex items-center gap-1 p-1 rounded-lg border" style={{ borderColor: activeTheme.line, backgroundColor: activeTheme.bg2 }}>
                    {(['all', 'dark', 'light', 'custom'] as StudioFilter[]).map((f) => {
                      const active = filter === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFilter(f)}
                          className="px-3 py-1 rounded-md font-mono text-xs transition capitalize"
                          style={
                            active
                              ? { backgroundColor: activeTheme.accent, color: contrastOnAccent(activeTheme.accent) }
                              : { color: activeTheme.fgMuted }
                          }
                        >
                          {t(`app.themeStudio.filters.${f}`)}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('app.themeStudio.searchPlaceholder')}
                    aria-label={t('common.search')}
                    className="flex-1 min-w-[180px] px-3.5 py-1.5 rounded-lg font-mono text-xs border focus:outline-none"
                    style={{
                      backgroundColor: activeTheme.bg2,
                      color: activeTheme.fg,
                      borderColor: activeTheme.line,
                    }}
                  />
                </div>

                {/* Theme Grid */}
                <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredThemes.map((th) => {
                    const isSelected = th.id === currentThemeId;
                    return (
                      <div
                        key={th.id}
                        className="p-4 rounded-xl border flex flex-col gap-3 transition"
                        style={{
                          backgroundColor: th.bg,
                          color: th.fg,
                          borderColor: isSelected ? th.accent : th.line,
                          boxShadow: isSelected ? `0 0 0 1px ${th.accent}` : 'none',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-bold tracking-wide truncate">
                              {th.name}
                            </div>
                            <div className="font-mono text-[11px] flex items-center gap-1.5 mt-0.5" style={{ color: th.fgMuted }}>
                              <span>{th.family}</span>
                              <span>·</span>
                              <span className="capitalize">{th.variant}</span>
                              {th.isEdited && (
                                <>
                                  <span>·</span>
                                  <span>{t('app.themeStudio.edited')}</span>
                                </>
                              )}
                              {th.isCustom && (
                                <>
                                  <span>·</span>
                                  <span>{t('app.themeStudio.custom')}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {[th.bg2, th.accent, th.fg, th.fgMuted].map((c, idx) => (
                              <span
                                key={idx}
                                className="w-3.5 h-3.5 rounded-full border border-white/20"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Actions row */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t font-mono text-[11px]" style={{ borderColor: th.line }}>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyTheme(th, false);
                              onToast?.(t('app.themeStudio.appliedPreviewToast', { name: th.name }));
                            }}
                            className="px-2.5 py-1 rounded-md border transition"
                            style={{ borderColor: th.line, color: th.fg }}
                          >
                            {t('app.themeStudio.apply')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyTheme(th, true);
                              onToast?.(t('app.themeStudio.appliedAndSavedToast', { name: th.name }));
                            }}
                            className="px-2.5 py-1 rounded-md font-medium transition"
                            style={{ backgroundColor: th.accent, color: contrastOnAccent(th.accent) }}
                          >
                            {isSelected ? `✓ ${t('app.themeStudio.active')}` : t('app.themeStudio.applyAndSave')}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditTheme(th)}
                            className="px-2.5 py-1 rounded-md border transition ml-auto"
                            style={{ borderColor: th.line, color: th.fgMuted }}
                          >
                            {t('common.edit')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(th)}
                            title={t('app.themeStudio.duplicate')}
                            className="px-2 py-1 rounded-md border transition"
                            style={{ borderColor: th.line, color: th.fgMuted }}
                          >
                            ⧉
                          </button>
                          {(th.isCustom || th.isEdited) && (
                            <button
                              type="button"
                              onClick={() => handleDelete(th)}
                              title={th.isCustom ? t('common.delete') : t('app.themeStudio.resetDefault')}
                              className="px-2 py-1 rounded-md border text-red-400 transition"
                              style={{ borderColor: th.line }}
                            >
                              {th.isCustom ? '✕' : '↺'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              editingTheme && (
                <div className="flex-1 overflow-y-auto p-5 space-y-5 font-mono text-xs">
                  {/* Live Preview Card */}
                  <div
                    className="p-5 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: editingTheme.bg,
                      color: editingTheme.fg,
                      borderColor: editingTheme.line,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-widest uppercase">
                        {editingTheme.name || 'Preview'}
                      </span>
                      <span className="text-[11px]" style={{ color: editingTheme.fgMuted }}>
                        {editingTheme.variant} · preview
                      </span>
                    </div>
                    <div
                      className="p-4 rounded-lg border"
                      style={{
                        backgroundColor: editingTheme.bg2,
                        borderColor: editingTheme.line,
                      }}
                    >
                      <p className="text-sm font-medium mb-1">
                        A quiet memory preserved forever on your device.
                      </p>
                      <p className="text-xs" style={{ color: editingTheme.fgMuted }}>
                        Typography, surfaces, hairline rules, and primary accents harmonize here.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <span
                          className="px-3 py-1.5 rounded-md text-[11px] font-bold"
                          style={{ backgroundColor: editingTheme.accent, color: contrastOnAccent(editingTheme.accent) }}
                        >
                          Primary Action
                        </span>
                        <span
                          className="px-3 py-1.5 rounded-md text-[11px] border"
                          style={{ borderColor: editingTheme.line, color: editingTheme.fg }}
                        >
                          Secondary
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Name & Variant */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-1.5" style={{ color: activeTheme.fgMuted }}>
                        {t('app.themeStudio.themeName')}
                      </label>
                      <input
                        type="text"
                        value={editingTheme.name}
                        onChange={(e) =>
                          setEditingTheme({ ...editingTheme, name: e.target.value })
                        }
                        className="w-full rounded-lg px-3.5 py-2.5 border focus:outline-none"
                        style={{
                          backgroundColor: activeTheme.bg2,
                          color: activeTheme.fg,
                          borderColor: activeTheme.line,
                        }}
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5" style={{ color: activeTheme.fgMuted }}>
                        {t('app.themeStudio.variant')}
                      </label>
                      <select
                        value={editingTheme.variant}
                        onChange={(e) =>
                          setEditingTheme({
                            ...editingTheme,
                            variant: e.target.value as 'dark' | 'light',
                          })
                        }
                        className="w-full rounded-lg px-3.5 py-2.5 border focus:outline-none"
                        style={{
                          backgroundColor: activeTheme.bg2,
                          color: activeTheme.fg,
                          borderColor: activeTheme.line,
                        }}
                      >
                        <option value="dark">Dark</option>
                        <option value="light">Light</option>
                      </select>
                    </div>
                  </div>

                  {/* Color Token Pickers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(
                      [
                        ['bg', t('app.themeStudio.tokens.bg')],
                        ['bg2', t('app.themeStudio.tokens.bg2')],
                        ['fg', t('app.themeStudio.tokens.fg')],
                        ['fgMuted', t('app.themeStudio.tokens.fgMuted')],
                        ['accent', t('app.themeStudio.tokens.accent')],
                        ['line', t('app.themeStudio.tokens.line')],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="block mb-1.5" style={{ color: activeTheme.fgMuted }}>
                          {label}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={editingTheme[key]}
                            onChange={(e) =>
                              setEditingTheme({ ...editingTheme, [key]: e.target.value })
                            }
                            aria-label={label}
                            className="w-10 h-10 rounded-lg border bg-transparent cursor-pointer shrink-0"
                            style={{ borderColor: activeTheme.line }}
                          />
                          <input
                            type="text"
                            value={editingTheme[key]}
                            onChange={(e) =>
                              setEditingTheme({ ...editingTheme, [key]: e.target.value })
                            }
                            className="flex-1 rounded-lg px-3 py-2 border focus:outline-none"
                            style={{
                              backgroundColor: activeTheme.bg2,
                              color: activeTheme.fg,
                              borderColor: activeTheme.line,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Explicit Apply / Save / Apply & Save / Delete */}
                  <div className="pt-3 border-t flex flex-wrap items-center gap-2.5" style={{ borderColor: activeTheme.line }}>
                    <button
                      type="button"
                      onClick={handleEditorApplyOnly}
                      className="px-4 py-2.5 rounded-xl border transition"
                      style={{ borderColor: activeTheme.line, color: activeTheme.fg }}
                    >
                      {t('app.themeStudio.apply')}
                    </button>
                    <button
                      type="button"
                      onClick={handleEditorSaveOnly}
                      className="px-4 py-2.5 rounded-xl border transition"
                      style={{ borderColor: activeTheme.line, color: activeTheme.fg }}
                    >
                      {t('common.save')}
                    </button>
                    <button
                      type="button"
                      onClick={handleEditorApplyAndSave}
                      className="px-5 py-2.5 rounded-xl font-bold transition"
                      style={{ backgroundColor: activeTheme.accent, color: contrastOnAccent(activeTheme.accent) }}
                    >
                      {t('app.themeStudio.applyAndSave')}
                    </button>
                    {!isNewDraft && (editingTheme.isCustom || editingTheme.isEdited) && (
                      <button
                        type="button"
                        onClick={() => {
                          handleDelete(editingTheme);
                          setMode('browse');
                        }}
                        className="px-4 py-2.5 rounded-xl border text-red-400 ml-auto transition"
                        style={{ borderColor: activeTheme.line }}
                      >
                        {editingTheme.isCustom
                          ? t('common.delete')
                          : t('app.themeStudio.resetDefault')}
                      </button>
                    )}
                  </div>
                </div>
              )
            )}

            {/* Footer */}
            <div
              className="px-5 py-3.5 border-t flex justify-between items-center font-mono text-xs"
              style={{ borderColor: activeTheme.line, backgroundColor: activeTheme.bg2 }}
            >
              <span style={{ color: activeTheme.fgMuted }}>
                {t('app.themeStudio.activeThemeLabel')}: <strong style={{ color: activeTheme.fg }}>{activeTheme.name}</strong>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg border transition"
                style={{ borderColor: activeTheme.line, color: activeTheme.fg }}
              >
                {t('app.themeStudio.close')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
