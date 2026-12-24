import { worldToScreen, PALETTE } from './config.js';
import { questTarget } from './quests.js';

export function spawnParticles(G, x, y, opts = {}) {
  const { count = 1, type = '', speed = 100, life = 0.5, size = 3, gravity = 0, spread = 1 } = opts;
  const confetti = ['#ffd700', '#ff6b6b', '#4ecdc4', '#f9f871', '#ff9ff3'];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = (type === 'wake' ? 26 : speed) * (0.5 + Math.random() * 0.5);
    G.particles.push({
      x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 18,
      vx: Math.cos(angle) * spd * spread,
      vy: Math.sin(angle) * spd * spread - (type === 'confetti' ? 60 : gravity * 100),
      life, maxLife: life,
      color: opts.color || (type === 'confetti' ? confetti[i % confetti.length]
        : type === 'wake' ? 'rgba(220,245,255,0.9)' : '#fff'),
      size, gravity: type === 'confetti' ? 90 : gravity,
    });
  }
}

export function spawnFloater(G, x, y, text, color = '#fff', life = 1.5) {
  G.floaters.push({
    x, y, text, color,
    life,
    maxLife: life,
    vy: -40
  });
}

function drawRouteLine(ctx, G) {
  const target = questTarget(G.quests);
  if (!target) return;
  const p = worldToScreen(G.camera, G.W, G.H, G.player.x, G.player.y);
  const t = worldToScreen(G.camera, G.W, G.H, target.x, target.y);
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -G.time * 150;
  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(t.x, t.y);
  ctx.stroke();
  ctx.restore();
}

function drawBeacon(ctx, G, x, y) {
  const s = worldToScreen(G.camera, G.W, G.H, x, y);
  const scale = G.camera.zoom;
  const time = G.time;
  const bounce = Math.sin(time * 4) * 8;
  ctx.save();
  ctx.globalAlpha = 0.3 + Math.sin(time * 2) * 0.1;
  ctx.fillStyle = '#fff';
  ctx.fillRect(s.x - 4 * scale, s.y - 120 * scale, 8 * scale, 120 * scale);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 15 * scale, 0, Math.PI * 2);
  ctx.stroke();
  const py = s.y - 40 * scale + bounce;
  ctx.fillStyle = '#d63a2f';
  ctx.fillRect(s.x - 8 * scale, py - 10 * scale, 16 * scale, 20 * scale);
  ctx.fillStyle = '#fff';
  ctx.fillRect(s.x - 2 * scale, py - 2 * scale, 4 * scale, 4 * scale);
  ctx.restore();
}

