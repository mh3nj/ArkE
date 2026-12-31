// src/App.tsx
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MemoryLanding } from './components/landing/MemoryLanding';
import { MemoryView } from './components/memory/MemoryView';
import { AddMemoryModal } from './components/modals/AddMemoryModal';
import { SyncModal } from './components/modals/SyncModal';
import { ThemeStudio } from './components/modals/ThemeStudio';
import { useArkE } from './hooks/useArkE';
import './i18n';
import type { Memory } from './types';
import { generateId } from './utils/id';
import {
  applyThemeToDocument,
  loadSavedThemeState,
  STORAGE_ACTIVE_THEME,
  STORAGE_ACTIVE_THEME_ID,
  type ThemeConfig,
} from './utils/themes';

const MemoryConstellation = lazy(() =>
  import('./components/constellation/MemoryConstellation').then((m) => ({
    default: m.MemoryConstellation,
  }))
);
const TheGift = lazy(() =>
  import('./components/gift/TheGift').then((m) => ({ default: m.TheGift }))
);

function ViewLoading() {
  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center">
      <div className="w-6 h-6 border border-white/20 border-t-white/50 rounded-full animate-spin" />
    </div>
  );
}

interface Toast {
  id: string;
  msg: string;
  type: 'ok' | 'err';
}

function ToastBar({ toasts, remove }: { toasts: Toast[]; remove: (id: string) => void }) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 items-center pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className={`px-5 py-2.5 rounded-full font-mono text-xs tracking-wider border backdrop-blur-md pointer-events-auto cursor-pointer ${
              t.type === 'ok'
                ? 'bg-white/10 border-white/20 text-white/80'
                : 'bg-red-900/40 border-red-500/30 text-red-300'
            }`}
            onClick={() => remove(t.id)}
          >
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const LANGS = [
  { code: 'en', label: 'EN' },
  { code: 'fa', label: 'FA', rtl: true },
  { code: 'de', label: 'DE' },
  { code: 'ar', label: 'AR', rtl: true },
  { code: 'tr', label: 'TR' },
  { code: 'ja', label: 'JA' },
  { code: 'ko', label: 'KO' },
  { code: 'zh', label: 'ZH' },
  { code: 'hi', label: 'HI' },
];

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMemory: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onSync: () => void;
  onReset: () => void;
  onBackToLanding: () => void;
  onAbout: () => void;
  onOpenThemeStudio: () => void;
  hasMemories: boolean;
  theme: ThemeConfig;
}

