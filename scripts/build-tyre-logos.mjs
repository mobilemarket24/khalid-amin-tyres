// Manual asset preparation only. Pass folders of approved, slug-named artwork.
// The checked-in WebP and its row order are independent of live catalogue order.
import { readdir } from 'node:fs/promises';
import { extname, basename, join } from 'node:path';
import sharp from 'sharp';
import slugs from '../src/data/tyreLogos.json' with { type: 'json' };

const files = new Map();
for (const dir of process.argv.slice(2)) {
  for (const file of await readdir(dir)) {
    if (/\.(png|webp|avif|svg|jpe?g|gif)$/i.test(file)) {
      files.set(basename(file, extname(file)), join(dir, file));
    }
  }
}
const scale = {
  pirelli: 1.04, continental: 1.02, bridgestone: 1.04, goodyear: .94, hankook: 1.01,
  fullrun: 1.23, landspider: 1.2, marshal: 1.21, nankang: 1.19, otani: 1.19,
  neolin: 1.05, armstrong: 1.03, roadx: .95, giti: .92, kumho: 1.05, zeetex: .97,
};
const width = 320, height = 100, background = '#ffffff';
const layers = [];
for (const [row, slug] of slugs.entries()) {
  const file = files.get(slug);
  if (!file) throw Error('Missing logo for ' + slug);
  const factor = scale[slug] ?? 1;
  const w = Math.round(306 * factor), h = Math.round(94 * factor);
  const image = sharp(file, file.endsWith('.svg') ? {density: 240} : {})
    .resize(w, h, {fit: 'contain', background}).flatten({background});
  const trim = (size, max) => Math.max(0, Math.floor((size - max) / 2));
  const input = await image.extract({
    top: trim(h, height), left: trim(w, width),
    width: Math.min(width, w), height: Math.min(height, h),
  }).png().toBuffer();
  layers.push({input, left: trim(width, w), top: row * height + trim(height, h)});
}
const create = {width, height: height * slugs.length, channels: 3, background};
await sharp({create}).composite(layers).webp({quality: 91, smartSubsample: true, effort: 5})
  .toFile('src/assets/tyre-menu.webp');
