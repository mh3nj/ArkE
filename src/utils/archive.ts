// src/utils/archive.ts
// One archive format for web, Flutter and desktop:
//   memories.json  { version, memories: [...], createdAt, updatedAt }
//   images/        every photo, thumbnail and reply image
//   moods.json     custom moods
//   themes.json    { activeThemeId, overrides, customThemes }
//   settings.json  { language }
// Import accepts this format and the older formats (bare memories array,
// data-URL photos, media/ entries, images/ entries).

import JSZip from 'jszip';
import { DEFAULT_MOODS, type LinkPreview, type Memory, type MoodDefinition, type Reply } from '../types';
import {
  mergeAllThemes,
  readJsonStorage,
  STORAGE_ACTIVE_THEME,
  STORAGE_ACTIVE_THEME_ID,
  STORAGE_CUSTOM_THEMES,
  STORAGE_OVERRIDDEN_PRESETS,
  type ThemeConfig,
} from './themes';

export const ARCHIVE_VERSION = '2.0.0';
export const CUSTOM_MOODS_KEY = 'ark-e-custom-moods';
export const LANGUAGE_KEY = 'i18nextLng';
export const TOMBSTONES_KEY = 'arke-tombstones';

export interface Tombstones {
  memories: { id: string; deletedAt: string }[];
  replies: { memoryId: string; replyId: string; deletedAt: string }[];
}

export function readLocalTombstones(): Tombstones {
  const raw = readJsonStorage<Partial<Tombstones>>(TOMBSTONES_KEY, {});
  return {
    memories: Array.isArray(raw.memories) ? raw.memories.filter((t) => t && typeof t.id === 'string' && typeof t.deletedAt === 'string') : [],
    replies: Array.isArray(raw.replies) ? raw.replies.filter((t) => t && typeof t.memoryId === 'string' && typeof t.replyId === 'string' && typeof t.deletedAt === 'string') : [],
  };
}

function writeLocalTombstones(t: Tombstones): void {
  try {
    localStorage.setItem(TOMBSTONES_KEY, JSON.stringify(t));
  } catch {
    // ignore storage errors
  }
}

function mergeTombstones(a: Tombstones, b: Tombstones | null | undefined): Tombstones {
  const mem = new Map<string, string>();
  const rep = new Map<string, string>();
  for (const t of [...a.memories, ...(b?.memories || [])]) {
    const id = String(t.id || '');
    if (!id) continue;
    const prev = mem.get(id);
    if (!prev || stampOf(t.deletedAt) > stampOf(prev)) mem.set(id, t.deletedAt);
  }
  for (const t of [...a.replies, ...(b?.replies || [])]) {
    const key = `${t.memoryId}\u0001${t.replyId}`;
    if (!t.memoryId || !t.replyId) continue;
    const prev = rep.get(key);
    if (!prev || stampOf(t.deletedAt) > stampOf(prev)) rep.set(key, t.deletedAt);
  }
  return {
    memories: [...mem.entries()].map(([id, deletedAt]) => ({ id, deletedAt })),
    replies: [...rep.entries()].map(([key, deletedAt]) => {
      const [memoryId, replyId] = key.split('\u0001');
      return { memoryId, replyId, deletedAt };
    }),
  };
}

export function addMemoryTombstone(id: string): void {
  const cur = readLocalTombstones();
  writeLocalTombstones(mergeTombstones(cur, { memories: [{ id, deletedAt: new Date().toISOString() }], replies: [] }));
}

export function addReplyTombstones(memoryId: string, replyIds: string[]): void {
  if (!replyIds.length) return;
  const now = new Date().toISOString();
  const cur = readLocalTombstones();
  writeLocalTombstones(
    mergeTombstones(cur, { memories: [], replies: replyIds.map((replyId) => ({ memoryId, replyId, deletedAt: now })) })
  );
}

export function clearLocalTombstones(): void {
  try {
    localStorage.removeItem(TOMBSTONES_KEY);
  } catch {
    // ignore
  }
}

