/**
 * main.js — Game bootstrap, rAF loop, update, render.
 * Builds G exactly per spec, reads ?seed and ?shot.
 */

import * as Config from './config.js';
import * as WorldData from './world-data.js';
import * as Tide from './tide.js';
import * as Audio from './audio.js';
import * as Input from './input.js';
import * as Quests from './quests.js';
import * as Player from './player.js';
import * as Boat from './boat.js';
import * as RenderWorld from './render-world.js';
import * as RenderActors from './render-actors.js';
import * as Hud from './hud.js';
import * as Shots from './shots.js';

/* --- Parse URL params --- */
const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '1', 10);
const shotName = params.get('shot') || null;
const rng = Config.makeRng(seed);

/* --- Canvas setup & CSS letterbox --- */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
canvas.width = W;
canvas.height = H;

function updateCSSSize() {
  const aspect = W / H;
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  let cw, ch;
  if (winW / winH > aspect) {
    ch = winH; cw = ch * aspect;
  } else {
    cw = winW; ch = cw / aspect;
  }
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
}
window.addEventListener('resize', updateCSSSize);
updateCSSSize();

/* --- Input & Audio --- */
const input = Input.createInput(canvas);
const audio = Audio.createAudio();

/* --- Game State Init --- */
function initGame() {
  const decor = WorldData.buildWorldDecor(seed);
  const tide = Tide.createTide();
  const quests = Quests.createQuests();
  const harbor = WorldData.islandById('harborhaven');
  const player = Player.createPlayer(harbor.spot.x, harbor.spot.y);
  const boat = Boat.createBoat(harbor.dock.x, harbor.dock.y);
  const discovered = new Set(['harborhaven']);

  const G = {
    canvas, ctx, W, H, seed, rng,
    time: 0, state: 'title',
    player, boat, tide, quests, decor,
    particles: [], floaters: [], toasts: [],
    discovered: discovered,
    score: 0, coins: 0, elapsed: 0,
    camera: { x: harbor.spot.x, y: harbor.spot.y, zoom: H / Config.VIEW_H },
    input, audio,
    shot: shotName,
    promptText: '',
    statusEl: document.getElementById('status'),
    cameraLocked: false,
  };

  if (G.shot) {
    Shots.applyShot(G, G.shot);
    G.shot = null;
  }
  return G;
}

let G = initGame();

/* --- NPC wandering --- */

function updateNPCs(dt) {
  for (const npc of G.decor.npcs) {
    npc.wait -= dt;
    if (npc.wait <= 0) {
      if (npc.tx === undefined) {
        const angle = Math.random() * Math.PI * 2;
        const d = 30 + Math.random() * 50;
        npc.tx = npc.homeX + Math.cos(angle) * d;
        npc.ty = npc.homeY + Math.sin(angle) * d;
        npc.wait = 1 + Math.random() * 2;
      } else {
        npc.tx = undefined;
        npc.wait = 2 + Math.random() * 3;
      }
    }
    if (npc.tx !== undefined) {
      const dx = npc.tx - npc.x;
      const dy = npc.ty - npc.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1) {
        npc.x += (dx / d) * 40 * dt;
        npc.y += (dy / d) * 40 * dt;
      }
    }
  }
}

/* --- Entity updates --- */

function updateParticles(dt) {
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
}

function updateFloaters(dt) {
  for (let i = G.floaters.length - 1; i >= 0; i--) {
    const f = G.floaters[i];
    f.life -= dt;
    f.y -= 20 * dt;
    if (f.life <= 0) G.floaters.splice(i, 1);
  }
}

function updateToasts(dt) {
  for (let i = G.toasts.length - 1; i >= 0; i--) {
    const t = G.toasts[i];
    t.life -= dt;
    if (t.life <= 0) G.toasts.splice(i, 1);
  }
}

/* --- Coin pickup --- */

function pickupCoins() {
  const px = G.player.x, py = G.player.y;
  for (const coin of G.decor.coins) {
    if (!coin.taken && Config.dist(px, py, coin.x, coin.y) < 34) {
      coin.taken = true;
      G.coins += 10;
      G.audio.coin();
      RenderActors.spawnFloater(G, coin.x, coin.y, '+10', '#ffd700');
    }
  }
}

/* --- Island discovery --- */

function checkDiscovery() {
  const island = WorldData.islandAt(G.player.x, G.player.y);
  if (island && !G.discovered.has(island.id)) {
    G.discovered.add(island.id);
    G.score += 25;
    G.audio.discover();
    G.toasts.push({ text: 'Discovered ' + island.name + '! +25', life: 3, color: '#fff' });
  }
}

/* --- Interactions --- */

function handleInteract() {
  if (!input.consumeInteract()) return;
  if (Quests.tryQuestInteract(G)) return;
  if (Boat.tryBoatInteract(G)) return;
}

function handleClick() {
  const click = input.clickTarget();
  if (click) {
    const wp = Config.screenToWorld(G.camera, G.W, G.H, click.x, click.y);
    G.player.clickGoal = wp;
    input.clearClick();
  }
}

