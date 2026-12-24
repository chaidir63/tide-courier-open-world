import { TIDE_PERIOD } from './config.js';
import { groundAt } from './world-data.js';

/**
 * Creates a new tide state object.
 * Starts at phase PI/3, yielding level ~0.25 and rising.
 * @returns {{ phase: number }}
 */
export function createTide() {
  return { phase: Math.PI / 3 };
}

/**
 * Advances the tide phase by dt seconds.
 * @param {{ phase: number }} tide
 * @param {number} dt
 */
export function updateTide(tide, dt) {
  tide.phase += (2 * Math.PI / TIDE_PERIOD) * dt;
  if (tide.phase > 2 * Math.PI) {
    tide.phase -= 2 * Math.PI;
  }
}

/**
 * Returns current tide level 0..1.
 * @param {{ phase: number }} tide
 * @returns {number}
 */
export function tideLevel(tide) {
  return 0.5 - 0.5 * Math.cos(tide.phase);
}

/**
 * Returns true if tide is currently rising.
 * @param {{ phase: number }} tide
 * @returns {boolean}
 */
export function tideRising(tide) {
  return Math.sin(tide.phase) > 0;
}

/**
 * Returns bridge state based on current tide level.
 * @param {{ phase: number }} tide
 * @returns {'open'|'flooding'|'drowned'}
 */
export function bridgeState(tide) {
  const level = tideLevel(tide);
  if (level < 0.5) return 'open';
  if (level <= 0.72) return 'flooding';
  return 'drowned';
}

/**
 * Determines if a world coordinate is walkable given the current tide.
 * @param {number} x
 * @param {number} y
 * @param {{ phase: number }} tide
 * @returns {boolean}
 */
export function isWalkableAt(x, y, tide) {
  const ground = groundAt(x, y);
  const level = tideLevel(tide);

  if (ground === 'grass') return true;
  if (ground === 'deep') return false;
  if (ground === 'sand') return level < 0.8;
  if (ground === 'bridge') return true; // Entry gating handled by player logic
  return false;
}

/**
 * Returns wading depth 0..1 at a coordinate. 0 means dry, >0 means splashing.
 * @param {number} x
 * @param {number} y
 * @param {{ phase: number }} tide
 * @returns {number}
 */
export function wadingDepthAt(x, y, tide) {
  const ground = groundAt(x, y);
  const level = tideLevel(tide);

  if (ground !== 'sand') return 0;
  if (level < 0.55) return 0;
  return Math.min(1, (level - 0.55) / (0.8 - 0.55));
}

/**
 * Forces the tide to a specific level, adjusting phase for rising or falling.
 * @param {{ phase: number }} tide
 * @param {number} level 0..1
 * @param {boolean} rising
 */
export function setTideLevel(tide, level, rising) {
  level = Math.max(0, Math.min(1, level));
  const cosPhase = 1 - 2 * level;
  if (rising) {
    tide.phase = Math.acos(cosPhase);
  } else {
    tide.phase = 2 * Math.PI - Math.acos(cosPhase);
  }
}
