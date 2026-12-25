// render.js — paper-lantern dusk vale: deep teal shadows, amber lantern
// glow, vermillion accents. Pre-rendered smooth terrain, y-sorted sprites,
// eight silhouette landmarks, water shimmer, day-night light.

import {
  WORLD_W, WORLD_H, RIVER, ROADS, LAKE, BRIDGE, TREES, PINES, ROCKS, FLOWERS,
  REEDS, HOUSES, LANDMARKS, biomeAt, mulberry,
} from './world.js';
import { RACE_START, RACE_RINGS } from './race.js';

const BIOME_COLORS = {
  grass: '#4f9a52', forest: '#2e6b46', meadow: '#7fb84f', ridge: '#5d8a5e',
  marsh: '#3f7d63', shore: '#e8d29b', road: '#c9a86a', water: '#1d6f8e',
};
export const INK = '#17352e';

export function createTerrainCanvas() {
  const scale = 0.5;
  const c = document.createElement('canvas');
  c.width = WORLD_W * scale; c.height = WORLD_H * scale;
  const g = c.getContext('2d');
  const cell = 10;
  for (let y = 0; y < WORLD_H; y += cell) {
    for (let x = 0; x < WORLD_W; x += cell) {
      g.fillStyle = BIOME_COLORS[biomeAt(x + cell / 2, y + cell / 2)];
      g.fillRect(x * scale, y * scale, cell * scale + 1, cell * scale + 1);
    }
  }
  // broad painterly washes so biome edges melt instead of stepping
  const rng = mulberry(777);
  for (let i = 0; i < 900; i++) {
    const x = rng() * c.width, y = rng() * c.height, r = 26 + rng() * 90;
    const wash = g.createRadialGradient(x, y, 2, x, y, r);
    const tone = rng();
    wash.addColorStop(0, tone > 0.66 ? 'rgba(255,214,120,0.10)' : tone > 0.33 ? 'rgba(16,70,52,0.13)' : 'rgba(140,220,150,0.08)');
    wash.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = wash;
    g.beginPath(); g.ellipse(x, y, r, r * 0.58, rng() * 3, 0, 7); g.fill();
  }
  // grass tuft speckles + tiny wildflower drifts
  for (let i = 0; i < 5200; i++) {
    const x = rng() * c.width, y = rng() * c.height;
    g.fillStyle = rng() > 0.82 ? 'rgba(255,209,232,0.5)' : rng() > 0.5 ? 'rgba(220,255,190,0.20)' : 'rgba(10,50,36,0.22)';
    g.fillRect(x, y, 2.2, 3.6);
  }
  // river + lake with pale banks
  const strokePath = (pts, width, color) => {
    g.strokeStyle = color; g.lineWidth = width * scale; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x * scale, y * scale) : g.moveTo(x * scale, y * scale)));
    g.stroke();
  };
  strokePath(RIVER, 156, '#e8d29b');
  strokePath(RIVER, 138, '#9fd8c9');
  strokePath(RIVER, 124, '#1d6f8e');
  strokePath(RIVER, 84, '#2b93b5');
  strokePath(RIVER, 34, '#57b8cf');
  g.fillStyle = '#e8d29b';
  g.beginPath(); g.ellipse(LAKE.x * scale, LAKE.y * scale, (LAKE.rx + 30) * scale, (LAKE.ry + 30) * scale, 0, 0, 7); g.fill();
  g.fillStyle = '#9fd8c9';
  g.beginPath(); g.ellipse(LAKE.x * scale, LAKE.y * scale, (LAKE.rx + 12) * scale, (LAKE.ry + 12) * scale, 0, 0, 7); g.fill();
  g.fillStyle = '#1d6f8e';
  g.beginPath(); g.ellipse(LAKE.x * scale, LAKE.y * scale, LAKE.rx * scale, LAKE.ry * scale, 0, 0, 7); g.fill();
  g.fillStyle = '#2b93b5';
  g.beginPath(); g.ellipse((LAKE.x - 60) * scale, (LAKE.y - 90) * scale, LAKE.rx * 0.72 * scale, LAKE.ry * 0.72 * scale, 0, 0, 7); g.fill();
  // roads: dark edge, pale centre, dashed wheel ruts
  for (const road of ROADS) {
    strokePath(road, 64, '#8a6238');
    strokePath(road, 54, '#c9a86a');
    strokePath(road, 40, '#dec08a');
  }
  g.setLineDash([7, 9]);
  for (const road of ROADS) strokePath(road, 3, 'rgba(120,90,50,0.55)');
  g.setLineDash([]);
  // stepping stones + amber lantern posts lighting every road: the motif
  const postRng = mulberry(4242);
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const seg = Math.hypot(bx - ax, by - ay);
      for (let d = 90; d < seg; d += 190) {
        const t = d / seg, side = (Math.floor(d / 190) % 2) ? 1 : -1;
        const px = ax + (bx - ax) * t + (-(by - ay) / seg) * 44 * side;
        const py = ay + (by - ay) * t + ((bx - ax) / seg) * 44 * side;
        const glow = g.createRadialGradient(px * scale, py * scale, 1, px * scale, py * scale, 30 * scale);
        glow.addColorStop(0, 'rgba(255,205,110,0.55)');
        glow.addColorStop(1, 'rgba(255,205,110,0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(px * scale, py * scale, 30 * scale, 0, 7); g.fill();
        g.fillStyle = '#4a3220';
        g.fillRect((px - 2) * scale, (py - 26) * scale, 4 * scale, 26 * scale);
        g.fillStyle = postRng() > 0.5 ? '#e2543e' : '#f2a541';
        g.beginPath(); g.ellipse(px * scale, (py - 32) * scale, 7 * scale, 9 * scale, 0, 0, 7); g.fill();
        g.fillStyle = '#ffe9a8';
        g.beginPath(); g.ellipse(px * scale, (py - 32) * scale, 3.4 * scale, 5 * scale, 0, 0, 7); g.fill();
      }
      for (let d = 30; d < seg; d += 74) {
        const t = d / seg;
        const px = ax + (bx - ax) * t + (postRng() - 0.5) * 26;
        const py = ay + (by - ay) * t + (postRng() - 0.5) * 26;
        g.fillStyle = 'rgba(140,110,70,0.5)';
        g.beginPath(); g.ellipse(px * scale, py * scale, 9 * scale, 5.5 * scale, postRng() * 3, 0, 7); g.fill();
      }
    }
  }
  // village plaza + fields
  g.fillStyle = '#dcc08a';
  g.beginPath(); g.ellipse(920 * scale, 1520 * scale, 190 * scale, 130 * scale, 0, 0, 7); g.fill();
  const field = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.beginPath(); g.roundRect(x * scale, y * scale, w * scale, h * scale, 26 * scale); g.fill();
    g.save();
    g.beginPath(); g.roundRect(x * scale, y * scale, w * scale, h * scale, 26 * scale); g.clip();
    g.strokeStyle = 'rgba(90,70,30,0.28)'; g.lineWidth = 2;
    for (let i = 1; i < 9; i++) {
      g.beginPath();
      g.moveTo(x * scale, (y + h * i / 9) * scale);
      g.quadraticCurveTo((x + w / 2) * scale, (y + h * i / 9 + 14) * scale, (x + w) * scale, (y + h * i / 9) * scale);
      g.stroke();
    }
    g.restore();
  };
  field(240, 760, 300, 190, '#c8a84e'); field(560, 820, 240, 160, '#9ab84e');
  field(2660, 1760, 380, 230, '#c8a84e'); field(120, 1780, 330, 210, '#8fb84e');
  g.strokeStyle = 'rgba(90,70,30,0.35)'; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    g.beginPath(); g.moveTo(240 * scale, (780 + i * 15) * scale); g.lineTo(540 * scale, (780 + i * 15) * scale); g.stroke();
    g.beginPath(); g.moveTo(2660 * scale, (1785 + i * 18) * scale); g.lineTo(3040 * scale, (1785 + i * 18) * scale); g.stroke();
  }
  return c;
}

function shadow(g, x, y, rx) {
  g.fillStyle = 'rgba(20,40,25,0.28)';
  g.beginPath(); g.ellipse(x, y, rx, rx * 0.36, 0, 0, 7); g.fill();
}

