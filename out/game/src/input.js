// Kebun Lentera — input.js
// One clear job: mouse + keyboard, translated into game actions.
// The world never reads the DOM directly; main.js polls this each frame.

import { GARDEN_X, GARDEN_Y, PLOT_W, PLOT_H, PLOTS_PER_BED } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_RESTART = 4;
export const ACTION_SELL_ALL = 8;
export const ACTION_SHOP = 16;

export function createInput(target) {
  const input = {
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    keys: {},
    pressed: {},
    plotAt,
    consumeClick,
    consumeKey,
  };
  const rectOf = () => target.getBoundingClientRect();

  function toGame(clientX, clientY) {
    const r = rectOf();
    return {
      x: ((clientX - r.left) / r.width) * 1280,
      y: ((clientY - r.top) / r.height) * 720,
    };
  }
  function plotAt(x, y) {
    for (let b = 0; b < 3; b++) {
      const bedY = GARDEN_Y + b * 178;
      if (y < bedY || y > bedY + PLOT_H) continue;
      for (let p = 0; p < PLOTS_PER_BED; p++) {
        const px = GARDEN_X + p * (PLOT_W + 10);
        if (x >= px && x <= px + PLOT_W) return { bed: b, plot: p };
      }
    }
    return null;
  }
  function consumeClick() {
    if (!input.mouse.clicked) return null;
    input.mouse.clicked = false;
    return { x: input.mouse.clickX, y: input.mouse.clickY };
  }
  function consumeKey(code) {
    if (!input.pressed[code]) return false;
    input.pressed[code] = false;
    return true;
  }

  target.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  target.addEventListener('mousedown', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
  });
  target.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (!t) return;
    const p = toGame(t.clientX, t.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys[e.code] = true;
    input.pressed[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
  });
  return input;
}
