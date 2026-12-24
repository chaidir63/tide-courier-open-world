import { WORLD_W, WORLD_H, VIEW_H, PALETTE, makeRng, clamp, lerp, dist, worldToScreen, screenToWorld } from './config.js';
import { ISLANDS, BRIDGES, islandById, islandAt, groundAt, bridgeAt, nearestDock } from './world-data.js';
import { tideLevel, tideRising, bridgeState, isWalkableAt, wadingDepthAt } from './tide.js';

function hash(x, y, t) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + t * 43.12) * 43758.5453;
  return n - Math.floor(n);
}

function inView(x, y, w, h, margin, G) {
  const cam = G.camera;
  const zoom = cam.zoom;
  const cx = cam.x;
  const cy = cam.y;
  const hw = (G.W / zoom) / 2 + margin;
  const hh = (G.H / zoom) / 2 + margin;
  return (x - w / 2 < cx + hw && x + w / 2 > cx - hw && y - h / 2 < cy + hh && y + h / 2 > cy - hh);
}

function drawLighthouse(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#eee';
  ctx.fillRect(x - 10, y - 60, 20, 60);
  ctx.fillStyle = '#d63a2f';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(x - 10, y - 60 + i * 20, 20, 10);
  }
  ctx.fillStyle = '#333';
  ctx.fillRect(x - 12, y - 70, 24, 10);
  ctx.save();
  ctx.translate(x, y - 70);
  ctx.rotate(t * 1.5);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255, 255, 200, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 300, -0.2, 0.2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

function drawWindmill(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#c2b280';
  ctx.beginPath();
  ctx.moveTo(x - 25, y);
  ctx.lineTo(x - 15, y - 70);
  ctx.lineTo(x + 15, y - 70);
  ctx.lineTo(x + 25, y);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - 70);
  ctx.rotate(t * 2);
  ctx.fillStyle = '#8b4513';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillRect(-4, -60, 8, 60);
    ctx.fillStyle = '#d2b48c';
    ctx.fillRect(-15, -55, 30, 50);
    ctx.fillStyle = '#8b4513';
  }
  ctx.restore();
}