export function drawPerson(g, x, y, color, hat, dir, walk, scale = 1, lantern = false) {
  const bob = Math.abs(Math.sin(walk)) * 3 * scale;
  const swing = Math.sin(walk) * 7 * scale;
  shadow(g, x, y + 2, 13 * scale);
  g.strokeStyle = '#3a2c22'; g.lineWidth = 5 * scale; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 4 * scale, y - 14 * scale - bob); g.lineTo(x - 4 * scale + swing, y); g.stroke();
  g.beginPath(); g.moveTo(x + 4 * scale, y - 14 * scale - bob); g.lineTo(x + 4 * scale - swing, y); g.stroke();
  // cloak / tunic with ink rim + cream trim
  g.fillStyle = color;
  g.strokeStyle = 'rgba(23,53,46,0.85)'; g.lineWidth = 2.2 * scale;
  g.beginPath();
  g.moveTo(x - 12 * scale, y - 11 * scale - bob);
  g.quadraticCurveTo(x - 15 * scale, y - 34 * scale - bob, x, y - 39 * scale - bob);
  g.quadraticCurveTo(x + 15 * scale, y - 34 * scale - bob, x + 12 * scale, y - 11 * scale - bob);
  g.quadraticCurveTo(x, y - 7 * scale - bob, x - 12 * scale, y - 11 * scale - bob);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,247,224,0.85)';
  g.fillRect(x - 1.8 * scale, y - 37 * scale - bob, 3.6 * scale, 24 * scale);
  // vermillion scarf, streaming behind
  g.fillStyle = '#e2543e';
  g.beginPath();
  g.moveTo(x - 7 * scale, y - 38 * scale - bob);
  g.quadraticCurveTo(x - 20 * scale - swing, y - 34 * scale - bob, x - 23 * scale - swing, y - 24 * scale - bob);
  g.quadraticCurveTo(x - 12 * scale, y - 27 * scale - bob, x - 5 * scale, y - 31 * scale - bob);
  g.closePath(); g.fill();
  g.beginPath(); g.ellipse(x, y - 37 * scale - bob, 8 * scale, 3.6 * scale, 0, 0, 7); g.fill();
  // satchel
  g.fillStyle = '#7a4a26';
  g.beginPath(); g.roundRect(x - 14 * scale, y - 22 * scale - bob, 9 * scale, 10 * scale, 2.5 * scale); g.fill();
  g.fillStyle = '#f2c14e'; g.fillRect(x - 11 * scale, y - 19 * scale - bob, 3 * scale, 3 * scale);
  // arms
  g.strokeStyle = color; g.lineWidth = 5 * scale;
  g.beginPath(); g.moveTo(x - 9 * scale, y - 32 * scale - bob); g.lineTo(x - 14 * scale - swing * 0.6, y - 18 * scale - bob); g.stroke();
  g.beginPath(); g.moveTo(x + 9 * scale, y - 32 * scale - bob); g.lineTo(x + 14 * scale + swing * 0.6, y - 18 * scale - bob); g.stroke();
  // head + hat
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(x, y - 44 * scale - bob, 8.5 * scale, 0, 7); g.fill();
  g.fillStyle = hat;
  g.beginPath(); g.ellipse(x, y - 50 * scale - bob, 13 * scale, 4.5 * scale, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(x, y - 51 * scale - bob, 7.5 * scale, Math.PI, 0); g.fill();
  if (dir !== 0) {
    g.fillStyle = '#2b2118';
    g.beginPath(); g.arc(x + dir * 3.4 * scale, y - 44 * scale - bob, 1.3 * scale, 0, 7); g.fill();
  }
  if (lantern) {
    const lx = x + 20 * scale, ly = y - 20 * scale - bob + Math.sin(walk * 0.7) * 2;
    const glow = g.createRadialGradient(lx, ly, 2, lx, ly, 58 * scale);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)');
    glow.addColorStop(0.45, 'rgba(255,170,80,0.32)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(lx, ly, 58 * scale, 0, 7); g.fill();
    // ribbed paper lantern on a cord
    g.strokeStyle = '#4a3220'; g.lineWidth = 1.8 * scale;
    g.beginPath(); g.moveTo(x + 13 * scale, y - 26 * scale - bob); g.lineTo(lx, ly - 11 * scale); g.stroke();
    g.fillStyle = '#f2a541';
    g.beginPath(); g.ellipse(lx, ly, 8.5 * scale, 11 * scale, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(160,80,20,0.85)'; g.lineWidth = 1.3 * scale;
    for (const f of [-0.62, -0.3, 0, 0.3, 0.62]) {
      g.beginPath(); g.ellipse(lx, ly, Math.max(1.4, 8.5 * Math.cos(f * 1.4)) * scale, 11 * scale, 0, 0, 7); g.stroke();
    }
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.ellipse(lx, ly, 3.6 * scale, 6 * scale, 0, 0, 7); g.fill();
    g.fillStyle = '#5a3a1a';
    g.fillRect(lx - 4 * scale, ly - 13 * scale, 8 * scale, 3.4 * scale);
    g.fillRect(lx - 4 * scale, ly + 10 * scale, 8 * scale, 3.4 * scale);
    g.strokeStyle = '#e2543e'; g.lineWidth = 2 * scale;
    g.beginPath(); g.moveTo(lx, ly + 13 * scale); g.lineTo(lx + Math.sin(walk) * 2, ly + 20 * scale); g.stroke();
  }
}

function drawTree(g, t, pine) {
  const s = t.s * 0.88;
  shadow(g, t.x, t.y, 22 * s);
  // gnarled trunk with a branch or two
  g.strokeStyle = '#5a3d24'; g.lineCap = 'round';
  g.lineWidth = 7 * s;
  g.beginPath(); g.moveTo(t.x, t.y); g.quadraticCurveTo(t.x + (t.v - 0.5) * 10 * s, t.y - 20 * s, t.x + (t.v - 0.5) * 16 * s, t.y - 34 * s); g.stroke();
  g.lineWidth = 4 * s;
  g.beginPath(); g.moveTo(t.x, t.y - 22 * s); g.quadraticCurveTo(t.x - 14 * s, t.y - 34 * s, t.x - 20 * s, t.y - 46 * s); g.stroke();
  g.beginPath(); g.moveTo(t.x, t.y - 26 * s); g.quadraticCurveTo(t.x + 14 * s, t.y - 38 * s, t.x + 21 * s, t.y - 50 * s); g.stroke();
  const cx = t.x + (t.v - 0.5) * 14 * s, cy = t.y - 52 * s;
  if (pine) {
    // layered indigo-teal pine with amber rim light
    const tiers = ['#17453c', '#1f5c4a', '#2a7257', '#35855f'];
    for (let i = 0; i < 4; i++) {
      const w = (44 - i * 9) * s, top = t.y - (30 + i * 21) * s;
      g.fillStyle = tiers[i];
      g.beginPath();
      g.moveTo(t.x - w / 2, top + 24 * s);
      g.quadraticCurveTo(t.x - w / 4, top + 8 * s, t.x, top);
      g.quadraticCurveTo(t.x + w / 4, top + 8 * s, t.x + w / 2, top + 24 * s);
      g.quadraticCurveTo(t.x, top + 30 * s, t.x - w / 2, top + 24 * s);
      g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(255,205,110,0.55)'; g.lineWidth = 2.4 * s;
    g.beginPath(); g.moveTo(t.x + 3 * s, t.y - 96 * s); g.quadraticCurveTo(t.x + 14 * s, t.y - 70 * s, t.x + 19 * s, t.y - 44 * s); g.stroke();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.arc(t.x, t.y - 98 * s, 2.6 * s, 0, 7); g.fill();
    return;
  }
  // broadleaf species picked by seed: round, umbrella, willow, blossom, amber
  const species = t.v < 0.42 ? 0 : t.v < 0.62 ? 1 : t.v < 0.84 ? 2 : t.v < 0.93 ? 3 : 4;
  const palettes = [
    ['#1f5c3a', '#2e7d46', '#43a355', '#6fc46a'],
    ['#256b4a', '#35915f', '#4db877', '#83d69a'],
    ['#2a7257', '#3f9a72', '#5cb98a', '#93d8ae'],
    ['#8a4a63', '#c46a8a', '#e89ab5', '#f7c8d8'],
    ['#8a5a1e', '#c47d2a', '#e8a13a', '#f7c65e'],
  ][species];
  const blobs = species === 1
    ? [[0, -6, 30], [-24, 2, 20], [24, 2, 20], [-12, -14, 18], [13, -13, 17]]
    : [[0, -12, 24], [-19, 0, 19], [19, -1, 19], [-9, -24, 17], [11, -22, 16], [0, 4, 18]];
  blobs.forEach(([dx, dy, r], i) => {
    g.fillStyle = palettes[Math.min(3, i % 4)];
    g.beginPath(); g.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); g.fill();
  });
  // sunlit crown + ink crescent underside
  g.fillStyle = palettes[3];
  g.beginPath(); g.arc(cx - 9 * s, cy - 20 * s, 13 * s, 0, 7); g.fill();
  g.strokeStyle = 'rgba(23,53,46,0.5)'; g.lineWidth = 3 * s;
  g.beginPath(); g.arc(cx, cy - 4 * s, 27 * s, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  if (species === 2) { // willow curtains
    g.strokeStyle = 'rgba(63,154,114,0.8)'; g.lineWidth = 2.6 * s;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(cx + i * 8 * s, cy + 2 * s);
      g.quadraticCurveTo(cx + i * 10 * s, cy + 26 * s, cx + i * 9 * s, cy + 44 * s);
      g.stroke();
    }
  }
  if (species === 3 || species === 4) { // blossom / amber fruit dots
    g.fillStyle = species === 3 ? '#fff0f5' : '#e2543e';
    for (let i = 0; i < 9; i++) {
      const a = t.v * 20 + i * 2.4;
      g.beginPath(); g.arc(cx + Math.cos(a) * 20 * s, cy - 8 * s + Math.sin(a) * 15 * s, 2.7 * s, 0, 7); g.fill();
    }
  }
  if (t.v > 0.86) { // a festival lantern hung in the branches
    const lx = cx + 17 * s, ly = cy + 16 * s;
    const glow = g.createRadialGradient(lx, ly, 1, lx, ly, 26 * s);
    glow.addColorStop(0, 'rgba(255,205,110,0.7)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, 26 * s, 0, 7); g.fill();
    g.fillStyle = '#e2543e';
    g.beginPath(); g.ellipse(lx, ly, 5.5 * s, 7.5 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.ellipse(lx, ly, 2.4 * s, 4 * s, 0, 0, 7); g.fill();
  }
}

function drawHouse(g, h, time) {
  shadow(g, h.x, h.y + h.h / 2, h.w * 0.58);
  g.fillStyle = h.wall;
  g.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  g.strokeStyle = 'rgba(110,80,50,0.5)'; g.lineWidth = 3;
  g.strokeRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  g.beginPath(); g.moveTo(h.x - h.w / 2, h.y); g.lineTo(h.x + h.w / 2, h.y); g.stroke();
  // stone base
  g.fillStyle = '#8a8f7d';
  g.fillRect(h.x - h.w / 2 - 3, h.y + h.h / 2 - 12, h.w + 6, 12);
  // curved swept roof, upturned eaves, tile ridges
  g.fillStyle = h.roof;
  g.strokeStyle = 'rgba(23,53,46,0.65)'; g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(h.x - h.w / 2 - 20, h.y - h.h / 2 - 2);
  g.quadraticCurveTo(h.x - h.w / 4, h.y - h.h / 2 - 34, h.x, h.y - h.h / 2 - 52);
  g.quadraticCurveTo(h.x + h.w / 4, h.y - h.h / 2 - 34, h.x + h.w / 2 + 20, h.y - h.h / 2 - 2);
  g.quadraticCurveTo(h.x + h.w / 2 + 8, h.y - h.h / 2 + 12, h.x + h.w / 2 - 2, h.y - h.h / 2 + 8);
  g.lineTo(h.x - h.w / 2 + 2, h.y - h.h / 2 + 8);
  g.quadraticCurveTo(h.x - h.w / 2 - 8, h.y - h.h / 2 + 12, h.x - h.w / 2 - 20, h.y - h.h / 2 - 2);
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(h.x + i * h.w / 7, h.y - h.h / 2 + 6);
    g.quadraticCurveTo(h.x + i * h.w / 9, h.y - h.h / 2 - 26, h.x, h.y - h.h / 2 - 50);
    g.stroke();
  }
  g.fillStyle = '#f2c14e';
  g.beginPath(); g.arc(h.x, h.y - h.h / 2 - 54, 5, 0, 7); g.fill();
  // hanging shop sign + door lantern
  g.strokeStyle = '#4a3220'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(h.x + h.w / 2 - 6, h.y - h.h / 2 + 16); g.lineTo(h.x + h.w / 2 + 16, h.y - h.h / 2 + 16); g.stroke();
  g.fillStyle = '#f6ecd8';
  g.beginPath(); g.roundRect(h.x + h.w / 2 + 4, h.y - h.h / 2 + 16, 20, 26, 4); g.fill();
  g.strokeStyle = '#7a4a26'; g.lineWidth = 2; g.stroke();
  g.fillStyle = h.roof; g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center';
  g.fillText('◆', h.x + h.w / 2 + 14, h.y - h.h / 2 + 35);
  const dlx = h.x - 26, dly = h.y + h.h / 2 - 34;
  const dglow = g.createRadialGradient(dlx, dly, 1, dlx, dly, 34);
  dglow.addColorStop(0, 'rgba(255,205,110,0.75)'); dglow.addColorStop(1, 'rgba(255,205,110,0)');
  g.fillStyle = dglow; g.beginPath(); g.arc(dlx, dly, 34, 0, 7); g.fill();
  g.fillStyle = '#e2543e';
  g.beginPath(); g.ellipse(dlx, dly, 7, 9.5, 0, 0, 7); g.fill();
  g.fillStyle = '#ffe9a8';
  g.beginPath(); g.ellipse(dlx, dly, 3, 5, 0, 0, 7); g.fill();
  // door + glowing windows
  g.fillStyle = '#5a3a1a';
  g.fillRect(h.x - 11, h.y + h.h / 2 - 38, 22, 38);
  g.fillStyle = '#ffd98a';
  const flicker = 0.85 + Math.sin(time * 3 + h.x) * 0.15;
  g.globalAlpha = flicker;
  g.fillRect(h.x - h.w / 2 + 14, h.y - 8, 18, 18);
  g.fillRect(h.x + h.w / 2 - 32, h.y - 8, 18, 18);
  g.globalAlpha = 1;
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 2;
  g.strokeRect(h.x - h.w / 2 + 14, h.y - 8, 18, 18);
  g.strokeRect(h.x + h.w / 2 - 32, h.y - 8, 18, 18);
  // chimney smoke
  g.fillStyle = '#8a7a68'; g.fillRect(h.x + h.w / 4, h.y - h.h / 2 - 44, 13, 26);
  g.fillStyle = 'rgba(240,240,240,0.5)';
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.25 + i / 3 + h.x * 0.001) % 1;
    g.beginPath(); g.arc(h.x + h.w / 4 + 6 + p * 22, h.y - h.h / 2 - 50 - p * 44, 5 + p * 9, 0, 7); g.fill();
  }
}

