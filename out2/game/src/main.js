// Kebun Lentera — main.js
// One clear job: the game loop and screens — title / play / day-end /
// festival summary — wiring input, world, render and audio together.
// Save is optional and guarded: the game plays fully without localStorage.

import { FIELD, CROPS, TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_HOE, BEST_KEY, SAVE_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_PLANT, EVENT_WATER, EVENT_HARVEST, EVENT_SELL, EVENT_BUY, EVENT_DAY, EVENT_QUEST, EVENT_FESTIVAL } from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_DAYEND, SCREEN_SUMMARY } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const random = createRandom((Date.now() % 2147483647) || 1);
let world = createWorld(random);
const renderer = createRenderer(canvas, { width: FIELD.width, height: FIELD.height });
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let last = performance.now();
let best = 0;
try {
  best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}
world.state.best = best;

function saveBest() {
  if (world.state.coins > best) {
    best = world.state.coins;
    world.state.best = best;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* optional */ }
  }
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: world.state.day,
      coins: world.state.coins,
      seeds: world.state.seeds,
      harvest: world.state.harvest,
      plots: world.state.plots,
    }));
  } catch { /* save is optional */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data.day !== 'number') return false;
    world.state.day = data.day;
    world.state.coins = data.coins;
    world.state.seeds = data.seeds;
    world.state.harvest = data.harvest;
    world.state.plots = data.plots;
    return true;
  } catch {
    return false;
  }
}

function handleEvents(events) {
  if (events & EVENT_PLANT) audio.plant();
  if (events & EVENT_WATER) audio.water();
  if (events & EVENT_HARVEST) audio.harvest();
  if (events & (EVENT_SELL | EVENT_BUY)) audio.coin();
  if (events & EVENT_QUEST) audio.coin();
  if (events & EVENT_DAY) audio.dayEnd();
  if (events & EVENT_FESTIVAL) audio.festival();
  if (events) saveGame();
}

function announce() {
  if (!statusEl) return;
  const s = world.state;
  statusEl.textContent = `Kebun Lentera, hari ${s.day}, ${s.coins} koin. ${s.message}`;
}

function resetGame() {
  world = createWorld(createRandom((Date.now() % 2147483647) || 1));
  world.state.best = best;
  screen = SCREEN_PLAY;
  announce();
}

function handleClick(x, y) {
  audio.resume();
  if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; return; }
  if (screen === SCREEN_DAYEND) { screen = SCREEN_PLAY; return; }
  if (screen === SCREEN_SUMMARY) { resetGame(); return; }
  // "Akhiri Hari" button.
  if (x >= 1050 && x <= 1260 && y >= 668 && y <= 708) {
    endDayFlow();
    return;
  }
  // "Jual Semua" button.
  if (x >= 1092 && x <= 1260 && y >= 410 && y <= 440) {
    handleEvents(world.sellAllHarvest());
    announce();
    return;
  }
  // Seed panel: pick a crop to plant.
  if (x >= 8 && x <= 208 && y >= 105 && y <= 435) {
    const idx = Math.floor((y - 105) / 30);
    if (idx >= 0 && idx < CROPS.length) {
      world.selectCrop(CROPS[idx].id);
      announce();
      return;
    }
  }
  // Tool belt.
  if (x >= 8 && x <= 208 && y >= 481 && y <= 601) {
    const idx = Math.floor((y - 481) / 30);
    const tools = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_HOE];
    if (idx >= 0 && idx < tools.length) world.setTool(tools[idx]);
    return;
  }
  // Garden plot.
  const plot = input.plotAt(x, y);
  if (plot) {
    handleEvents(world.usePlot(plot.bed, plot.plot));
    announce();
  }
}

function endDayFlow() {
  const events = world.endDay();
  handleEvents(events);
  saveBest();
  if (world.state.over) {
    screen = SCREEN_SUMMARY;
  } else {
    screen = SCREEN_DAYEND;
  }
  announce();
}

function handleKeys() {
  if (input.consumeKey('Enter')) {
    audio.resume();
    if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
    else if (screen === SCREEN_DAYEND) screen = SCREEN_PLAY;
    else if (screen === SCREEN_SUMMARY) resetGame();
    return;
  }
  if (input.consumeKey('KeyR')) { resetGame(); return; }
  if (screen !== SCREEN_PLAY) return;
  if (input.consumeKey('Space')) { endDayFlow(); return; }
  if (input.consumeKey('KeyQ')) world.setTool(TOOL_PLANT);
  if (input.consumeKey('KeyW')) world.setTool(TOOL_WATER);
  if (input.consumeKey('KeyE')) world.setTool(TOOL_HARVEST);
  if (input.consumeKey('KeyH')) world.setTool(TOOL_HOE);
  if (input.consumeKey('KeyJ')) { handleEvents(world.sellAllHarvest()); announce(); }
  if (input.consumeKey('KeyT')) {
    // Quick shop: buy one seed of the selected crop.
    handleEvents(world.buySeed(world.state.selectedCrop));
    announce();
  }
  if (input.consumeKey('KeyM')) audio.toggle();
  for (let i = 0; i < CROPS.length; i++) {
    if (input.consumeKey(`Digit${i + 1}`)) {
      world.selectCrop(CROPS[i].id);
      break;
    }
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  world.tick(dt);
  handleKeys();
  const click = input.consumeClick();
  if (click) handleClick(click.x, click.y);
  // Hover highlight follows the mouse.
  const hovered = input.plotAt(input.mouse.x, input.mouse.y);
  world.state.hover = hovered ?? { bed: -1, plot: -1 };
  renderer.draw(world.state, screen);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