function MenuDrawer({
  isOpen,
  onClose,
  onAddMemory,
  onExport,
  onImport,
  onSync,
  onReset,
  onBackToLanding,
  onAbout,
  onOpenThemeStudio,
  hasMemories,
  theme,
}: MenuDrawerProps) {
  const { t, i18n } = useTranslation();
  const [showLang, setShowLang] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-72 border-l flex flex-col"
            style={{
              backgroundColor: theme.bg,
              color: theme.fg,
              borderColor: theme.line,
            }}
          >
            <div
              className="flex items-center justify-between px-5 py-4 border-b"
              style={{ borderColor: theme.line }}
            >
              <span className="font-mono text-xs tracking-widest" style={{ color: theme.fgMuted }}>
                {t('app.menu')}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Menu"
                className="w-7 h-7 flex items-center justify-center rounded-full border text-sm transition"
                style={{ borderColor: theme.line, color: theme.fgMuted }}
              >
                ✕
              </button>
            </div>

            <div className="flex-1 py-4 flex flex-col gap-1 px-3 overflow-y-auto">
              <MenuBtn
                icon="+"
                label={t('app.addMemory')}
                theme={theme}
                onClick={() => {
                  onAddMemory();
                  onClose();
                }}
              />
              {hasMemories && (
                <MenuBtn
                  icon="↓"
                  label={t('app.exportArchive')}
                  theme={theme}
                  onClick={() => {
                    onExport();
                    onClose();
                  }}
                />
              )}
              <label className="block">
                <MenuBtn
                  icon="↑"
                  label={t('app.importArchive')}
                  theme={theme}
                  onClick={() => importRef.current?.click()}
                />
                <input
                  type="file"
                  accept=".zip"
                  className="hidden"
                  ref={importRef}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onImport(f);
                      onClose();
                    }
                    e.currentTarget.value = '';
                  }}
                />
              </label>
              <MenuBtn
                icon="⇄"
                label={t('app.sync.menuLabel')}
                theme={theme}
                onClick={() => {
                  onSync();
                  onClose();
                }}
              />
              <MenuBtn
                icon="◐"
                label={t('app.themeStudio.menuLabel')}
                theme={theme}
                onClick={() => {
                  onOpenThemeStudio();
                  onClose();
                }}
              />
              <MenuBtn
                icon="◎"
                label={t('app.backToLanding')}
                theme={theme}
                onClick={() => {
                  onBackToLanding();
                  onClose();
                }}
              />

              <div className="relative mt-2">
                <MenuBtn
                  icon="🌐"
                  theme={theme}
                  label={`${t('app.language')} · ${LANGS.find((l) => l.code === i18n.language)?.label || 'EN'}`}
                  onClick={() => setShowLang((v) => !v)}
                />
                <AnimatePresence>
                  {showLang && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="ml-2 mt-1 rounded-xl overflow-hidden border max-h-56 overflow-y-auto"
                      style={{ backgroundColor: theme.bg2, borderColor: theme.line }}
                    >
                      {LANGS.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => {
                            i18n.changeLanguage(l.code);
                            setShowLang(false);
                          }}
                          className="w-full text-left px-4 py-2.5 font-mono text-xs transition flex justify-between hover:opacity-80"
                          style={{
                            color: i18n.language === l.code ? theme.accent : theme.fgMuted,
                            fontWeight: i18n.language === l.code ? 700 : 400,
                          }}
                          dir={l.rtl ? 'rtl' : 'ltr'}
                        >
                          <span>{t('app.languages.' + l.code)}</span>
                          <span style={{ opacity: 0.5 }}>{l.label}</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-auto pt-4 border-t flex flex-col gap-1" style={{ borderColor: theme.line }}>
                {hasMemories && (
                  <MenuBtn
                    icon="⚠"
                    label={t('app.resetArchive')}
                    theme={theme}
                    onClick={() => {
                      if (confirm(t('app.confirmResetArchive'))) {
                        onReset();
                        onClose();
                      }
                    }}
                    danger
                  />
                )}
                <MenuBtn
                  icon="ℹ"
                  label={t('app.about.menuLabel')}
                  theme={theme}
                  onClick={() => {
                    onAbout();
                    onClose();
                  }}
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t" style={{ borderColor: theme.line }}>
              <p className="text-[10px] font-mono" style={{ color: theme.fgMuted }}>
                {t('app.tagline')}
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function MenuBtn({
  icon,
  label,
  onClick,
  danger,
  theme,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
  theme: ThemeConfig;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left px-4 py-3 rounded-xl font-mono text-xs transition flex items-center gap-3 hover:opacity-90"
      style={{
        color: danger ? '#f87171' : theme.fg,
        backgroundColor: 'transparent',
      }}
    >
      <span className="w-4 text-center opacity-70">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function AboutModal({ onClose, theme }: { onClose: () => void; theme: ThemeConfig }) {
  const { t } = useTranslation();
  const version = '3.0.0';
  const links: { label: string; href: string }[] = [
    { label: 'mh3n.com', href: 'https://mh3n.com' },
    { label: 'dahgan.com', href: 'https://dahgan.com' },
    { label: 'parsegan.com', href: 'https://parsegan.com' },
    { label: 'report@mh3n.com', href: 'mailto:report@mh3n.com' },
    { label: 'github.com/mh3nj/arke', href: 'https://github.com/mh3nj/arke' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 32, stiffness: 320 }}
        className="w-full sm:max-w-lg border rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto"
        style={{
          backgroundColor: theme.bg,
          color: theme.fg,
          borderColor: theme.line,
        }}
        role="dialog"
        aria-label={t('app.about.title')}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: theme.line, backgroundColor: theme.bg2 }}
        >
          <span className="font-mono text-xs tracking-widest" style={{ color: theme.fgMuted }}>
            {t('app.about.title')}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('app.about.close')}
            className="w-7 h-7 flex items-center justify-center rounded-full border text-sm transition"
            style={{ borderColor: theme.line, color: theme.fgMuted }}
          >
            ✕
          </button>
        </div>

        <div
          className="px-6 py-7 flex flex-col items-center gap-2 border-b text-center"
          style={{ borderColor: theme.line }}
        >
          <div
            className="w-16 h-16 rounded-2xl border flex items-center justify-center mb-1 shadow-inner"
            style={{ backgroundColor: theme.bg2, borderColor: theme.line }}
          >
            <img src="/logo-mark.svg" alt="ARK-E" className="w-9 h-9 object-contain" />
          </div>
          <span className="font-mono text-sm tracking-widest font-bold">ARK-E</span>
          <span className="font-mono text-[11px]" style={{ color: theme.accent }}>
            v{version}
          </span>
          <p className="font-mono text-[11px]" style={{ color: theme.fgMuted }}>
            {t('app.tagline')}
          </p>
          <div className="w-full h-px my-2" style={{ backgroundColor: theme.line }} />
          <p dir="ltr" className="font-mono text-xs leading-relaxed max-w-md" style={{ color: theme.fgMuted }}>
            {t('app.about.attribution')}
          </p>
          <p dir="ltr" className="font-mono text-xs leading-relaxed max-w-md mt-2" style={{ color: theme.fgMuted }}>
            {t('app.about.report')}
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-3">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target={l.href.startsWith('mailto:') ? undefined : '_blank'}
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full border font-mono text-[11px] transition hover:opacity-80"
                style={{ borderColor: theme.line, color: theme.fg }}
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>

        <div className="px-6 py-5 flex flex-col gap-3 font-mono text-xs">
          <div className="flex justify-between items-center" style={{ color: theme.fgMuted }}>
            <span>{t('app.about.developer')}</span>
            <a
              href="https://mh3n.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              style={{ color: theme.fg }}
            >
              Mohsen Jafari · mh3n.com
            </a>
          </div>
          <div className="flex justify-between items-center" style={{ color: theme.fgMuted }}>
            <span>{t('app.about.sponsoredBy')}</span>
            <a
              href="https://dahgan.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              style={{ color: theme.fg }}
            >
              dahgan.com
            </a>
          </div>
          <div className="flex justify-between items-center" style={{ color: theme.fgMuted }}>
            <span>{t('app.about.logoDesign')}</span>
            <a
              href="https://parsegan.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              style={{ color: theme.fg }}
            >
              parsegan.com
            </a>
          </div>
          <div className="flex justify-between items-center" style={{ color: theme.fgMuted }}>
            <span>{t('app.about.repository')}</span>
            <a
              href="https://github.com/mh3nj/arke"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              style={{ color: theme.fg }}
            >
              github.com/mh3nj/arke
            </a>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full font-mono text-xs border transition hover:opacity-80"
              style={{ borderColor: theme.line, color: theme.fg }}
            >
              {t('app.about.close')}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Header({
  stage,
  onBack,
  onMenu,
  theme,
}: {
  stage: string;
  onBack: () => void;
  onMenu: () => void;
  theme: ThemeConfig;
}) {
  const showBack = stage === 'memory';
  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-12 flex items-center px-4 backdrop-blur-md border-b"
      style={{
        backgroundColor: `${theme.bg}cc`,
        borderColor: theme.line,
        color: theme.fg,
      }}
    >
      <div className="flex items-center gap-2 w-16">
        {showBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Constellation"
            className="flex items-center gap-1.5 font-mono text-xs transition hover:opacity-80"
            style={{ color: theme.fgMuted }}
          >
            ←
          </button>
        )}
      </div>
      <div className="flex-1 flex items-center justify-center gap-2 font-mono text-xs tracking-widest">
        <img src="/logo-mark.svg" alt="" className="w-4 h-4 object-contain" />
        <span>ARK-E</span>
      </div>
      <div className="w-16 flex justify-end">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open Menu"
          className="w-8 h-8 flex flex-col items-center justify-center gap-1 rounded-lg border transition"
          style={{ backgroundColor: theme.bg2, borderColor: theme.line }}
        >
          <span className="block w-4 h-px" style={{ backgroundColor: theme.fg }} />
          <span className="block w-4 h-px" style={{ backgroundColor: theme.fg }} />
          <span className="block w-4 h-px" style={{ backgroundColor: theme.fg }} />
        </button>
      </div>
    </header>
  );
}