function drawWindmill(g, time) {
  const { x, y } = LANDMARKS[1];
  shadow(g, x, y + 8, 52);
  g.fillStyle = '#e8dcc0';
  g.beginPath(); g.moveTo(x - 34, y + 6); g.lineTo(x - 20, y - 118); g.lineTo(x + 20, y - 118); g.lineTo(x + 34, y + 6); g.closePath(); g.fill();
  g.fillStyle = '#a8432b';
  g.beginPath(); g.moveTo(x - 27, y - 114); g.lineTo(x, y - 152); g.lineTo(x + 27, y - 114); g.closePath(); g.fill();
  g.fillStyle = '#5a3a1a'; g.fillRect(x - 10, y - 36, 20, 36);
  g.fillStyle = '#ffd98a'; g.fillRect(x - 8, y - 92, 16, 16);
  const a = time * 0.55;
  g.save(); g.translate(x, y - 128); g.rotate(a);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    g.strokeStyle = '#6b4a2c'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -86); g.stroke();
    g.fillStyle = 'rgba(250,244,220,0.94)';
    g.fillRect(3, -86, 24, 62);
    g.strokeStyle = 'rgba(110,80,50,0.6)'; g.lineWidth = 2; g.strokeRect(3, -86, 24, 62);
  }
  g.restore();
  g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(x, y - 128, 8, 0, 7); g.fill();
}

function drawObservatory(g, time) {
  const { x, y } = LANDMARKS[2];
  shadow(g, x, y + 10, 62);
  g.fillStyle = '#cfd4dc';
  g.fillRect(x - 44, y - 86, 88, 92);
  g.fillStyle = '#9aa5b5'; g.fillRect(x - 44, y - 86, 20, 92);
  g.fillStyle = '#476b9e';
  g.beginPath(); g.arc(x, y - 86, 50, Math.PI, 0); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.3)';
  g.beginPath(); g.arc(x - 16, y - 104, 18, Math.PI, 0); g.fill();
  g.save(); g.translate(x + 12, y - 118); g.rotate(-0.62 + Math.sin(time * 0.2) * 0.05);
  g.fillStyle = '#c9a24e'; g.fillRect(0, -8, 84, 16);
  g.fillStyle = '#8a6d2a'; g.fillRect(70, -11, 16, 22);
  g.restore();
  g.fillStyle = '#ffd98a';
  g.fillRect(x - 30, y - 58, 15, 15); g.fillRect(x + 16, y - 58, 15, 15);
  g.fillStyle = '#33455e'; g.fillRect(x - 11, y - 40, 22, 46);
  g.fillStyle = '#fff3c4';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x - 34 + i * 17, y - 96 - (i % 2) * 12, 2, 0, 7); g.fill(); }
}

