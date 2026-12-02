// Build tooling only (NOT shipped in game/): renders the four screenshot
// scenes from the game's own code with @napi-rs/canvas — no browser involved.
// Usage: node scripts/render-shots.mjs
// It stages each scene at seed 1 through the real rules and autopilot,
// draws it at 1280x720, and writes a JPEG into screenshots/. Quality drops
// until every file is within the 256 KiB cap.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '/home/hatch/workspace/makefun/tools/node_modules/@napi-rs/canvas/index.js';
import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { createRenderer } from '../game/src/render.js';
import { stageShot } from '../game/src/shots.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const project = join(here, '..');
const outDir = join(project, 'screenshots');

const SCENES = [
  { name: '1-garden.jpg', shot: 'garden' },
  { name: '2-start.jpg', shot: 'start' },
  { name: '3-harvest.jpg', shot: 'harvest' },
  { name: '4-seasons.jpg', shot: 'seasons' },
];
const MAX_BYTES = 262144;

for (const scene of SCENES) {
  const canvas = createCanvas(1280, 720);
  const renderer = createRenderer(canvas, { width: 1280, height: 720 });
  const world = createWorld(createRandom(1));
  const staged = stageShot(scene.shot, world);
  renderer.draw(world.state, staged.screen);
  let quality = 88;
  let bytes = canvas.encodeSync('jpeg', quality);
  while (bytes.length > MAX_BYTES && quality > 40) {
    quality -= 8;
    bytes = canvas.encodeSync('jpeg', quality);
  }
  writeFileSync(join(outDir, scene.name), bytes);
  const s = world.state;
  console.log(
    `${scene.name}: ${scene.shot} screen=${staged.screen} day=${s.day} ` +
      `coins=${s.coins} growing=${staged.growing} mature=${staged.mature} ` +
      `empty=${staged.empty} quality=${quality} bytes=${bytes.length}`,
  );
}
