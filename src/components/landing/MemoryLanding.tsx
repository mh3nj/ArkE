// src/components/landing/MemoryLanding.tsx
//
// "Memory waves" landing.
//
// Several organized curved rails of memory photos drift slowly across the
// window, each rail in its own direction. Every photo keeps its own aspect
// ratio and its own rectangular border. The border is feathered to fully
// transparent with a thin soft edge (haze), and the tone is neutral. Rails
// are spaced so photos never overlap.
//
// One baked sprite per memory: its own ratio, neutral tone, faint haze and
// a thin soft border. Everything is drawn at ~30 fps.

import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Memory } from '../../types';
import type { ThemeConfig } from '../../utils/themes';

interface MemoryLandingProps {
  onEnter: () => void;
  hasMemories: boolean;
  memories: Memory[];
  theme: ThemeConfig;
}

// One baked sprite per memory, at its own ratio. The sprite holds the whole
// photo, so the same memory is never drawn twice and no slot needs its own copy.
// The only cap is the sprite size, which keeps memory low on many-photo devices.
const SPRITE_H = 200;
const SPRITE_MAX_W = 360;
const MAX_DISPLAY_ASPECT = 2.2;
const FADE_SECONDS = 1.4;

interface SlotState {
  sprite: number;
  prev: number;
  fadeStart: number;
}

