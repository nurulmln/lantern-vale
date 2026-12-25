// hud.js — quest panel, vitals, minimap, full map with route, dialogue.

import { WORLD_W, WORLD_H, LANDMARKS, ROADS, RIVER, LAKE } from './world.js';
import { objectiveFor } from './quests.js';
import { windName, nextWindName, windLabel } from './wind.js';
import { RACE_RINGS, racePosition, raceClock } from './race.js';

function panel(g, x, y, w, h, alpha = 0.72) {
  g.fillStyle = `rgba(19,32,58,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,190,90,0.9)'; g.lineWidth = 2.4;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke();
}

function bar(g, x, y, w, frac, color, label) {
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.beginPath(); g.roundRect(x, y, w, 15, 7); g.fill();
  g.fillStyle = color;
  if (frac > 0.01) { g.beginPath(); g.roundRect(x + 2, y + 2, (w - 4) * Math.min(1, frac), 11, 5); g.fill(); }
  g.fillStyle = '#fff7e0'; g.font = 'bold 11px Georgia, serif'; g.textAlign = 'left';
  g.fillText(label, x + 8, y + 12);
}

export function drawMapCanvas(g, terrain, x, y, w, h, state, full) {
  const sx = w / WORLD_W, sy = h / WORLD_H;
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip();
  g.drawImage(terrain, x, y, w, h);
  // route
  if (state.route && state.route.length > 1) {
    for (const [color, width] of [['rgba(255,255,255,0.9)', full ? 8 : 5], ['#e23b6e', full ? 4.6 : 3]]) {
      g.strokeStyle = color; g.lineWidth = width;
      g.setLineDash([10, 7]); g.lineDashOffset = -state.time * 26;
      g.beginPath();
      state.route.forEach(([rx, ry], i) => (i ? g.lineTo(x + rx * sx, y + ry * sy) : g.moveTo(x + rx * sx, y + ry * sy)));
      g.stroke();
    }
    g.setLineDash([]);
  }
  // shards
  for (const s of state.shards) {
    if (s.taken) {
      const px = x + s.x * sx + (full ? 20 : 12), py = y + s.y * sy - (full ? 20 : 12);
      g.fillStyle = '#7ab648'; g.beginPath(); g.arc(px, py, full ? 11 : 7, 0, 7); g.fill();
      g.fillStyle = '#fff7e0'; g.font = `bold ${full ? 14 : 10}px Georgia, serif`; g.textAlign = 'center';
      g.fillText('✓', px, py + (full ? 5 : 3.5));
      continue;
    }
    const px = x + s.x * sx, py = y + s.y * sy;
    g.fillStyle = '#ffcf6e';
    g.beginPath(); g.moveTo(px, py - 8); g.lineTo(px + 6, py); g.lineTo(px, py + 8); g.lineTo(px - 6, py); g.closePath(); g.fill();
    g.strokeStyle = '#7a4a10'; g.lineWidth = 1.4; g.stroke();
  }
  // landmarks
  g.textAlign = 'center';
  for (const l of LANDMARKS) {
    const px = x + l.x * sx, py = y + l.y * sy;
    const found = state.quest.discovered.has(l.id);
    g.fillStyle = found ? '#fff7e0' : 'rgba(255,247,224,0.45)';
    g.beginPath(); g.arc(px, py, full ? 13 : 8, 0, 7); g.fill();
    g.fillStyle = '#33455e'; g.font = `bold ${full ? 15 : 10}px Georgia, serif`;
    g.fillText(l.icon, px, py + (full ? 5 : 3.5));
    if (full) {
      g.font = '600 14px Georgia, serif';
      g.fillStyle = 'rgba(18,32,28,0.75)';
      const tw = g.measureText(l.name).width + 12;
      g.beginPath(); g.roundRect(px - tw / 2, py + 15, tw, 20, 8); g.fill();
      g.fillStyle = found ? '#fff7e0' : 'rgba(255,247,224,0.6)';
      g.fillText(found ? l.name : '???', px, py + 29);
    }
  }
  // living-wind arrows across the map: the route choice, drawn
  if (state.wind) {
    const dx = Math.cos(state.wind.angle), dy = Math.sin(state.wind.angle);
    g.strokeStyle = 'rgba(255,233,168,0.85)'; g.fillStyle = 'rgba(255,233,168,0.9)';
    g.lineWidth = full ? 3.4 : 2.2; g.lineCap = 'round';
    const cols = full ? 6 : 3, rows = full ? 4 : 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const ax = x + (i + 0.5) * w / cols, ay = y + (j + 0.5) * h / rows;
      const len = (full ? 30 : 17) * state.wind.strength;
      g.beginPath(); g.moveTo(ax - dx * len, ay - dy * len); g.lineTo(ax + dx * len, ay + dy * len); g.stroke();
      g.beginPath();
      g.moveTo(ax + dx * (len + 9), ay + dy * (len + 9));
      g.lineTo(ax + dx * len - dy * 6, ay + dy * len + dx * 6);
      g.lineTo(ax + dx * len + dy * 6, ay + dy * len - dx * 6);
      g.closePath(); g.fill();
    }
  }
  // lantern race rings + rival
  if (state.race) {
    RACE_RINGS.forEach((ring, i) => {
      const px = x + ring.x * sx, py = y + ring.y * sy;
      const active = state.race.state === 'racing' && state.race.ring === i;
      const done = state.race.ring > i || state.race.state === 'won';
      g.strokeStyle = done ? '#7ab648' : active ? '#ffb63e' : 'rgba(255,247,224,0.75)';
      g.lineWidth = full ? 5 : 3.4;
      g.beginPath(); g.arc(px, py, full ? 17 : 11, 0, 7); g.stroke();
      g.fillStyle = '#fff7e0'; g.font = `bold ${full ? 16 : 11}px Georgia, serif`; g.textAlign = 'center';
      g.fillText(done ? '✓' : String(i + 1), px, py + (full ? 5.5 : 4));
    });
    const rx = x + state.race.rival.x * sx, ry = y + state.race.rival.y * sy;
    g.fillStyle = '#9b5de5';
    g.beginPath(); g.arc(rx, ry, full ? 10 : 7, 0, 7); g.fill();
    g.strokeStyle = '#fff7e0'; g.lineWidth = 2; g.stroke();
    if (full) {
      g.fillStyle = '#ffe9ff'; g.font = 'bold 14px Georgia, serif';
      g.fillText('Wren', rx, ry - 16);
    }
  }
  // objective marker
  const obj = state.objectivePoint;
  if (obj) {
    const px = x + obj.x * sx, py = y + obj.y * sy;
    const pulse = 1 + Math.sin(state.time * 4) * 0.18;
    g.strokeStyle = '#ffcf6e'; g.lineWidth = 3;
    g.beginPath(); g.arc(px, py, 15 * pulse, 0, 7); g.stroke();
    g.fillStyle = '#ffcf6e'; g.font = `bold ${full ? 22 : 15}px Georgia, serif`;
    g.fillText('!', px, py - 16 * pulse);
  }
  // player arrow
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  g.save(); g.translate(px, py); g.rotate(state.player.angle + Math.PI / 2);
  g.fillStyle = '#ff7847';
  g.beginPath(); g.moveTo(0, -11); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill();
  g.strokeStyle = '#fff7e0'; g.lineWidth = 1.6; g.stroke();
  g.restore();
  g.restore();
  g.strokeStyle = 'rgba(255,207,135,0.8)'; g.lineWidth = 2.4;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke();
  // compass
  g.fillStyle = '#fff7e0'; g.font = 'bold 14px Georgia, serif'; g.textAlign = 'center';
  g.fillText('N', x + w - 18, y + 20);
  g.beginPath(); g.moveTo(x + w - 18, y + 24); g.lineTo(x + w - 23, y + 36); g.lineTo(x + w - 13, y + 36); g.closePath();
  g.fillStyle = '#ffcf6e'; g.fill();
}

export function drawHud(g, W, H, state, terrain) {
  const q = state.quest;
  const obj = objectiveFor(q);
  // quest panel (top-left), sized to its wrapped text so rows never stack
  const sideQuests = [];
  if (q.herbQuest === 'active') sideQuests.push(`❀ herbs ${q.herbs}/6`);
  if (q.parcel === 'carrying') sideQuests.push(`▣ parcel ${Math.max(0, Math.ceil(q.parcelTime))}s`);
  if (!state.shotMode) {
  g.font = '600 17px Georgia, serif';
  const objLines = Math.max(1, Math.ceil(g.measureText(obj.text).width / 322));
  panel(g, 16, 16, 368, 74 + objLines * 22 + (sideQuests.length ? 24 : 0));
  g.textAlign = 'left';
  g.fillStyle = '#ffcf87'; g.font = 'bold 18px Georgia, serif';
  g.fillText('◆ Lantern Vale — main task', 32, 43);
  g.fillStyle = '#fff7e0'; g.font = '600 17px Georgia, serif';
  const objBottom = wrapText(g, obj.text, 32, 68, 322, 22);
  g.font = 'bold 16px Georgia, serif'; g.fillStyle = '#ffe9b8';
  g.fillText(`◆ shards ${q.shards}/5    ● ${state.coinsHeld} coins    Lv ${state.level}`, 32, objBottom + 26);
  if (sideQuests.length) {
    g.font = '600 15px Georgia, serif'; g.fillStyle = '#b8ffd0';
    g.fillText(`side: ${sideQuests.join('  ·  ')}`, 32, objBottom + 50);
  }
  }
  // vitals (bottom-left), hidden in posed screenshot scenes
  if (!state.shotMode) bar(g, 16, H - 58, 230, state.player.hp / state.player.maxHp, '#e2543e', `♥ ${Math.ceil(state.player.hp)}/${state.player.maxHp}`);
  if (!state.shotMode) bar(g, 16, H - 36, 230, state.player.stamina / 100, '#7ab648', state.riding ? `riding the ${state.riding} — F to hop off` : 'stamina (Shift sprint)');
  // clock + place (top-centre)
  const place = state.placeName || 'Lantern Vale';
  if (!state.shotMode) {
  g.textAlign = 'center';
  panel(g, W / 2 - 150, 14, 300, 42, 0.5);
  g.fillStyle = '#fff7e0'; g.font = 'bold 19px Georgia, serif';
  const clock = state.clockLabel;
  g.fillText(`${place}   ·   ${clock}`, W / 2, 41);
  }
  // lantern race panel (top-centre, under the place name)
  if (state.race && state.race.state === 'racing') {
    const pos = racePosition(state.race, state.player);
    panel(g, W / 2 - 235, state.shotMode ? 16 : 64, 470, 48, 0.88);
    g.textAlign = 'center';
    g.fillStyle = pos === 1 ? '#b8ffd0' : '#ffb3a0';
    g.font = 'bold 24px Georgia, serif';
    g.fillText(`🏮 LANTERN RACE   ${pos === 1 ? '1st' : '2nd'}   ring ${Math.min(3, state.race.ring + 1)}/3   ${raceClock(state.race.time)}`, W / 2, state.shotMode ? 49 : 97);
  } else if (state.race && (state.race.state === 'won' || state.race.state === 'lost')) {
    panel(g, W / 2 - 235, state.shotMode ? 16 : 64, 470, 48, 0.88);
    g.textAlign = 'center';
    g.fillStyle = state.race.state === 'won' ? '#b8ffd0' : '#ffb3a0';
    g.font = 'bold 23px Georgia, serif';
    g.fillText(state.race.state === 'won'
      ? `🏆 You beat Wren in ${raceClock(state.race.time)}!`
      : '🏮 Wren took the race — rematch at the arch', W / 2, 97);
  }
  // minimap (top-right)
  drawMapCanvas(g, terrain, W - 264, 16, 248, 179, state, false);
  g.fillStyle = '#fff7e0'; g.font = 'bold 14px Georgia, serif'; g.textAlign = 'right';
  g.fillText('M — full map & route', W - 22, 213);
  // living-wind compass (bottom-right): heading, forecast, your multiplier
  if (state.wind) {
    const wind = state.wind;
    const { mult, kind } = windLabel(wind, state.player.angle);
    const wx = W - 286, wy = H - 128;
    panel(g, wx, wy, 270, 96, 0.82);
    const cx = wx + 46, cy = wy + 48;
    g.strokeStyle = 'rgba(255,207,135,0.8)'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.stroke();
    g.fillStyle = '#fff7e0'; g.font = 'bold 12px Georgia, serif'; g.textAlign = 'center';
    g.fillText('N', cx, cy - 24);
    const dx = Math.cos(wind.angle), dy = Math.sin(wind.angle);
    g.strokeStyle = '#ffdf9e'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - dx * 20, cy - dy * 20); g.lineTo(cx + dx * 20, cy + dy * 20); g.stroke();
    g.fillStyle = '#ffdf9e';
    g.beginPath();
    g.moveTo(cx + dx * 31, cy + dy * 31);
    g.lineTo(cx + dx * 17 - dy * 8, cy + dy * 17 + dx * 8);
    g.lineTo(cx + dx * 17 + dy * 8, cy + dy * 17 - dx * 8);
    g.closePath(); g.fill();
    g.textAlign = 'left';
    g.fillStyle = '#ffcf87'; g.font = 'bold 17px Georgia, serif';
    g.fillText(`≋ Living wind ${windName(wind.angle)}`, wx + 94, wy + 32);
    g.fillStyle = mult >= 1.12 ? '#b8ffd0' : mult <= 0.9 ? '#ffb3a0' : '#fff7e0';
    g.font = 'bold 16px Georgia, serif';
    g.fillText(`${kind} — speed ×${mult.toFixed(1)}`, wx + 94, wy + 56);
    g.fillStyle = '#ffe9b8'; g.font = '600 14px Georgia, serif';
    g.fillText(`turns ${nextWindName(wind)} in ${Math.max(0, Math.ceil(wind.shiftIn))}s · reroute!`, wx + 94, wy + 78);
  }
  // context prompt
  if (state.prompt) {
    g.textAlign = 'center';
    g.font = 'bold 19px Georgia, serif';
    const tw = g.measureText(state.prompt).width + 36;
    panel(g, W / 2 - tw / 2, H - 118, tw, 40, 0.8);
    g.fillStyle = '#ffe9b8';
    g.fillText(state.prompt, W / 2, H - 92);
  }
  // toast
  if (q.toast && state.time < q.toastUntil) {
    g.textAlign = 'center';
    g.font = 'bold 21px Georgia, serif';
    const tw = g.measureText(q.toast).width + 48;
    panel(g, W / 2 - tw / 2, H - 178, tw, 44, 0.85);
    g.fillStyle = '#ffdf9e';
    g.fillText(q.toast, W / 2, H - 150);
  }
  // dialogue box
  if (q.dialogue) {
    panel(g, W / 2 - 430, H - 196, 860, 128, 0.9);
    g.textAlign = 'left'; g.fillStyle = '#fff7e0'; g.font = '19px Georgia, serif';
    wrapText(g, q.dialogue.lines[q.dialogue.index], W / 2 - 398, H - 152, 796, 26);
    if (q.dialogue.offer) {
      g.textAlign = 'left'; g.font = 'bold 17px Georgia, serif';
      g.fillStyle = '#7ab648'; g.beginPath(); g.roundRect(W / 2 - 398, H - 104, 330, 34, 10); g.fill();
      g.fillStyle = '#10221a'; g.fillText(`1  Accept: ${q.dialogue.offer.label}`, W / 2 - 382, H - 81);
      g.fillStyle = 'rgba(255,247,224,0.16)'; g.beginPath(); g.roundRect(W / 2 - 52, H - 104, 190, 34, 10); g.fill();
      g.fillStyle = '#fff7e0'; g.fillText('2  Decline', W / 2 - 36, H - 81);
      g.fillStyle = '#ffdf9e'; g.font = 'bold 16px Georgia, serif';
      g.fillText(q.dialogue.offer.reward, W / 2 + 158, H - 81);
    } else {
      g.fillStyle = '#ffcf87'; g.font = '15px Georgia, serif'; g.textAlign = 'right';
      g.fillText(q.dialogue.index + 1 < q.dialogue.lines.length ? 'E / click ▸' : 'E / click — close', W / 2 + 398, H - 84);
    }
  }
  // controls footer
  if (state.shotMode) return;
  g.textAlign = 'right'; g.fillStyle = '#fff7e0'; g.font = 'bold 14px ui-monospace, monospace';
  g.shadowColor = 'rgba(10,22,20,0.9)'; g.shadowBlur = 5;
  g.fillText('WASD move · E talk · F ride · click swing · M map · ride the living wind ≋ · P pause · R restart', W - 16, H - 14);
  g.shadowBlur = 0;
}

function wrapText(g, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxWidth && line) {
      g.fillText(line, x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}

export function drawFullMap(g, W, H, state, terrain) {
  g.fillStyle = 'rgba(13,24,48,0.86)';
  g.fillRect(0, 0, W, H);
  const mw = Math.min(W - 120, (H - 170) * (WORLD_W / WORLD_H));
  const mh = mw * (WORLD_H / WORLD_W);
  const mx = (W - mw) / 2, my = 78;
  g.textAlign = 'center';
  g.fillStyle = '#ffdf9e'; g.font = 'bold 34px Georgia, serif';
  g.fillText('✦  Map of Lantern Vale', W / 2, 52);
  drawMapCanvas(g, terrain, mx, my, mw, mh, state, true);
  g.fillStyle = '#fff7e0'; g.font = '17px Georgia, serif';
  const obj = objectiveFor(state.quest);
  g.fillText(`Route: ${obj.text}    ·    ≋ living wind ${state.wind ? windName(state.wind.angle) : ''} — tailwind ×2, headwind ×0.5    ·    ◆ shard    ✓ done    ▲ you`, W / 2, my + mh + 36);
  g.fillStyle = '#ffcf87'; g.font = '15px Georgia, serif';
  g.fillText('M / Esc — back to the vale', W / 2, my + mh + 62);
}

export function drawEndCard(g, W, H, state) {
  g.fillStyle = 'rgba(13,24,48,0.55)';
  g.fillRect(0, 0, W, H);
  panel(g, W / 2 - 360, H / 2 - 190, 720, 380, 0.92);
  g.textAlign = 'center';
  g.fillStyle = '#ffdf9e'; g.font = 'bold 44px Georgia, serif';
  g.fillText('◆ The Beacon Burns Again', W / 2, H / 2 - 118);
  g.fillStyle = '#fff7e0'; g.font = '20px Georgia, serif';
  const q = state.quest;
  const lines = [
    `Five shards recovered, the vale lit from shore to ridge.`,
    `Landmarks discovered: ${q.discovered.size}/8 · Coins: ${state.coinsHeld} · Level ${state.level}`,
    `Herb errand: ${q.herbQuest === 'done' ? 'done ✓' : '—'} · Warm parcel: ${q.parcel === 'done' ? 'delivered ✓' : '—'}`,
    `Time in the vale: ${state.clockLabel}`,
    '',
    'Keep wandering — or press R to play the errand again.',
  ];
  lines.forEach((line, i) => g.fillText(line, W / 2, H / 2 - 62 + i * 34));
}
