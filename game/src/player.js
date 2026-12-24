/**
 * player.js — Courier movement, wading, collision, and coin pickup.
 */

import { spawnParticles } from './render-actors.js';
import { groundAt, bridgeAt } from './world-data.js';
import { isWalkableAt, wadingDepthAt, bridgeState } from './tide.js';

/**
 * Creates a new player (courier) at the given world coordinates.
 * Starts at the Harborhaven spot.
 */
export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0,
    vy: 0,
    facing: 1,
    walkCycle: 0,
    moving: false,
    carrying: false,
    aboard: false,
    clickGoal: null,
  };
}

/**
 * Updates courier movement based on input or click-goal steering.
 * Handles wading slowdown, collision sliding, and splash particles.
 */
export function updatePlayer(G, dt) {
  const p = G.player;
  if (p.aboard) return;

  const input = G.input;
  const move = input.moveVector();
  const sprint = input.sprintHeld();

  // Clear click-goal when player uses manual keys
  if (move.x !== 0 || move.y !== 0) {
    p.clickGoal = null;
  }

  // Determine target velocity
  let targetVx = 0;
  let targetVy = 0;

  if (move.x !== 0 || move.y !== 0) {
    targetVx = move.x;
    targetVy = move.y;
  } else if (p.clickGoal) {
    const dx = p.clickGoal.x - p.x;
    const dy = p.clickGoal.y - p.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 12) {
      p.clickGoal = null;
    } else {
      targetVx = dx / d;
      targetVy = dy / d;
    }
  }

  // Speed with sprint/wading factor
  const baseSpeed = sprint ? 340 : 235;
  const depth = wadingDepthAt(p.x, p.y, G.tide);
  const speedMult = depth > 0 ? 0.55 : 1.0;
  const maxSpeed = baseSpeed * speedMult;

  // Axis-separated movement & collision sliding
  p.vx = targetVx * maxSpeed;
  let nextX = p.x + p.vx * dt;
  if (isWalkableAt(nextX, p.y, G.tide) && !isEnteringDrownedBridge(nextX, p.y, p.x, p.y, G.tide)) {
    p.x = nextX;
  } else {
    p.vx = 0;
  }

  p.vy = targetVy * maxSpeed;
  let nextY = p.y + p.vy * dt;
  if (isWalkableAt(p.x, nextY, G.tide) && !isEnteringDrownedBridge(p.x, nextY, p.x, p.y, G.tide)) {
    p.y = nextY;
  } else {
    p.vy = 0;
  }

  p.moving = p.vx !== 0 || p.vy !== 0;
  if (p.moving) {
    p.facing = p.vx > 0 ? 1 : -1;
    p.walkCycle += dt * (Math.abs(p.vx) + Math.abs(p.vy)) * 0.04;

    // Splash particles when wading
    if (depth > 0 && Math.random() < 0.15) {
      spawnParticles(G, p.x, p.y, {
        count: 1,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        life: 0.4,
        color: '#8fd4e8',
      });
    }
  } else {
    p.walkCycle = 0;
  }

  // Soft-lock escape: if standing on deep/not-walkable water, allow moving in
  // the input direction at wading speed so the courier can always wade back to
  // shore.  This only applies when the current position itself is not walkable.
  // Normal blocking (preventing entry to deep from land) stays intact above.
  if (!isWalkableAt(p.x, p.y, G.tide) && !p.aboard) {
    // Use the same input vector; allow stepping even if destination is deep.
    if (targetVx !== 0 || targetVy !== 0) {
      const wadeSpeed = 60; // Slow wading speed
      p.vx = targetVx * wadeSpeed;
      p.vy = targetVy * wadeSpeed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.moving = true;
      p.facing = targetVx > 0 ? 1 : -1;
      p.walkCycle += dt * 3;
    } else {
      // No input — do a coarse 16-point scan to find any walkable neighbor.
      let bestNx = p.x, bestNy = p.y, bestW = -1;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const nx = p.x + Math.cos(a) * 8;
        const ny = p.y + Math.sin(a) * 8;
        if (isWalkableAt(nx, ny, G.tide) && bestW < 0) {
          bestW = 0; bestNx = nx; bestNy = ny;
        }
      }
      if (bestW >= 0) { p.x = bestNx; p.y = bestNy; p.moving = false; p.walkCycle = 0; }
    }
  }
}

/**
 * Checks if moving from (ox, oy) to (nx, ny) would enter a drowned bridge
 * from non-bridge land. Prevents soft-locks.
 */
function isEnteringDrownedBridge(nx, ny, ox, oy, tide) {
  const cur = groundAt(ox, oy);
  const nxt = groundAt(nx, ny);
  if (cur !== 'bridge' && nxt === 'bridge') {
    const br = bridgeAt(nx, ny);
    if (br && bridgeState(tide) === 'drowned') return true;
  }
  return false;
}
