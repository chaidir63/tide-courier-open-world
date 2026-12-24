/**
 * tide.js — Simulates a sinusoidal tide cycle.
 */

import { TIDE_PERIOD } from './config.js';
import { groundAt } from './world-data.js';

export function createTide() {
  return { phase: Math.PI / 3 };       // starts low-ish, rising
}

export function updateTide(tide, dt) {
  const speed = 2 * Math.PI / TIDE_PERIOD;
  tide.phase = (tide.phase + speed * dt) % (2 * Math.PI);
}

/**
 * Returns current tide level 0..1.
 * Formula: level = 0.5 - 0.5 * cos(phase)
 * At phase=0: level=0 (lowest). At phase=PI: level=1 (highest).
 */
export function tideLevel(tide) {
  return 0.5 - 0.5 * Math.cos(tide.phase);
}

/** Returns true if tide is currently rising. */
export function tideRising(tide) {
  return Math.sin(tide.phase) > 0;
}

/**
 * Returns bridge state based on current tide level.
 * Bridges open < 0.5, flooding 0.5..0.72, drowned > 0.72.
 */
export function bridgeState(tide) {
  const lv = tideLevel(tide);
  if (lv < 0.5) return 'open';
  if (lv < 0.72) return 'flooding';
  return 'drowned';
}

/**
 * Is (x,y) walkable given the tide?
 * grass always, sand when level < 0.8, bridge (entry gating in player),
 * deep never walkable.
 */
export function isWalkableAt(x, y, tide) {
  const ground = groundAt(x, y);
  const level = tideLevel(tide);
  if (ground === 'grass') return true;
  if (ground === 'deep') return false;
  if (ground === 'sand') return level < 0.8;
  if (ground === 'bridge') return true; // entry gating done by player
  return false;
}

/**
 * Returns wading depth 0..1 at a coordinate.
 * 0 = dry, >0 = splashing (sand and tide > 0.55).
 */
export function wadingDepthAt(x, y, tide) {
  const ground = groundAt(x, y);
  const level = tideLevel(tide);
  if (ground !== 'sand') return 0;
  if (level < 0.55) return 0;
  return Math.min(1, (level - 0.55) / 0.25);
}

/**
 * Forces the tide to a specific level, adjusting phase for rising or falling.
 */
export function setTideLevel(tide, level, rising) {
  level = Math.max(0, Math.min(1, level));
  const cosVal = 1 - 2 * level;
  if (rising) {
    tide.phase = Math.acos(clamp(cosVal, -1, 1));
  } else {
    tide.phase = 2 * Math.PI - Math.acos(clamp(cosVal, -1, 1));
  }
}

// Re-export clamp for setTideLevel
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
