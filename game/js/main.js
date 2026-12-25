// main.js — Lantern Vale orchestration: loop, movement, vehicles, combat,
// interactions, route-finding along the roads, day cycle, screenshot scenes.

import {
  WORLD_W, WORLD_H, LANDMARKS, ROADS, SHARDS, HERBS, COINS, NPCS, SLIMES,
  CART, BOAT, blockedAt, isWater, roadDistance,
} from './world.js';
import { createTerrainCanvas, drawWorld } from './render.js';
import { drawHud, drawFullMap, drawEndCard } from './hud.js';
import { installInput, moveAxis, consumePresses, keys, mouse } from './input.js';
import { createQuestState, DIALOGUE, objectiveFor } from './quests.js';
import { initAudio, sfx, updateTheme, toggleMute } from './audio.js';
import { createWind, updateWind, windMultiplier, windName, nextWindName } from './wind.js';
import { createRace, startRace, updateRace, RACE_START, RACE_RINGS, raceClock } from './race.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const terrain = createTerrainCanvas();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let W = 1280, H = 800;
function resize() {
  W = innerWidth; H = innerHeight;
  canvas.width = W; canvas.height = H;
}
addEventListener('resize', resize);
resize();

function freshState() {
  return {
    time: 0,
    dayT: 0.32, // 0 dawn .. 1 deep night
    started: false,
    paused: false,
    mapOpen: false,
    showEnd: false,
    quest: createQuestState(),
    shards: SHARDS.map((s) => ({ ...s })),
    herbs: HERBS.map((h) => ({ ...h })),
    coins: COINS.map((c) => ({ ...c })),
    npcs: NPCS.map((n) => ({ ...n, dir: 1, walk: 0 })),
    slimes: SLIMES.map((s) => ({ ...s })),
    cart: { ...CART },
    boat: { ...BOAT },
    riding: null,
    player: {
      x: 920, y: 1560, angle: -Math.PI / 2, dir: 1, walk: 0,
      hp: 30, maxHp: 30, stamina: 100, swing: 0, swingCd: 0, invuln: 0, aim: 0, stepAcc: 0,
    },
    camera: { x: 920, y: 1520, zoom: 0.92 },
    particles: [],
    coinsHeld: 0,
    xp: 0,
    level: 1,
    nearNpc: null,
    prompt: '',
    route: [],
    objectivePoint: null,
    placeName: 'Emberwick Village',
    clockLabel: 'Morning',
    darkness: 0,
    routeTimer: 0,
    wind: createWind(),
    race: createRace(),
  };
}

let state = freshState();

// ---- route-finding: Dijkstra over road vertices --------------------------
const graphNodes = [];
const graphEdges = new Map();
function addNode(x, y) { graphNodes.push([x, y]); return graphNodes.length - 1; }
function addEdge(a, b) {
  const w = Math.hypot(graphNodes[a][0] - graphNodes[b][0], graphNodes[a][1] - graphNodes[b][1]);
  if (!graphEdges.has(a)) graphEdges.set(a, []);
  if (!graphEdges.has(b)) graphEdges.set(b, []);
  graphEdges.get(a).push([b, w]);
  graphEdges.get(b).push([a, w]);
}
for (const road of ROADS) {
  let prev = null;
  for (const [x, y] of road) {
    // densify long legs so routes hug the road
    if (prev) {
      const [px, py] = graphNodes[prev];
      const steps = Math.floor(Math.hypot(x - px, y - py) / 170);
      for (let i = 1; i <= steps; i++) {
        const mid = addNode(px + (x - px) * i / (steps + 1), py + (y - py) * i / (steps + 1));
        addEdge(prev, mid); prev = mid;
      }
    }
    const id = addNode(x, y);
    if (prev !== null) addEdge(prev, id);
    prev = id;
  }
}
// stitch road junctions that meet near each other
for (let i = 0; i < graphNodes.length; i++) {
  for (let j = i + 1; j < graphNodes.length; j++) {
    const d = Math.hypot(graphNodes[i][0] - graphNodes[j][0], graphNodes[i][1] - graphNodes[j][1]);
    if (d < 190) addEdge(i, j);
  }
}

