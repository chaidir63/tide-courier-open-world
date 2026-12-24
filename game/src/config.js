export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const VIEW_H = 780;
export const TIDE_PERIOD = 90;

export const PALETTE = {
  deepSea: '#0d4d66',
  sea: '#1b8a9e',
  shallow: '#2a9db3',
  foam: '#ffffff',
  sand: '#ecd9a0',
  wetSand: '#d9c68a',
  grass: '#58a85c',
  grassLight: '#7bc47f',
  path: '#8b7355',
  roof: '#c65b39',
  wood: '#6b4c3b',
  stone: '#8a8a8a',
  courierCoat: '#f2762e',
  courierHat: '#d63a2f',
  parcel: '#f5f5dc',
  gold: '#d4af37',
  ink: '#2c3e50',
  paper: '#ffffff'
};

export function makeRng(seed) {
  let s = seed | 0;
  return function() {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function worldToScreen(cam, W, H, x, y) {
  return {
    x: (x - cam.x) * cam.zoom + W / 2,
    y: (y - cam.y) * cam.zoom + H / 2
  };
}

export function screenToWorld(cam, W, H, x, y) {
  return {
    x: (x - W / 2) / cam.zoom + cam.x,
    y: (y - H / 2) / cam.zoom + cam.y
  };
}
