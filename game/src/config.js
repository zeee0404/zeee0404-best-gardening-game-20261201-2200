// Kebun Lentera — config.js
// Constants, crop definitions, seasons and palette. One clear job: the
// numbers every other module reads, so tuning the game means editing here.

export const FIELD = { width: 1280, height: 720 };
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Garden grid: 3 beds, 4 plots each.
export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_W = 185;
export const PLOT_H = 108;
export const GARDEN_X = 224;
export const GARDEN_Y = 96;

// A season lasts 7 days; a year is 4 seasons, 28 days, ending in the
// Harvest Festival on day 28.
export const SEASON_DAYS = 7;
export const SEASONS = [
  { id: 'spring', name: 'Semi', color: '#7ec850', sky: '#bfe8a8', soil: '#6b4a2f' },
  { id: 'summer', name: 'Panas', color: '#e8b93c', sky: '#ffe9a8', soil: '#7a5230' },
  { id: 'autumn', name: 'Gugur', color: '#d97b2f', sky: '#f2c48d', soil: '#5f4128' },
  { id: 'winter', name: 'Dingin', color: '#7fb2d9', sky: '#cfe4f2', soil: '#4e3a2c' },
];
export const SEASON_NAMES = ['Semi', 'Panas', 'Gugur', 'Dingin'];
export const DAYS_PER_YEAR = 28;
export const FESTIVAL_DAY = 28;

// Tools the gardener can hold.
export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_HOE = 'hoe';
export const TOOLS = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_HOE];

// Growth stages: 0 seed, 1 sprout, 2 young, 3 growing, 4 mature.
export const STAGES = 5;

// Crops: id, display name, emoji-free colour key, growth days, seed cost,
// sell price, yield per harvest, favourite season (1.25x), poor season (0.5x).
export const CROPS = [
  { id: 'kangkung', name: 'Kangkung', color: '#3f9e4d', leaf: '#57b368', days: 2, seed: 3, sell: 7, yield: 3, best: 0, poor: 3 },
  { id: 'selada', name: 'Selada', color: '#7cc24a', leaf: '#9ed670', days: 2, seed: 4, sell: 9, yield: 2, best: 0, poor: 1 },
  { id: 'wortel', name: 'Wortel', color: '#e07b2e', leaf: '#5da244', days: 3, seed: 5, sell: 12, yield: 2, best: 0, poor: 1 },
  { id: 'matahari', name: 'Bunga Matahari', color: '#f2c230', leaf: '#6fae4e', days: 3, seed: 6, sell: 15, yield: 2, best: 1, poor: 3 },
  { id: 'tomat', name: 'Tomat', color: '#d8402e', leaf: '#4e9e3f', days: 4, seed: 8, sell: 20, yield: 3, best: 1, poor: 3 },
  { id: 'stroberi', name: 'Stroberi', color: '#e34d6d', leaf: '#4e9e3f', days: 4, seed: 11, sell: 28, yield: 2, best: 0, poor: 3 },
  { id: 'kentang', name: 'Kentang', color: '#c9a15a', leaf: '#5da244', days: 4, seed: 7, sell: 18, yield: 3, best: 2, poor: 1 },
  { id: 'jagung', name: 'Jagung', color: '#f2d13c', leaf: '#5da244', days: 5, seed: 9, sell: 24, yield: 2, best: 1, poor: 3 },
  { id: 'cabai', name: 'Cabai', color: '#c22e1e', leaf: '#3f8e3a', days: 5, seed: 10, sell: 26, yield: 3, best: 1, poor: 3 },
  { id: 'labu', name: 'Labu', color: '#e08a1e', leaf: '#4e9e3f', days: 6, seed: 12, sell: 32, yield: 2, best: 2, poor: 3 },
  { id: 'lentera', name: 'Lentera Bloom', color: '#ff9d3c', leaf: '#e8b93c', days: 7, seed: 20, sell: 60, yield: 1, best: -1, poor: -1 },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  return Math.floor(((day - 1) % DAYS_PER_YEAR) / SEASON_DAYS);
}

export function seasonFactor(crop, seasonIndex) {
  if (crop.best === seasonIndex) return 1.25;
  if (crop.poor === seasonIndex) return 0.5;
  return 1;
}

export const PALETTE = {
  hud: '#2e4a2a',
  hudLight: '#3d6038',
  panel: '#f7efdc',
  panelDark: '#e8dcc0',
  ink: '#2b2b22',
  muted: '#6b6252',
  gold: '#f2c230',
  water: '#4aa8dd',
  soil: '#6b4a2f',
  soilWet: '#4e3520',
  grass: '#79b657',
  cream: '#fff8e7',
};

export const BEST_KEY = 'kebun-lentera.best';
export const SAVE_KEY = 'kebun-lentera.save.v1';
