// wind.js — the living wind: one vale-wide wind that turns on a forecast,
// doubling a wind-cart or sailboat running with it and stalling one against
// it, so the best route changes while you play. Read it in the ribbons
// streaming over the ground, the HUD compass, and the arrows on the map.

// Seeded turning schedule: every SHIFT_SECS the wind swings to the next
// compass point in this order, forecast one shift ahead in the HUD.
export const SHIFT_SECS = 28;
const TURN_ORDER = [0, 2, 7, 4, 1, 6, 3, 5]; // indices into COMPASS
export const COMPASS = [
  { name: 'E', angle: 0 },
  { name: 'SE', angle: Math.PI / 4 },
  { name: 'S', angle: Math.PI / 2 },
  { name: 'SW', angle: (3 * Math.PI) / 4 },
  { name: 'W', angle: Math.PI },
  { name: 'NW', angle: (-3 * Math.PI) / 4 },
  { name: 'N', angle: -Math.PI / 2 },
  { name: 'NE', angle: -Math.PI / 4 },
];

export function createWind() {
  return {
    angle: COMPASS[TURN_ORDER[0]].angle, // blowing toward this heading
    strength: 0.85, // 0.55..1, gusts breathe on top of the schedule
    shiftIn: SHIFT_SECS,
    turn: 0,
    gust: 0,
  };
}

function angleLerp(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function updateWind(wind, dt, time) {
  wind.shiftIn -= dt;
  if (wind.shiftIn <= 0) {
    wind.shiftIn += SHIFT_SECS;
    wind.turn++;
  }
  const target = COMPASS[TURN_ORDER[wind.turn % TURN_ORDER.length]].angle;
  // swing toward the new heading over a few seconds, never snap
  wind.angle = angleLerp(wind.angle, target, Math.min(1, dt * 0.55));
  wind.gust = 0.5 + 0.5 * Math.sin(time * 0.45) * Math.sin(time * 0.13 + 2);
  wind.strength = 0.6 + wind.gust * 0.4;
  return wind.shiftIn > SHIFT_SECS - 0.05; // true on the frame it turned
}

export function windName(angle) {
  let best = COMPASS[0], bd = Infinity;
  for (const c of COMPASS) {
    let d = Math.abs(angle - c.angle);
    if (d > Math.PI) d = Math.PI * 2 - d;
    if (d < bd) { bd = d; best = c; }
  }
  return best.name;
}

export function nextWindName(wind) {
  return COMPASS[TURN_ORDER[(wind.turn + 1) % TURN_ORDER.length]].name;
}

// Speed multiplier for a vehicle heading: full tailwind doubles speed,
// full headwind halves it, crosswind is neutral. This is the route choice:
// sail the lake with the wind, or take the coast road against it.
export function windMultiplier(wind, headingAngle) {
  const along = Math.cos(headingAngle - wind.angle); // 1 with, -1 against
  return Math.max(0.5, Math.min(2, 1 + along * wind.strength));
}

export function windLabel(wind, headingAngle) {
  const mult = windMultiplier(wind, headingAngle);
  const kind = mult >= 1.45 ? 'tailwind!' : mult >= 1.12 ? 'fair wind' : mult <= 0.68 ? 'headwind!' : mult <= 0.9 ? 'against you' : 'crosswind';
  return { mult, kind };
}