function applyTombstones(memories: Memory[], tombs: Tombstones): Memory[] {
  const memDel = new Map(tombs.memories.map((t) => [t.id, stampOf(t.deletedAt)]));
  const repDel = new Map(tombs.replies.map((t) => [`${t.memoryId}\u0001${t.replyId}`, stampOf(t.deletedAt)]));
  const out: Memory[] = [];
  for (const m of memories) {
    const md = memDel.get(m.id);
    if (md !== undefined && md >= memoryStamp(m)) continue;
    const replies = m.replies.filter((r) => {
      const rd = repDel.get(`${m.id}\u0001${r.id}`);
      const delAt = rd !== undefined ? rd : md;
      return delAt === undefined || delAt < replyStamp(r);
    });
    out.push({ ...m, replies });
  }
  return out;
}

const FALLBACK_PHOTO =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export interface ThemesBundle {
  activeThemeId: string;
  overrides: Record<string, ThemeConfig>;
  customThemes: ThemeConfig[];
}

export interface ArchiveMeta {
  customMoods: MoodDefinition[];
  themes: ThemesBundle | null;
  language?: string;
  tombstones?: Tombstones | null;
}

interface RawArchiveMemory {
  id?: string;
  photoUrl?: string;
  thumbnailUrl?: string;
  photo?: string;
  thumbnail?: string;
  story?: string;
  mood?: string;
  location?: { name?: string; lat?: number; lng?: number };
  replies?: RawArchiveReply[];
  dateAdded?: string;
  timesViewed?: number;
  lastViewed?: string;
}

interface RawArchiveReply {
  id?: string;
  content?: string;
  timestamp?: string;
  layer?: number;
  parentReplyId?: string;
  images?: string[];
  links?: LinkPreview[];
}

function mimeForExt(ext: string): string {
  const e = ext.toLowerCase();
  if (e === 'jpg' || e === 'jpeg') return 'image/jpeg';
  if (e === 'webp') return 'image/webp';
  if (e === 'gif') return 'image/gif';
  return 'image/png';
}

function extForMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpeg';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  return 'png';
}

function extForPath(path: string): string {
  const clean = path.split('?')[0];
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? clean.slice(dot + 1).toLowerCase() : 'png';
}

function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  if (!dataUrl.startsWith('data:')) return null;
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return null;
  const header = dataUrl.slice(5, comma);
  if (!header.includes('base64')) return null;
  return { mime: header.split(';')[0] || 'image/png', base64: dataUrl.slice(comma + 1) };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function readLocalCustomMoods(): MoodDefinition[] {
  return readJsonStorage<MoodDefinition[]>(CUSTOM_MOODS_KEY, []);
}

export function readLocalThemesBundle(): ThemesBundle {
  let activeThemeId = '';
  try {
    activeThemeId = localStorage.getItem(STORAGE_ACTIVE_THEME_ID) || '';
  } catch {
    activeThemeId = '';
  }
  return {
    activeThemeId,
    overrides: readJsonStorage<Record<string, ThemeConfig>>(STORAGE_OVERRIDDEN_PRESETS, {}),
    customThemes: readJsonStorage<ThemeConfig[]>(STORAGE_CUSTOM_THEMES, []),
  };
}

