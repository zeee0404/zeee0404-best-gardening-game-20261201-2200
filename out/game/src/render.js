// Kebun Lentera — render.js
// One clear job: every pixel on the canvas — sky, lanterns, beds, crops at
// 5 growth stages, the gardener with the watering can, HUD, inventories,
// the season calendar, the shop, and the title / day-end / festival screens.
// It only reads state; it never changes it.

import {
  FIELD, FONT, BEDS, PLOTS_PER_BED, PLOT_W, PLOT_H, GARDEN_X, GARDEN_Y,
  SEASONS, SEASON_DAYS, DAYS_PER_YEAR, CROPS, PALETTE, TOOL_PLANT,
  TOOL_WATER, TOOL_HARVEST, TOOL_HOE, cropById, seasonOfDay,
} from './config.js';
import { QUESTS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAYEND = 'dayend';
export const SCREEN_SUMMARY = 'summary';

const W = FIELD.width;
const H = FIELD.height;

export function createRenderer(canvas, opts) {
  const ctx = canvas.getContext('2d');
  const width = opts?.width ?? W;
  const height = opts?.height ?? H;

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(str, x, y, size, color, weight, align) {
    ctx.fillStyle = color;
    ctx.font = `${weight ? 'bold ' : ''}${size}px ${FONT}`;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function leaf(x, y, size, color, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSky(state) {
    const season = SEASONS[seasonOfDay(state.day)];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, season.sky);
    grad.addColorStop(1, '#eef6df');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Sun and drifting clouds.
    circle(1150, 52, 26, '#ffd94d');
    circle(1150, 52, 20, '#ffe98a');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[180, 84, 1], [520, 70, 0.7], [900, 92, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22 * s, cy + 4, 22 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // String of paper lanterns across the top of the garden.
    for (let i = 0; i < 9; i++) {
      const x = 260 + i * 92;
      ctx.strokeStyle = '#8a6d3b';
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x, 78);
      ctx.stroke();
      const glow = i % 3 === 0 ? '#ff9d3c' : i % 3 === 1 ? '#ff6b5e' : '#ffd94d';
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(x, 88, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(x - 1, 78, 2, 4);
    }
  }

  function drawHUD(state) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = PALETTE.hudLight;
    ctx.fillRect(0, 60, W, 4);
    text('🏮 KEBUN LENTERA', 16, 32, 26, '#ffe9a8', true);
    // Coins.
    circle(330, 32, 13, PALETTE.gold);
    text('₵', 330, 33, 16, '#7a5a00', true, 'center');
    text(`${state.coins} koin`, 350, 32, 20, '#fff8e7', true);
    // Day + season.
    const sIdx = seasonOfDay(state.day);
    const season = SEASONS[sIdx];
    text(`Hari ${state.day} / ${DAYS_PER_YEAR}`, 500, 32, 20, '#fff8e7', true);
    ctx.fillStyle = season.color;
    rr(640, 14, 118, 36, 10);
    ctx.fill();
    text(`Musim ${season.name}`, 699, 32, 18, '#ffffff', true, 'center');
    // Season calendar: 28 day cells in 4 season blocks.
    const calX = 780;
    const calY = 18;
    for (let d = 1; d <= DAYS_PER_YEAR; d++) {
      const s = seasonOfDay(d);
      const x = calX + (d - 1) * 15;
      ctx.fillStyle = d === state.day ? '#ffffff' : SEASONS[s].color;
      ctx.fillRect(x, calY, 13, 14);
      if (d === state.day) {
        ctx.strokeStyle = '#2b2b22';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, calY - 1, 15, 16);
      }
    }
    text('Kalender musim', calX, 48, 11, '#cfe0c0');
    text(state.weather === 'hujan' ? '☂ Hujan' : state.weather === 'berawan' ? '☁ Berawan' : '☀ Cerah', 1210, 32, 16, '#fff8e7', false, 'right');
  }

  function drawSeedPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    rr(8, 72, 200, 584, 12);
    ctx.fill();
    text('🌱 BENIH (1-9)', 18, 92, 15, PALETTE.ink, true);
    let y = 118;
    for (const crop of CROPS) {
      const count = state.seeds[crop.id] ?? 0;
      const selected = state.selectedCrop === crop.id;
      if (selected) {
        ctx.fillStyle = '#ffe9a8';
        rr(14, y - 13, 188, 26, 7);
        ctx.fill();
      }
      circle(30, y, 8, crop.color);
      text(crop.name, 44, y, 14, PALETTE.ink, selected);
      text(`x${count} · ${crop.seed}₵`, 168, y, 12, count > 0 ? PALETTE.ink : '#b09a7a', false, 'right');
      y += 30;
    }
    // Tool belt.
    text('🧰 ALAT', 18, 470, 15, PALETTE.ink, true);
    const tools = [
      [TOOL_PLANT, '🌱 Tanam (Q)'],
      [TOOL_WATER, '🚿 Siram (W)'],
      [TOOL_HARVEST, '🧺 Panen (E)'],
      [TOOL_HOE, '⛏ Cangkul (H)'],
    ];
    let ty = 494;
    for (const [id, label] of tools) {
      const active = state.tool === id;
      ctx.fillStyle = active ? PALETTE.hud : PALETTE.panelDark;
      rr(14, ty - 13, 188, 26, 7);
      ctx.fill();
      text(label, 24, ty, 14, active ? '#fff8e7' : PALETTE.ink, active);
      ty += 30;
    }
    text('Klik petak untuk', 18, 626, 12, PALETTE.muted);
    text('memakai alat.', 18, 642, 12, PALETTE.muted);
  }

  function drawCropShape(crop, stage, cx, baseY, size) {
    const s = size / 40;
    if (stage === 0) {
      ctx.fillStyle = '#3a2a18';
      circle(cx - 6 * s, baseY - 3, 2.5 * s, '#3a2a18');
      circle(cx + 5 * s, baseY - 6, 2.5 * s, '#3a2a18');
      circle(cx, baseY - 2, 2.5 * s, '#3a2a18');
      return;
    }
    // Stem.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - (stage >= 2 ? 16 : 8) * s);
    ctx.stroke();
    if (stage === 1) {
      leaf(cx - 6 * s, baseY - 8 * s, 7 * s, crop.leaf, -0.6);
      leaf(cx + 6 * s, baseY - 8 * s, 7 * s, crop.leaf, 0.6);
      return;
    }
    leaf(cx - 9 * s, baseY - 10 * s, 9 * s, crop.leaf, -0.7);
    leaf(cx + 9 * s, baseY - 10 * s, 9 * s, crop.leaf, 0.7);
    if (stage === 2) return;
    leaf(cx - 10 * s, baseY - 18 * s, 10 * s, crop.leaf, -0.5);
    leaf(cx + 10 * s, baseY - 18 * s, 10 * s, crop.leaf, 0.5);
    if (stage === 3) {
      circle(cx, baseY - 22 * s, 5 * s, crop.color);
      return;
    }
    // Mature: crop-specific fruit.
    if (crop.id === 'matahari') {
      circle(cx, baseY - 26 * s, 13 * s, '#f2c230');
      circle(cx, baseY - 26 * s, 6 * s, '#7a4a12');
    } else if (crop.id === 'labu') {
      circle(cx, baseY - 10 * s, 14 * s, crop.color);
      ctx.strokeStyle = '#b96a10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, baseY - 10 * s, 8 * s, -1.2, 1.2);
      ctx.stroke();
    } else if (crop.id === 'lentera') {
      // Glowing lantern bloom.
      ctx.fillStyle = 'rgba(255,157,60,0.35)';
      circle(cx, baseY - 24 * s, 20 * s, 'rgba(255,157,60,0.35)');
      ctx.fillStyle = '#ff9d3c';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 24 * s, 9 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      circle(cx, baseY - 24 * s, 4 * s, '#ffe9a8');
    } else if (crop.id === 'jagung') {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 24 * s, 6 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'wortel' || crop.id === 'kentang') {
      circle(cx - 6 * s, baseY - 8 * s, 4 * s, crop.color);
      circle(cx + 6 * s, baseY - 8 * s, 4 * s, crop.color);
    } else {
      circle(cx - 7 * s, baseY - 22 * s, 6 * s, crop.color);
      circle(cx + 7 * s, baseY - 20 * s, 6 * s, crop.color);
      circle(cx, baseY - 27 * s, 6 * s, crop.color);
    }
  }

  function drawBeds(state) {
    for (let b = 0; b < BEDS; b++) {
      const bedY = GARDEN_Y + b * 178;
      ctx.fillStyle = '#8a6d3b';
      rr(GARDEN_X - 8, bedY - 8, PLOT_W * PLOTS_PER_BED + 36, PLOT_H + 26, 12);
      ctx.fill();
      text(`Bedeng ${b + 1}`, GARDEN_X + 4, bedY - 16 + 8, 12, '#5a4326', true);
      for (let p = 0; p < PLOTS_PER_BED; p++) {
        const idx = b * PLOTS_PER_BED + p;
        const plot = state.plots[idx];
        const x = GARDEN_X + p * (PLOT_W + 10);
        const y = bedY;
        const hovered = state.hover.bed === b && state.hover.plot === p;
        const selected = state.gardener.bed === b && state.gardener.plot === p;
        ctx.fillStyle = plot.water > 0.5 ? '#4e3520' : '#6b4a2f';
        rr(x, y, PLOT_W, PLOT_H, 10);
        ctx.fill();
        // Furrows.
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        for (let f = 1; f < 4; f++) {
          ctx.beginPath();
          ctx.moveTo(x + 8, y + f * 26);
          ctx.lineTo(x + PLOT_W - 8, y + f * 26);
          ctx.stroke();
        }
        if (hovered || selected) {
          ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.7)';
          ctx.lineWidth = selected ? 3 : 2;
          rr(x, y, PLOT_W, PLOT_H, 10);
          ctx.stroke();
        }
        if (plot.crop) {
          const crop = cropById(plot.crop);
          const stage = plot.growth >= 1 ? 4 : Math.min(3, Math.floor(plot.growth * 4));
          drawCropShape(crop, stage, x + PLOT_W / 2, y + PLOT_H - 22, 40);
          text(crop.name, x + PLOT_W / 2, y + 16, 12, '#fff8e7', true, 'center');
          if (plot.growth >= 1) {
            ctx.fillStyle = '#ffd94d';
            rr(x + PLOT_W - 62, y + 6, 56, 20, 9);
            ctx.fill();
            text('MATANG!', x + PLOT_W - 34, y + 17, 11, '#7a4a12', true, 'center');
          } else {
            // Growth bar.
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(x + 10, y + PLOT_H - 12, PLOT_W - 20, 6);
            ctx.fillStyle = '#7cc24a';
            ctx.fillRect(x + 10, y + PLOT_H - 12, (PLOT_W - 20) * plot.growth, 6);
          }
        } else {
          text('kosong', x + PLOT_W / 2, y + PLOT_H / 2, 13, 'rgba(255,248,231,0.6)', false, 'center');
        }
        // Water drop indicator.
        if (plot.crop) {
          ctx.fillStyle = plot.water > 0.5 ? PALETTE.water : plot.water > 0.25 ? '#e8b93c' : '#d8402e';
          circle(x + 14, y + 16, 6, plot.water > 0.5 ? PALETTE.water : plot.water > 0.25 ? '#e8b93c' : '#d8402e');
          text('💧', x + 14, y + 16, 9, '#fff', false, 'center');
        }
        // Weed.
        if (plot.weed) {
          ctx.strokeStyle = '#3f7a2e';
          ctx.lineWidth = 2;
          for (const [wx, wy] of [[x + 24, y + 30], [x + 40, y + 44], [x + PLOT_W - 30, y + 36]]) {
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx - 4, wy - 12);
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + 4, wy - 12);
            ctx.stroke();
          }
          text('gulma!', x + PLOT_W / 2, y + PLOT_H - 22, 11, '#d8402e', true, 'center');
        }
        // Sparkle on fresh action.
        if (plot.spark > 0) {
          ctx.fillStyle = `rgba(255,217,77,${plot.spark})`;
          circle(x + PLOT_W - 18, y + PLOT_H - 18, 6, `rgba(255,217,77,${plot.spark})`);
        }
      }
    }
  }

  function drawGardener(state) {
    const b = state.gardener.bed;
    const p = state.gardener.plot;
    const x = GARDEN_X + p * (PLOT_W + 10) + PLOT_W / 2;
    const y = GARDEN_Y + b * 178 + PLOT_H + 52;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y + 26, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: apron + straw hat.
    ctx.fillStyle = '#4e7a3a';
    rr(x - 14, y - 8, 28, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.fillRect(x - 14, y + 8, 28, 6);
    circle(x, y - 18, 11, '#f2c9a0');
    ctx.fillStyle = '#e8b93c';
    ctx.beginPath();
    ctx.ellipse(x, y - 24, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a2e';
    ctx.fillRect(x - 8, y - 34, 16, 8);
    // Watering can in hand (always visible — the gardener's signature tool).
    const canX = x + 22;
    const canY = y - 2;
    ctx.fillStyle = '#5a8ec2';
    rr(canX - 4, canY - 8, 22, 16, 5);
    ctx.fill();
    ctx.strokeStyle = '#3a6a9a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(canX + 18, canY - 4);
    ctx.lineTo(canX + 34, canY - 14);
    ctx.stroke();
    ctx.fillStyle = '#7fb2d9';
    circle(canX + 36, canY - 15, 3, '#7fb2d9');
    // Water droplets when the watering tool is selected.
    if (state.tool === TOOL_WATER) {
      ctx.fillStyle = PALETTE.water;
      circle(canX + 38, canY + 2, 3, PALETTE.water);
      circle(canX + 42, canY + 10, 2.5, PALETTE.water);
      circle(canX + 36, canY + 16, 2, PALETTE.water);
    }
    // Arm to the can.
    ctx.strokeStyle = '#4e7a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 2);
    ctx.lineTo(canX - 2, canY);
    ctx.stroke();
    text('Kamu — si tukang kebun', x, y + 44, 11, '#5a4326', false, 'center');
  }

  function drawRightPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    rr(1080, 72, 192, 380, 12);
    ctx.fill();
    text('🧺 PANEN', 1092, 92, 15, PALETTE.ink, true);
    let y = 118;
    let anyHarvest = false;
    for (const crop of CROPS) {
      const count = state.harvest[crop.id] ?? 0;
      if (count <= 0) continue;
      anyHarvest = true;
      circle(1104, y, 8, crop.color);
      text(`${crop.name} x${count}`, 1118, y, 13, PALETTE.ink);
      text(`${count * crop.sell}₵`, 1252, y, 13, PALETTE.ink, false, 'right');
      y += 24;
    }
    if (!anyHarvest) text('Belum ada panen.', 1092, 118, 13, PALETTE.muted);
    // Shop.
    text('🏪 TOKO (T)', 1092, 236, 15, PALETTE.ink, true);
    text('Benih termurah:', 1092, 258, 12, PALETTE.muted);
    let sy = 280;
    const cheap = [...CROPS].sort((a, b) => a.seed - b.seed).slice(0, 4);
    for (const crop of cheap) {
      circle(1104, sy, 7, crop.color);
      text(`${crop.name}`, 1118, sy, 13, PALETTE.ink);
      text(`${crop.seed}₵`, 1252, sy, 13, PALETTE.ink, false, 'right');
      sy += 22;
    }
    text('Klik "Jual Semua" di', 1092, 380, 12, PALETTE.muted);
    text('bawah untuk menjual panen.', 1092, 396, 12, PALETTE.muted);
    ctx.fillStyle = PALETTE.gold;
    rr(1092, 410, 168, 30, 9);
    ctx.fill();
    text('JUAL SEMUA (J)', 1176, 426, 14, '#7a5a00', true, 'center');
    // Quests.
    ctx.fillStyle = PALETTE.panel;
    rr(1080, 460, 192, 192, 12);
    ctx.fill();
    text('🎯 MISI', 1092, 480, 15, PALETTE.ink, true);
    let qy = 504;
    for (const q of QUESTS) {
      const done = !!state.questsDone[q.id];
      const progress = Math.min(state.questProgress[q.kind] ?? 0, q.need);
      text(done ? '✓' : '•', 1092, qy, 13, done ? '#3f9e4d' : PALETTE.ink, true);
      text(q.text, 1108, qy, 12, done ? '#8a8a7a' : PALETTE.ink);
      text(`${progress}/${q.need} · +${q.reward}₵`, 1108, qy + 14, 11, PALETTE.muted);
      qy += 34;
    }
    text('Festival Panen: Hari 28', 1092, 636, 12, '#b96a10', true);
  }

  function drawBottomBar(state) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 656, W, 64);
    text(state.message, 16, 676, 15, '#fff8e7');
    text('Klik petak · Q/W/E/H alat · 1-9 benih · T toko · Spasi akhiri hari · R mulai lagi', 16, 700, 13, '#cfe0c0');
    ctx.fillStyle = '#ffd94d';
    rr(1050, 668, 210, 40, 10);
    ctx.fill();
    text('🌙 AKHIRI HARI (Spasi)', 1155, 689, 15, '#7a4a12', true, 'center');
  }

  function drawTitle(state) {
    drawSky(state);
    // Big lantern-lit title card over the garden.
    ctx.fillStyle = 'rgba(30,42,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.cream;
    rr(290, 120, 700, 420, 20);
    ctx.fill();
    text('🏮', 640, 190, 56, '#ff9d3c', false, 'center');
    text('KEBUN LENTERA', 640, 250, 48, '#2e4a2a', true, 'center');
    text('Lantern Garden — taman lentera di ujung desa', 640, 292, 18, PALETTE.muted, false, 'center');
    text('Tanam 10 tanaman, siram setiap hari, panen sebelum Festival Panen Hari 28.', 640, 330, 16, PALETTE.ink, false, 'center');
    text('Musim mengubah apa yang tumbuh subur — pilih benihmu dengan bijak!', 640, 356, 16, PALETTE.ink, false, 'center');
    ctx.fillStyle = PALETTE.hud;
    rr(490, 390, 300, 52, 12);
    ctx.fill();
    text('▶ MULAI BERKEBUN (Enter)', 640, 417, 18, '#fff8e7', true, 'center');
    text('Mouse + keyboard · tanpa jaringan · suara WebAudio', 640, 470, 13, PALETTE.muted, false, 'center');
    text('Skor terbaik: ' + (state.best ?? 0) + ' koin', 640, 500, 14, PALETTE.ink, false, 'center');
  }

  function drawDayEnd(state) {
    drawSky(state);
    drawHUD(state);
    drawBeds(state);
    ctx.fillStyle = 'rgba(30,42,24,0.6)';
    ctx.fillRect(0, 0, W, H);
    const s = state.daySummary ?? { grown: 0, matured: 0, weeds: 0, weather: state.weather };
    ctx.fillStyle = PALETTE.cream;
    rr(390, 180, 500, 300, 18);
    ctx.fill();
    text('🌙 Hari Berakhir', 640, 230, 32, '#2e4a2a', true, 'center');
    text(`Cuaca besok: ${s.weather === 'hujan' ? 'Hujan — kebun tersiram gratis!' : s.weather}`, 640, 280, 16, PALETTE.ink, false, 'center');
    text(`${s.grown} tanaman tumbuh · ${s.matured} matang`, 640, 312, 16, PALETTE.ink, false, 'center');
    text(`${s.weeds} gulma baru muncul — cangkul besok!`, 640, 340, 16, PALETTE.ink, false, 'center');
    text(`Koin: ${state.coins} · Total panen: ${state.totalHarvested}`, 640, 372, 16, PALETTE.ink, false, 'center');
    ctx.fillStyle = PALETTE.hud;
    rr(490, 400, 300, 48, 12);
    ctx.fill();
    text('Lanjut ke Hari Berikutnya (Enter)', 640, 425, 16, '#fff8e7', true, 'center');
  }

  function drawSummary(state) {
    drawSky(state);
    ctx.fillStyle = 'rgba(30,42,24,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.cream;
    rr(290, 110, 700, 480, 20);
    ctx.fill();
    text('🎉 FESTIVAL PANEN!', 640, 170, 40, '#b96a10', true, 'center');
    text('Lentera menyala, desa merayakan hasil kebunmu.', 640, 214, 17, PALETTE.muted, false, 'center');
    text(`Koin akhir: ${state.coins}`, 640, 270, 24, PALETTE.ink, true, 'center');
    text(`Total panen: ${state.totalHarvested} sayur · Total penghasilan: ${state.totalEarned} koin`, 640, 310, 16, PALETTE.ink, false, 'center');
    text(`Bonus festival: ${state.festivalBonus} koin`, 640, 340, 16, PALETTE.ink, false, 'center');
    const done = Object.keys(state.questsDone).length;
    text(`Misi selesai: ${done} / 4`, 640, 370, 16, PALETTE.ink, false, 'center');
    text(state.coins >= 200 ? '🏆 Kebun Legendaris! Desa kagum padamu.' : state.coins >= 100 ? '🌟 Kebun yang Subur!' : '🌱 Kebun Pemula — coba lagi musim depan!', 640, 410, 18, '#2e4a2a', true, 'center');
    ctx.fillStyle = PALETTE.hud;
    rr(490, 450, 300, 52, 12);
    ctx.fill();
    text('↻ MAIN LAGI (R)', 640, 477, 18, '#fff8e7', true, 'center');
    text('Terima kasih sudah bermain di Kebun Lentera!', 640, 540, 13, PALETTE.muted, false, 'center');
  }

  function draw(state, screen) {
    ctx.clearRect(0, 0, width, height);
    if (screen === SCREEN_TITLE) { drawTitle(state); return; }
    if (screen === SCREEN_SUMMARY) { drawSummary(state); return; }
    drawSky(state);
    drawHUD(state);
    drawSeedPanel(state);
    drawBeds(state);
    drawGardener(state);
    drawRightPanel(state);
    drawBottomBar(state);
    if (screen === SCREEN_DAYEND) drawDayEnd(state);
  }

  return { draw, drawCropShape };
}