function drawBeacon(g, time, lit, darkness) {
  const { x, y } = LANDMARKS[5];
  shadow(g, x, y + 12, 66);
  // striped tower
  for (let i = 0; i < 5; i++) {
    const w = 58 - i * 5, top = y - i * 42;
    g.fillStyle = i % 2 ? '#c94f38' : '#f6ecd8';
    g.beginPath();
    g.moveTo(x - w / 2, top); g.lineTo(x - (w - 5) / 2, top - 42);
    g.lineTo(x + (w - 5) / 2, top - 42); g.lineTo(x + w / 2, top);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#33455e'; g.fillRect(x - 12, y - 44, 24, 44);
  g.fillStyle = '#ffd98a'; g.fillRect(x - 7, y - 128, 14, 14); g.fillRect(x - 7, y - 196, 14, 14);
  // lamp room
  g.fillStyle = '#22344d'; g.fillRect(x - 24, y - 238, 48, 30);
  const glowPower = lit ? 1 : 0.25;
  const glow = g.createRadialGradient(x, y - 223, 4, x, y - 223, lit ? 340 : 70);
  glow.addColorStop(0, `rgba(255,220,140,${0.9 * glowPower})`);
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(x, y - 223, lit ? 340 : 70, 0, 7); g.fill();
  g.fillStyle = lit ? '#ffe9a8' : '#9a8a6a';
  g.beginPath(); g.arc(x, y - 223, 13, 0, 7); g.fill();
  g.fillStyle = '#c94f38';
  g.beginPath(); g.moveTo(x - 30, y - 238); g.lineTo(x, y - 272); g.lineTo(x + 30, y - 238); g.closePath(); g.fill();
  if (lit || darkness > 0.35) {
    for (const flip of [0, Math.PI]) {
      g.save(); g.translate(x, y - 223); g.rotate(time * 0.5 + flip);
      const beam = g.createLinearGradient(0, 0, 760, 0);
      beam.addColorStop(0, `rgba(255,230,160,${lit ? 0.5 : 0.13})`);
      beam.addColorStop(1, 'rgba(255,230,160,0)');
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(0, -10); g.lineTo(760, -110); g.lineTo(760, 110); g.lineTo(0, 10); g.closePath(); g.fill();
      g.restore();
    }
    if (lit) for (let i = 0; i < 17; i++) {
      const a = i * 2.399 + time * 0.4, r = 60 + (i * 53) % 300;
      g.fillStyle = `rgba(255,233,168,${0.35 + 0.5 * Math.abs(Math.sin(time * 2.4 + i))})`;
      g.beginPath(); g.arc(x + Math.cos(a) * r, y - 200 + Math.sin(a) * r * 0.55, 3.2, 0, 7); g.fill();
    }
  }
}

function drawRuins(g, time) {
  const { x, y } = LANDMARKS[4];
  g.fillStyle = 'rgba(70,110,90,0.35)';
  g.beginPath(); g.ellipse(x, y + 16, 150, 62, 0, 0, 7); g.fill();
  const pillar = (px, h, tilt) => {
    g.save(); g.translate(px, y + 8); g.rotate(tilt);
    g.fillStyle = '#b8b2a0'; g.fillRect(-13, -h, 26, h);
    g.fillStyle = '#98927e'; g.fillRect(-16, -h - 10, 32, 12); g.fillRect(-16, -8, 32, 10);
    g.strokeStyle = 'rgba(90,85,70,0.6)'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-13, -h * i / 4); g.lineTo(13, -h * i / 4); g.stroke(); }
    g.restore();
  };
  pillar(x - 92, 128, -0.03); pillar(x - 46, 84, 0.05); pillar(x + 52, 112, 0.02); pillar(x + 98, 58, -0.08);
  g.fillStyle = '#a8a28e'; g.fillRect(x - 108, y - 148, 216, 18);
  // the sunken bell
  const sway = Math.sin(time * 0.8) * 0.06;
  g.save(); g.translate(x, y - 130); g.rotate(sway);
  g.strokeStyle = '#5a5040'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.stroke();
  g.fillStyle = '#c9a24e';
  g.beginPath(); g.moveTo(-24, 62); g.quadraticCurveTo(-20, 24, 0, 20); g.quadraticCurveTo(20, 24, 24, 62); g.closePath(); g.fill();
  g.fillStyle = '#8a6d2a'; g.fillRect(-27, 60, 54, 8);
  g.restore();
}

function drawFalls(g, time) {
  const { x, y } = LANDMARKS[3];
  g.fillStyle = '#7a7f72';
  g.beginPath(); g.moveTo(x - 120, y + 30); g.lineTo(x - 70, y - 150); g.lineTo(x + 80, y - 165); g.lineTo(x + 125, y + 30); g.closePath(); g.fill();
  g.fillStyle = '#8f9484';
  g.beginPath(); g.moveTo(x - 70, y - 150); g.lineTo(x + 10, y - 160); g.lineTo(x - 6, y + 30); g.lineTo(x - 86, y + 30); g.closePath(); g.fill();
  for (let i = 0; i < 5; i++) {
    const fx = x - 38 + i * 19;
    const grad = g.createLinearGradient(0, y - 150, 0, y + 46);
    grad.addColorStop(0, 'rgba(190,235,255,0.95)');
    grad.addColorStop(1, 'rgba(110,190,230,0.75)');
    g.fillStyle = grad;
    g.fillRect(fx, y - 150, 13, 196);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    const off = (time * 260 + i * 47) % 196;
    g.fillRect(fx + 3, y - 150 + off, 4, 26);
  }
  g.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 7; i++) {
    const p = (time * 0.7 + i / 7) % 1;
    g.beginPath(); g.ellipse(x - 44 + i * 15, y + 44 - p * 16, 12 + p * 18, 6 + p * 7, 0, 0, 7); g.fill();
  }
  // faint rainbow in the mist
  const cols = ['rgba(255,90,90,0.30)', 'rgba(255,190,80,0.30)', 'rgba(120,220,120,0.28)', 'rgba(90,160,255,0.28)'];
  cols.forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = 7;
    g.beginPath(); g.arc(x, y + 40, 96 - i * 8, Math.PI * 1.08, Math.PI * 1.72); g.stroke();
  });
}

function drawBridgeAndDock(g) {
  g.save(); g.translate(BRIDGE.x, BRIDGE.y); g.rotate(BRIDGE.angle);
  shadow(g, 0, 14, 110);
  g.fillStyle = '#8a6238'; g.fillRect(-118, -34, 236, 68);
  g.fillStyle = '#a87c48';
  for (let i = 0; i < 12; i++) g.fillRect(-114 + i * 19.5, -31, 15, 62);
  g.fillStyle = '#6b4a2c'; g.fillRect(-118, -40, 236, 9); g.fillRect(-118, 31, 236, 9);
  g.restore();
  const dock = LANDMARKS[6];
  g.fillStyle = '#8a6238'; g.fillRect(dock.x - 12, dock.y - 16, 118, 30);
  g.fillStyle = '#a87c48';
  for (let i = 0; i < 6; i++) g.fillRect(dock.x - 8 + i * 19, dock.y - 13, 14, 24);
  g.fillStyle = '#6b4a2c';
  [[dock.x + 96, dock.y - 20], [dock.x + 96, dock.y + 16]].forEach(([px, py]) => { g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill(); });
  // crates, barrels, coiled rope, dock lantern
  g.fillStyle = '#a87c48'; g.fillRect(dock.x - 58, dock.y - 34, 30, 30); g.fillRect(dock.x - 52, dock.y - 60, 24, 24);
  g.strokeStyle = '#6b4a2c'; g.lineWidth = 2.4;
  g.strokeRect(dock.x - 58, dock.y - 34, 30, 30); g.strokeRect(dock.x - 52, dock.y - 60, 24, 24);
  g.beginPath(); g.moveTo(dock.x - 58, dock.y - 34); g.lineTo(dock.x - 28, dock.y - 4); g.stroke();
  for (const bx of [dock.x - 84, dock.x - 84]) {
    g.fillStyle = '#7a4a26';
    g.beginPath(); g.ellipse(bx, dock.y + 22, 13, 17, 0, 0, 7); g.fill();
    g.strokeStyle = '#4a3220'; g.lineWidth = 2.4;
    g.beginPath(); g.ellipse(bx, dock.y + 14, 13, 5, 0, 0, 7); g.stroke();
    g.beginPath(); g.ellipse(bx, dock.y + 30, 13, 5, 0, 0, 7); g.stroke();
  }
  g.strokeStyle = '#d3b078'; g.lineWidth = 4;
  g.beginPath(); g.arc(dock.x + 44, dock.y + 30, 13, 0, 7); g.stroke();
  g.beginPath(); g.arc(dock.x + 44, dock.y + 30, 7, 0, 7); g.stroke();
}

