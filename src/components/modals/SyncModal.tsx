// src/components/modals/SyncModal.tsx
// Hot Sync over the local network. The web app is always the client: a
// desktop or Android device starts sharing and shows an address and a
// 6-digit code. This modal pulls that device's archive, merges it into the
// local archive, then pushes the merged archive back so both sides match.
// A known device with the same archive stamp is skipped (no data moves).

import { motion } from 'framer-motion';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Memory } from '../../types';
import type { ThemeConfig } from '../../utils/themes';

interface SyncModalProps {
  onClose: () => void;
  theme: ThemeConfig;
  buildArchive: (list?: Memory[], options?: { useThumbnails?: boolean }) => Promise<Blob>;
  importArchive: (data: Blob | ArrayBuffer | Uint8Array) => Promise<Memory[]>;
  onSynced: (count: number) => void;
}

interface SyncRecord {
  address: string;
  code: string;
  name?: string;
  stamp?: string;
  count: number;
  lastSyncAt: string;
}

const HISTORY_KEY = 'arke-sync-history';
const SMALL_KEY = 'arke-sync-small-photos';

function readHistory(): SyncRecord[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(raw) ? (raw as SyncRecord[]).filter((r) => r && typeof r.address === 'string') : [];
  } catch {
    return [];
  }
}

function writeHistory(list: SyncRecord[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    // ignore storage errors
  }
}

function readSmallPhotos(): boolean {
  try {
    return localStorage.getItem(SMALL_KEY) === '1';
  } catch {
    return false;
  }
}

