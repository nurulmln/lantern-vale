// race.js — the Lantern Race: beat Wren's rival wind-cart through three
// glowing rings (Firefly Grove, the falls bridge, Minnow Dock). The living
// wind speeds or stalls both carts, and the rings sit off the road, so the
// winner reads the wind and chooses: fast road, or cross-country shortcut.

import { windMultiplier } from './wind.js';

export const RACE_START = { x: 920, y: 1452 };
export const RACE_RINGS = [
  { x: 1180, y: 980, name: 'Firefly Grove ring' },
  { x: 2372, y: 1312, name: 'Falls bridge ring' },
  { x: 2320, y: 1640, name: 'Minnow Dock finish' },
];
// Wren sticks to the roads; you may cut across country and gamble on wind.
const RIVAL_ROUTE = [
  [920, 1452], [1060, 1220], [1180, 980], // ring 1: grove
  [1420, 760], [1660, 560], [1880, 470], [2180, 620], [2440, 880],
  [2390, 1180], [2372, 1312], // ring 2: bridge
  [2330, 1560], [2320, 1640], // ring 3: dock finish
];
const RIVAL_RING_WP = [2, 9, 11]; // waypoint index that clears each ring

export function createRace() {
  return {
    state: 'idle', // idle -> racing -> won | lost
    ring: 0,
    time: 0,
    wins: 0,
    best: null,
    rival: { x: RACE_START.x + 86, y: RACE_START.y + 26, angle: -0.9, wp: 1, ring: 0 },
  };
}

export function startRace(race) {
  race.state = 'racing';
  race.ring = 0;
  race.time = 0;
  race.rival = { x: RACE_START.x + 86, y: RACE_START.y + 26, angle: -0.9, wp: 1, ring: 0 };
}

// Progress score so positions compare across different routes: rings
// cleared dominate, then closeness to the next ring.
function progress(ring, x, y) {
  if (ring >= RACE_RINGS.length) return 1e9;
  const target = RACE_RINGS[ring];
  return ring * 10000 - Math.hypot(target.x - x, target.y - y);
}

export function racePosition(race, player) {
  const mine = progress(race.ring, player.x, player.y);
  const theirs = progress(race.rival.ring, race.rival.x, race.rival.y);
  return mine >= theirs ? 1 : 2;
}

// Advance the race. Returns 'ring' | 'won' | 'lost' | null for toasts.
export function updateRace(race, dt, player, wind) {
  if (race.state !== 'racing') return null;
  race.time += dt;

  // rival cart: road pace, bent by the same living wind as yours,
  // with a whisper of rubber-banding so the race stays a race
  const rival = race.rival;
  const [tx, ty] = RIVAL_ROUTE[Math.min(rival.wp, RIVAL_ROUTE.length - 1)];
  const dx = tx - rival.x, dy = ty - rival.y;
  const dist = Math.hypot(dx, dy);
  const heading = Math.atan2(dy, dx);
  rival.angle = heading;
  const gap = progress(race.ring, player.x, player.y) - progress(rival.ring, rival.x, rival.y);
  const rubber = gap > 500 ? 1.1 : gap < -500 ? 0.93 : 1;
  const speed = 335 * windMultiplier(wind, heading) * rubber;
  if (dist < 46 && rival.wp < RIVAL_ROUTE.length - 1) {
    rival.wp++;
    if (RIVAL_RING_WP[rival.ring] !== undefined && rival.wp > RIVAL_RING_WP[rival.ring]) rival.ring++;
  } else if (dist > 1) {
    rival.x += dx / dist * speed * dt;
    rival.y += dy / dist * speed * dt;
  }
  if (rival.ring >= RACE_RINGS.length ||
      (rival.wp >= RIVAL_ROUTE.length - 1 && Math.hypot(RACE_RINGS[2].x - rival.x, RACE_RINGS[2].y - rival.y) < 70)) {
    race.state = 'lost';
    return 'lost';
  }

  // your rings: generous radius, any vehicle or on foot counts
  const target = RACE_RINGS[race.ring];
  if (target && Math.hypot(target.x - player.x, target.y - player.y) < 98) {
    race.ring++;
    if (race.ring >= RACE_RINGS.length) {
      race.state = 'won';
      race.wins++;
      if (race.best === null || race.time < race.best) race.best = race.time;
      return 'won';
    }
    return 'ring';
  }
  return null;
}

export function raceClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
