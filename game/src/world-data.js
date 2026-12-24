/**
 * world-data.js — 9 islands, 3 bridges (spec coords), 12-parcel chain,
 * deterministic world decoration.
 */

import { WORLD_W, WORLD_H, makeRng, clamp, lerp, dist } from './config.js';

/* ---- 9 named islands ---- */
export const ISLANDS = [
  { id: 'harborhaven', name: 'Harborhaven', cx: 520, cy: 1250, rx: 340, ry: 260, landmark: 'harbor' },
  { id: 'lantern',     name: 'Lantern Cay',     cx: 1150, cy: 620,  rx: 260, ry: 200, landmark: 'lighthouse' },
  { id: 'millfield',   name: 'Millfield',       cx: 1250, cy: 1650, rx: 300, ry: 230, landmark: 'windmill' },
  { id: 'emberpeak',   name: 'Emberpeak',       cx: 2050, cy: 520,  rx: 320, ry: 260, landmark: 'volcano' },
  { id: 'bazaar',      name: 'Bazaar Bay',      cx: 1750, cy: 1250, rx: 330, ry: 250, landmark: 'market' },
  { id: 'shrine',      name: 'Shrine Shoal',    cx: 2450, cy: 1150, rx: 250, ry: 200, landmark: 'shrine' },
  { id: 'gullrock',    name: 'Fort Gullrock',   cx: 2700, cy: 1850, rx: 300, ry: 230, landmark: 'fort' },
  { id: 'stargaze',    name: 'Stargaze Atoll',  cx: 2650, cy: 420,  rx: 240, ry: 190, landmark: 'observatory' },
  { id: 'eldergrove',  name: 'Eldergrove',      cx: 620,  cy: 1980, rx: 270, ry: 210, landmark: 'grove' },
];

/* Compute dock and spot per island (deterministic). */
(function () {
  const worldCx = WORLD_W / 2;
  const worldCy = WORLD_H / 2;
  for (const isl of ISLANDS) {
    const dx = worldCx - isl.cx;
    const dy = worldCy - isl.cy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    // Dock on shore toward world centre
    isl.dock = { x: isl.cx + nx * (isl.rx * 1.05 + 20), y: isl.cy + ny * (isl.ry * 1.05 + 20) };
    // Quest spot near centre, offset along same direction
    isl.spot = { x: isl.cx + nx * (isl.rx * 0.35), y: isl.cy + ny * (isl.ry * 0.35) };
  }
})();

/* ---- 3 tide bridges (causeways, width 72) from spec ---- */
export const BRIDGES = [
  { id: 'b1', name: 'Lantern Causeway', x1: 745,  y1: 1135, x2: 1015, y2: 730,  width: 72 },
  { id: 'b2', name: 'Mill Causeway',    x1: 1440, y1: 1545, x2: 1460, y2: 1360, width: 72 },
  { id: 'b3', name: 'Shrine Causeway',  x1: 2050, y1: 1180, x2: 2220, y2: 1150, width: 72 },
];

/* ---- 12-parcel chain ---- */
export const PARCEL_CHAIN = [
  { from: 'harborhaven', to: 'lantern',     item: 'a jar of lighthouse oil',       sender: 'Harbormaster',          recipient: 'Lighthouse Keeper' },
  { from: 'lantern',     to: 'millfield',   item: 'fresh kelp bundles',            sender: 'Lighthouse Keeper',     recipient: 'Mill Foreman' },
  { from: 'millfield',   to: 'bazaar',      item: 'ground wheat sacks',            sender: 'Mill Foreman',          recipient: 'Market Stallholder' },
  { from: 'bazaar',      to: 'shrine',      item: 'incense sticks',                sender: 'Market Stallholder',    recipient: 'Shrine Priest' },
  { from: 'shrine',      to: 'gullrock',    item: 'salted fish',                   sender: 'Shrine Priest',         recipient: 'Fort Commander' },
  { from: 'gullrock',    to: 'eldergrove',  item: 'iron nails',                    sender: 'Fort Commander',        recipient: 'Grove Elder' },
  { from: 'eldergrove',  to: 'harborhaven', item: 'wild honey jars',               sender: 'Grove Elder',           recipient: 'Harbormaster' },
  { from: 'harborhaven', to: 'stargaze',    item: 'brass telescope parts',         sender: 'Harbormaster',          recipient: 'Star Observer' },
  { from: 'stargaze',    to: 'emberpeak',   item: 'cooling fans',                  sender: 'Star Observer',         recipient: 'Volcano Watcher' },
  { from: 'emberpeak',   to: 'bazaar',      item: 'obsidian shards',               sender: 'Volcano Watcher',       recipient: 'Market Stallholder' },
  { from: 'bazaar',      to: 'lantern',     item: 'spiced tea leaves',             sender: 'Market Stallholder',    recipient: 'Lighthouse Keeper' },
  { from: 'lantern',     to: 'bazaar',      item: 'final cargo manifest',           sender: 'Lighthouse Keeper',     recipient: 'Market Stallholder' },
];