function normalizeBase(raw: string): string {
  let s = raw.trim();
  if (!/^https?:\/\//i.test(s)) s = `http://${s}`;
  s = s.replace(/\/+$/, '');
  const withoutScheme = s.replace(/^https?:\/\//i, '');
  if (!/:(\d+)(\/|$)/.test(withoutScheme)) s = `${s}:47821`;
  return s;
}

export function SyncModal({ onClose, theme, buildArchive, importArchive, onSynced }: SyncModalProps) {
  const { t } = useTranslation();
  const [history, setHistory] = useState<SyncRecord[]>(() => readHistory());
  const [address, setAddress] = useState(() => readHistory()[0]?.address || '');
  const [code, setCode] = useState(() => readHistory()[0]?.code || '');
  const [smallPhotos, setSmallPhotos] = useState(() => readSmallPhotos());
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const last = history[0];

  const toggleSmall = () => {
    const next = !smallPhotos;
    setSmallPhotos(next);
    try {
      localStorage.setItem(SMALL_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const saveRecord = (record: SyncRecord) => {
    const next = [record, ...history.filter((h) => h.address !== record.address)].slice(0, 8);
    writeHistory(next);
    setHistory(next);
  };

  const handleSync = async () => {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const base = normalizeBase(address);
      const pairCode = code.trim();
      if (!pairCode) throw new Error(t('app.sync.codeLabel'));
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 120000);
      let stamp = '';
      let deviceName = '';
      try {
        // Read the host stamp first so a known, unchanged device moves no data.
        try {
          const infoCtrl = new AbortController();
          const infoTimer = window.setTimeout(() => infoCtrl.abort(), 4000);
          try {
            const infoRes = await fetch(`${base}/arke/info`, { signal: infoCtrl.signal });
            if (infoRes.ok) {
              const info = (await infoRes.json()) as { stamp?: string; name?: string };
              stamp = typeof info.stamp === 'string' ? info.stamp : '';
              deviceName = typeof info.name === 'string' ? info.name : '';
            }
          } finally {
            window.clearTimeout(infoTimer);
          }
        } catch {
          stamp = '';
        }
        const known = history.find((h) => h.address === base);
        if (stamp && known && known.stamp === stamp && known.code === pairCode) {
          saveRecord({ ...known, lastSyncAt: new Date().toISOString() });
          setStatus({ kind: 'ok', text: t('app.sync.upToDate') });
          onSynced(known.count);
          return;
        }

        const pull = await fetch(`${base}/arke/archive`, {
          headers: { 'X-Arke-Code': pairCode },
          signal: ctrl.signal,
        });
        if (pull.status === 403) throw new Error(t('app.sync.badCode'));
        if (!pull.ok) throw new Error(`HTTP ${pull.status}`);
        const merged = await importArchive(await pull.arrayBuffer());
        const outBlob = await buildArchive(merged, { useThumbnails: smallPhotos });
        const push = await fetch(`${base}/arke/archive`, {
          method: 'POST',
          headers: { 'X-Arke-Code': pairCode, 'Content-Type': 'application/zip' },
          body: outBlob,
          signal: ctrl.signal,
        });
        if (!push.ok) throw new Error(`HTTP ${push.status}`);
        try {
          const infoRes = await fetch(`${base}/arke/info`, { signal: ctrl.signal });
          if (infoRes.ok) {
            const info = (await infoRes.json()) as { stamp?: string; name?: string };
            if (typeof info.stamp === 'string') stamp = info.stamp;
            if (typeof info.name === 'string' && info.name) deviceName = info.name;
          }
        } catch {
          // stamp is optional
        }
      } finally {
        window.clearTimeout(timer);
      }
      const newCount = await refreshCount();
      saveRecord({ address: base, code: pairCode, name: deviceName, stamp, count: newCount, lastSyncAt: new Date().toISOString() });
      setStatus({ kind: 'ok', text: t('app.sync.done', { count: newCount }) });
      onSynced(newCount);
    } catch (err: unknown) {
      const errorObj = err as Error;
      const msg = errorObj?.name === 'AbortError' ? 'timeout' : errorObj?.message || 'unknown error';
      setStatus({ kind: 'err', text: t('app.sync.failed', { error: msg }) });
    } finally {
      setBusy(false);
    }
  };

  const refreshCount = async (): Promise<number> => {
    try {
      const raw = localStorage.getItem('arke-archive');
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { memories?: unknown[] };
      return Array.isArray(parsed.memories) ? parsed.memories.length : 0;
    } catch {
      return 0;
    }
  };

  const inputStyle = {
    backgroundColor: theme.bg2,
    borderColor: theme.line,
    color: theme.fg,
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        className="w-full max-w-md rounded-2xl border p-6"
        style={{ backgroundColor: theme.bg, borderColor: theme.line }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-mono text-sm tracking-widest" style={{ color: theme.fg }}>
              {t('app.sync.title')}
            </h2>
            <p className="mt-2 text-xs font-mono leading-relaxed" style={{ color: theme.fgMuted }}>
              {t('app.sync.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full border text-xs shrink-0"
            style={{ borderColor: theme.line, color: theme.fgMuted }}
            aria-label={t('app.sync.close')}
          >
            ✕
          </button>
        </div>

        <label className="block mb-3">
          <span className="block font-mono text-[10px] tracking-widest mb-1.5" style={{ color: theme.fgMuted }}>
            {t('app.sync.addressLabel')}
          </span>
          <input
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t('app.sync.addressPlaceholder')}
            className="w-full rounded-xl border px-3 py-2.5 font-mono text-xs outline-none"
            style={inputStyle}
          />
        </label>

        <label className="block mb-3">
          <span className="block font-mono text-[10px] tracking-widest mb-1.5" style={{ color: theme.fgMuted }}>
            {t('app.sync.codeLabel')}
          </span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t('app.sync.codePlaceholder')}
            className="w-full rounded-xl border px-3 py-2.5 font-mono text-xs outline-none"
            style={inputStyle}
          />
        </label>

        <button
          type="button"
          onClick={toggleSmall}
          className="flex items-center gap-2 mb-4 font-mono text-[11px]"
          style={{ color: theme.fgMuted }}
          aria-pressed={smallPhotos}
        >
          <span
            className="inline-flex w-4 h-4 items-center justify-center rounded border text-[10px]"
            style={{ borderColor: theme.line, color: theme.accent }}
          >
            {smallPhotos ? '✓' : ''}
          </span>
          {t('app.sync.smallPhotos')}
        </button>

        {last && (
          <p className="text-[11px] font-mono leading-relaxed mb-2" style={{ color: theme.fgMuted }}>
            {t('app.sync.lastSync', { time: new Date(last.lastSyncAt).toLocaleString() })}
            {last.name ? ` · ${last.name}` : ''}
          </p>
        )}

        <p className="text-[11px] font-mono leading-relaxed mb-4" style={{ color: theme.fgMuted }}>
          {t('app.sync.hostHint')}
        </p>

        {status && (
          <p
            className="text-xs font-mono mb-4 leading-relaxed"
            style={{ color: status.kind === 'ok' ? theme.accent : '#f87171' }}
          >
            {status.text}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border font-mono text-xs"
            style={{ borderColor: theme.line, color: theme.fgMuted }}
          >
            {t('app.sync.close')}
          </button>
          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={busy || !address.trim() || !code.trim()}
            className="px-4 py-2.5 rounded-xl border font-mono text-xs disabled:opacity-40"
            style={{ borderColor: theme.accent, color: theme.accent, backgroundColor: 'transparent' }}
          >
            {busy ? t('app.sync.syncing') : t('app.sync.syncNow')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