/** Builds the shared archive. Every memory, reply and theme is included. */
export async function buildArchiveZip(memories: Memory[], options?: { useThumbnails?: boolean }): Promise<Blob> {
  const useThumbnails = !!options?.useThumbnails;
  const zip = new JSZip();
  const images = zip.folder('images');
  if (!images) throw new Error('Cannot create images folder');

  const addImage = (dataUrl: string, baseName: string): string | null => {
    const parsed = parseDataUrl(dataUrl);
    if (!parsed) return null;
    const ext = extForMime(parsed.mime);
    const path = `images/${baseName}.${ext}`;
    images.file(`${baseName}.${ext}`, parsed.base64, { base64: true });
    return path;
  };

  const outMemories: Record<string, unknown>[] = [];
  for (const m of memories) {
    const mem: Record<string, unknown> = {
      id: m.id,
      story: m.story,
      mood: m.mood,
      dateAdded: m.dateAdded instanceof Date ? m.dateAdded.toISOString() : String(m.dateAdded),
      timesViewed: m.timesViewed || 0,
    };
    if (m.lastViewed) {
      mem.lastViewed = m.lastViewed instanceof Date ? m.lastViewed.toISOString() : String(m.lastViewed);
    }
    if (m.location) mem.location = m.location;

    const photoSrc = useThumbnails && m.thumbnailUrl ? m.thumbnailUrl : m.photoUrl;
    const photoPath = photoSrc ? addImage(photoSrc, `${m.id}_photo`) : null;
    if (photoPath) mem.photo = photoPath;
    else if (photoSrc && !photoSrc.startsWith('data:')) mem.photoUrl = photoSrc;

    if (useThumbnails) {
      if (photoPath) mem.thumbnail = photoPath;
    } else if (m.thumbnailUrl && m.thumbnailUrl !== m.photoUrl) {
      const thumbPath = addImage(m.thumbnailUrl, `${m.id}_thumb`);
      if (thumbPath) mem.thumbnail = thumbPath;
      else if (m.thumbnailUrl && !m.thumbnailUrl.startsWith('data:')) mem.thumbnailUrl = m.thumbnailUrl;
    } else if (photoPath) {
      mem.thumbnail = photoPath;
    }

    const outReplies: Record<string, unknown>[] = [];
    for (const r of m.replies) {
      const rep: Record<string, unknown> = {
        id: r.id,
        content: r.content,
        timestamp: r.timestamp instanceof Date ? r.timestamp.toISOString() : String(r.timestamp),
        layer: r.layer || 0,
      };
      if (r.parentReplyId) rep.parentReplyId = r.parentReplyId;
      if (r.links && r.links.length) rep.links = r.links;
      const replyImages: string[] = [];
      const rImgs = r.images || [];
      for (let idx = 0; idx < rImgs.length; idx += 1) {
        const img = rImgs[idx];
        if (typeof img !== 'string') continue;
        if (img.startsWith('data:')) {
          const p = addImage(img, `${m.id}_reply_${r.id}_${idx}`);
          if (p) replyImages.push(p);
        } else {
          replyImages.push(img);
        }
      }
      if (replyImages.length) rep.images = replyImages;
      outReplies.push(rep);
    }
    mem.replies = outReplies;
    outMemories.push(mem);
  }

  const now = new Date().toISOString();
  zip.file(
    'memories.json',
    JSON.stringify({ version: ARCHIVE_VERSION, memories: outMemories, createdAt: now, updatedAt: now }, null, 2)
  );
  zip.file('moods.json', JSON.stringify(readLocalCustomMoods(), null, 2));
  zip.file('themes.json', JSON.stringify(readLocalThemesBundle(), null, 2));
  zip.file('settings.json', JSON.stringify({ language: readLanguage() }, null, 2));
  zip.file('deleted.json', JSON.stringify(readLocalTombstones(), null, 2));
  return zip.generateAsync({ type: 'blob' });
}

function readLanguage(): string {
  try {
    return localStorage.getItem(LANGUAGE_KEY) || 'en';
  } catch {
    return 'en';
  }
}

function stampOf(v: unknown): number {
  if (!v) return 0;
  const t = new Date(v as string).getTime();
  return Number.isFinite(t) ? t : 0;
}

function memoryStamp(m: Memory): number {
  return stampOf(m.lastViewed) || stampOf(m.dateAdded);
}

function replyStamp(r: Reply): number {
  return stampOf(r.timestamp);
}

function stablePick(localText: string, incomingText: string): boolean {
  // Deterministic tie-break so two-way sync converges on both devices.
  return incomingText > localText;
}