/* ---- Lookup helpers ---- */

export function islandById(id) {
  return ISLANDS.find(i => i.id === id);
}

/** @returns {Object|null} island containing (x,y) or null */
export function islandAt(x, y) {
  for (const isl of ISLANDS) {
    const ndx = (x - isl.cx) / isl.rx;
    const ndy = (y - isl.cy) / isl.ry;
    if (ndx * ndx + ndy * ndy < 1) return isl;
  }
  return null;
}

/** @returns {Object|null} bridge covering (x,y) or null */
export function bridgeAt(x, y) {
  for (const br of BRIDGES) {
    const dx = br.x2 - br.x1;
    const dy = br.y2 - br.y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) continue;
    const t = clamp(((x - br.x1) * dx + (y - br.y1) * dy) / lenSq, 0, 1);
    const px = br.x1 + t * dx;
    const py = br.y1 + t * dy;
    const dSq = (x - px) ** 2 + (y - py) ** 2;
    if (dSq < (br.width / 2) ** 2) return br;
  }
  return null;
}

/**
 * @returns {'grass'|'sand'|'bridge'|'deep'} ground type at (x,y).
 * grass d<0.82, sand d<1.0, bridge if within width/2 of segment (wins over deep),
 * grass wins over bridge.
 */
export function groundAt(x, y) {
  const isl = islandAt(x, y);
  if (isl) {
    const ndx = (x - isl.cx) / isl.rx;
    const ndy = (y - isl.cy) / isl.ry;
    const d = Math.sqrt(ndx * ndx + ndy * ndy);
    if (d < 0.82) return 'grass';
    return 'sand';
  }
  if (bridgeAt(x, y)) return 'bridge';
  // Soft-link: if near a bridge endpoint within 40u, return bridge so
  // the causeway connects to island shores without a deep-water gap.
  for (const br of BRIDGES) {
    if (dist(x, y, br.x1, br.y1) < 40 || dist(x, y, br.x2, br.y2) < 40) return 'bridge';
  }
  return 'deep';
}

/** @returns {{island, dock, distance}} nearest dock */
export function nearestDock(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const isl of ISLANDS) {
    const d = dist(x, y, isl.dock.x, isl.dock.y);
    if (d < bestDist) { bestDist = d; best = { island: isl, dock: isl.dock, distance: d }; }
  }
  return best;
}

/* ---- Deterministic world decoration ---- */

