/**
 * config.js — Constants, geometry helpers, deterministic RNG.
 */

/* ---- World dimensions ---- */
export const WORLD_W = 3200;
export const WORLD_H = 2400;

/* ---- View ---- */
export const VIEW_H = 780;          // world units the camera "height"
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

/* ---- Tide ---- */
export const TIDE_PERIOD = 90;      // seconds for one full cycle

/* ---- Palette ---- */
export const PALETTE = {
  seaDeep:    '#0d4d66',
  seaShallow: '#1b8a9e',
  sand:       '#ecd9a0',
  sandWet:    '#d4c08a',
  grass:      '#58a85c',
  grassLight: '#7bc47f',
  roof:       '#c65b39',
  courierCoat:'#f2762e',
  courierHat: '#d63a2f',
  stone:      '#9e9e9e',
  stoneDark:  '#7a7a7a',
  wood:       '#8b6914',
  waterFx:    'rgba(27,138,158,0.55)',
  foam:       'rgba(255,255,255,0.35)',
};

/* ---- Seeded PRNG (mulberry32) ---- */
export function makeRng(seed) {
  let s = seed | 0;
  return function () {
    s |= 0;
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- Math helpers ---- */
export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/* ---- Coordinate transforms ---- */
export function worldToScreen(cam, W, H, x, y) {
  return {
    x: (x - cam.x) * cam.zoom + W / 2,
    y: (y - cam.y) * cam.zoom + H / 2,
  };
}

export function screenToWorld(cam, W, H, sx, sy) {
  return {
    x: (sx - W / 2) / cam.zoom + cam.x,
    y: (sy - H / 2) / cam.zoom + cam.y,
  };
}