function findRoute(fromX, fromY, toX, toY) {
  const nearest = (x, y) => {
    let best = 0, bd = Infinity;
    graphNodes.forEach(([nx, ny], i) => {
      const d = Math.hypot(nx - x, ny - y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const start = nearest(fromX, fromY), goal = nearest(toX, toY);
  const dist = new Array(graphNodes.length).fill(Infinity);
  const prev = new Array(graphNodes.length).fill(-1);
  const done = new Set();
  dist[start] = 0;
  while (done.size < graphNodes.length) {
    let u = -1, bd = Infinity;
    for (let i = 0; i < dist.length; i++) if (!done.has(i) && dist[i] < bd) { bd = dist[i]; u = i; }
    if (u === -1 || u === goal) break;
    done.add(u);
    for (const [v, w] of graphEdges.get(u) || []) {
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  const path = [];
  let cur = goal;
  while (cur !== -1) { path.push(graphNodes[cur]); cur = prev[cur]; }
  path.reverse();
  return [[fromX, fromY], ...path, [toX, toY]];
}

function currentObjectivePoint() {
  if (state.race && state.race.state === 'racing') {
    const ring = RACE_RINGS[state.race.ring];
    if (ring) return { x: ring.x, y: ring.y };
  }
  const q = state.quest;
  const obj = objectiveFor(q);
  if (obj.x !== null) return { x: obj.x, y: obj.y };
  let best = null, bd = Infinity;
  for (const s of state.shards) {
    if (s.taken) continue;
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best ? { x: best.x, y: best.y } : null;
}

function toast(text, secs = 3.4) {
  state.quest.toast = text;
  state.quest.toastUntil = state.time + secs;
}

function burst(x, y, color, count = 16, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.7 + Math.random() * 0.5, maxLife: 1.1, size: 2.5 + Math.random() * 3.5, color,
    });
  }
}

function gainXp(amount) {
  state.xp += amount;
  const need = state.level * 60;
  if (state.xp >= need) {
    state.xp -= need;
    state.level++;
    state.player.maxHp += 4;
    state.player.hp = state.player.maxHp;
    toast(`★ Level ${state.level}! Max health up.`);
    sfx.quest();
    burst(state.player.x, state.player.y - 30, '#ffe27a', 26, 170);
  }
}

// ---- interactions ---------------------------------------------------------
function nearestNpc() {
  let best = null, bd = 86;
  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x - state.player.x, npc.y - state.player.y);
    if (d < bd) { bd = d; best = npc; }
  }
  return best;
}

function talkTo(npc) {
  const q = state.quest;
  const lines = DIALOGUE[npc.role](q);
  const offer = (npc.role === 'smith' && q.herbQuest === 'none')
    ? { kind: 'herbs', label: 'Gather 6 glow-herbs', reward: 'reward: quench-oil blade, +XP' }
    : (npc.role === 'baker' && q.parcel === 'none')
      ? { kind: 'parcel', label: 'Deliver the warm parcel', reward: 'reward: 30 coins if still warm' }
      : null;
  q.dialogue = { lines, index: 0, npc, offer };
  sfx.talk();
  if (npc.role === 'elder' && q.stage === 'talk-elder') {
    q.stage = 'shards';
    state.routeTimer = 0;
  }
}

function answerOffer(accept) {
  const q = state.quest;
  const offer = q.dialogue && q.dialogue.offer;
  if (!offer) return;
  if (accept && offer.kind === 'herbs') { q.herbQuest = 'active'; toast('❀ Errand accepted — glow-herbs sparkle in Firefly Grove'); }
  if (accept && offer.kind === 'parcel') {
    q.parcel = 'carrying'; q.parcelTime = 240;
    toast('▣ Parcel accepted — deliver to Keeper Ivo, east shore!');
  }
  if (!accept) toast('Errand declined — the vale is yours to wander');
  q.dialogue = null;
  sfx.quest();
}

function interact() {
  const q = state.quest;
  if (q.dialogue) {
    q.dialogue.index++;
    sfx.talk();
    if (q.dialogue.index >= q.dialogue.lines.length) q.dialogue = null;
    return;
  }
  if (state.race.state !== 'racing' &&
      Math.hypot(state.player.x - RACE_START.x, state.player.y - RACE_START.y) < 118) {
    startRace(state.race);
    state.routeTimer = 0;
    sfx.quest();
    burst(RACE_START.x, RACE_START.y - 150, '#ffcf6e', 36, 240);
    toast('🏮 LANTERN RACE! Beat Wren through 3 rings — grove, falls bridge, dock. Ride the wind, cut the corners!', 5);
    return;
  }
  if (state.nearNpc) { talkTo(state.nearNpc); return; }
  // light the beacon
  const beacon = LANDMARKS[5];
  if (q.stage === 'beacon' && Math.hypot(state.player.x - beacon.x, state.player.y - beacon.y) < 120) {
    q.stage = 'lit';
    state.showEnd = true;
    state.dayT = Math.max(state.dayT, 0.78);
    sfx.beacon();
    burst(beacon.x, beacon.y - 220, '#ffe9a8', 70, 300);
    toast('◆ The Great Beacon burns again!', 6);
    gainXp(120);
    return;
  }
  // deliver parcel / herbs by talking (handled in talkTo checks below)
  toast('Nothing here — follow the dotted route, or press M for the map.', 2.2);
}

function checkDeliveries() {
  const q = state.quest;
  if (!state.nearNpc) return;
  if (state.nearNpc.role === 'keeper' && q.parcel === 'carrying') {
    q.parcel = 'done';
    const bonus = q.parcelTime > 0 ? 30 : 12;
    state.coinsHeld += bonus;
    toast(`▣ Parcel delivered ${q.parcelTime > 0 ? 'still warm' : 'a bit cool'}! +${bonus} coins`);
    sfx.coin(); gainXp(40);
  }
  if (state.nearNpc.role === 'smith' && q.herbQuest === 'active' && q.herbs >= 6) {
    q.herbQuest = 'done';
    state.coinsHeld += 25;
    toast('❀ Glow-herbs delivered! +25 coins, blade sharpened.');
    sfx.quest(); gainXp(40);
  }
}

function toggleRide() {
  const p = state.player;
  if (state.riding) {
    const veh = state.riding === 'cart' ? state.cart : state.boat;
    state.riding = null;
    p.x = veh.x + 52; p.y = veh.y + 30;
    if (blockedAt(p.x, p.y, false)) { p.x = veh.x - 52; p.y = veh.y + 30; }
    if (blockedAt(p.x, p.y, false)) { p.x = veh.x; p.y = veh.y + 64; }
    sfx.splash();
    return;
  }
  if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 96) {
    state.riding = 'cart';
    p.x = state.cart.x; p.y = state.cart.y; p.angle = state.cart.angle;
    toast('✦ Wind-cart! Fast on roads. F to hop off.');
    sfx.quest();
  } else if (Math.hypot(p.x - state.boat.x, p.y - state.boat.y) < 110) {
    state.riding = 'boat';
    p.x = state.boat.x; p.y = state.boat.y; p.angle = state.boat.angle;
    toast('⚓ Sailboat! Rivers and the lake are yours. F to dock.');
    sfx.splash();
  }
}

// ---- update ---------------------------------------------------------------
function update(dt) {
  const p = state.player;
  const q = state.quest;
  state.time += dt;
  if (state.started && !shot) state.dayT = Math.min(0.92, state.dayT + dt / 1500);
  state.darkness = Math.max(0, Math.min(0.62, (state.dayT - 0.52) * 1.5));
  if (!shot && updateWind(state.wind, dt, state.time) && state.started) {
    toast(`≋ The living wind turns ${windName(state.wind.angle)} — next ${nextWindName(state.wind)}. Ride it or reroute!`, 4);
  }
  state.clockLabel = state.dayT < 0.42 ? '☀ Morning' : state.dayT < 0.6 ? '☀ Afternoon' : state.dayT < 0.78 ? '☀ Dusk' : '☾ Night';

  const { pressed, clicked, wheel } = consumePresses();
  if (wheel) state.camera.zoom = Math.max(0.55, Math.min(1.5, state.camera.zoom - wheel * 0.09));
  if (pressed.has('m') || (pressed.has('escape') && state.mapOpen)) state.mapOpen = !state.mapOpen;
  if (pressed.has('p')) state.paused = !state.paused;
  if (pressed.has('0') || pressed.has('o')) { const m = toggleMute(); toast(m ? '✕ Sound off' : '♪ Sound on', 1.6); }
  if (pressed.has('r')) { const keepShot = shot; state = freshState(); state.started = true; if (keepShot) applyShot(keepShot); toast('✦ A new morning in Lantern Vale'); return; }
  if (state.paused || state.mapOpen) return;
  if (q.dialogue && q.dialogue.offer && pressed.has('1')) answerOffer(true);
  else if (q.dialogue && q.dialogue.offer && pressed.has('2')) answerOffer(false);
  else if (pressed.has('e')) interact();
  else if (clicked && q.dialogue && !q.dialogue.offer) interact();
  if (pressed.has('f')) toggleRide();

  // movement
  const axis = moveAxis();
  const sprinting = (keys.has('shift')) && p.stamina > 1 && !state.riding;
  let speed = 215;
  const heading = axis.active ? Math.atan2(axis.y, axis.x) : p.angle;
  const windMult = windMultiplier(state.wind, heading);
  if (state.riding === 'cart') speed = (roadDistance(p.x, p.y) < 46 ? 430 : 255) * windMult;
  else if (state.riding === 'boat') speed = 350 * windMult;
  else if (sprinting) speed = 330 * (0.92 + windMult * 0.08);
  if (sprinting && axis.active) p.stamina = Math.max(0, p.stamina - dt * 26);
  else p.stamina = Math.min(100, p.stamina + dt * 17);

  if (axis.active && !q.dialogue) {
    const nx = p.x + axis.x * speed * dt;
    const ny = p.y + axis.y * speed * dt;
    const inBoat = state.riding === 'boat';
    if (!blockedAt(nx, p.y, inBoat)) p.x = nx;
    if (!blockedAt(p.x, ny, inBoat)) p.y = ny;
    p.angle = Math.atan2(axis.y, axis.x);
    if (axis.x !== 0) p.dir = Math.sign(axis.x);
    p.walk += dt * (state.riding ? 4 : sprinting ? 13 : 10);
    p.stepAcc += speed * dt;
    if (!state.riding && p.stepAcc > 64) { p.stepAcc = 0; sfx.step(); }
    if (state.riding === 'boat' && Math.random() < 0.35) {
      state.particles.push({ x: p.x - axis.x * 30, y: p.y - axis.y * 20 + 8, vx: -axis.x * 40, vy: 12, life: 0.6, maxLife: 0.6, size: 3.4, color: 'rgba(255,255,255,0.8)' });
    }
    if (state.riding === 'cart' && roadDistance(p.x, p.y) >= 46 && Math.random() < 0.3) {
      state.particles.push({ x: p.x, y: p.y + 16, vx: (Math.random() - 0.5) * 40, vy: -26, life: 0.55, maxLife: 0.55, size: 4.4, color: 'rgba(201,168,106,0.8)' });
    }
  } else {
    p.walk += (0 - p.walk % (Math.PI * 2)) * Math.min(1, dt * 8);
  }
  if (!state.riding && !q.dialogue) {
    // the wind itself nudges you: lean into a headwind, surf a tailwind
    const push = 20 * state.wind.strength * dt;
    const wx = p.x + Math.cos(state.wind.angle) * push;
    const wy = p.y + Math.sin(state.wind.angle) * push;
    if (!blockedAt(wx, p.y, false)) p.x = wx;
    if (!blockedAt(p.x, wy, false)) p.y = wy;
  }
  if (state.riding && windMult > 1.4 && Math.random() < 0.6) {
    state.particles.push({ x: p.x - Math.cos(heading) * 40, y: p.y - Math.sin(heading) * 30, vx: -Math.cos(heading) * 190, vy: -Math.sin(heading) * 120, life: 0.4, maxLife: 0.4, size: 3, color: 'rgba(255,255,255,0.85)' });
  }
  if (state.riding === 'cart') { state.cart.x = p.x; state.cart.y = p.y; state.cart.angle = p.angle; }
  if (state.riding === 'boat') { state.boat.x = p.x; state.boat.y = p.y; state.boat.angle = p.angle; }

  // aim + swing
  const cam = state.camera;
  const worldMouseX = cam.x + (mouse.x - W / 2) / cam.zoom;
  const worldMouseY = cam.y + (mouse.y - H / 2) / cam.zoom;
  p.aim = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swing = Math.max(0, p.swing - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  if ((clicked && !q.dialogue) || pressed.has(' ')) {
    if (p.swingCd <= 0 && !state.riding) {
      p.swing = 0.22; p.swingCd = 0.38;
      sfx.swing();
      for (const slime of state.slimes) {
        if (slime.dead) continue;
        const d = Math.hypot(slime.x - p.x, slime.y - p.y);
        const ang = Math.atan2(slime.y - p.y, slime.x - p.x);
        let diff = Math.abs(ang - p.aim);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (d < 86 && diff < 1.25) {
          slime.hp--;
          slime.vx = Math.cos(ang) * 260; slime.vy = Math.sin(ang) * 260;
          sfx.hit();
          burst(slime.x, slime.y - 14, '#8fe388', 12, 150);
          if (slime.hp <= 0) {
            slime.dead = true; slime.respawn = 45;
            state.coinsHeld += 6;
            toast('● Slime splatted! +6 coins', 2);
            gainXp(18);
          }
        }
      }
    }
  }

  // slimes chase + bump
  for (const slime of state.slimes) {
    if (slime.dead) {
      slime.respawn -= dt;
      if (slime.respawn <= 0) { slime.dead = false; slime.hp = 3; slime.x = slime.homeX; slime.y = slime.homeY; }
      continue;
    }
    slime.hop += dt * 7;
    const d = Math.hypot(p.x - slime.x, p.y - slime.y);
    let mx = slime.vx, my = slime.vy;
    slime.vx *= Math.pow(0.02, dt); slime.vy *= Math.pow(0.02, dt);
    if (d < 300 && d > 34 && !state.riding) {
      mx += (p.x - slime.x) / d * 92;
      my += (p.y - slime.y) / d * 92;
    } else if (d >= 300) {
      const hd = Math.hypot(slime.homeX - slime.x, slime.homeY - slime.y);
      if (hd > 30) { mx += (slime.homeX - slime.x) / hd * 55; my += (slime.homeY - slime.y) / hd * 55; }
    }
    const nx = slime.x + mx * dt, ny = slime.y + my * dt;
    if (!isWater(nx, ny)) { slime.x = nx; slime.y = ny; }
    if (d < 42 && p.invuln <= 0 && !state.riding) {
      p.hp -= 3; p.invuln = 0.9;
      sfx.hurt();
      burst(p.x, p.y - 24, '#e2543e', 10, 130);
      if (p.hp <= 0) {
        p.hp = p.maxHp; p.x = 920; p.y = 1560;
        toast('✦ You wake at the village inn, lantern still lit.', 4);
      } else toast('! A marsh slime bonked you! Click / Space to swing.', 2.2);
    }
  }

  // NPC wander
  for (const npc of state.npcs) {
    const t = state.time * 0.24 + npc.phase;
    const tx = npc.homeX + Math.sin(t) * 52;
    const ty = npc.homeY + Math.cos(t * 0.83) * 30;
    const dx = tx - npc.x, dy = ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d > 4 && state.nearNpc !== npc) {
      npc.x += dx / d * 42 * dt;
      npc.y += dy / d * 42 * dt;
      npc.dir = dx >= 0 ? 1 : -1;
      npc.walk += dt * 8;
    }
  }
  state.nearNpc = state.riding ? null : nearestNpc();
  checkDeliveries();

  // pickups
  for (const shard of state.shards) {
    if (!shard.taken && Math.hypot(p.x - shard.x, p.y - shard.y) < 58) {
      shard.taken = true;
      q.shards++;
      if (q.stage === 'talk-elder') q.stage = 'shards';
      sfx.shard();
      burst(shard.x, shard.y - 30, '#ffcf6e', 34, 220);
      gainXp(45);
      if (q.shards >= 5) {
        q.stage = 'beacon';
        toast('◆ All five shards! East to the Great Beacon!', 5);
      } else toast(`◆ Lantern shard ${q.shards}/5 — ${shard.place}`, 4);
      state.routeTimer = 0;
    }
  }
  for (const herb of state.herbs) {
    if (!herb.taken && q.herbQuest === 'active' && Math.hypot(p.x - herb.x, p.y - herb.y) < 44) {
      herb.taken = true; q.herbs++;
      burst(herb.x, herb.y - 12, '#b8ffd0', 12, 110);
      toast(`❀ Glow-herb ${q.herbs}/6`, 2);
      if (q.herbs >= 6) toast('❀ Six herbs! Back to Sella the smith.', 4);
    }
  }
  for (const coin of state.coins) {
    if (!coin.taken && Math.hypot(p.x - coin.x, p.y - coin.y) < 42) {
      coin.taken = true; state.coinsHeld++;
      sfx.coin();
      burst(coin.x, coin.y - 12, '#ffe27a', 7, 90);
    }
  }
  if (q.parcel === 'carrying') q.parcelTime -= dt;

  // discovery + place name
  let nearestPlace = null, nd = Infinity;
  for (const l of LANDMARKS) {
    const d = Math.hypot(p.x - l.x, p.y - l.y);
    if (d < nd) { nd = d; nearestPlace = l; }
    if (d < 240 && !q.discovered.has(l.id)) {
      q.discovered.add(l.id);
      toast(`✦ Discovered: ${l.name} — ${l.blurb}`, 4.4);
      sfx.quest(); gainXp(22);
    }
  }
  state.placeName = nd < 430 ? nearestPlace.name : 'Lantern Vale wilds';

  // prompt line
  if (shot || q.dialogue) state.prompt = '';
  else if (state.race.state !== 'racing' && Math.hypot(p.x - RACE_START.x, p.y - RACE_START.y) < 118) {
    state.prompt = state.riding === 'cart'
      ? 'E — start the Lantern Race vs Wren! (3 rings)'
      : 'E — start the Lantern Race vs Wren! (grab your cart first)';
  }
  else if (state.nearNpc) state.prompt = `E — talk to ${state.nearNpc.name}`;
  else if (q.stage === 'beacon' && Math.hypot(p.x - LANDMARKS[5].x, p.y - LANDMARKS[5].y) < 120) state.prompt = 'E — set the five shards and light the Beacon!';
  else if (state.riding) state.prompt = `F — hop off the ${state.riding}`;
  else if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 96) state.prompt = 'F — ride the wind-cart (fast on roads)';
  else if (Math.hypot(p.x - state.boat.x, p.y - state.boat.y) < 110) state.prompt = 'F — sail the boat (river & lake)';
  else state.prompt = '';

  // lantern race: rival, rings, rewards
  const raceEvent = shot ? null : updateRace(state.race, dt, p, state.wind);
  if (raceEvent === 'ring') {
    const ring = RACE_RINGS[state.race.ring - 1];
    burst(ring.x, ring.y - 110, '#ffcf6e', 40, 260);
    sfx.shard();
    toast(`🏮 Ring ${state.race.ring}/3! Next: ${RACE_RINGS[state.race.ring].name}`, 3.4);
    state.routeTimer = 0;
  } else if (raceEvent === 'won') {
    state.coinsHeld += 40;
    burst(p.x, p.y - 60, '#ffe27a', 60, 300);
    sfx.beacon();
    toast(`🏆 You beat Wren in ${raceClock(state.race.time)}! +40 coins`, 5);
    gainXp(50);
  } else if (raceEvent === 'lost') {
    state.coinsHeld += 10;
    sfx.hurt();
    toast('🏮 Wren reached the dock first. +10 coins — rematch at the arch!', 5);
    gainXp(15);
  }

  // route refresh
  state.routeTimer -= dt;
  state.objectivePoint = currentObjectivePoint();
  if (state.routeTimer <= 0 && state.objectivePoint) {
    state.routeTimer = 1.6;
    state.route = findRoute(p.x, p.y, state.objectivePoint.x, state.objectivePoint.y);
  }

  // particles
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 190 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // camera: smooth follow + mouse look-ahead
  const lookX = (mouse.x - W / 2) * 0.1 / cam.zoom;
  const lookY = (mouse.y - H / 2) * 0.1 / cam.zoom;
  const k = 1 - Math.exp(-4.2 * dt);
  cam.x += (p.x + lookX - cam.x) * k;
  cam.y += (p.y - 30 + lookY - cam.y) * k;
  const vw = W / cam.zoom, vh = H / cam.zoom;
  cam.x = Math.max(vw / 2 - 160, Math.min(WORLD_W - vw / 2 + 160, cam.x));
  cam.y = Math.max(vh / 2 - 160, Math.min(WORLD_H - vh / 2 + 160, cam.y));

  updateTheme(dt, state.started);
}