function drawCoins(ctx, G) {
  for (const c of G.decor.coins) {
    if (c.taken) continue;
    const s = worldToScreen(G.camera, G.W, G.H, c.x, c.y);
    const scale = G.camera.zoom;
    const spin = Math.sin(G.time * 3 + c.x) * 0.5 + 0.5;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(spin, 1);
    if (c.kind === 'coin') {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(0, 0, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffb6c1';
      ctx.beginPath();
      ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawNPCs(ctx, G) {
  for (const n of G.decor.npcs) {
    const s = worldToScreen(G.camera, G.W, G.H, n.x, n.y);
    const scale = G.camera.zoom;
    const bob = Math.sin(G.time * 2 + n.phase) * 2 * scale;
    ctx.save();
  ctx.translate(s.x, s.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 10 * scale, 10 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = n.color || '#888';
    ctx.fillRect(-6 * scale, -15 * scale, 12 * scale, 20 * scale);
    ctx.fillStyle = '#f5deb3';
    ctx.beginPath();
    ctx.arc(0, -20 * scale, 6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    ctx.fillRect(-8 * scale, -28 * scale, 16 * scale, 4 * scale);
    ctx.fillRect(-4 * scale, -32 * scale, 8 * scale, 4 * scale);
    ctx.restore();
  }
}

function drawBoat(ctx, G) {
  const b = G.boat;
  const s = worldToScreen(G.camera, G.W, G.H, b.x, b.y);
  const scale = G.camera.zoom;
  ctx.save();
  ctx.translate(s.x, s.y);
  // Hull elongated along heading.
  ctx.save();
  ctx.rotate(b.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(3 * scale, 8 * scale, 42 * scale, 15 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9a5a28';
  ctx.beginPath();
  ctx.moveTo(44 * scale, 0);
  ctx.quadraticCurveTo(20 * scale, 17 * scale, -34 * scale, 13 * scale);
  ctx.lineTo(-40 * scale, 0);
  ctx.lineTo(-34 * scale, -13 * scale);
  ctx.quadraticCurveTo(20 * scale, -17 * scale, 44 * scale, 0);
  ctx.fill();
  ctx.strokeStyle = '#5c3317'; ctx.lineWidth = 2.5 * scale; ctx.stroke();
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath(); ctx.ellipse(0, 0, 30 * scale, 9 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Mast + sail upright in screen space so it always reads.
  ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 3.5 * scale;
  ctx.beginPath(); ctx.moveTo(-30 * scale, 2 * scale); ctx.lineTo(-30 * scale, -62 * scale); ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath();
  ctx.moveTo(-28 * scale, -60 * scale);
  ctx.quadraticCurveTo(2 * scale, -36 * scale, -2 * scale, -6 * scale);
  ctx.lineTo(-28 * scale, -6 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 1.5 * scale; ctx.stroke();
  ctx.fillStyle = '#d63a2f';
  ctx.beginPath();
  ctx.moveTo(-28 * scale, -60 * scale);
  ctx.lineTo(-6 * scale, -54 * scale);
  ctx.lineTo(-28 * scale, -46 * scale);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCourier(ctx, G) {
  const p = G.player;
  const s = worldToScreen(G.camera, G.W, G.H, p.x, p.y);
  const scale = G.camera.zoom * 1.45;
  const bob = p.moving ? Math.sin(G.time * 10) * 2 * scale : 0;
  const legSwing = p.moving ? Math.sin(G.time * 10) * 8 * scale : 0;
  const armSwing = p.moving ? Math.sin(G.time * 10) * 10 * scale : 0;
  const f = p.facing;
  ctx.save();
  ctx.translate(s.x + (p.aboard ? 16 * G.camera.zoom : 0), s.y + bob); // stand beside the mast when sailing
  ctx.scale(f, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12 * scale, 14 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4 * scale, -5 * scale);
  ctx.lineTo(-4 * scale + legSwing, 8 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4 * scale, -5 * scale);
  ctx.lineTo(4 * scale - legSwing, 8 * scale);
  ctx.stroke();
  ctx.fillStyle = PALETTE.courier || '#f2762e';
  ctx.beginPath();
  ctx.roundRect(-10 * scale, -30 * scale, 20 * scale, 25 * scale, 4 * scale);
  ctx.fill();
  ctx.strokeStyle = PALETTE.courier || '#f2762e';
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(-10 * scale, -25 * scale);
  ctx.lineTo(-14 * scale + armSwing, -15 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10 * scale, -25 * scale);
  ctx.lineTo(14 * scale - armSwing, -15 * scale);
  ctx.stroke();
  ctx.fillStyle = '#f5deb3';
  ctx.beginPath();
  ctx.arc(0, -35 * scale, 7 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hat || '#d63a2f';
  ctx.beginPath();
  ctx.ellipse(0, -40 * scale, 12 * scale, 3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-6 * scale, -48 * scale, 12 * scale, 8 * scale);
  if (p.carrying) {
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(-8 * scale, -28 * scale, 16 * scale, 12 * scale);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1;
    ctx.strokeRect(-8 * scale, -28 * scale, 16 * scale, 12 * scale);
    ctx.beginPath();
    ctx.moveTo(-8 * scale, -22 * scale);
    ctx.lineTo(8 * scale, -22 * scale);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, G) {
  const dt = G.dt || 0.016;
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      G.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.gravity) p.vy += p.gravity * dt;
    const s = worldToScreen(G.camera, G.W, G.H, p.x, p.y);
    const alpha = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.size * G.camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloaters(ctx, G) {
  const dt = G.dt || 0.016;
  ctx.save();
  ctx.font = `bold ${14 * G.camera.zoom}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = G.floaters.length - 1; i >= 0; i--) {
    const f = G.floaters[i];
    f.life -= dt;
    if (f.life <= 0) {
      G.floaters.splice(i, 1);
      continue;
    }
    f.y += f.vy * dt;
    const s = worldToScreen(G.camera, G.W, G.H, f.x, f.y);
    const alpha = Math.min(1, f.life * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#000';
    ctx.fillText(f.text, s.x + 1, s.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, s.x, s.y);
  }
  ctx.restore();
}

function drawClickMarker(ctx, G) {
  if (!G.input.clickTarget) return;
  const s = worldToScreen(G.camera, G.W, G.H, G.input.clickTarget.x, G.input.clickTarget.y);
  const scale = G.camera.zoom;
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 8 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - 12 * scale);
  ctx.lineTo(s.x, s.y + 12 * scale);
  ctx.moveTo(s.x - 12 * scale, s.y);
  ctx.lineTo(s.x + 12 * scale, s.y);
  ctx.stroke();
  ctx.restore();
}

function drawPrompt(ctx, G) {
  if (!G.promptText) return;
  const s = worldToScreen(G.camera, G.W, G.H, G.player.x, G.player.y - 60);
  ctx.save();
  ctx.font = `bold ${12 * G.camera.zoom}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000';
  ctx.fillText(G.promptText, s.x + 1, s.y + 1);
  ctx.fillStyle = '#fff';
  ctx.fillText(G.promptText, s.x, s.y);
  ctx.restore();
}

export function drawActors(ctx, G) {
  drawRouteLine(ctx, G);
  const target = questTarget(G.quests);
  if (target) drawBeacon(ctx, G, target.x, target.y);
  drawCoins(ctx, G);
  drawNPCs(ctx, G);
  drawBoat(ctx, G); // hull under the courier when aboard
  drawCourier(ctx, G);
  drawParticles(ctx, G);
  drawFloaters(ctx, G);
  drawClickMarker(ctx, G);
  drawPrompt(ctx, G);
}