export default function App() {
  const { t, i18n } = useTranslation();
  const {
    memories,
    isLoading,
    hasMemories,
    addMemory,
    updateMemory,
    deleteMemory,
    addReply,
    editReply,
    deleteReply,
    incrementViews,
    exportArchiveAsZip,
    importArchiveFromZip,
    buildArchiveBlob,
    importArchiveBlob,
    resetArchive,
  } = useArkE();

  const initialStage =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
      ? 'constellation'
      : 'landing';

  const [stage, setStage] = useState<'landing' | 'constellation' | 'memory'>(initialStage);
  const [currentMemoryId, setCurrentMemoryId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showGift, setShowGift] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showThemeStudio, setShowThemeStudio] = useState(false);
  const [showSync, setShowSync] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [activeTheme, setActiveTheme] = useState<ThemeConfig>(() => loadSavedThemeState().activeTheme);

  const currentMemory = useMemo(
    () => memories.find((m) => m.id === currentMemoryId) || null,
    [memories, currentMemoryId]
  );

  useEffect(() => {
    applyThemeToDocument(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    const onSynced = (ev: Event) => {
      setActiveTheme(loadSavedThemeState().activeTheme);
      const lang = (ev as CustomEvent<{ language?: string }>).detail?.language;
      if (lang && lang !== i18n.language) void i18n.changeLanguage(lang);
    };
    window.addEventListener('arke-sync', onSynced);
    return () => window.removeEventListener('arke-sync', onSynced);
  }, [i18n]);

  const applyTheme = useCallback((th: ThemeConfig, persistSelection: boolean) => {
    setActiveTheme(th);
    applyThemeToDocument(th);
    if (persistSelection) {
      try {
        localStorage.setItem(STORAGE_ACTIVE_THEME_ID, th.id);
        localStorage.setItem(STORAGE_ACTIVE_THEME, JSON.stringify(th));
      } catch {
        // ignore storage quota errors
      }
    }
  }, []);

  const toast = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    const id = generateId();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4000);
  }, []);

  const handleSelectMemory = useCallback(
    (memory: Memory) => {
      setCurrentMemoryId(memory.id);
      setStage('memory');
      incrementViews(memory.id);
    },
    [incrementViews]
  );

  const handleAddMemory = useCallback(
    async (data: {
      photoUrl: string;
      thumbnailUrl: string;
      story: string;
      mood: string;
      location?: { name: string; lat?: number; lng?: number };
    }) => {
      try {
        await addMemory({
          photoUrl: data.photoUrl,
          thumbnailUrl: data.thumbnailUrl || data.photoUrl,
          story: data.story,
          mood: data.mood,
          location: data.location
            ? { name: data.location.name, lat: data.location.lat ?? 0, lng: data.location.lng ?? 0 }
            : undefined,
        });
        setShowAddModal(false);
        toast(t('app.toasts.memorySaved'));
      } catch (err: unknown) {
        const errorObj = err as Error;
        toast(errorObj?.message || 'Failed to save', 'err');
      }
    },
    [addMemory, toast, t]
  );

  const handleDeleteMemory = useCallback(
    async (id: string) => {
      try {
        await deleteMemory(id);
        setStage('constellation');
        setCurrentMemoryId(null);
        toast(t('app.toasts.memoryForgotten'));
      } catch (err: unknown) {
        const errorObj = err as Error;
        toast(errorObj?.message || 'Failed to delete', 'err');
      }
    },
    [deleteMemory, toast, t]
  );

  const handleExport = useCallback(async () => {
    try {
      await exportArchiveAsZip();
      toast(t('app.toasts.archiveExported'));
    } catch (err: unknown) {
      const errorObj = err as Error;
      toast(t('app.toasts.exportFailed', { error: errorObj?.message || 'unknown' }), 'err');
    }
  }, [exportArchiveAsZip, toast, t]);

  const handleImport = useCallback(
    async (file: File) => {
      try {
        await importArchiveFromZip(file);
        toast(t('app.toasts.archiveImported'));
      } catch (err: unknown) {
        const errorObj = err as Error;
        toast(t('app.toasts.importFailed', { error: errorObj?.message || 'invalid zip' }), 'err');
      }
    },
    [importArchiveFromZip, toast, t]
  );

  const handleGenerateGift = useCallback(() => {
    toast(t('app.toasts.giftGenerated'));
  }, [toast, t]);

  useEffect(() => {
    const isRtl = ['fa', 'ar'].includes(i18n.language);
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center font-mono text-xs text-white/50 tracking-widest animate-pulse">
        {t('app.loading')}
      </div>
    );
  }

  return (
    <Suspense fallback={<ViewLoading />}>
      <div
        className="fixed inset-0 overflow-hidden select-none"
        style={{
          backgroundColor: activeTheme.bg,
          color: activeTheme.fg,
        }}
        data-theme-id={activeTheme.id}
      >
        <ToastBar toasts={toasts} remove={(id) => setToasts((x) => x.filter((y) => y.id !== id))} />

        {stage !== 'landing' && (
          <Header
            stage={stage}
            theme={activeTheme}
            onBack={() => {
              setStage('constellation');
              setCurrentMemoryId(null);
            }}
            onMenu={() => setShowMenu(true)}
          />
        )}

        <AnimatePresence mode="wait">
          {stage === 'landing' && (
            <motion.div
              key="landing"
              className="fixed inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <MemoryLanding
                hasMemories={hasMemories}
                memories={memories}
                theme={activeTheme}
                onEnter={() => setStage('constellation')}
              />
              <button
                type="button"
                onClick={() => setShowMenu(true)}
                aria-label="Open Menu"
                className="fixed top-4 right-4 z-20 w-8 h-8 flex flex-col items-center justify-center gap-1 rounded-lg bg-black/30 hover:bg-black/50 backdrop-blur transition"
              >
                <span className="block w-4 h-px bg-white/50" />
                <span className="block w-4 h-px bg-white/50" />
                <span className="block w-4 h-px bg-white/50" />
              </button>
            </motion.div>
          )}

          {stage === 'constellation' && (
            <motion.div
              key="constellation"
              className="fixed inset-0 pt-12"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Suspense fallback={<ViewLoading />}>
                <MemoryConstellation
                  memories={memories}
                  onMemorySelect={handleSelectMemory}
                  onAddMemory={() => setShowAddModal(true)}
                />
              </Suspense>
            </motion.div>
          )}

          {stage === 'memory' && currentMemory && (
            <motion.div
              key={`memory-${currentMemory.id}`}
              className="fixed inset-0 pt-12"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              <MemoryView
                memory={currentMemory}
                onUpdate={(id, updates) => updateMemory(id, updates)}
                onDelete={handleDeleteMemory}
                onAddReply={(memId, data) => addReply(memId, data)}
                onEditReply={(memId, repId, updates) => editReply(memId, repId, updates)}
                onDeleteReply={(memId, repId) => deleteReply(memId, repId)}
                onToast={toast}
                onOpenGift={() => setShowGift(true)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showAddModal && (
            <AddMemoryModal onAdd={handleAddMemory} onClose={() => setShowAddModal(false)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showGift && currentMemory && (
            <Suspense fallback={<ViewLoading />}>
              <TheGift
                memory={currentMemory}
                onClose={() => setShowGift(false)}
                onGenerate={handleGenerateGift}
              />
            </Suspense>
          )}
        </AnimatePresence>

        <MenuDrawer
          isOpen={showMenu}
          onClose={() => setShowMenu(false)}
          onAddMemory={() => setShowAddModal(true)}
          onExport={handleExport}
          onImport={handleImport}
          onSync={() => setShowSync(true)}
          onBackToLanding={() => {
            setStage('landing');
            setCurrentMemoryId(null);
          }}
          onReset={resetArchive}
          onAbout={() => setShowAbout(true)}
          onOpenThemeStudio={() => setShowThemeStudio(true)}
          hasMemories={hasMemories}
          theme={activeTheme}
        />

        <AnimatePresence>
          {showAbout && <AboutModal onClose={() => setShowAbout(false)} theme={activeTheme} />}
        </AnimatePresence>

        <AnimatePresence>
          {showSync && (
            <SyncModal
              onClose={() => setShowSync(false)}
              theme={activeTheme}
              buildArchive={buildArchiveBlob}
              importArchive={importArchiveBlob}
              onSynced={() => toast(t('app.toasts.syncDone'))}
            />
          )}
        </AnimatePresence>

        <ThemeStudio
          isOpen={showThemeStudio}
          onClose={() => setShowThemeStudio(false)}
          currentThemeId={activeTheme.id}
          onApplyTheme={applyTheme}
          onToast={toast}
        />
      </div>
    </Suspense>
  );
}