function mergeReplies(localReplies: Reply[], incomingReplies: Reply[], incomingWins: boolean): Reply[] {
  const out: Reply[] = localReplies.map((r) => ({
    ...r,
    images: r.images ? [...r.images] : [],
    links: r.links ? [...r.links] : [],
  }));
  const byId = new Map<string, Reply>(out.map((r) => [r.id, r]));
  for (const inc of incomingReplies) {
    const cur = byId.get(inc.id);
    if (!cur) {
      out.push(inc);
      byId.set(inc.id, inc);
      continue;
    }
    const curText = JSON.stringify({ ...cur, timestamp: cur.timestamp instanceof Date ? cur.timestamp.toISOString() : cur.timestamp });
    const incText = JSON.stringify({ ...inc, timestamp: inc.timestamp instanceof Date ? inc.timestamp.toISOString() : inc.timestamp });
    const takeIncoming = incomingWins ? true : replyStamp(inc) !== replyStamp(cur) ? replyStamp(inc) > replyStamp(cur) : stablePick(curText, incText);
    if (takeIncoming) {
      const idx = out.findIndex((r) => r.id === inc.id);
      if (idx >= 0) out[idx] = inc;
      byId.set(inc.id, inc);
    }
  }
  return out;
}

function mergeMemories(local: Memory[], incoming: Memory[]): { memories: Memory[]; added: number; updated: number } {
  const out = [...local];
  const index = new Map(out.map((m, i) => [m.id, i]));
  let added = 0;
  let updated = 0;

  for (const inc of incoming) {
    const i = index.get(inc.id);
    if (i === undefined) {
      out.push(inc);
      index.set(inc.id, out.length - 1);
      added += 1;
      continue;
    }
    const cur = out[i];
    const incStamp = memoryStamp(inc);
    const curStamp = memoryStamp(cur);
    let incomingWins: boolean;
    if (incStamp !== curStamp) {
      incomingWins = incStamp > curStamp;
    } else {
      const core = (m: Memory) => JSON.stringify({ story: m.story, mood: m.mood, location: m.location, photoUrl: m.photoUrl, replies: m.replies.map((r) => r.id) });
      incomingWins = stablePick(core(cur), core(inc));
    }
    const base = incomingWins ? inc : cur;
    const other = incomingWins ? cur : inc;
    const merged: Memory = {
      ...base,
      timesViewed: Math.max(cur.timesViewed || 0, inc.timesViewed || 0),
      lastViewed:
        stampOf(inc.lastViewed) > stampOf(cur.lastViewed)
          ? inc.lastViewed
          : cur.lastViewed ?? inc.lastViewed,
      replies: mergeReplies(cur.replies, inc.replies, incomingWins),
      photoUrl: base.photoUrl || other.photoUrl,
      thumbnailUrl: base.thumbnailUrl || other.thumbnailUrl || base.photoUrl,
    };
    out[i] = merged;
    updated += 1;
  }
  return { memories: out, added, updated };
}

function extCandidates(baseName: string): string[] {
  return ['png', 'jpeg', 'jpg', 'webp', 'gif'].map((e) => `${baseName}.${e}`);
}

async function findZipEntry(zip: JSZip, path: string | undefined, fallbackBase?: string): Promise<Uint8Array | null> {
  const tryNames: string[] = [];
  if (path) {
    tryNames.push(path);
    const base = path.split('/').pop();
    if (base) tryNames.push(`images/${base}`, `media/${base}`);
  }
  if (fallbackBase) {
    for (const cand of extCandidates(`images/${fallbackBase}`)) tryNames.push(cand);
    for (const cand of extCandidates(`media/${fallbackBase}`)) tryNames.push(cand);
  }
  for (const name of tryNames) {
    const entry = zip.file(name);
    if (entry) return entry.async('uint8array');
  }
  return null;
}

