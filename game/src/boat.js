import { dist } from './config.js';
import { groundAt, nearestDock } from './world-data.js';
import { spawnParticles } from './render-actors.js';

export function createBoat(x, y) {
  return { x, y, vx: 0, vy: 0, angle: 0, wakeTimer: 0 };
}

export function updateBoat(G, dt) {
  const p = G.player;
  if (!p.aboard) return;

  const input = G.input.moveVector();
  const speed = 360;
  const moveX = input.x * speed * dt;
  const moveY = input.y * speed * dt;

  if (moveX !== 0 || moveY !== 0) {
    p.facing = input.x > 0 ? 1 : input.x < 0 ? -1 : p.facing;
    const angle = Math.atan2(moveY, moveX);
    G.boat.angle = angle;

    const cx = G.boat.x + moveX;
    const cy = G.boat.y + moveY;
    const bowX = cx + Math.cos(angle) * 24;
    const bowY = cy + Math.sin(angle) * 24;

    const gCenter = groundAt(cx, cy);
    const gBow = groundAt(bowX, bowY);

    let canMove = true;
    if (gCenter === 'grass' || gBow === 'grass') {
      canMove = false;
    }

    if (canMove) {
      G.boat.x = cx;
      G.boat.y = cy;
      p.x = cx;
      p.y = cy;
    } else {
      // Axis-separated slide along coast
      if (groundAt(G.boat.x + moveX, G.boat.y) !== 'grass') {
        G.boat.x += moveX;
        p.x = G.boat.x;
      }
      if (groundAt(G.boat.x, G.boat.y + moveY) !== 'grass') {
        G.boat.y += moveY;
        p.y = G.boat.y;
      }
    }

    // Wake particles
    G.boat.wakeTimer -= dt;
    if (G.boat.wakeTimer <= 0) {
      spawnParticles(G, G.boat.x, G.boat.y, {
        count: 3,
        life: 1.2,
        color: '#a8dce6',
        size: 5,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40
      });
      G.boat.wakeTimer = 0.18;
    }
  }
}

export function tryBoatInteract(G) {
  const p = G.player;
  const b = G.boat;
  const d = dist(p.x, p.y, b.x, b.y);

  if (p.aboard) {
    // Try to leave: search ring of points around boat for walkable land within 120u
    const leaveRange = 120;
    const steps = 24;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const tx = b.x + Math.cos(a) * leaveRange;
      const ty = b.y + Math.sin(a) * leaveRange;
      const g = groundAt(tx, ty);
      if (g === 'sand' || g === 'bridge') {
        p.x = tx;
        p.y = ty;
        p.aboard = false;
        G.audio.board();
        G.toasts.push({ text: "Stepped ashore", life: 2.0 });
        return true;
      }
    }
    G.toasts.push({ text: "No shore here", life: 2.0 });
    return true;
  } else {
    // Try to board
    if (d < 110) {
      p.aboard = true;
      p.x = b.x;
      p.y = b.y;
      G.audio.board();
      G.toasts.push({ text: "Aboard!", life: 1.5 });
      return true;
    }

    // Try to call boat to nearest dock
    const nearest = nearestDock(p.x, p.y);
    if (nearest && d > 110 && dist(p.x, p.y, nearest.dock.x, nearest.dock.y) < 130) {
      b.x = nearest.dock.x;
      b.y = nearest.dock.y;
      G.audio.splash();
      G.toasts.push({ text: `Boat called to ${nearest.island.name}`, life: 2.5 });
      return true;
    }
  }
  return false;
}
