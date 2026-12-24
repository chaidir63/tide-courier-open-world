import { PALETTE, WORLD_W, WORLD_H, clamp, lerp } from './config.js';
import { ISLANDS, BRIDGES } from './world-data.js';
import { tideLevel, tideRising, bridgeState } from './tide.js';
import { currentParcel, questTarget } from './quests.js';

const MAP_W = 260, MAP_H = 195;
const TIDE_BAR_H = 24;
const TOAST_MAX_TIME = 3.5;

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function drawText(ctx, text, x, y, size, color, align = 'center', baseline = 'middle', strokeColor = 'rgba(0,0,0,0.7)') {
  ctx.save();
  ctx.font = `bold ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(2, size / 6);
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function drawMinimap(ctx, G) {
  const mx = G.W - MAP_W - 20, my = 20;
  const scale = Math.min(MAP_W / WORLD_W, MAP_H / WORLD_H);
  const ox = mx + (MAP_W - WORLD_W * scale) / 2;
  const oy = my + (MAP_H - WORLD_H * scale) / 2;

  ctx.save();
  ctx.fillStyle = PALETTE.sea || '#0d4d66';
  ctx.fillRect(mx, my, MAP_W, MAP_H);
  ctx.strokeStyle = PALETTE.ui_border || '#0a2e3d';
  ctx.lineWidth = 3;
  ctx.strokeRect(mx, my, MAP_W, MAP_H);

  // Bridges
  ctx.strokeStyle = '#5a6b7c';
  ctx.lineWidth = 2;
  for (const b of BRIDGES) {
    ctx.beginPath();
    ctx.moveTo(ox + b.x1 * scale, oy + b.y1 * scale);
    ctx.lineTo(ox + b.x2 * scale, oy + b.y2 * scale);
    ctx.stroke();
  }

  // Islands
  for (const isl of ISLANDS) {
    const ix = ox + isl.cx * scale;
    const iy = oy + isl.cy * scale;
    const rx = isl.rx * scale;
    const ry = isl.ry * scale;
    // Sand ring
    ctx.beginPath();
    ctx.ellipse(ix, iy, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sand || '#ecd9a0';
    ctx.fill();
    // Grass
    ctx.beginPath();
    ctx.ellipse(ix, iy, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.grass || '#58a85c';
    ctx.fill();
    // Dock dot
    if (isl.dock) {
      ctx.beginPath();
      ctx.arc(ox + isl.dock.x * scale, oy + isl.dock.y * scale, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#333';
      ctx.fill();
    }
  }

  // Boat (if not aboard)
  if (!G.player.aboard && G.boat) {
    const bx = ox + G.boat.x * scale;
    const by = oy + G.boat.y * scale;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(G.boat.angle || 0);
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(-3, 2);
    ctx.lineTo(-3, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Target pulse
  const tgt = questTarget(G.quests);
  if (tgt) {
    const tx = ox + tgt.x * scale;
    const ty = oy + tgt.y * scale;
    const pulse = Math.sin(G.time * 4) * 0.5 + 0.5;
    ctx.beginPath();
    ctx.arc(tx, ty, 4 + pulse * 6, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 200, 50, ${0.8 - pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Player
  const px = ox + G.player.x * scale;
  const py = oy + G.player.y * scale;
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Caption
  drawText(ctx, '9 ISLANDS', mx + MAP_W / 2, my + MAP_H - 12, 14, PALETTE.text || '#e0e0e0', 'center', 'middle', 'rgba(0,0,0,0.8)');
  ctx.restore();
}

function drawTideGauge(ctx, G) {
  const mx = G.W - MAP_W - 20;
  const my = 20 + MAP_H + 12;
  const w = MAP_W, h = TIDE_BAR_H;

  ctx.save();
  // Bar bg
  drawRoundedRect(ctx, mx, my, w, h, 6, 'rgba(0,0,0,0.4)', '#333');
  
  // Gradient fill
  const lvl = tideLevel(G.tide);
  const grad = ctx.createLinearGradient(mx, my, mx + w, my);
  grad.addColorStop(0, '#1b8a9e');
  grad.addColorStop(0.5, '#2aa3b8');
  grad.addColorStop(1, '#0d4d66');
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, mx + 2, my + 2, (w - 4) * lvl, h - 4, 4, grad);

  // Marker
  const markerX = mx + 2 + (w - 4) * lvl;
  ctx.beginPath();
  ctx.moveTo(markerX, my - 2);
  ctx.lineTo(markerX, my + h + 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Arrow
  const rising = tideRising(G.tide);
  const arrowY = my - 8;
  ctx.fillStyle = rising ? '#4ade80' : '#f87171';
  ctx.beginPath();
  ctx.moveTo(markerX, arrowY);
  ctx.lineTo(markerX - 4, arrowY + (rising ? 6 : -6));
  ctx.lineTo(markerX + 4, arrowY + (rising ? 6 : -6));
  ctx.closePath();
  ctx.fill();

  // Text
  const state = bridgeState(G.tide).toUpperCase();
  const label = rising ? 'TIDE RISING' : 'TIDE FALLING';
  drawText(ctx, `${label} — Bridges ${state}`, mx + w / 2, my + h + 14, 15, '#e2e8f0', 'center', 'middle', 'rgba(0,0,0,0.8)');
  ctx.restore();
}

function drawBanner(ctx, G) {
  const q = G.quests;
  const parcel = currentParcel(q);
  const target = questTarget(q);
  let text = '';
  
  if (q.delivered >= 12 || q.phase === 'done') {
    text = 'All 12 parcels delivered!';
  } else if (parcel && target) {
    const action = q.phase === 'pickup' ? 'Pickup' : 'Deliver';
    const isl = ISLANDS.find(i => i.id === target.island);
    const islName = isl ? isl.name : target.island;
    text = `Parcel ${q.index + 1}/12 — ${action} ${parcel.item} to ${parcel.recipient}, ${islName}`;
  } else {
    text = 'No active parcel';
  }

  ctx.font = 'bold 16px sans-serif';
  const bw = Math.min(840, Math.max(420, ctx.measureText(text).width + 40)), bh = 44;
  const bx = Math.min(G.W / 2, 985 - bw / 2), by = 28;
  ctx.save();
  drawRoundedRect(ctx, bx - bw / 2, by - bh / 2, bw, bh, 8, 'rgba(10, 46, 61, 0.85)', PALETTE.ui_border || '#1b8a9e');
  drawText(ctx, text, bx, by, 16, '#f1f5f9', 'center', 'middle', 'rgba(0,0,0,0.6)');
  ctx.restore();
}

function drawStats(ctx, G) {
  const x = 20, y = 20;
  ctx.save();
  drawText(ctx, `Score: ${G.score}`, x, y, 16, '#e2e8f0', 'left', 'top', 'rgba(0,0,0,0.7)');
  drawText(ctx, `Parcels: ${G.quests.delivered}/12`, x, y + 24, 16, '#e2e8f0', 'left', 'top', 'rgba(0,0,0,0.7)');
  drawText(ctx, `Coins: ${G.coins}`, x, y + 48, 16, '#e2e8f0', 'left', 'top', 'rgba(0,0,0,0.7)');
  drawText(ctx, `Time: ${fmtTime(G.elapsed)}`, x, y + 72, 16, '#e2e8f0', 'left', 'top', 'rgba(0,0,0,0.7)');
  ctx.restore();
}

function drawToasts(ctx, G) {
  const toasts = G.toasts || [];
  const startX = G.W / 2;
  let startY = G.H - 140;
  
  ctx.save();
  for (let i = 0; i < toasts.length; i++) {
    const t = toasts[i];
    const alpha = Math.min(1, Math.max(0, (t.life ?? 3) / 0.6));
    if (alpha <= 0) continue;
    const y = startY + i * 32;
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 15px sans-serif';
    const tw = Math.max(280, ctx.measureText(t.text).width + 36);
    drawRoundedRect(ctx, startX - tw / 2, y - 14, tw, 28, 6, 'rgba(10, 46, 61, 0.9)', t.color || '#3b82f6');
    drawText(ctx, t.text, startX, y, 15, '#fff', 'center', 'middle', 'rgba(0,0,0,0.5)');
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPrompt(ctx, G) {
  if (!G.promptText) return;
  ctx.font = 'bold 16px sans-serif';
  const pw = Math.max(160, ctx.measureText(G.promptText).width + 36), ph = 32;
  const px = G.W / 2 - pw / 2;
  const py = G.H - 190;
  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 16, 'rgba(10, 46, 61, 0.9)', PALETTE.ui_border || '#1b8a9e');
  drawText(ctx, G.promptText, G.W / 2, py + ph / 2, 16, '#fbbf24', 'center', 'middle', 'rgba(0,0,0,0.6)');
  ctx.restore();
}

function drawControlsHint(ctx, G) {
  ctx.save();
  ctx.globalAlpha = 0.7;
  drawText(ctx, 'WASD/Arrows: Move | Shift: Sprint | E: Interact | Space: Bell | Click: Move', 20, G.H - 24, 14, '#94a3b8', 'left', 'middle', 'rgba(0,0,0,0.5)');
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawTitleOverlay(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 20, 30, 0.85)';
  ctx.fillRect(0, 0, G.W, G.H);
  
  const cx = G.W / 2, cy = G.H / 2;
  drawText(ctx, 'TIDELINE COURIER', cx, cy - 140, 36, '#f8fafc', 'center', 'middle', 'rgba(0,0,0,0.8)');
  drawText(ctx, '9 Islands • 3 Tide Bridges • 12 Parcels', cx, cy - 90, 18, '#94a3b8', 'center', 'middle', 'rgba(0,0,0,0.6)');
  drawText(ctx, 'Race the rising tide before the bridges drown.', cx, cy - 50, 16, '#cbd5e1', 'center', 'middle', 'rgba(0,0,0,0.5)');
  
  ctx.save();
  ctx.globalAlpha = 0.8 + Math.sin(G.time * 3) * 0.2;
  drawText(ctx, 'Press any key or click to start', cx, cy + 60, 20, '#fbbf24', 'center', 'middle', 'rgba(0,0,0,0.7)');
  ctx.restore();
  
  drawText(ctx, 'WASD/Arrows: Move | Shift: Sprint | E: Interact | Space: Bell | Click: Move', cx, cy + 110, 15, '#64748b', 'center', 'middle', 'rgba(0,0,0,0.5)');
  ctx.restore();
}

function drawWinOverlay(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 20, 30, 0.85)';
  ctx.fillRect(0, 0, G.W, G.H);
  
  const cx = G.W / 2, cy = G.H / 2;
  drawText(ctx, 'All Parcels Delivered!', cx, cy - 100, 32, '#fbbf24', 'center', 'middle', 'rgba(0,0,0,0.8)');
  drawText(ctx, `Time: ${fmtTime(G.elapsed)}`, cx, cy - 40, 20, '#e2e8f0', 'center', 'middle', 'rgba(0,0,0,0.6)');
  drawText(ctx, `Score: ${G.score}`, cx, cy - 10, 20, '#e2e8f0', 'center', 'middle', 'rgba(0,0,0,0.6)');
  drawText(ctx, `Coins: ${G.coins}`, cx, cy + 20, 20, '#e2e8f0', 'center', 'middle', 'rgba(0,0,0,0.6)');
  
  ctx.save();
  ctx.globalAlpha = 0.8 + Math.sin(G.time * 3) * 0.2;
  drawText(ctx, 'Press R to restart', cx, cy + 80, 18, '#f8fafc', 'center', 'middle', 'rgba(0,0,0,0.7)');
  ctx.restore();
  ctx.restore();
}

export function drawHud(ctx, G) {
  if (G.state === 'title') {
    drawTitleOverlay(ctx, G);
    return;
  }

  drawBanner(ctx, G);
  drawStats(ctx, G);
  drawMinimap(ctx, G);
  drawTideGauge(ctx, G);
  drawPrompt(ctx, G);
  drawToasts(ctx, G);
  drawControlsHint(ctx, G);

  if (G.state === 'won') {
    drawWinOverlay(ctx, G);
  }
}
