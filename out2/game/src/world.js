// Kebun Lentera — world.js
// One clear job: the garden state and every rule — planting, watering,
// harvesting, weeds, soil fertility, days, seasons, the shop and quests.
// No drawing and no input here; render.js reads state, main.js drives it.

import {
  BEDS, PLOTS_PER_BED, CROPS, SEASON_DAYS, DAYS_PER_YEAR, FESTIVAL_DAY,
  TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_HOE, cropById, seasonOfDay,
  seasonFactor,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_BUY = 16;
export const EVENT_DAY = 32;
export const EVENT_QUEST = 64;
export const EVENT_FESTIVAL = 128;
export const EVENT_WEED = 256;

export const QUESTS = [
  { id: 'q1', text: 'Panen 5 sayur apa saja', need: 5, kind: 'harvestAny', reward: 25 },
  { id: 'q2', text: 'Jual hasil panen senilai 60 koin', need: 60, kind: 'earn', reward: 30 },
  { id: 'q3', text: 'Tanam 3 Lentera Bloom', need: 3, kind: 'plantLentera', reward: 40 },
  { id: 'q4', text: 'Panen 10 sayur sebelum Festival', need: 10, kind: 'harvestAny', reward: 50 },
];

function emptyPlot() {
  return { crop: null, growth: 0, water: 0.4, fertility: 0.7, weed: false, spark: 0 };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: 40,
    seeds: { kangkung: 3, selada: 2, wortel: 2, tomat: 1, matahari: 1 },
    harvest: {},
    plots: [],
    tool: TOOL_WATER,
    selectedCrop: 'kangkung',
    gardener: { bed: 0, plot: 0 },
    weather: 'cerah',
    message: 'Selamat datang di Kebun Lentera! Tanam, siram, panen.',
    messageAge: 0,
    questsDone: {},
    questProgress: { harvestAny: 0, earn: 0, plantLentera: 0 },
    totalHarvested: 0,
    totalEarned: 0,
    festival: false,
    festivalBonus: 0,
    over: false,
    daySummary: null,
    hover: { bed: -1, plot: -1 },
    shopTab: 'seeds',
  };
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) state.plots.push(emptyPlot());
  }
  const world = {
    state,
    random,
    plantAt,
    waterAt,
    harvestAt,
    hoeAt,
    usePlot,
    buySeed,
    sellHarvest,
    sellAllHarvest,
    endDay,
    seasonIndex,
    season,
    dayInSeason,
    plotStage,
    isMature,
    questList,
    applyQuest,
    setTool,
    selectCrop,
    tick,
  };
  return world;

  function plotIndex(bed, plot) {
    return bed * PLOTS_PER_BED + plot;
  }
  function seasonIndex() {
    return seasonOfDay(state.day);
  }
  function season() {
    return seasonIndex();
  }
  function dayInSeason() {
    return ((state.day - 1) % DAYS_PER_YEAR) % SEASON_DAYS + 1;
  }
  function plotStage(plot) {
    if (!plot.crop) return -1;
    if (plot.growth >= 1) return 4;
    return Math.min(3, Math.floor(plot.growth * 4));
  }
  function isMature(plot) {
    return !!plot.crop && plot.growth >= 1;
  }
  function setMessage(text) {
    state.message = text;
    state.messageAge = 0;
  }
  function questList() {
    return QUESTS.map((q) => ({
      ...q,
      done: !!state.questsDone[q.id],
      progress: Math.min(state.questProgress[q.kind] ?? 0, q.need),
    }));
  }
  function applyQuest(kind, amount) {
    let events = 0;
    state.questProgress[kind] = (state.questProgress[kind] ?? 0) + amount;
    for (const q of QUESTS) {
      if (q.kind !== kind || state.questsDone[q.id]) continue;
      if (state.questProgress[kind] >= q.need) {
        state.questsDone[q.id] = true;
        state.coins += q.reward;
        events |= EVENT_QUEST;
        setMessage(`Misi selesai: ${q.text} — bonus ${q.reward} koin!`);
      }
    }
    return events;
  }
  function setTool(tool) {
    state.tool = tool;
  }
  function selectCrop(cropId) {
    state.selectedCrop = cropId;
    state.tool = TOOL_PLANT;
  }
  function plantAt(bed, plot) {
    const p = state.plots[plotIndex(bed, plot)];
    const crop = cropById(state.selectedCrop);
    if (!crop) return 0;
    if (p.crop) { setMessage('Petak ini sudah ditanami.'); return 0; }
    if (p.weed) { setMessage('Bersihkan gulma dulu dengan cangkul (H).'); return 0; }
    if ((state.seeds[crop.id] ?? 0) <= 0) {
      setMessage(`Benih ${crop.name} habis — beli di toko (T).`);
      return 0;
    }
    state.seeds[crop.id] -= 1;
    p.crop = crop.id;
    p.growth = 0;
    p.water = Math.max(p.water, 0.35);
    p.spark = 1;
    state.gardener = { bed, plot };
    setMessage(`${crop.name} ditanam. Siram agar cepat tumbuh!`);
    applyQuest('plantLentera', crop.id === 'lentera' ? 1 : 0);
    return EVENT_PLANT;
  }
  function waterAt(bed, plot) {
    const p = state.plots[plotIndex(bed, plot)];
    if (!p.crop) { setMessage('Tidak ada tanaman di petak ini.'); return 0; }
    if (p.water >= 0.99) { setMessage('Tanah sudah cukup basah.'); return 0; }
    p.water = 1;
    p.spark = 1;
    state.gardener = { bed, plot };
    setMessage('Disiram! Tanaman tumbuh lebih cepat besok.');
    return EVENT_WATER;
  }
  function harvestAt(bed, plot) {
    const p = state.plots[plotIndex(bed, plot)];
    if (!p.crop) { setMessage('Tidak ada yang bisa dipanen.'); return 0; }
    if (!isMature(p)) {
      setMessage(`${cropById(p.crop).name} belum matang — tunggu besok.`);
      return 0;
    }
    const crop = cropById(p.crop);
    const amount = crop.yield;
    state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + amount;
    state.totalHarvested += amount;
    const grown = p.crop;
    p.crop = null;
    p.growth = 0;
    p.fertility = Math.max(0.15, p.fertility - 0.12);
    p.spark = 1;
    state.gardener = { bed, plot };
    setMessage(`Panen ${amount}x ${crop.name}! Jual di toko (T) untuk koin.`);
    applyQuest('harvestAny', amount);
    return EVENT_HARVEST;
  }
  function hoeAt(bed, plot) {
    const p = state.plots[plotIndex(bed, plot)];
    if (p.weed) {
      p.weed = false;
      p.fertility = Math.min(1, p.fertility + 0.25);
      setMessage('Gulma dibersihkan, tanah kembali subur.');
      return EVENT_WEED;
    }
    if (p.crop) { setMessage('Tanaman sedang tumbuh — jangan dicangkul.'); return 0; }
    p.fertility = Math.min(1, p.fertility + 0.15);
    setMessage('Tanah digemburkan (+kesuburan).');
    return EVENT_WEED;
  }
  function usePlot(bed, plot) {
    if (state.tool === TOOL_PLANT) return plantAt(bed, plot);
    if (state.tool === TOOL_WATER) return waterAt(bed, plot);
    if (state.tool === TOOL_HARVEST) return harvestAt(bed, plot);
    return hoeAt(bed, plot);
  }
  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return 0;
    if (state.coins < crop.seed) {
      setMessage(`Koin kurang untuk benih ${crop.name} (${crop.seed}).`);
      return 0;
    }
    state.coins -= crop.seed;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    setMessage(`Beli 1 benih ${crop.name} (${crop.seed} koin).`);
    return EVENT_BUY;
  }
  function sellHarvest(cropId) {
    const crop = cropById(cropId);
    const count = state.harvest[cropId] ?? 0;
    if (!crop || count <= 0) return 0;
    const value = count * crop.sell;
    state.harvest[cropId] = 0;
    state.coins += value;
    state.totalEarned += value;
    setMessage(`Jual ${count}x ${crop.name} = ${value} koin!`);
    applyQuest('earn', value);
    return EVENT_SELL;
  }
  function sellAllHarvest() {
    let total = 0;
    let events = 0;
    for (const crop of CROPS) {
      const count = state.harvest[crop.id] ?? 0;
      if (count > 0) {
        total += count * crop.sell;
        state.harvest[crop.id] = 0;
      }
    }
    if (total <= 0) { setMessage('Keranjang panen kosong.'); return 0; }
    state.coins += total;
    state.totalEarned += total;
    setMessage(`Jual semua panen = ${total} koin!`);
    applyQuest('earn', total);
    return EVENT_SELL;
  }
  function endDay() {
    let grown = 0;
    let matured = 0;
    let weeds = 0;
    const sIdx = seasonIndex();
    for (const p of state.plots) {
      if (p.weed) p.fertility = Math.max(0.1, p.fertility - 0.05);
      if (!p.crop) {
        if (random.chance(0.08) && !p.weed) { p.weed = true; weeds++; }
        p.water = Math.max(0, p.water - 0.15);
        continue;
      }
      const crop = cropById(p.crop);
      const factor = seasonFactor(crop, sIdx);
      const watered = p.water > 0.25 ? 1 : 0.35;
      const fertile = 0.6 + p.fertility * 0.6;
      const before = p.growth;
      p.growth = Math.min(1, p.growth + (watered * fertile * factor) / crop.days);
      if (p.growth > before) grown++;
      if (before < 1 && p.growth >= 1) matured++;
      p.water = Math.max(0, p.water - 0.45);
      p.fertility = Math.max(0.1, p.fertility - 0.03);
      if (p.weed) p.growth = Math.max(0, p.growth - 0.1);
      if (random.chance(0.06) && !p.weed) { p.weed = true; weeds++; }
      p.spark = 0;
    }
    // Weather for tomorrow: rain waters everything a little.
    state.weather = random.pick(['cerah', 'cerah', 'cerah', 'berawan', 'hujan']);
    if (state.weather === 'hujan') {
      for (const p of state.plots) p.water = Math.min(1, p.water + 0.5);
    }
    state.day += 1;
    state.messageAge = 0;
    const festivalToday = state.day === FESTIVAL_DAY + 1;
    if (state.day > FESTIVAL_DAY) {
      state.festival = true;
      state.festivalBonus = 20 + Math.floor(state.totalHarvested / 5) * 10;
      state.coins += state.festivalBonus;
      state.over = true;
      state.daySummary = { grown, matured, weeds, weather: state.weather, festival: true };
      setMessage(`Festival Panen! Bonus ${state.festivalBonus} koin.`);
      return EVENT_DAY | EVENT_FESTIVAL;
    }
    state.daySummary = { grown, matured, weeds, weather: state.weather, festival: false };
    setMessage(
      `Hari ${state.day} — ${state.weather === 'hujan' ? 'Hujan membasahi kebun!' : 'Pagi yang cerah.'} ` +
      `${grown} tanaman tumbuh, ${matured} matang${weeds ? `, ${weeds} gulma baru` : ''}.`,
    );
    return EVENT_DAY;
  }
  function tick(dt) {
    state.messageAge += dt;
    for (const p of state.plots) if (p.spark > 0) p.spark = Math.max(0, p.spark - dt * 2);
  }
}