/* --- Camera follow with lookahead --- */

function updateCamera() {
  if (G.cameraLocked) return;
  const targetX = G.player.x + G.player.vx * 0.35;
  const targetY = G.player.y + G.player.vy * 0.35;
  const factor = 1 - Math.exp(-5 * (1 / 60));
  G.camera.x = Config.lerp(G.camera.x, targetX, factor);
  G.camera.y = Config.lerp(G.camera.y, targetY, factor);
}

/* --- Proximity prompt --- */

function isAdjacentToLand(x, y) {
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
    const nx = x + Math.cos(a) * 40;
    const ny = y + Math.sin(a) * 40;
    if (Tide.isWalkableAt(nx, ny, G.tide)) return true;
  }
  return false;
}

function updatePrompt() {
  const p = G.player;
  const qTarget = Quests.questTarget(G.quests);
  if (qTarget) {
    const d = Config.dist(p.x, p.y, qTarget.x, qTarget.y);
    if (d < 90) {
      G.promptText = qTarget.label;
      return;
    }
  }
  if (p.aboard && isAdjacentToLand(p.x, p.y)) {
    G.promptText = 'E: Step ashore';
    return;
  }
  const boatD = Config.dist(p.x, p.y, G.boat.x, G.boat.y);
  if (boatD < 110 && !p.aboard) {
    G.promptText = 'E: Board boat';
    return;
  }
  const dockInfo = WorldData.nearestDock(p.x, p.y);
  if (dockInfo && Config.dist(p.x, p.y, dockInfo.dock.x, dockInfo.dock.y) < 130 && !p.aboard) {
    const boatDist = Config.dist(G.boat.x, G.boat.y, dockInfo.dock.x, dockInfo.dock.y);
    if (boatDist > 110) {
      G.promptText = 'E: Call boat';
      return;
    }
  }
  G.promptText = '';
}

/* --- Main update for 'playing' state --- */

function updatePlaying(dt) {
  Tide.updateTide(G.tide, dt);
  if (G.player.aboard) {
    Boat.updateBoat(G, dt);
  } else {
    Player.updatePlayer(G, dt);
  }
  updateNPCs(dt);
  updateParticles(dt);
  updateFloaters(dt);
  updateToasts(dt);
  pickupCoins();
  checkDiscovery();
  handleInteract();
  handleClick();
  if (input.consumeBell()) G.audio.bell();
  updateCamera();
  updatePrompt();
  if (G.statusEl) {
    const target = Quests.questTarget(G.quests);
    G.statusEl.textContent = target ? 'Task: ' + target.label : 'All parcels delivered!';
  }
}

/* --- Render: world, actors, HUD --- */

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, G.W, G.H);
  RenderWorld.drawWorld(ctx, G);
  RenderActors.drawActors(ctx, G);
  Hud.drawHud(ctx, G);
}

/* --- Track restart key for won-state handling --- */

const keysJustPressed = new Set();
function onKeyDown(e) {
  if (!keysJustPressed.has(e.code)) keysJustPressed.add(e.code);
}
function onKeyUp(e) { keysJustPressed.delete(e.code); }
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);

/* --- Main rAF loop --- */

let lastTime = 0;
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 1 / 30);
  lastTime = timestamp;
  G.time += dt;
  G.elapsed += dt;

  if (G.state === 'title') {
    const harbor = WorldData.islandById('harborhaven');
    G.camera.x = harbor.spot.x + Math.sin(G.time * 0.1) * 200;
    G.camera.y = harbor.spot.y + Math.cos(G.time * 0.1) * 150;
    if (input.consumeAnyKey() || input.clickTarget() !== null) {
      G.state = 'playing';
      input.clearClick();
      keysJustPressed.clear();
    }
  } else if (G.state === 'playing') {
    updatePlaying(dt);
  } else if (G.state === 'won') {
    if (keysJustPressed.has('KeyR')) {
      G = initGame();
      G.state = 'playing';
      keysJustPressed.delete('KeyR');
    }
  }

  render();
  requestAnimationFrame(loop);
}

/* --- Playtest hooks --- */

window.__game = {
  get G() { return G; },
  applyShot: function(name) { if (G.state === 'playing') Shots.applyShot(G, name); },
  setTideLevel: function(level, rising) { Tide.setTideLevel(G.tide, level, rising); },
  teleport: function(x, y) { G.player.x = x; G.player.y = y; G.player.vx = 0; G.player.vy = 0; },
  debugState: function() { return { time: G.time, elapsed: G.elapsed, state: G.state, score: G.score, coins: G.coins, playerPos: { x: G.player.x, y: G.player.y }, tide: { phase: G.tide.phase, level: Tide.tideLevel(G.tide), rising: Tide.tideRising(G.tide), bridgeState: Tide.bridgeState(G.tide) }, quests: { index: G.quests.index, phase: G.quests.phase, delivered: G.quests.delivered }, carried: G.player.carrying, aboard: G.player.aboard }; }
};

requestAnimationFrame(loop);