async function resolveImage(
  zip: JSZip,
  direct: string | undefined,
  path: string | undefined,
  fallbackBase: string,
): Promise<string> {
  if (direct && direct.startsWith('data:')) return direct;
  if (direct && /^https?:\/\//.test(direct)) return direct;
  const bytes = await findZipEntry(zip, path, fallbackBase);
  if (bytes) {
    const ext = path ? extForPath(path) : 'png';
    return `data:${mimeForExt(ext)};base64,${bytesToBase64(bytes)}`;
  }
  return '';
}

export interface ParsedArchive {
  memories: Memory[];
  meta: ArchiveMeta;
}

/** Parses an archive ZIP or raw memories JSON into memories and meta. */
export async function parseArchiveZip(data: Blob | ArrayBuffer | Uint8Array): Promise<ParsedArchive> {
  const zip = await JSZip.loadAsync(data);
  const jsonFile = zip.file('memories.json') || zip.file('archive.json') || zip.file('arke-archive.json');
  if (!jsonFile) throw new Error('No archive file found in ZIP');
  const text = await jsonFile.async('string');
  const parsed: unknown = JSON.parse(text);
  let rawMemories: RawArchiveMemory[] = [];
  if (Array.isArray(parsed)) rawMemories = parsed as RawArchiveMemory[];
  else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { memories?: unknown }).memories)) {
    rawMemories = (parsed as { memories: RawArchiveMemory[] }).memories;
  } else {
    throw new Error('Invalid archive JSON');
  }

  const memories: Memory[] = [];
  for (const raw of rawMemories) {
    const id = String(raw.id || '').trim();
    if (!id) continue;
    const photoUrl = await resolveImage(zip, raw.photoUrl, raw.photo, `${id}_photo`);
    let thumbnailUrl = raw.thumbnailUrl === raw.photoUrl && raw.photoUrl ? photoUrl : '';
    if (!thumbnailUrl) thumbnailUrl = await resolveImage(zip, raw.thumbnailUrl, raw.thumbnail, `${id}_thumb`);
    if (!thumbnailUrl) thumbnailUrl = photoUrl;

    const replies: Reply[] = [];
    const rawReplies = Array.isArray(raw.replies) ? raw.replies : [];
    for (const rr of rawReplies) {
      const rid = String(rr.id || '');
      if (!rid) continue;
      const images: string[] = [];
      const rawImages = Array.isArray(rr.images) ? rr.images : [];
      for (let idx = 0; idx < rawImages.length; idx += 1) {
        const img = rawImages[idx];
        const isPath = typeof img === 'string' && !img.startsWith('data:') && !/^https?:\/\//.test(img);
        const resolved = await resolveImage(zip, img, isPath ? img : undefined, `${id}_reply_${rid}_${idx}`);
        if (resolved) images.push(resolved);
      }
      replies.push({
        id: rid,
        content: String(rr.content || ''),
        timestamp: new Date(rr.timestamp || raw.dateAdded || Date.now()),
        layer: typeof rr.layer === 'number' ? rr.layer : 0,
        parentReplyId: rr.parentReplyId,
        images,
        links: Array.isArray(rr.links) ? rr.links : [],
      });
    }

    memories.push({
      id,
      photoUrl: photoUrl || FALLBACK_PHOTO,
      thumbnailUrl: thumbnailUrl || photoUrl || FALLBACK_PHOTO,
      story: String(raw.story || ''),
      mood: String(raw.mood || 'quiet-joy'),
      location: raw.location && raw.location.name ? {
        name: String(raw.location.name),
        lat: Number(raw.location.lat) || 0,
        lng: Number(raw.location.lng) || 0,
      } : undefined,
      replies,
      dateAdded: new Date(raw.dateAdded || Date.now()),
      timesViewed: typeof raw.timesViewed === 'number' ? raw.timesViewed : 0,
      lastViewed: raw.lastViewed ? new Date(raw.lastViewed) : undefined,
    });
  }

  let customMoods: MoodDefinition[] = [];
  const moodsFile = zip.file('moods.json');
  if (moodsFile) {
    try {
      const arr: unknown = JSON.parse(await moodsFile.async('string'));
      if (Array.isArray(arr)) {
        customMoods = (arr as MoodDefinition[]).filter((m) => m && typeof m.value === 'string' && m.value);
      }
    } catch {
      customMoods = [];
    }
  }

  let themes: ThemesBundle | null = null;
  const themesFile = zip.file('themes.json');
  if (themesFile) {
    try {
      const t: unknown = JSON.parse(await themesFile.async('string'));
      if (t && typeof t === 'object') {
        const obj = t as Partial<ThemesBundle>;
        themes = {
          activeThemeId: typeof obj.activeThemeId === 'string' ? obj.activeThemeId : '',
          overrides: obj.overrides && typeof obj.overrides === 'object' ? obj.overrides : {},
          customThemes: Array.isArray(obj.customThemes) ? obj.customThemes : [],
        };
      }
    } catch {
      themes = null;
    }
  }

  let language: string | undefined;
  const settingsFile = zip.file('settings.json');
  if (settingsFile) {
    try {
      const st: unknown = JSON.parse(await settingsFile.async('string'));
      if (st && typeof st === 'object' && typeof (st as { language?: unknown }).language === 'string') {
        language = (st as { language: string }).language;
      }
    } catch {
      language = undefined;
    }
  }

  let tombstones: Tombstones | null = null;
  const deletedFile = zip.file('deleted.json');
  if (deletedFile) {
    try {
      const d: unknown = JSON.parse(await deletedFile.async('string'));
      if (d && typeof d === 'object') {
        tombstones = mergeTombstones(
          { memories: [], replies: [] },
          {
            memories: Array.isArray((d as Tombstones).memories) ? (d as Tombstones).memories : [],
            replies: Array.isArray((d as Tombstones).replies) ? (d as Tombstones).replies : [],
          }
        );
      }
    } catch {
      tombstones = null;
    }
  }

  return { memories, meta: { customMoods, themes, language, tombstones } };
}