function drawGroveTree(g, time) {
  const { x, y } = LANDMARKS[7];
  shadow(g, x, y + 10, 92);
  g.strokeStyle = '#4a3220'; g.lineCap = 'round';
  g.lineWidth = 26;
  g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x - 12, y - 80, x + 6, y - 150); g.stroke();
  g.lineWidth = 13;
  for (const [dx, dy] of [[-86, -196], [-40, -228], [34, -234], [88, -198], [0, -252]]) {
    g.beginPath(); g.moveTo(x + 4, y - 140);
    g.quadraticCurveTo(x + dx * 0.55, y - 180, x + dx, y + dy + 40); g.stroke();
  }
  const canopy = [
    [0, -238, 86, '#1f5c46'], [-78, -204, 58, '#2a7257'], [78, -206, 58, '#256b4a'],
    [-38, -252, 56, '#35915f'], [42, -254, 54, '#2e7d5a'], [0, -196, 62, '#3f9a72'],
  ];
  for (const [dx, dy, r, c] of canopy) {
    g.fillStyle = c;
    g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(147,216,174,0.85)';
  g.beginPath(); g.arc(x - 34, y - 262, 30, 0, 7); g.fill();
  // dozens of paper lanterns + fireflies: the grove's signature
  for (let i = 0; i < 17; i++) {
    const a = i * 2.399, r = 34 + (i * 41) % 104;
    const lx = x + Math.cos(a) * r, ly = y - 224 + Math.sin(a) * r * 0.52 + Math.sin(time * 1.6 + i) * 3;
    const glow = g.createRadialGradient(lx, ly, 1, lx, ly, 30);
    glow.addColorStop(0, 'rgba(255,205,110,0.8)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, 30, 0, 7); g.fill();
    g.fillStyle = i % 3 ? '#f2a541' : '#e2543e';
    g.beginPath(); g.ellipse(lx, ly, 7, 9.5, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.ellipse(lx, ly, 3, 5, 0, 0, 7); g.fill();
  }
  // root shrine stones
  g.fillStyle = '#9aa08c';
  for (const dx of [-58, -34, 40, 64]) {
    g.beginPath(); g.ellipse(x + dx, y + 8, 15, 10, 0, 0, 7); g.fill();
  }
}

function drawMarket(g, time) {
  const stalls = [
    { x: 838, y: 1568, c: '#c94f38' }, { x: 1006, y: 1568, c: '#2e6f6a' }, { x: 922, y: 1448, c: '#e8a13a' },
  ];
  for (const s of stalls) {
    shadow(g, s.x, s.y + 16, 44);
    g.fillStyle = '#8a6238'; g.fillRect(s.x - 38, s.y - 6, 76, 24);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#f6ecd8' : s.c;
      g.beginPath();
      g.moveTo(s.x - 44 + i * 15, s.y - 8); g.lineTo(s.x - 36 + i * 15, s.y - 40); g.lineTo(s.x - 28 + i * 15, s.y - 8);
      g.closePath(); g.fill();
    }
    const goods = ['#e2543e', '#f2c14e', '#7ab648', '#9b5de5'];
    goods.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(s.x - 24 + i * 16, s.y + 4 + Math.sin(time * 2 + i) * 0.6, 6, 0, 7); g.fill(); });
  }
  // bunting across the plaza
  g.strokeStyle = 'rgba(90,60,30,0.7)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(800, 1460); g.quadraticCurveTo(920, 1510, 1040, 1460); g.stroke();
  const cols = ['#e2543e', '#f2c14e', '#2e9e8a', '#476b9e', '#9b5de5'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10, bx = 800 + t * 240, by = 1460 + Math.sin(t * Math.PI) * 34;
    g.fillStyle = cols[i % 5];
    g.beginPath(); g.moveTo(bx - 7, by); g.lineTo(bx + 7, by); g.lineTo(bx, by + 15); g.closePath(); g.fill();
  }
  // paper lanterns on a second string: the vale's namesake glow
  g.strokeStyle = 'rgba(90,60,30,0.7)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(790, 1560); g.quadraticCurveTo(920, 1620, 1050, 1560); g.stroke();
  for (let i = 0; i < 9; i++) {
    const t = i / 8, bx = 790 + t * 260, by = 1560 + Math.sin(t * Math.PI) * 42;
    const glow = g.createRadialGradient(bx, by + 14, 2, bx, by + 14, 34);
    glow.addColorStop(0, 'rgba(255,205,110,0.75)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(bx, by + 14, 34, 0, 7); g.fill();
    g.fillStyle = i % 2 ? '#e2543e' : '#f2a541';
    g.beginPath(); g.ellipse(bx, by + 14, 9, 12, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(122,58,20,0.8)'; g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(bx, by + 14, 9, 12, 0, 0, 7); g.stroke();
    g.fillStyle = '#5a3a1a'; g.fillRect(bx - 4, by, 8, 4);
  }
}

export function drawCart(g, cart, time, moving, colors = {}) {
  const body = colors.body || '#1f7a72';
  const trim = colors.trim || '#e8a13a';
  const canopy = colors.canopy || '#c94f38';
  const sail = colors.sail || '#14635e';
  g.save(); g.translate(cart.x, cart.y); g.rotate(cart.angle); g.scale(1.62, 1.62);
  shadow(g, 0, 12, 44);
  g.fillStyle = '#17352e'; g.fillRect(-40, -25, 80, 50);
  g.fillStyle = body; g.fillRect(-37, -22, 74, 44);
  g.fillStyle = trim; g.fillRect(-33, -18, 66, 36);
  g.fillStyle = canopy;
  g.beginPath(); g.moveTo(-30, -18); g.quadraticCurveTo(0, -46, 30, -18); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(16, -32, 30, -18); g.lineTo(0, -18); g.closePath(); g.fill();
  // little sail that catches the vale wind
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-6, -16); g.lineTo(-6, -74); g.stroke();
  g.fillStyle = sail;
  g.strokeStyle = 'rgba(23,53,46,0.8)'; g.lineWidth = 2;
  const billow = 14 + Math.sin(time * 3) * 3 + (moving ? 8 : 0);
  g.beginPath(); g.moveTo(-6, -74); g.quadraticCurveTo(-6 + billow + 22, -52, -6, -30); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#e8a13a';
  g.beginPath(); g.moveTo(-6, -74); g.lineTo(16, -68); g.lineTo(-6, -62); g.closePath(); g.fill();
  // sun emblem on the sail + stern lantern
  g.fillStyle = '#f6ecd8';
  g.beginPath(); g.arc(4, -50, 8.5, 0, 7); g.fill();
  g.fillStyle = '#e2543e';
  g.beginPath(); g.arc(4, -50, 5, 0, 7); g.fill();
  const cglow = g.createRadialGradient(-40, -26, 1, -40, -26, 30);
  cglow.addColorStop(0, 'rgba(255,205,110,0.8)'); cglow.addColorStop(1, 'rgba(255,205,110,0)');
  g.fillStyle = cglow; g.beginPath(); g.arc(-40, -26, 30, 0, 7); g.fill();
  g.fillStyle = '#e2543e';
  g.beginPath(); g.ellipse(-40, -26, 6, 8, 0, 0, 7); g.fill();
  g.fillStyle = '#ffe9a8';
  g.beginPath(); g.ellipse(-40, -26, 2.6, 4.2, 0, 0, 7); g.fill();
  const spin = moving ? time * 9 : 0;
  for (const [wx, wy] of [[-22, 22], [22, 22], [-22, -22], [22, -22]]) {
    g.save(); g.translate(wx, wy); g.rotate(spin);
    g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill();
    g.strokeStyle = '#d3b078'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke();
    g.restore();
  }
  g.restore();
}