function drawVolcano(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#555';
  ctx.beginPath();
  ctx.moveTo(x - 62, y + 6);
  ctx.lineTo(x, y - 105);
  ctx.lineTo(x + 62, y + 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 69, 0, 0.6)';
  ctx.beginPath();
  ctx.ellipse(x, y - 100, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(100, 100, 100, 0.4)';
  for (let i = 0; i < 3; i++) {
    const phase = (t * 0.5 + i * 2) % 6;
    const sy = y - 80 - phase * 15;
    const sx = x + Math.sin(t + i) * phase * 2;
    const size = 5 + phase * 3;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHarbor(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(x - 30, y - 60, 8, 60);
  ctx.fillRect(x - 40, y - 60, 28, 8);
  ctx.fillRect(x - 10, y - 60, 8, 60);
  ctx.fillRect(x, y - 60, 28, 8);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(x - 20, y - 10, 15, 15);
  ctx.fillRect(x, y - 5, 15, 15);
  ctx.fillStyle = '#4a6fa5';
  ctx.beginPath();
  ctx.ellipse(x + 30, y + 10, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 60, y + 5, 18, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMarket(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  for (let i = -1; i <= 1; i++) {
    const sx = x + i * 30;
    ctx.fillStyle = '#e6c280';
    ctx.fillRect(sx - 15, y - 10, 30, 20);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(sx - 18, y - 20, 36, 10);
    ctx.fillStyle = '#f1faee';
    ctx.fillRect(sx - 12, y - 20, 8, 10);
    ctx.fillRect(sx + 4, y - 20, 8, 10);
  }
}

function drawShrine(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#d63a2f';
  ctx.fillRect(x - 30, y - 50, 8, 50);
  ctx.fillRect(x + 22, y - 50, 8, 50);
  ctx.fillRect(x - 35, y - 55, 70, 8);
  ctx.fillRect(x - 32, y - 40, 64, 6);
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.arc(x - 35, y - 25, 6, 0, Math.PI * 2);
  ctx.arc(x + 35, y - 25, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
  ctx.beginPath();
  ctx.arc(x - 35, y - 25, 15, 0, Math.PI * 2);
  ctx.arc(x + 35, y - 25, 15, 0, Math.PI * 2);
  ctx.fill();
}

function drawFort(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(x - 40, y - 30, 80, 30);
  ctx.fillStyle = '#666';
  ctx.fillRect(x - 45, y - 50, 15, 50);
  ctx.fillRect(x + 30, y - 50, 15, 50);
  ctx.fillStyle = '#7a7a7a';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(x - 45 + i * 5, y - 55, 5, 5);
    ctx.fillRect(x + 30 + i * 5, y - 55, 5, 5);
  }
  ctx.fillStyle = '#333';
  ctx.fillRect(x, y - 70, 2, 20);
  ctx.fillStyle = '#d63a2f';
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 70);
  ctx.lineTo(x + 20, y - 65);
  ctx.lineTo(x + 2, y - 60);
  ctx.fill();
}

function drawObservatory(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  ctx.fillStyle = '#e0e0e0';
  ctx.beginPath();
  ctx.arc(x, y - 20, 35, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 35, y - 20, 70, 20);
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 55);
  ctx.lineTo(x + 10, y - 55);
  ctx.lineTo(x + 8, y - 35);
  ctx.lineTo(x - 8, y - 35);
  ctx.fill();
  ctx.fillStyle = '#555';
  ctx.save();
  ctx.translate(x, y - 55);
  ctx.rotate(-0.3 + Math.sin(t * 0.5) * 0.2);
  ctx.fillRect(-4, -25, 8, 25);
  ctx.restore();
}

function drawGrove(ctx, isl, t) {
  const x = isl.spot.x, y = isl.spot.y;
  for (let i = 0; i < 5; i++) {
    const tx = x + Math.cos(i * 1.2) * 25;
    const ty = y + Math.sin(i * 1.2) * 25;
    ctx.fillStyle = '#4a3b2c';
    ctx.fillRect(tx - 4, ty - 10, 8, 20);
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.arc(tx, ty - 25, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#40916c';
    ctx.beginPath();
    ctx.arc(tx + 5, ty - 20, 15, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLandmark(ctx, isl, t) {
  switch (isl.landmark) {
    case 'lighthouse': drawLighthouse(ctx, isl, t); break;
    case 'windmill': drawWindmill(ctx, isl, t); break;
    case 'volcano': drawVolcano(ctx, isl, t); break;
    case 'harbor': drawHarbor(ctx, isl, t); break;
    case 'market': drawMarket(ctx, isl, t); break;
    case 'shrine': drawShrine(ctx, isl, t); break;
    case 'fort': drawFort(ctx, isl, t); break;
    case 'observatory': drawObservatory(ctx, isl, t); break;
    case 'grove': drawGrove(ctx, isl, t); break;
  }
}

export function drawWorld(ctx, G) {
  const cam = G.camera;
  const zoom = cam.zoom;
  const cx = cam.x;
  const cy = cam.y;
  const time = G.time;
  const level = tideLevel(G.tide);

  // Sea backdrop in screen space, then camera transform for world drawing.
  const seaGrad = ctx.createLinearGradient(0, 0, 0, G.H);
  seaGrad.addColorStop(0, '#0d4d66');
  seaGrad.addColorStop(1, '#1b8a9e');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, G.W, G.H);
  ctx.save();
  ctx.translate(G.W / 2, G.H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);

  // Deep water gradient
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  grad.addColorStop(0, '#0d4d66');
  grad.addColorStop(1, '#1b8a9e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Wave speckles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  for (let x = 0; x < WORLD_W; x += 40) {
    for (let y = 0; y < WORLD_H; y += 40) {
      const h = hash(x, y, time);
      if (h > 0.7) {
        const size = 2 + h * 4;
        const alpha = 0.1 + (h * 0.2) * (0.5 + 0.5 * Math.sin(time * 2 + h * 10));
        ctx.globalAlpha = alpha;
        ctx.fillRect(x + h * 10, y + h * 10, size, size);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Cloud shadows
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let i = 0; i < 5; i++) {
    const sx = (time * 8 + i * 600) % (WORLD_W + 800) - 400;
    const sy = 300 + i * 350;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 250, 80, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Paths
  ctx.strokeStyle = '#8b7355';
  ctx.lineWidth = 12;
  ctx.setLineDash([]);
  for (const isl of ISLANDS) {
    const dock = isl.dock;
    const spot = isl.spot;
    ctx.beginPath();
    ctx.moveTo(dock.x, dock.y);
    ctx.lineTo(spot.x, spot.y);
    ctx.stroke();
    const houses = G.decor.houses.filter(h => h.islandId === isl.id);
    for (const h of houses) {
      ctx.beginPath();
      ctx.moveTo(spot.x, spot.y);
      ctx.lineTo(h.x, h.y);
      ctx.stroke();
    }
  }

  // Islands
  for (const isl of ISLANDS) {
    const x = isl.cx;
    const y = isl.cy;
    const rx = isl.rx;
    const ry = isl.ry;

    // Sand ring
    const sandRx = rx * (1.0 - level * 0.25);
    const sandRy = ry * (1.0 - level * 0.25);
    ctx.fillStyle = '#ecd9a0';
    ctx.beginPath();
    ctx.ellipse(x, y, sandRx, sandRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grass
    ctx.fillStyle = '#58a85c';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mow patches
    ctx.fillStyle = '#7bc47f';
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2 + time * 0.1;
      const px = x + Math.cos(angle) * rx * 0.5;
      const py = y + Math.sin(angle) * ry * 0.5;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * 0.2, ry * 0.15, angle, 0, Math.PI * 2);
      ctx.fill();
    }

    // Foam ring
    const foamPulse = 1.0 + 0.05 * Math.sin(time * 3);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * (1.02 * foamPulse), ry * (1.02 * foamPulse), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bridges + flood overlay
  for (const br of BRIDGES) {
    const dx = br.x2 - br.x1;
    const dy = br.y2 - br.y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);
    const w = 72;

    ctx.save();
    ctx.translate(br.x1, br.y1);
    ctx.rotate(angle);

    // Causeway
    ctx.fillStyle = '#9e9e9e';
    ctx.fillRect(0, -w / 2, len, w);

    // Posts
    ctx.fillStyle = '#4a3b2c';
    for (let i = 0; i < 4; i++) {
      const px = (len / 5) * (i + 0.5);
      ctx.fillRect(px - 3, -w / 2 - 10, 6, 20);
    }

    // Flood overlay
    const state = bridgeState(G.tide);
    if (state !== 'open') {
      const floodStart = 0.5;
      const floodProgress = clamp((level - floodStart) / (0.72 - floodStart), 0, 1);
      const floodLen = len * floodProgress;
      ctx.fillStyle = 'rgba(13, 77, 102, 0.7)';
      ctx.fillRect(len / 2 - floodLen / 2, -w / 2, floodLen, w);

      if (level > 0.72) {
        ctx.fillStyle = '#3a2b1c';
        for (let i = 0; i < 4; i++) {
          const px = (len / 5) * (i + 0.5);
          if (Math.abs(px - len / 2) < floodLen / 2) {
            ctx.fillRect(px - 3, -w / 2 - 10, 6, 20);
          }
        }
      }
    }
    ctx.restore();
  }

  // Docks
  ctx.fillStyle = '#8b5a2b';
  for (const isl of ISLANDS) {
    const d = isl.dock;
    ctx.fillRect(d.x - 15, d.y - 8, 30, 16);
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(d.x - 18, d.y - 10, 4, 20);
    ctx.fillRect(d.x + 14, d.y - 10, 4, 20);
    ctx.fillStyle = '#8b5a2b';
  }

  // Decor
  for (const h of G.decor.houses) {
    if (!inView(h.x, h.y, 40, 40, 50, G)) continue;
    ctx.fillStyle = '#e8d5b8';
    ctx.fillRect(h.x - 15, h.y - 15, 30, 30);
    ctx.fillStyle = '#c65b39';
    ctx.beginPath();
    ctx.moveTo(h.x - 20, h.y - 15);
    ctx.lineTo(h.x, h.y - 35);
    ctx.lineTo(h.x + 20, h.y - 15);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(h.x + 8, h.y - 30, 6, 12);
  }

  for (const s of G.decor.stalls) {
    if (!inView(s.x, s.y, 50, 40, 50, G)) continue;
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(s.x - 20, s.y - 15, 40, 30);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(s.x - 22, s.y - 25, 44, 10);
    ctx.fillStyle = '#f1faee';
    ctx.fillRect(s.x - 15, s.y - 25, 10, 10);
    ctx.fillRect(s.x + 5, s.y - 25, 10, 10);
  }

  for (const t of G.decor.trees) {
    if (!inView(t.x, t.y, 40, 40, 50, G)) continue;
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(t.x - 3, t.y - 5, 6, 15);
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 15, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const r of G.decor.rocks) {
    if (!inView(r.x, r.y, 20, 20, 50, G)) continue;
    ctx.fillStyle = '#888';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const f of G.decor.flowers) {
    if (!inView(f.x, f.y, 10, 10, 50, G)) continue;
    ctx.fillStyle = f.color || '#ff99c2';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Landmarks
  for (const isl of ISLANDS) {
    drawLandmark(ctx, isl, time);
  }

  // Island Labels
  ctx.font = 'bold 27px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const isl of ISLANDS) {
    const labelY = isl.cy - isl.ry - 40;
    const textW = ctx.measureText(isl.name).width;
    ctx.fillStyle = 'rgba(6, 40, 54, 0.55)';
    ctx.fillRect(isl.cx - textW / 2 - 8, labelY - 18, textW + 16, 36);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeText(isl.name, isl.cx, labelY);
    ctx.fillStyle = '#fff';
    ctx.fillText(isl.name, isl.cx, labelY);
  }

  // Vignette
  const vigGrad = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.3, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.8);
  vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vigGrad.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vigGrad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  ctx.restore();
}
