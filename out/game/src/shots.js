// Kebun Lentera — shots.js
// One clear job: stage each screenshot scene through the real rules and
// autopilot from a fresh seeded world (deterministic at seed 1), so the
// screenshots are real frames of the game, never hand-drawn mockups.

import { TOOL_WATER, TOOL_HARVEST, CROPS } from './config.js';

function waterAll(world) {
  const s = world.state;
  for (let b = 0; b < 3; b++) {
    for (let p = 0; p < 4; p++) {
      const plot = s.plots[b * 4 + p];
      if (plot.crop) world.waterAt(b, p);
    }
  }
}

function plantRow(world, bed, cropIds) {
  const s = world.state;
  cropIds.forEach((cropId, p) => {
    if (cropId) {
      s.seeds[cropId] = (s.seeds[cropId] ?? 0) + 2;
      world.selectCrop(cropId);
      world.plantAt(bed, p);
    }
  });
}

function advanceDays(world, n) {
  for (let i = 0; i < n; i++) {
    waterAll(world);
    world.endDay();
  }
}

function countStages(world) {
  const counts = { empty: 0, growing: 0, mature: 0 };
  for (const plot of world.state.plots) {
    if (!plot.crop) counts.empty++;
    else if (world.isMature(plot)) counts.mature++;
    else counts.growing++;
  }
  return counts;
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'start') {
    s.best = 186;
    return { screen: 'title', ...countStages(world) };
  }
  if (name === 'garden') {
    // Mid-game, spring day 5: crops at every stage, watering can in hand.
    plantRow(world, 0, ['kangkung', 'selada', 'wortel', 'tomat']);
    advanceDays(world, 1);
    plantRow(world, 1, ['stroberi', 'matahari', 'kentang', null]);
    advanceDays(world, 2);
    plantRow(world, 2, ['jagung', 'cabai', 'lentera', 'kangkung']);
    waterAll(world);
    advanceDays(world, 1);
    world.setTool(TOOL_WATER);
    s.gardener = { bed: 0, plot: 0 };
    s.hover = { bed: 0, plot: 0 };
    s.coins = 86;
    s.message = 'Kangkung sudah matang! Panen dengan alat keranjang (E).';
    return { screen: 'play', ...countStages(world) };
  }
  if (name === 'harvest') {
    // Rich harvest moment: many mature crops, full basket, fat wallet.
    plantRow(world, 0, ['tomat', 'tomat', 'stroberi', 'jagung']);
    plantRow(world, 1, ['cabai', 'labu', 'wortel', 'kentang']);
    advanceDays(world, 6);
    // Harvest a couple into the basket, then replant the empty plots.
    world.setTool(TOOL_HARVEST);
    world.harvestAt(0, 0);
    world.harvestAt(1, 1);
    plantRow(world, 0, ['kangkung', null, null, null]);
    plantRow(world, 2, ['lentera', 'matahari', null, null]);
    world.setTool(TOOL_HARVEST);
    s.gardener = { bed: 0, plot: 1 };
    s.coins = 214;
    s.message = 'Panen melimpah! Jual semua dengan tombol JUAL SEMUA (J).';
    return { screen: 'play', ...countStages(world) };
  }
  if (name === 'seasons') {
    // Autumn: orange light, pumpkins and potatoes thriving, summer crops slow.
    s.day = 16;
    plantRow(world, 0, ['labu', 'kentang', 'wortel', 'labu']);
    plantRow(world, 1, ['tomat', 'jagung', 'kentang', null]);
    advanceDays(world, 3);
    plantRow(world, 2, ['lentera', 'selada', null, 'kangkung']);
    waterAll(world);
    world.setTool(TOOL_WATER);
    s.gardener = { bed: 0, plot: 0 };
    s.coins = 142;
    s.message = 'Musim Gugur: labu & kentang tumbuh subur, tomat melambat.';
    return { screen: 'play', ...countStages(world) };
  }
  return { screen: 'play', ...countStages(world) };
}
