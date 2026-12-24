// input.js — keyboard + mouse state, one place, edge-triggered presses.

export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false, wheel: 0 };

export function installInput(canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => { if (!gestured) { gestured = true; onFirstGesture(); } };
  addEventListener('keydown', (e) => {
    gesture();
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', (e) => { gesture(); mouse.down = true; mouse.clicked = true; mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function moveAxis() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}

export function consumePresses() {
  const out = new Set(pressed);
  pressed.clear();
  const clicked = mouse.clicked;
  mouse.clicked = false;
  const wheel = mouse.wheel;
  mouse.wheel = 0;
  return { pressed: out, clicked, wheel };
}
