/**
 * shots.js — Deterministic screenshot staging.
 * Sets up G.state='playing' with tide/camera/quest positions for 4 shot types.
 * All shots: elapsed/score/parcels consistent, no overlays visible.
 */

import { WORLD_W, WORLD_H } from './config.js';
import { setTideLevel } from './tide.js';
import { spawnParticles, spawnFloater } from './render-actors.js';

export function applyShot(G, name) {
  // Reset to clean playing state
  G.state = 'playing';
  G.elapsed = 0;
  G.score = 0;
  G.quests.delivered = 0;
  G.quests.index = 0;
  G.quests.phase = 'pickup';
  G.player.carrying = false;
  G.player.aboard = false;
  G.player.clickGoal = null;
  G.discovered = new Set();
  G.toasts = [];
  G.particles = [];
  G.floaters = [];
  G.cameraLocked = true;

  switch (name) {

    /* ---- cover: courier mid-Lantern Causeway carrying parcel, tide rising/flooding ---- */
    case 'cover': {
      setTideLevel(G.tide, 0.62, true);
      G.elapsed = 5.2;
      G.score = 0;
      G.player.x = 900;
      G.player.y = 900;
      G.player.facing = 1;
      G.player.walkCycle = Math.PI * 0.5;
      G.player.moving = true;
      G.player.carrying = true;
      G.quests.index = 0;
      G.quests.phase = 'deliver';
      // Camera offset toward Lantern Cay so lighthouse is ahead in frame
      G.camera = { x: 985, y: 795, zoom: G.H / 600 };
      G.discovered.add('harborhaven');
      G.toasts.push({ text: 'Tide rising — cross before the bridge drowns!', life: 9 });
      break;
    }

    /* ---- map: full world view, courier at Bazaar Bay, target Shrine ---- */
    case 'map': {
      setTideLevel(G.tide, 0.35, true);
      G.elapsed = 42.8;
      G.score = 400;
      G.quests.delivered = 4;
      G.player.x = 1750;
      G.player.y = 1250;
      G.player.carrying = true;
      G.quests.index = 4;
      G.quests.phase = 'pickup';
      // Zoom to fit whole world
      G.camera = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: G.H / WORLD_H * 0.96 };
      G.discovered.add('harborhaven');
      G.discovered.add('lantern');
      G.discovered.add('millfield');
      G.discovered.add('emberpeak');
      G.discovered.add('bazaar');
      break;
    }

    /* ---- boat: aboard sailing between Bazaar and Emberpeak heading NE ---- */
    case 'boat': {
      setTideLevel(G.tide, 0.45, false);
      G.elapsed = 51.3;
      G.score = 500;
      G.quests.delivered = 5;
      G.player.aboard = true;
      G.boat.x = 1950;
      G.boat.y = 900;
      G.boat.angle = -1.32;
      G.boat.vx = 0;
      G.boat.vy = 0;
      G.boat.wakeTimer = 0.5;
      G.player.x = G.boat.x;
      G.player.y = G.boat.y;
      G.player.carrying = true;
      G.quests.index = 5;
      G.quests.phase = 'deliver';
      G.camera = { x: 2030, y: 820, zoom: G.H / 680 };
      // Pre-spawn wake particles behind the boat
      spawnParticles(G, G.boat.x - 30, G.boat.y + 55, {
        count: 26, type: 'wake', life: 9, size: 5
      });
      G.discovered.add('harborhaven');
      G.discovered.add('lantern');
      G.discovered.add('millfield');
      G.discovered.add('emberpeak');
      G.discovered.add('bazaar');
      G.discovered.add('shrine');
      break;
    }

    /* ---- delivery: at Bazaar market, just-delivered with floaters/confetti ---- */
    case 'delivery': {
      setTideLevel(G.tide, 0.55, true);
      G.elapsed = 61.5;
      G.score = 600;
      G.quests.delivered = 6;
      G.player.x = 1750;
      G.player.y = 1335;
      G.player.carrying = false;
      G.player.facing = 1;
      G.quests.index = 6;
      G.quests.phase = 'pickup';
      G.camera = { x: 1750, y: 1230, zoom: G.H / 540 };
      // Confetti + +100 floaters
      spawnParticles(G, 1750, 1265, { count: 34, type: 'confetti', life: 9, size: 3.4 });
      spawnFloater(G, 1835, 1245, '+100', '#ffd700', 9);
      G.toasts.push({ text: 'Delivered to Bazaar Bay +100', life: 9 });
      G.discovered.add('harborhaven');
      G.discovered.add('lantern');
      G.discovered.add('millfield');
      G.discovered.add('emberpeak');
      G.discovered.add('bazaar');
      G.discovered.add('shrine');
      G.discovered.add('gullrock');
      break;
    }
  }
}
