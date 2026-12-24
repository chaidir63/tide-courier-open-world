import { spawnParticles } from './render-actors.js';
import { groundAt, bridgeAt } from './world-data.js';
import { isWalkableAt, wadingDepthAt, bridgeState } from './tide.js';

export function createPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, facing: 1, walkCycle: 0, moving: false, carrying: false, aboard: false, clickGoal: null };
}

export function updatePlayer(G, dt) {
  const p = G.player;
  if (p.aboard) return;

  const input = G.input;
  const move = input.moveVector();
  const sprint = input.sprintHeld();

  // Clear click-goal on manual key or direct input
  if (move.x !== 0 || move.y !== 0) {
    p.clickGoal = null;
  }

  let targetVx = 0;
  let targetVy = 0;

  if (move.x !== 0 || move.y !== 0) {
    targetVx = move.x;
    targetVy = move.y;
  } else if (p.clickGoal) {
    const dx = p.clickGoal.x - p.x;
    const dy = p.clickGoal.y - p.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 12) {
      p.clickGoal = null;
    } else {
      targetVx = dx / dist;
      targetVy = dy / dist;
    }
  }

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
        color: '#8fd4e8'
      });
    }
  } else {
    p.walkCycle = 0;
  }
}

function isEnteringDrownedBridge(nx, ny, ox, oy, tide) {
  const cur = groundAt(ox, oy);
  const nxt = groundAt(nx, ny);
  if (cur !== 'bridge' && nxt === 'bridge') {
    const b = bridgeAt(nx, ny);
    if (b && bridgeState(tide) === 'drowned') return true;
  }
  return false;
}