export function buildWorldDecor(seed) {
  const rng = makeRng(seed);
  const rand = () => rng();
  const randRange = (lo, hi) => lo + rand() * (hi - lo);
  const randInt = (lo, hi) => Math.floor(randRange(lo, hi + 1));
  const randChoice = (arr) => arr[Math.floor(rand() * arr.length)];

  const houses = [];
  const trees = [];
  const rocks = [];
  const flowers = [];
  const coins = [];
  const npcs = [];
  const stalls = [];

  const COLORS = ['#8b5a2b', '#a0522d', '#cd853f', '#d2691e', '#b8860b', '#556b2f', '#2e8b57'];
  const FLOWER_COLORS = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff922b'];

  const isOnGrass = (isl, px, py) => {
    const ndx = (px - isl.cx) / isl.rx;
    const ndy = (py - isl.cy) / isl.ry;
    return ndx * ndx + ndy * ndy < 0.78 * 0.78;
  };

  for (const isl of ISLANDS) {
    const isShrineOrStargaze = (isl.id === 'shrine' || isl.id === 'stargaze');
    const isGrove = (isl.id === 'eldergrove');
    const isBazaar = (isl.id === 'bazaar');

    const houseCount = isShrineOrStargaze ? randInt(2, 3) : randInt(4, 7);
    const treeCount = isGrove ? 10 : randInt(14, 26);
    const npcCount = randInt(3, 5);

    for (let i = 0; i < houseCount; i++) {
      let hx, hy, valid;
      do {
        hx = isl.cx + randRange(-isl.rx * 0.6, isl.rx * 0.6);
        hy = isl.cy + randRange(-isl.ry * 0.6, isl.ry * 0.6);
        valid = isOnGrass(isl, hx, hy);
      } while (!valid);
      houses.push({ x: hx, y: hy, islandId: isl.id, color: randChoice(COLORS), size: randRange(12, 18) });
    }

    for (let i = 0; i < treeCount; i++) {
      let tx, ty, valid;
      do {
        tx = isl.cx + randRange(-isl.rx * 0.7, isl.rx * 0.7);
        ty = isl.cy + randRange(-isl.ry * 0.7, isl.ry * 0.7);
        valid = isOnGrass(isl, tx, ty);
      } while (!valid);
      trees.push({ x: tx, y: ty, islandId: isl.id, size: isGrove ? randRange(24, 32) : randRange(10, 16), giant: isGrove });
    }

    const rockCount = randInt(5, 10);
    for (let i = 0; i < rockCount; i++) {
      let rx, ry, valid;
      do {
        rx = isl.cx + randRange(-isl.rx * 0.7, isl.rx * 0.7);
        ry = isl.cy + randRange(-isl.ry * 0.7, isl.ry * 0.7);
        valid = isOnGrass(isl, rx, ry);
      } while (!valid);
      rocks.push({ x: rx, y: ry, islandId: isl.id, size: randRange(4, 8) });
    }

    const flowerCount = randInt(8, 15);
    for (let i = 0; i < flowerCount; i++) {
      let fx, fy, valid;
      do {
        fx = isl.cx + randRange(-isl.rx * 0.7, isl.rx * 0.7);
        fy = isl.cy + randRange(-isl.ry * 0.7, isl.ry * 0.7);
        valid = isOnGrass(isl, fx, fy);
      } while (!valid);
      flowers.push({ x: fx, y: fy, islandId: isl.id, color: randChoice(FLOWER_COLORS) });
    }

    for (let i = 0; i < npcCount; i++) {
      let nx, ny, valid;
      do {
        nx = isl.cx + randRange(-isl.rx * 0.5, isl.rx * 0.5);
        ny = isl.cy + randRange(-isl.ry * 0.5, isl.ry * 0.5);
        valid = isOnGrass(isl, nx, ny);
      } while (!valid);
      npcs.push({
        x: nx, y: ny, homeX: nx, homeY: ny, islandId: isl.id,
        color: randChoice(COLORS), phase: randRange(0, Math.PI * 2),
        tx: nx, ty: ny, wait: randRange(1, 3),
      });
    }

    if (isBazaar) {
      for (let i = 0; i < 8; i++) {
        let sx, sy, valid;
        do {
          sx = isl.cx + randRange(-isl.rx * 0.4, isl.rx * 0.4);
          sy = isl.cy + randRange(-isl.ry * 0.4, isl.ry * 0.4);
          valid = isOnGrass(isl, sx, sy);
        } while (!valid);
        stalls.push({ x: sx, y: sy, islandId: isl.id, color: randChoice(['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff']) });
      }
    }
  }

  // ~90 global coins/shells on sand/grass
  for (let i = 0; i < 90; i++) {
    let cx, cy, valid, isl;
    do {
      cx = randRange(60, WORLD_W - 60);
      cy = randRange(60, WORLD_H - 60);
      isl = islandAt(cx, cy);
      valid = isl && isOnGrass(isl, cx, cy);
    } while (!valid);
    coins.push({ x: cx, y: cy, taken: false, kind: rand() > 0.3 ? 'coin' : 'shell' });
  }

  return { houses, trees, rocks, flowers, coins, npcs, stalls };
}