// ---- draw -----------------------------------------------------------------
function draw() {
  const cam = state.camera;
  g.fillStyle = '#2c5f43';
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(cam.zoom, cam.zoom);
  g.translate(-cam.x, -cam.y);
  const view = { x: cam.x - W / cam.zoom / 2, y: cam.y - H / cam.zoom / 2, w: W / cam.zoom, h: H / cam.zoom };
  drawWorld(g, terrain, state, view);
  g.restore();
  // golden-hour grade: warm light from the top, teal shade below
  const grade = g.createLinearGradient(0, 0, 0, H);
  grade.addColorStop(0, 'rgba(255,190,100,0.13)');
  grade.addColorStop(0.55, 'rgba(255,190,100,0)');
  grade.addColorStop(1, 'rgba(13,60,66,0.16)');
  g.fillStyle = grade;
  g.fillRect(0, 0, W, H);
  // dusk / night wash + lantern warmth
  if (state.darkness > 0.02) {
    g.fillStyle = `rgba(16,24,64,${state.darkness * 0.72})`;
    g.fillRect(0, 0, W, H);
    const px = W / 2 + (state.player.x - cam.x) * cam.zoom;
    const py = H / 2 + (state.player.y - 30 - cam.y) * cam.zoom;
    const glow = g.createRadialGradient(px, py, 30, px, py, 330);
    glow.addColorStop(0, 'rgba(255,205,110,0.30)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
  }
  // soft vignette
  const vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,20,16,0.34)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);

  if (state.started) drawHud(g, W, H, state, terrain);
  if (state.mapOpen) drawFullMap(g, W, H, state, terrain);
  if (state.showEnd && state.quest.stage === 'lit' && !shot) drawEndCard(g, W, H, state);
  if (state.paused) {
    g.fillStyle = 'rgba(10,22,20,0.6)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff7e0'; g.font = 'bold 42px Georgia, serif'; g.textAlign = 'center';
    g.fillText('❚❚ Paused — P to resume', W / 2, H / 2);
  }
}