export function drawBoat(g, boat, time, moving) {
  g.save(); g.translate(boat.x, boat.y + Math.sin(time * 1.6) * 2.5); g.rotate(boat.angle); g.scale(1.52, 1.52);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.ellipse(-8, 8, 52, 15, 0, 0, 7); g.fill();
  g.fillStyle = '#7a4a26';
  g.beginPath();
  g.moveTo(-46, -15); g.quadraticCurveTo(18, -22, 52, 0); g.quadraticCurveTo(18, 22, -46, 15);
  g.quadraticCurveTo(-56, 0, -46, -15); g.closePath(); g.fill();
  g.fillStyle = '#a87c48';
  g.beginPath();
  g.moveTo(-38, -10); g.quadraticCurveTo(14, -15, 40, 0); g.quadraticCurveTo(14, 15, -38, 10);
  g.quadraticCurveTo(-46, 0, -38, -10); g.closePath(); g.fill();
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(2, 0); g.lineTo(2, -66); g.stroke();
  g.fillStyle = '#f6ecd8';
  const billow = 12 + Math.sin(time * 2.4) * 3 + (moving ? 9 : 0);
  g.beginPath(); g.moveTo(4, -64); g.quadraticCurveTo(4 + billow + 26, -36, 4, -8); g.closePath(); g.fill();
  g.fillStyle = '#2e6f6a';
  g.beginPath(); g.moveTo(4, -64); g.lineTo(28, -57); g.lineTo(4, -50); g.closePath(); g.fill();
  // wave emblem + bow lantern
  g.strokeStyle = '#1d6f8e'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(12, -34, 8, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
  g.beginPath(); g.arc(16, -26, 8, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
  const bglow = g.createRadialGradient(50, -12, 1, 50, -12, 28);
  bglow.addColorStop(0, 'rgba(255,205,110,0.8)'); bglow.addColorStop(1, 'rgba(255,205,110,0)');
  g.fillStyle = bglow; g.beginPath(); g.arc(50, -12, 28, 0, 7); g.fill();
  g.fillStyle = '#f2a541';
  g.beginPath(); g.ellipse(50, -12, 5.5, 7.5, 0, 0, 7); g.fill();
  g.fillStyle = '#ffe9a8';
  g.beginPath(); g.ellipse(50, -12, 2.4, 4, 0, 0, 7); g.fill();
  g.restore();
}

export function drawShard(g, shard, time) {
  const bob = Math.sin(time * 2.2 + shard.x * 0.01) * 6;
  const y = shard.y - 34 + bob;
  const glow = g.createRadialGradient(shard.x, y, 2, shard.x, y, 74);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(shard.x, y, 74, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,220,150,0.7)'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(shard.x, shard.y + 4, 26 + Math.sin(time * 3) * 4, 9, 0, 0, 7); g.stroke();
  g.fillStyle = '#ffcf6e';
  g.beginPath();
  g.moveTo(shard.x, y - 24); g.lineTo(shard.x + 13, y); g.lineTo(shard.x, y + 24); g.lineTo(shard.x - 13, y);
  g.closePath(); g.fill();
  g.fillStyle = '#fff3c4';
  g.beginPath(); g.moveTo(shard.x, y - 24); g.lineTo(shard.x + 13, y); g.lineTo(shard.x, y); g.closePath(); g.fill();
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    const a = time * 1.8 + i * 1.57;
    g.beginPath(); g.arc(shard.x + Math.cos(a) * 30, y + Math.sin(a) * 16, 2.4, 0, 7); g.fill();
  }
}


// The living wind made visible: long ribbons streaming over the ground in
// the wind's heading, so a player reads the route choice at a glance.
export function drawWindRibbons(g, state, view) {
  const wind = state.wind;
  if (!wind) return;
  const dx = Math.cos(wind.angle), dy = Math.sin(wind.angle);
  const px = -dy, py = dx;
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 17; i++) {
    const seed = i * 977.13;
    const lane = ((seed % 1400) - 700);
    const travel = ((state.time * (240 + wind.strength * 320) + seed * 7) % 2200) - 1100;
    const cx = view.x + view.w / 2 + dx * travel + px * lane;
    const cy = view.y + view.h / 2 + dy * travel + py * lane * 0.72 - 26;
    const len = 90 + wind.strength * 150 + (i % 5) * 26;
    const wob = Math.sin(state.time * 2.2 + i * 1.9) * 16;
    const alpha = 0.2 + wind.strength * 0.34;
    g.strokeStyle = i % 4 === 0 ? `rgba(255,214,140,${alpha + 0.14})` : `rgba(240,252,255,${alpha})`;
    g.lineWidth = i % 4 === 0 ? 5.5 : 3.6;
    g.beginPath();
    g.moveTo(cx - dx * len / 2, cy - dy * len / 2);
    g.quadraticCurveTo(cx + px * wob, cy + py * wob, cx + dx * len / 2, cy + dy * len / 2);
    g.stroke();
    // arrowhead so the heading is unmistakable even shrunk
    const hx = cx + dx * len / 2, hy = cy + dy * len / 2;
    g.fillStyle = `rgba(255,233,168,${alpha + 0.22})`;
    g.beginPath();
    g.moveTo(hx + dx * 16, hy + dy * 16);
    g.lineTo(hx + px * 9, hy + py * 9);
    g.lineTo(hx - px * 9, hy - py * 9);
    g.closePath(); g.fill();
  }
  g.restore();
}

