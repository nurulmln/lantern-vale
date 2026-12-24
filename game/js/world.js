// world.js — Lantern Vale geography: biomes, river, roads, landmarks, flora.
// One seeded layout, so the minimap, the full map and the ground always agree.

export const WORLD_W = 3600;
export const WORLD_H = 2600;

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LANDMARKS = [
  { id: 'village', name: 'Emberwick Village', x: 920, y: 1520, icon: '⌂', blurb: 'Warm roofs, a market, and Elder Maren.' },
  { id: 'windmill', name: 'Tiller Windmill', x: 520, y: 640, icon: '✦', blurb: 'Its sails turn even when the air is still.' },
  { id: 'observatory', name: 'Starwatch Observatory', x: 1880, y: 430, icon: '☾', blurb: 'A brass dome above the pine ridge.' },
  { id: 'falls', name: 'Veilwater Falls', x: 2480, y: 930, icon: '≋', blurb: 'Mist, rainbows, and a shard in the plunge pool.' },
  { id: 'ruins', name: 'Sunken Bell Ruins', x: 1520, y: 2180, icon: '♜', blurb: 'A drowned bell that rings under the marsh.' },
  { id: 'beacon', name: 'The Great Beacon', x: 3180, y: 470, icon: '♆', blurb: 'Relight it with five shards and the vale is safe.' },
  { id: 'dock', name: 'Minnow Dock', x: 2320, y: 1640, icon: '⚓', blurb: 'Borrow the little sailboat, mind the shallows.' },
  { id: 'grove', name: 'Firefly Grove', x: 1180, y: 980, icon: '❀', blurb: 'Herbs glow here after dusk.' },
];

export const RIVER = [
  [2380, -60], [2420, 420], [2480, 930], [2380, 1300],
  [2320, 1640], [2520, 1980], [2900, 2240], [3400, 2380], [3720, 2420],
];
export const LAKE = { x: 3360, y: 1120, rx: 350, ry: 510 };
export const BRIDGE = { x: 2372, y: 1312, angle: -0.12 };

export const ROADS = [
  // village -> windmill
  [[920, 1520], [760, 1240], [640, 950], [540, 700]],
  // village -> grove -> observatory
  [[920, 1520], [1060, 1220], [1180, 980], [1420, 760], [1660, 560], [1860, 470]],
  // observatory -> falls -> bridge -> dock
  [[1880, 470], [2180, 620], [2440, 880], [2390, 1180], [2372, 1312], [2330, 1560]],
  // bridge -> beacon coast road
  [[2372, 1312], [2620, 1080], [2900, 760], [3140, 540]],
  // village -> ruins
  [[920, 1520], [1080, 1780], [1300, 2000], [1500, 2140]],
  // village -> dock south road
  [[920, 1520], [1300, 1620], [1750, 1660], [2140, 1650], [2300, 1640]],
];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cy = ay + dy * t;
  return Math.hypot(px - cx, py - cy);
}

export function distToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  }
  return best;
}

export function roadDistance(x, y) {
  let best = Infinity;
  for (const road of ROADS) best = Math.min(best, distToPolyline(x, y, road));
  return best;
}

export function waterDistance(x, y) {
  const river = distToPolyline(x, y, RIVER);
  const lake = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
  const lakeEdge = (lake - 1) * 430;
  return Math.min(river - 62, lakeEdge);
}

export function isWater(x, y) {
  if (Math.hypot(x - BRIDGE.x, y - BRIDGE.y) < 95) return false; // the bridge deck
  return waterDistance(x, y) < 0;
}

export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (waterDistance(x, y) < 46) return 'shore';
  if (roadDistance(x, y) < 34) return 'road';
  const wobble = Math.sin(x * 0.011) * 90 + Math.cos(y * 0.013) * 90;
  if (y < 560 + wobble && x > 1200 + wobble && x < 2700 - wobble) return 'ridge';
  if (y > 1920 + wobble && x > 1050 - wobble && x < 2150 + wobble) return 'marsh';
  if (x < 900 + wobble && y < 1050 - wobble) return 'meadow';
  if (x > 2650 + wobble && y > 1500 - wobble) return 'meadow';
  const n = Math.sin(x * 0.004) + Math.cos(y * 0.005) + Math.sin((x + y) * 0.0021);
  return n > 0.55 ? 'forest' : 'grass';
}

const rng = mulberry(20261224);

function scatter(count, accept) {
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const x = 70 + rng() * (WORLD_W - 140);
    const y = 70 + rng() * (WORLD_H - 140);
    if (accept(x, y)) out.push({ x, y, s: 0.75 + rng() * 0.7, v: rng() });
  }
  return out;
}