// ---- screenshot scenes (real renders, posed through the same state) -------
function applyShot(name) {
  const q = state.quest;
  state.started = true;
  state.shotMode = true;
  document.getElementById('boot').style.display = 'none';
  if (name === 'cover') {
    // Photo finish at Minnow Dock: your cart and Wren's side by side on
    // the south road, tailwind streaming, the finish ring and sailboat ahead.
    q.stage = 'shards'; q.shards = 3;
    state.shards[0].taken = true; state.shards[4].taken = true; state.shards[1].taken = true;
    q.herbQuest = 'active'; q.herbs = 4; q.parcel = 'carrying'; q.parcelTime = 96;
    state.coinsHeld = 24; state.level = 3;
    state.race.state = 'racing'; state.race.ring = 2; state.race.time = 41;
    state.race.rival = { x: 2052, y: 1704, angle: -0.08, wp: 10, ring: 2 };
    state.riding = 'cart';
    state.cart.x = 2132; state.cart.y = 1646; state.cart.angle = 0.02;
    state.player.x = 2132; state.player.y = 1646; state.player.dir = 1; state.player.angle = 0.02;
    state.camera.x = 2224; state.camera.y = 1606; state.camera.zoom = 0.92;
    state.dayT = 0.56;
    state.wind.angle = 0.02; state.wind.strength = 1; state.wind.turn = 0; state.wind.shiftIn = 17;
    toast('🏮 Photo finish! Tailwind ×2.0 — beat Wren to the dock ring!', 999);
    q.discovered = new Set(['village', 'windmill', 'grove', 'observatory', 'falls', 'dock']);
  } else if (name === 'map') {
    q.stage = 'shards'; q.shards = 3;
    state.shards[0].taken = true; state.shards[4].taken = true; state.shards[1].taken = true;
    state.race.state = 'racing'; state.race.ring = 1; state.race.time = 37;
    state.race.rival = { x: 2196, y: 1318, angle: 0.1, wp: 8, ring: 1 };
    state.riding = 'cart';
    state.cart.x = 2262; state.cart.y = 1218; state.cart.angle = 0.42;
    state.player.x = 2262; state.player.y = 1218; state.player.angle = 0.42;
    state.camera.x = 2262; state.camera.y = 1218;
    state.mapOpen = true;
    state.wind.angle = 0.42; state.wind.strength = 1; state.wind.turn = 1; state.wind.shiftIn = 17;
    q.discovered = new Set(LANDMARKS.map((l) => l.id));
  } else if (name === 'shortcut') {
    // The route choice: you cut cross-country through the firefly forest
    // toward the grove ring while Wren holds the fast road behind you.
    q.stage = 'shards'; q.shards = 2;
    state.shards[0].taken = true; state.shards[1].taken = true;
    state.coinsHeld = 31; state.level = 3;
    state.race.state = 'racing'; state.race.ring = 0; state.race.time = 14;
    state.race.rival = { x: 928, y: 1246, angle: -1.05, wp: 1, ring: 0 };
    state.riding = 'cart';
    state.cart.x = 1012; state.cart.y = 1082; state.cart.angle = -0.72;
    state.player.x = 1012; state.player.y = 1082; state.player.angle = -0.72; state.player.dir = 1;
    state.camera.x = 1086; state.camera.y = 1042; state.camera.zoom = 1.0;
    state.dayT = 0.62;
    state.wind.angle = -0.72; state.wind.strength = 1; state.wind.turn = 7; state.wind.shiftIn = 21;
    toast('🏮 Shortcut through the grove — or Wren\'s fast road?', 999);
    q.discovered = new Set(['village', 'windmill', 'grove', 'observatory']);
  } else if (name === 'beacon') {
    q.stage = 'lit'; q.shards = 5;
    state.shards.forEach((s) => { s.taken = true; });
    state.coinsHeld = 64; state.level = 4;
    state.player.x = 3062; state.player.y = 618; state.player.dir = 1; state.player.walk = 1.4;
    state.camera.x = 3028; state.camera.y = 592; state.camera.zoom = 0.9;
    state.dayT = 0.78;
    state.wind.angle = -0.2; state.wind.strength = 0.9; state.wind.turn = 0; state.wind.shiftIn = 24;
    q.discovered = new Set(LANDMARKS.map((l) => l.id));
  }
  state.objectivePoint = currentObjectivePoint();
  if (state.objectivePoint && q.stage !== 'lit') state.route = findRoute(state.player.x, state.player.y, state.objectivePoint.x, state.objectivePoint.y);
  else state.route = [];
  state.routeTimer = 999;
}

installInput(canvas, () => initAudio());
document.getElementById('startBtn').addEventListener('click', () => {
  initAudio();
  state.started = true;
  document.getElementById('boot').style.display = 'none';
  toast('◆ Talk to Elder Maren — follow the dotted route', 5);
});
if (shot) applyShot(shot);

window.__vale = { get state() { return state; }, applyShot };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.started) update(dt);
  else { state.time += dt; state.camera.x = 920 + Math.sin(state.time * 0.12) * 60; state.camera.y = 1480; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