function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(0,0,0,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// Bake one photo into a small sprite: the whole photo at its own ratio (no
// crop, no forced shape), neutral tone, faint horizontal haze, and a thin
// soft transparent border (no circle, no frame).
function makeSprite(url: string): Promise<HTMLCanvasElement | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        if (!img.naturalWidth || !img.naturalHeight) {
          resolve(null);
          return;
        }
        // Keep the photo's own ratio exactly. No crop, no forced shape.
        // Only very wide photos are baked smaller (same ratio) to save memory.
        const aspect = img.naturalWidth / img.naturalHeight;
        let sh = SPRITE_H;
        let sw = Math.max(1, Math.round(sh * aspect));
        if (sw > SPRITE_MAX_W) {
          sw = SPRITE_MAX_W;
          sh = Math.max(1, Math.round(sw / aspect));
        }
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = sh;
        const x = c.getContext('2d');
        if (!x) {
          resolve(null);
          return;
        }

        // Faint horizontal haze: a few soft offset copies, baked once.
        x.globalAlpha = 0.28;
        for (const o of [-5, -2.5, 0, 2.5, 5]) x.drawImage(img, o, 0, sw, sh);
        x.globalAlpha = 0.5;
        x.drawImage(img, 0, 0, sw, sh);
        x.globalAlpha = 1;

        // Neutral tone + thin transparent border, per pixel.
        try {
          const data = x.getImageData(0, 0, sw, sh);
          const px = data.data;
          const fe = Math.max(3, Math.round(sh * 0.14));
          for (let y = 0; y < sh; y++) {
            let ey = Math.min(y, sh - 1 - y) / fe;
            ey = Math.min(1, Math.max(0, ey));
            ey = ey * ey * (3 - 2 * ey);
            for (let xx = 0; xx < sw; xx++) {
              const i = (y * sw + xx) * 4;
              if (px[i + 3] === 0) continue;
              let ex = Math.min(xx, sw - 1 - xx) / fe;
              ex = Math.min(1, Math.max(0, ex));
              ex = ex * ex * (3 - 2 * ex);
              const f = ex * ey * 0.82;
              const r = px[i];
              const g = px[i + 1];
              const b = px[i + 2];
              const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              px[i] = Math.round((r * 0.1 + lum * 0.9) * 0.86);
              px[i + 1] = Math.round((g * 0.1 + lum * 0.9) * 0.86);
              px[i + 2] = Math.round((b * 0.1 + lum * 0.9) * 0.86);
              px[i + 3] = Math.round(px[i + 3] * f);
            }
          }
          x.putImageData(data, 0, 0);
        } catch {
          // If pixel access is blocked, keep the photo as it is.
        }
        resolve(c);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function MemoryLanding({ onEnter, hasMemories, memories, theme }: MemoryLandingProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enteringRef = useRef(false);

  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;

  const urls = useMemo(
    () => memories.map((m) => m.photoUrl || m.thumbnailUrl || '').filter(Boolean),
    [memories],
  );
  const sig = useMemo(() => urls.join('\u0001'), [urls]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let raf = 0;
    let resizeHandler: (() => void) | null = null;

    // Every memory gets its own sprite, in random order. No cap: the
    // sprite list holds all of them, and each slot points at one of them.
    const order = urls.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const chosen = order.map((i) => urls[i]);

    const sprites: HTMLCanvasElement[] = [];
    let slots: SlotState[] = [];
    let slotLanes = 0;
    let slotCount = 0;
    let nextSwap = 0;

    const draw = (t: number, animate: boolean) => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(w * dpr));
      const ch = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (sprites.length === 0) return;

      const laneCount = Math.max(4, Math.min(7, Math.round(h / 210)));
      const band = h / laneCount;
      const tileH = band * 0.37;
      const ampBase = band * 0.185;
      const pitch = tileH * (MAX_DISPLAY_ASPECT + 0.25);
      const count = Math.ceil((w + 2 * pitch) / pitch) + 1;
      const total = count * pitch;

      if (slotLanes !== laneCount || slotCount !== count || slots.length !== laneCount * count) {
        slotLanes = laneCount;
        slotCount = count;
        slots = new Array(laneCount * count);
        for (let i = 0; i < slots.length; i++) {
          slots[i] = { sprite: Math.floor(Math.random() * sprites.length), prev: -1, fadeStart: -100 };
        }
        nextSwap = t + 0.5 + Math.random() * 0.9;
      }

      if (animate && sprites.length > 1 && t >= nextSwap) {
        const sl = slots[Math.floor(Math.random() * slots.length)];
        let ns = Math.floor(Math.random() * sprites.length);
        let guard = 0;
        while (ns === sl.sprite && guard++ < 32) ns = Math.floor(Math.random() * sprites.length);
        sl.prev = sl.sprite;
        sl.sprite = ns;
        sl.fadeStart = t;
        nextSwap = t + 0.7 + Math.random() * 1.2;
      }

      const n = sprites.length;
      for (let i = 0; i < laneCount; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const speed = 10 + ((i * 7) % 15);
        const wavelength = w * (0.85 + 0.25 * (((i * 37) % 11) / 10));
        const phase = i * 1.3;
        const amp = ampBase * (0.85 + 0.15 * (((i * 53) % 10) / 10));
        const offset0 = (i * 173) % (pitch * 4);
        const centerY = (i + 0.5) * band;
        for (let k = 0; k < count; k++) {
          let x = (offset0 + t * speed * dir + k * pitch) % total;
          if (x < 0) x += total;
          x -= pitch;
          if (x > w + 2 || x + pitch < -2) continue;
          const cx = x + pitch * 0.5;
          const arg = (cx / wavelength) * Math.PI * 2 + phase;
          const cy = centerY + amp * Math.sin(arg);
          const slope = amp * ((Math.PI * 2) / wavelength) * Math.cos(arg);
          const rot = Math.atan(slope) * 0.55;

          const sl = slots[i * count + k];
          const fade = Math.min(1, Math.max(0, (t - sl.fadeStart) / FADE_SECONDS));
          const ease = fade * fade * (3 - 2 * fade);

          const drawSp = (sIdx: number, alpha: number) => {
            if (alpha <= 0.001 || sIdx < 0 || sIdx >= n) return;
            const sp = sprites[sIdx];
            const asp = sp.width / sp.height;
            // Draw at the sprite's own ratio. Only very wide sprites are
            // scaled down (same ratio) so a photo can never overlap its rail.
            let dw = tileH * asp;
            let dh = tileH;
            if (asp > MAX_DISPLAY_ASPECT) {
              dw = tileH * MAX_DISPLAY_ASPECT;
              dh = dw / asp;
            }
            ctx.globalAlpha = alpha;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            ctx.drawImage(sp, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();
          };

          if (sl.prev >= 0 && fade < 1) {
            drawSp(sl.prev, 1);
            drawSp(sl.sprite, ease);
          } else {
            if (fade >= 1) sl.prev = -1;
            drawSp(sl.sprite, 1);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const start = async () => {
      for (const url of chosen) {
        if (cancelled) return;
        const sp = await makeSprite(url);
        if (cancelled) return;
        if (sp) sprites.push(sp);
      }
      if (cancelled) return;

      let last = 0;
      const t0 = performance.now();
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (now - last < 33) return; // ~30 fps is plenty for this slow drift
        last = now;
        draw((now - t0) / 1000, true);
      };
      raf = requestAnimationFrame(frame);
      resizeHandler = () => draw((performance.now() - t0) / 1000, true);
      window.addEventListener('resize', resizeHandler);
    };
    void start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    };
  }, [sig, urls]);

  const handleEnter = () => {
    if (enteringRef.current) return;
    enteringRef.current = true;
    window.setTimeout(() => {
      enteringRef.current = false;
      onEnterRef.current();
    }, 620);
  };

  const dark = theme.variant !== 'light';

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ backgroundColor: theme.bg }}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true" />

      {/* Soft scrims: center behind the text, top/bottom, and fading sides. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 56% 44% at 50% 46%, ${hexToRgba(theme.bg, dark ? 0.56 : 0.62)} 0%, ${hexToRgba(theme.bg, 0)} 72%), linear-gradient(to bottom, ${hexToRgba(theme.bg, dark ? 0.58 : 0.62)} 0%, ${hexToRgba(theme.bg, 0)} 22%, ${hexToRgba(theme.bg, 0)} 74%, ${hexToRgba(theme.bg, dark ? 0.88 : 0.9)} 100%), linear-gradient(to right, ${hexToRgba(theme.bg, dark ? 0.82 : 0.86)} 0%, ${hexToRgba(theme.bg, 0)} 11%, ${hexToRgba(theme.bg, 0)} 89%, ${hexToRgba(theme.bg, dark ? 0.82 : 0.86)} 100%)`,
        }}
      />

      <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between z-10 py-10 sm:py-16 px-5">
        <div className="text-center">
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-mono tracking-[0.3em]" style={{ color: theme.fg }}>
            {t('landing.title')}
          </h1>
          <p className="mt-2 font-mono text-[10px] sm:text-xs tracking-[0.14em]" style={{ color: theme.fgMuted }}>
            {t('app.tagline')}
          </p>
          <div
            className="mt-3 mx-auto h-px w-14"
            style={{ background: `linear-gradient(90deg, transparent, ${hexToRgba(theme.fg, 0.2)}, transparent)` }}
          />
        </div>

        <div className="text-center">
          {!hasMemories && (
            <p
              className="mb-3 max-w-[260px] sm:max-w-md mx-auto font-mono text-[11px] leading-relaxed"
              style={{ color: theme.fgMuted }}
            >
              {t('landing.noMemories')}
            </p>
          )}
          <button
            type="button"
            onClick={handleEnter}
            className="pointer-events-auto mx-auto px-8 py-3.5 rounded-md font-mono text-[11px] tracking-[0.24em] transition-colors duration-300 border"
            style={{
              backgroundColor: 'transparent',
              borderColor: hexToRgba(theme.fg, 0.3),
              color: theme.fg,
            }}
          >
            {t('landing.button')}
          </button>
          <p className="mt-3 font-mono text-[9px] sm:text-[10px] tracking-[0.12em]" style={{ color: theme.fgMuted }}>
            {t('landing.hint')}
          </p>
        </div>

        <p className="font-mono text-[8px] sm:text-[9px] tracking-[0.16em]" style={{ color: hexToRgba(theme.fgMuted, 0.65) }}>
          {t('landing.hint')}
        </p>
      </div>
    </div>
  );
}