// The Lantern Race made visible: a start arch in the market, three giant
// glowing rings across the vale, and Wren's rival cart. The active ring
// throws a light column so the next goal reads from anywhere nearby.
export function drawRaceArch(g, time) {
  const { x, y } = RACE_START;
  shadow(g, x, y + 6, 120);
  for (const dx of [-104, 104]) {
    g.fillStyle = '#5a3a1a'; g.fillRect(x + dx - 7, y - 150, 14, 156);
    g.fillStyle = '#7a4a26'; g.fillRect(x + dx - 7, y - 150, 5, 156);
    const glow = g.createRadialGradient(x + dx, y - 162, 2, x + dx, y - 162, 44);
    glow.addColorStop(0, 'rgba(255,205,110,0.9)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x + dx, y - 162, 44, 0, 7); g.fill();
    g.fillStyle = '#e2543e';
    g.beginPath(); g.ellipse(x + dx, y - 162, 13, 17, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.ellipse(x + dx, y - 162, 5.5, 8.5, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 104, y - 146); g.quadraticCurveTo(x, y - 196, x + 104, y - 146); g.stroke();
  const cols = ['#e2543e', '#f2c14e', '#2e9e8a', '#476b9e', '#9b5de5'];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, bx = x - 96 + t * 192, by = y - 148 - Math.sin(t * Math.PI) * 34;
    g.fillStyle = cols[i % 5];
    g.beginPath(); g.moveTo(bx - 9, by); g.lineTo(bx + 9, by); g.lineTo(bx, by + 20); g.closePath(); g.fill();
  }
  g.font = 'bold 25px Georgia, serif'; g.textAlign = 'center';
  const label = '🏮 LANTERN RACE';
  const w = g.measureText(label).width + 30;
  g.fillStyle = 'rgba(19,32,58,0.88)';
  g.beginPath(); g.roundRect(x - w / 2, y - 238, w, 40, 12); g.fill();
  g.strokeStyle = 'rgba(255,190,90,0.95)'; g.lineWidth = 2.6;
  g.beginPath(); g.roundRect(x - w / 2, y - 238, w, 40, 12); g.stroke();
  g.fillStyle = '#ffdf9e';
  g.fillText(label, x, y - 210 + Math.sin(time * 2) * 1.5);
}

export function drawRaceRing(g, ring, index, active, done, time) {
  const bob = Math.sin(time * 1.8 + index * 2.1) * 7;
  const cy = ring.y - 118 + bob;
  // ground target
  g.strokeStyle = done ? 'rgba(122,182,72,0.9)' : active ? 'rgba(255,207,110,0.95)' : 'rgba(255,247,224,0.5)';
  g.lineWidth = active ? 6 : 4;
  g.beginPath(); g.ellipse(ring.x, ring.y + 6, 86, 30, 0, 0, 7); g.stroke();
  g.beginPath(); g.ellipse(ring.x, ring.y + 6, 52, 18, 0, 0, 7); g.stroke();
  if (active) {
    const beam = g.createLinearGradient(0, cy - 190, 0, ring.y);
    beam.addColorStop(0, 'rgba(255,214,120,0)');
    beam.addColorStop(1, 'rgba(255,214,120,0.34)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(ring.x - 30, cy - 190); g.lineTo(ring.x + 30, cy - 190);
    g.lineTo(ring.x + 78, ring.y + 8); g.lineTo(ring.x - 78, ring.y + 8);
    g.closePath(); g.fill();
  }
  // posts + the great ring itself
  for (const dx of [-72, 72]) {
    g.fillStyle = '#5a3a1a'; g.fillRect(ring.x + dx - 5, cy + 40, 10, ring.y - cy - 34);
  }
  const glow = g.createRadialGradient(ring.x, cy, 30, ring.x, cy, 130);
  glow.addColorStop(0, active ? 'rgba(255,205,110,0.5)' : 'rgba(255,205,110,0.18)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(ring.x, cy, 130, 0, 7); g.fill();
  g.lineWidth = active ? 17 : 13;
  g.strokeStyle = done ? '#7ab648' : active ? '#ffb63e' : 'rgba(242,225,190,0.85)';
  g.beginPath(); g.arc(ring.x, cy, 74, 0, 7); g.stroke();
  g.lineWidth = 5;
  g.strokeStyle = done ? '#d8ffc0' : '#fff3c4';
  g.beginPath(); g.arc(ring.x, cy, 74, -2.4, -0.7); g.stroke();
  // lanterns studding the ring
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + time * (active ? 0.5 : 0.12);
    const lx = ring.x + Math.cos(a) * 74, ly = cy + Math.sin(a) * 74;
    g.fillStyle = i % 2 ? '#e2543e' : '#f2a541';
    g.beginPath(); g.ellipse(lx, ly, 8, 10.5, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.ellipse(lx, ly, 3.4, 5.4, 0, 0, 7); g.fill();
  }
  g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center';
  g.fillStyle = done ? '#d8ffc0' : '#fff7e0';
  g.shadowColor = 'rgba(10,22,20,0.85)'; g.shadowBlur = 6;
  g.fillText(done ? '✓' : String(index + 1), ring.x, cy + 12);
  g.shadowBlur = 0;
}

export function drawWorld(g, terrain, state, view) {
  const { time, darkness } = state;
  g.drawImage(terrain, 0, 0, WORLD_W, WORLD_H);
  // animated water sparkle in view
  g.fillStyle = 'rgba(255,255,255,0.5)';
  const rng = mulberry(42);
  for (let i = 0; i < 130; i++) {
    const t = rng();
    const idx = Math.floor(t * (RIVER.length - 1));
    const a = RIVER[idx], b = RIVER[idx + 1];
    const f = (t * (RIVER.length - 1)) % 1;
    const x = a[0] + (b[0] - a[0]) * f + (rng() - 0.5) * 70;
    const y = a[1] + (b[1] - a[1]) * f + (rng() - 0.5) * 70;
    if (x < view.x - 40 || y < view.y - 40 || x > view.x + view.w + 40 || y > view.y + view.h + 40) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i * 1.3));
    g.globalAlpha = tw * 0.7;
    g.fillRect(x, y, 13, 2.6);
  }
  g.globalAlpha = 1;
  // ground details
  for (const f of FLOWERS) {
    if (f.x < view.x || f.y < view.y || f.x > view.x + view.w || f.y > view.y + view.h) continue;
    g.fillStyle = ['#ffffff', '#ffd1e8', '#ffe27a', '#c3a6ff'][Math.floor(f.v * 4)];
    g.beginPath(); g.arc(f.x, f.y, 2.6 * f.s, 0, 7); g.fill();
  }
  for (const r of REEDS) {
    if (r.x < view.x || r.y < view.y || r.x > view.x + view.w || r.y > view.y + view.h) continue;
    g.strokeStyle = '#4e7d4a'; g.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      g.beginPath(); g.moveTo(r.x + i * 4, r.y);
      g.quadraticCurveTo(r.x + i * 6, r.y - 16 * r.s, r.x + i * 8 + Math.sin(time * 1.4 + r.x) * 2, r.y - 26 * r.s);
      g.stroke();
    }
  }
  drawBridgeAndDock(g);
  drawFalls(g, time);
  drawRuins(g, time);
  // y-sorted uprights: trees, rocks, houses, structures, people, vehicles
  const sprites = [];
  const inView = (x, y, pad = 130) => x > view.x - pad && y > view.y - pad && x < view.x + view.w + pad && y < view.y + view.h + pad;
  for (const t of TREES) if (inView(t.x, t.y)) sprites.push({ y: t.y, draw: () => drawTree(g, t, false) });
  for (const t of PINES) if (inView(t.x, t.y)) sprites.push({ y: t.y, draw: () => drawTree(g, t, true) });
  for (const r of ROCKS) if (inView(r.x, r.y)) sprites.push({
    y: r.y,
    draw: () => {
      shadow(g, r.x, r.y, 16 * r.s);
      g.fillStyle = '#9a9a8e';
      g.beginPath(); g.ellipse(r.x, r.y - 8 * r.s, 17 * r.s, 13 * r.s, 0, 0, 7); g.fill();
      g.fillStyle = '#b5b5a6';
      g.beginPath(); g.ellipse(r.x - 5 * r.s, r.y - 14 * r.s, 10 * r.s, 7 * r.s, -0.4, 0, 7); g.fill();
    },
  });
  for (const h of HOUSES) if (inView(h.x, h.y, 220)) sprites.push({ y: h.y + h.h / 2, draw: () => drawHouse(g, h, time) });
  if (inView(LANDMARKS[1].x, LANDMARKS[1].y, 260)) sprites.push({ y: LANDMARKS[1].y + 6, draw: () => drawWindmill(g, time) });
  if (inView(LANDMARKS[2].x, LANDMARKS[2].y, 260)) sprites.push({ y: LANDMARKS[2].y + 6, draw: () => drawObservatory(g, time) });
  if (inView(LANDMARKS[5].x, LANDMARKS[5].y, 340)) sprites.push({ y: LANDMARKS[5].y + 10, draw: () => drawBeacon(g, time, state.quest.stage === 'lit', darkness) });
  if (inView(920, 1520, 320)) sprites.push({ y: 1585, draw: () => drawMarket(g, time) });
  if (inView(LANDMARKS[7].x, LANDMARKS[7].y, 340)) sprites.push({ y: LANDMARKS[7].y + 8, draw: () => drawGroveTree(g, time) });
  for (const s of state.shards) if (!s.taken && inView(s.x, s.y, 160)) sprites.push({ y: s.y, draw: () => drawShard(g, s, time) });
  for (const herb of state.herbs) if (!herb.taken && inView(herb.x, herb.y)) sprites.push({
    y: herb.y,
    draw: () => {
      const glow = g.createRadialGradient(herb.x, herb.y - 8, 1, herb.x, herb.y - 8, 30);
      glow.addColorStop(0, 'rgba(170,255,190,0.8)'); glow.addColorStop(1, 'rgba(170,255,190,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(herb.x, herb.y - 8, 30, 0, 7); g.fill();
      g.strokeStyle = '#3f9e5f'; g.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(herb.x, herb.y); g.quadraticCurveTo(herb.x + i * 7, herb.y - 12, herb.x + i * 10, herb.y - 20); g.stroke(); }
      g.fillStyle = '#b8ffd0'; g.beginPath(); g.arc(herb.x, herb.y - 20, 4, 0, 7); g.fill();
    },
  });
  for (const coin of state.coins) if (!coin.taken && inView(coin.x, coin.y)) sprites.push({
    y: coin.y,
    draw: () => {
      const bob = Math.sin(time * 3 + coin.id) * 3;
      g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(coin.x, coin.y - 10 + bob, 8, 0, 7); g.fill();
      g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(coin.x - 2, coin.y - 13 + bob, 4.5, 0, 7); g.fill();
      g.strokeStyle = '#b8860b'; g.lineWidth = 2; g.beginPath(); g.arc(coin.x, coin.y - 10 + bob, 8, 0, 7); g.stroke();
    },
  });
  for (const slime of state.slimes) if (!slime.dead && inView(slime.x, slime.y)) sprites.push({
    y: slime.y,
    draw: () => {
      const squash = 1 + Math.sin(slime.hop) * 0.16;
      shadow(g, slime.x, slime.y + 2, 27);
      g.fillStyle = 'rgba(84,196,130,0.92)';
      g.strokeStyle = 'rgba(23,70,50,0.8)'; g.lineWidth = 2.6;
      g.beginPath(); g.ellipse(slime.x, slime.y - 19 * squash, 28 / squash, 22 * squash, 0, 0, 7); g.fill(); g.stroke();
      // glowing lantern core inside the gel
      const core = g.createRadialGradient(slime.x, slime.y - 18 * squash, 1, slime.x, slime.y - 18 * squash, 20);
      core.addColorStop(0, 'rgba(255,233,168,0.95)'); core.addColorStop(1, 'rgba(255,205,110,0)');
      g.fillStyle = core;
      g.beginPath(); g.arc(slime.x, slime.y - 18 * squash, 20, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.beginPath(); g.ellipse(slime.x - 10, slime.y - 30 * squash, 8, 5, -0.5, 0, 7); g.fill();
      g.fillStyle = '#1d3a24';
      g.beginPath(); g.arc(slime.x - 8, slime.y - 20 * squash, 3.4, 0, 7); g.arc(slime.x + 8, slime.y - 20 * squash, 3.4, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,150,150,0.75)';
      g.beginPath(); g.ellipse(slime.x - 15, slime.y - 13 * squash, 5, 3.4, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(slime.x + 15, slime.y - 13 * squash, 5, 3.4, 0, 0, 7); g.fill();
      // sprout on top
      g.strokeStyle = '#2e7d46'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(slime.x, slime.y - 40 * squash);
      g.quadraticCurveTo(slime.x + 2, slime.y - 50 * squash, slime.x + 8, slime.y - 54 * squash); g.stroke();
      g.fillStyle = '#6fc46a';
      g.beginPath(); g.ellipse(slime.x + 11, slime.y - 55 * squash, 7, 4, -0.5, 0, 7); g.fill();
      if (slime.hp < 3) {
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(slime.x - 16, slime.y - 62, 32, 5);
        g.fillStyle = '#8fe388'; g.fillRect(slime.x - 16, slime.y - 62, 32 * slime.hp / 3, 5);
      }
    },
  });
  for (const npc of state.npcs) if (inView(npc.x, npc.y)) sprites.push({
    y: npc.y,
    draw: () => {
      drawPerson(g, npc.x, npc.y, npc.color, npc.hat, npc.dir || 1, npc.walk || 0, 1.24);
      g.font = '600 15px Georgia, serif'; g.textAlign = 'center';
      g.fillStyle = 'rgba(20,30,25,0.55)';
      const w = g.measureText(npc.name).width + 14;
      g.beginPath(); g.roundRect(npc.x - w / 2, npc.y - 100, w, 21, 9); g.fill();
      g.fillStyle = '#fff7e0'; g.fillText(npc.name, npc.x, npc.y - 85);
      if (state.nearNpc === npc) {
        g.fillStyle = '#ffd98a'; g.font = 'bold 21px Georgia, serif';
        g.fillText('E', npc.x, npc.y - 110 + Math.sin(time * 4) * 3);
      }
    },
  });
  sprites.push({
    y: state.cart.y + 14,
    draw: () => {
      drawCart(g, state.cart, time, state.riding === 'cart');
      if (state.riding === 'cart') drawPerson(g, state.cart.x + 16, state.cart.y + 6, '#b3541e', '#f2c14e', state.player.dir, 0, 1.5, true);
    },
  });
  sprites.push({
    y: state.boat.y + 14,
    draw: () => {
      drawBoat(g, state.boat, time, state.riding === 'boat');
      if (state.riding === 'boat') drawPerson(g, state.boat.x - 14, state.boat.y + 8, '#b3541e', '#f2c14e', state.player.dir, 0, 1.5, true);
    },
  });
  const p = state.player;
  if (!state.riding) sprites.push({
    y: p.y,
    draw: () => {
      g.strokeStyle = 'rgba(255,207,110,0.95)'; g.lineWidth = 3.5;
      g.beginPath(); g.ellipse(p.x, p.y + 4, 27, 11, 0, 0, 7); g.stroke();
      if (p.invuln > 0 && Math.floor(time * 14) % 2) g.globalAlpha = 0.45;
      drawPerson(g, p.x, p.y, '#b3541e', '#f2c14e', p.dir, p.walk, 1.7, true);
      g.globalAlpha = 1;
      if (p.swing > 0) {
        g.strokeStyle = 'rgba(255,240,200,0.9)'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath();
        g.arc(p.x, p.y - 26, 44, p.aim - 1.1 + (0.22 - p.swing) * 7, p.aim - 0.2 + (0.22 - p.swing) * 7);
        g.stroke();
      }
    },
  });
  if (state.race) {
    if (inView(RACE_START.x, RACE_START.y, 340)) {
      sprites.push({ y: RACE_START.y + 8, draw: () => drawRaceArch(g, time) });
    }
    RACE_RINGS.forEach((ring, i) => {
      if (!inView(ring.x, ring.y, 360)) return;
      const active = state.race.state === 'racing' && state.race.ring === i;
      const done = state.race.ring > i || state.race.state === 'won';
      sprites.push({ y: ring.y + 10, draw: () => drawRaceRing(g, ring, i, active, done, time) });
    });
    const rival = state.race.rival;
    if (inView(rival.x, rival.y, 260)) {
      sprites.push({
        y: rival.y + 14,
        draw: () => {
          if (state.race.state === 'racing') {
            g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineCap = 'round';
            for (let i = -1; i <= 1; i++) {
              const ox = -Math.sin(rival.angle) * i * 26, oy = Math.cos(rival.angle) * i * 26;
              g.lineWidth = 4.5 - Math.abs(i);
              g.beginPath();
              g.moveTo(rival.x + ox - Math.cos(rival.angle) * 62, rival.y + oy - Math.sin(rival.angle) * 62);
              g.lineTo(rival.x + ox - Math.cos(rival.angle) * 132, rival.y + oy - Math.sin(rival.angle) * 132);
              g.stroke();
            }
          }
          drawCart(g, rival, time, state.race.state === 'racing',
            { body: '#7d4a8f', trim: '#f2c14e', canopy: '#476b9e', sail: '#9b5de5' });
          drawPerson(g, rival.x + 16, rival.y + 6, '#2e6f6a', '#f2c14e', Math.cos(rival.angle) >= 0 ? 1 : -1, 0, 1.5, true);
          g.font = 'bold 16px Georgia, serif'; g.textAlign = 'center';
          g.fillStyle = 'rgba(60,30,90,0.72)';
          const label = 'Wren — rival';
          const w = g.measureText(label).width + 16;
          g.beginPath(); g.roundRect(rival.x - w / 2, rival.y - 138, w, 24, 10); g.fill();
          g.fillStyle = '#ffe9ff'; g.fillText(label, rival.x, rival.y - 121);
        },
      });
    }
    if (state.race.state === 'racing' && state.riding === 'cart') {
      sprites.push({
        y: state.cart.y + 15,
        draw: () => {
          const bob = Math.sin(time * 5) * 5;
          g.strokeStyle = 'rgba(255,207,110,0.95)'; g.lineWidth = 4;
          g.beginPath(); g.ellipse(state.cart.x, state.cart.y + 8, 58, 20, 0, 0, 7); g.stroke();
          g.fillStyle = '#ffcf6e';
          g.strokeStyle = 'rgba(23,53,46,0.9)'; g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(state.cart.x, state.cart.y - 118 + bob);
          g.lineTo(state.cart.x - 17, state.cart.y - 146 + bob);
          g.lineTo(state.cart.x + 17, state.cart.y - 146 + bob);
          g.closePath(); g.fill(); g.stroke();
          g.font = 'bold 16px Georgia, serif'; g.textAlign = 'center';
          g.fillStyle = '#ffdf9e';
          g.shadowColor = 'rgba(10,22,20,0.9)'; g.shadowBlur = 5;
          g.fillText('YOU', state.cart.x, state.cart.y - 154 + bob);
          g.shadowBlur = 0;
        },
      });
      sprites.push({
        y: state.cart.y + 13,
        draw: () => {
          g.strokeStyle = 'rgba(255,233,168,0.85)'; g.lineCap = 'round';
          for (let i = -1; i <= 1; i++) {
            const ox = -Math.sin(state.cart.angle) * i * 26, oy = Math.cos(state.cart.angle) * i * 26;
            g.lineWidth = 5 - Math.abs(i);
            g.beginPath();
            g.moveTo(state.cart.x + ox - Math.cos(state.cart.angle) * 62, state.cart.y + oy - Math.sin(state.cart.angle) * 62);
            g.lineTo(state.cart.x + ox - Math.cos(state.cart.angle) * 148, state.cart.y + oy - Math.sin(state.cart.angle) * 148);
            g.stroke();
          }
        },
      });
    }
  }
  sprites.sort((a, b) => a.y - b.y);
  for (const s of sprites) s.draw();
  drawWindRibbons(g, state, view);
  // route dotted line to objective (in-world breadcrumb trail)
  if (state.route && state.route.length > 1) {
    g.fillStyle = '#e23b6e';
    let acc = 0;
    for (let i = 0; i < state.route.length - 1; i++) {
      const [ax, ay] = state.route[i], [bx, by] = state.route[i + 1];
      const seg = Math.hypot(bx - ax, by - ay);
      for (let d = (acc % 46); d < seg; d += 46) {
        const t = d / seg;
        const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        if (!inView(x, y, 20)) continue;
        const pulse = 4.3 + Math.sin(time * 4 - (acc + d) * 0.02) * 1.3;
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.beginPath(); g.arc(x, y - 4, pulse + 2.4, 0, 7); g.fill();
        g.fillStyle = '#e23b6e';
        g.beginPath(); g.arc(x, y - 4, pulse, 0, 7); g.fill();
      }
      acc += seg;
    }
  }
  // particles
  for (const pt of state.particles) {
    g.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, pt.size, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // festival paper lanterns drifting over the vale, always
  for (let i = 0; i < 15; i++) {
    const lx = ((i * 613 + time * 14 + (state.wind ? Math.cos(state.wind.angle) * time * 46 : 0)) % (WORLD_W + 200)) - 100;
    const ly = 180 + ((i * 389) % (WORLD_H - 360)) + Math.sin(time * 0.6 + i * 1.7) * 18;
    if (!inView(lx, ly, 30)) continue;
    const glow = g.createRadialGradient(lx, ly, 1, lx, ly, 34);
    glow.addColorStop(0, `rgba(255,205,110,${0.35 + darkness * 0.5})`);
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, 34, 0, 7); g.fill();
    g.fillStyle = i % 3 ? '#f2a541' : '#e2543e';
    g.beginPath(); g.ellipse(lx, ly, 7, 9.5, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.ellipse(lx, ly, 3, 5, 0, 0, 7); g.fill();
  }
  // fireflies in the grove + drifting pollen
  if (darkness > 0.12) {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, r = 60 + (i * 37) % 380;
      const x = 1180 + Math.cos(a) * r + Math.sin(time * 0.7 + i) * 22;
      const y = 980 + Math.sin(a) * r * 0.7 + Math.cos(time * 0.9 + i * 1.3) * 16;
      if (!inView(x, y, 10)) continue;
      g.fillStyle = `rgba(220,255,160,${darkness * (0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i)))})`;
      g.beginPath(); g.arc(x, y - 14, 2.6, 0, 7); g.fill();
    }
  }
}