export const TREES = scatter(620, (x, y) => {
  const b = biomeAt(x, y);
  return (b === 'forest' || b === 'grass' || b === 'ridge') && roadDistance(x, y) > 70
    && !LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 150);
});
export const PINES = scatter(260, (x, y) => biomeAt(x, y) === 'ridge' && roadDistance(x, y) > 60);
export const ROCKS = scatter(150, (x, y) => !isWater(x, y) && roadDistance(x, y) > 55);
export const FLOWERS = scatter(900, (x, y) => ['grass', 'meadow', 'forest'].includes(biomeAt(x, y)));
export const REEDS = scatter(220, (x, y) => biomeAt(x, y) === 'shore' || biomeAt(x, y) === 'marsh');
export const HERBS = scatter(26, (x, y) => Math.hypot(x - 1180, y - 980) < 420 && !isWater(x, y))
  .map((h, i) => ({ ...h, id: i, taken: false }));
export const COINS = scatter(48, (x, y) => roadDistance(x, y) < 90 && !isWater(x, y))
  .map((c, i) => ({ ...c, id: i, taken: false }));

export const HOUSES = [
  { x: 820, y: 1420, w: 118, h: 92, roof: '#a8432b', wall: '#f2dfbc', name: "Elder Maren's house" },
  { x: 1010, y: 1400, w: 104, h: 84, roof: '#7d4a8f', wall: '#f6e8cf', name: 'Bakery' },
  { x: 860, y: 1620, w: 110, h: 88, roof: '#2e6f6a', wall: '#efe0c0', name: 'Inn of the Amber Fox' },
  { x: 1060, y: 1600, w: 96, h: 80, roof: '#b3541e', wall: '#f2dfbc', name: 'Smithy' },
  { x: 700, y: 1540, w: 92, h: 76, roof: '#8a3324', wall: '#ead9b8', name: 'Cartwright' },
  { x: 1140, y: 1480, w: 88, h: 72, roof: '#476b9e', wall: '#f6e8cf', name: 'Map shop' },
];

export const SHARDS = [
  { id: 'windmill', x: 585, y: 585, place: 'Tiller Windmill', taken: false },
  { id: 'observatory', x: 1935, y: 385, place: 'Starwatch Observatory', taken: false },
  { id: 'falls', x: 2435, y: 1010, place: 'Veilwater Falls', taken: false },
  { id: 'ruins', x: 1565, y: 2115, place: 'Sunken Bell Ruins', taken: false },
  { id: 'grove', x: 1245, y: 925, place: 'Firefly Grove', taken: false },
];

export const NPCS = [
  { name: 'Elder Maren', x: 920, y: 1505, homeX: 920, homeY: 1505, color: '#7d4a8f', hat: '#4b2a5e', role: 'elder', phase: 0 },
  { name: 'Pip the baker', x: 1015, y: 1480, homeX: 1015, homeY: 1480, color: '#e8e3d5', hat: '#ffffff', role: 'baker', phase: 2 },
  { name: 'Sella the smith', x: 1065, y: 1675, homeX: 1065, homeY: 1675, color: '#8a3324', hat: '#333333', role: 'smith', phase: 4 },
  { name: 'Old Tiller', x: 560, y: 705, homeX: 560, homeY: 705, color: '#5b7a3a', hat: '#d9b45b', role: 'miller', phase: 1 },
  { name: 'Wren the fisher', x: 2285, y: 1590, homeX: 2285, homeY: 1590, color: '#2e6f6a', hat: '#f2c14e', role: 'fisher', phase: 3 },
  { name: 'Keeper Ivo', x: 3115, y: 560, homeX: 3115, homeY: 560, color: '#476b9e', hat: '#22344d', role: 'keeper', phase: 5 },
];

export const SLIMES = [
  { x: 1350, y: 820 }, { x: 1700, y: 650 }, { x: 2050, y: 2050 },
  { x: 2750, y: 1250 }, { x: 650, y: 1050 }, { x: 1600, y: 1950 },
].map((s, i) => ({ ...s, homeX: s.x, homeY: s.y, hp: 3, id: i, hop: i * 1.7, vx: 0, vy: 0, dead: false, respawn: 0 }));

export const CART = { x: 1015, y: 1712, angle: -0.5, kind: 'cart' };
export const BOAT = { x: 2365, y: 1685, angle: 0.4, kind: 'boat' };

export function blockedAt(x, y, inBoat) {
  if (x < 46 || y < 46 || x > WORLD_W - 46 || y > WORLD_H - 46) return true;
  const water = isWater(x, y);
  if (inBoat) return !water && Math.hypot(x - BRIDGE.x, y - BRIDGE.y) > 60;
  if (water) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + 8 && Math.abs(y - h.y) < h.h / 2 + 6) return true;
  }
  return false;
}