/** Writes moods/themes/language into local storage and tells the UI to refresh. */
export function applyArchiveMeta(meta: ArchiveMeta): void {
  try {
    if (meta.tombstones) {
      writeLocalTombstones(mergeTombstones(readLocalTombstones(), meta.tombstones));
    }
    if (meta.customMoods.length) {
      const cur = readLocalCustomMoods();
      const merged = new Map(cur.map((m) => [m.value, m]));
      for (const m of meta.customMoods) merged.set(m.value, m);
      localStorage.setItem(CUSTOM_MOODS_KEY, JSON.stringify([...merged.values()]));
    }
    if (meta.themes) {
      const cur = readLocalThemesBundle();
      const overrides = { ...cur.overrides };
      for (const [id, t] of Object.entries(meta.themes.overrides)) {
        const existing = overrides[id];
        if (!existing || stablePick(JSON.stringify(existing), JSON.stringify(t))) overrides[id] = t;
      }
      const custom = new Map(cur.customThemes.map((t) => [t.id, t]));
      for (const t of meta.themes.customThemes) {
        if (!t || typeof t.id !== 'string') continue;
        const existing = custom.get(t.id);
        if (!existing || stablePick(JSON.stringify(existing), JSON.stringify(t))) custom.set(t.id, t);
      }
      const customThemes = [...custom.values()];
      localStorage.setItem(STORAGE_OVERRIDDEN_PRESETS, JSON.stringify(overrides));
      localStorage.setItem(STORAGE_CUSTOM_THEMES, JSON.stringify(customThemes));
      let activeId = cur.activeThemeId;
      if (!activeId && meta.themes.activeThemeId) activeId = meta.themes.activeThemeId;
      const mergedAll = mergeAllThemes(overrides, customThemes);
      const active = mergedAll.find((t) => t.id === activeId) || mergedAll[0];
      if (active) {
        localStorage.setItem(STORAGE_ACTIVE_THEME_ID, active.id);
        localStorage.setItem(STORAGE_ACTIVE_THEME, JSON.stringify(active));
      }
    }
    if (meta.language) {
      try {
        localStorage.setItem(LANGUAGE_KEY, meta.language);
      } catch {
        // ignore
      }
    }
  } catch {
    // storage errors are not fatal for archive import
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('arke-sync', { detail: { language: meta.language } }));
  }
}

export function mergeArchiveTombstones(a: Tombstones, b: Tombstones | null | undefined): Tombstones {
  return mergeTombstones(a, b);
}

export function mergeArchiveMemories(
  local: Memory[],
  incoming: Memory[],
  tombstones?: Tombstones | null
): { memories: Memory[]; added: number; updated: number } {
  const merged = mergeMemories(local, incoming);
  if (!tombstones || (!tombstones.memories.length && !tombstones.replies.length)) return merged;
  const filtered = applyTombstones(merged.memories, tombstones);
  return { memories: filtered, added: merged.added, updated: merged.updated };
}

export function allMoodValues(custom: MoodDefinition[]): string[] {
  return [...DEFAULT_MOODS, ...custom].map((m) => m.value);
}

export { base64ToBytes };
