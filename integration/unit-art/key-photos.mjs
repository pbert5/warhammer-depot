// Works only on the disposable build copy. Keep the verified source cache intact.
import { globSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

process.chdir(import.meta.dirname);

// Trace the studio backdrop and its gradual shadows. A sharp change in
// brightness usually marks the model, even on a white-painted miniature.
function keyPaper(data, { width, height }) {
  const count = width * height;
  const mask = new Uint8Array(count);
  const queue = new Uint32Array(count);
  let end = 0;
  function visit(index, previous = 255) {
    if (mask[index] > 1) return;
    const i = index * 4;
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    const high = Math.max(data[i], data[i + 1], data[i + 2]);
    if (low >= 246 || (low >= 165 && high - low <= 10 && Math.abs(low - previous) <= 4)) {
      mask[index] = low;
      queue[end++] = index;
    } else {
      mask[index] = 1; // possible fringe, revisit from neighbouring pixels
    }
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(count - width + x);
  }
  for (let y = 0; y < count; y += width) {
    visit(y);
    visit(y + width - 1);
  }
  // Gaps between squad members can be cut off from the outer paper.
  // Seed only solid white patches on photos with a white perimeter.
  if (end > width + height) {
    const white = i => data[4 * i] === 255 && data[4 * i + 1] === 255 && data[4 * i + 2] === 255;
    for (let y = 3; y < height - 3; y += 5) {
      for (let x = 3; x < width - 3; x += 5) {
        const i = y * width + x;
        if (white(i) && white(i - 3) && white(i + 3) && white(i - 3 * width) && white(i + 3 * width)) visit(i);
      }
    }
  }
  for (let head = 0; head < end; head++) {
    const i = queue[head];
    if (i >= width) visit(i - width, mask[i]);
    if (i < count - width) visit(i + width, mask[i]);
    if (i % width) visit(i - 1, mask[i]);
    if (i % width !== width - 1) visit(i + 1, mask[i]);
  }
  // Remove the white matte from the fringe and retain soft shadows.
  for (let pixel = 0; pixel < count; pixel++) {
    if (!mask[pixel]) continue;
    const i = 4 * pixel;
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    const high = Math.max(data[i], data[i + 1], data[i + 2]);
    const alpha = mask[pixel] > 1
      ? (250 - low) / 250
      : Math.min(1, (255 - low) / 42 + (high - low) / 32);
    if (alpha <= 0) {
      data[i + 3] = 0;
      continue;
    }
    for (let channel = i; channel < i + 3; channel++) {
      data[channel] = Math.max(0, 255 - (255 - data[channel]) / alpha);
    }
    data[i + 3] = Math.round(data[i + 3] * alpha);
  }
  return end / count;
}

const cache = new Map();
const paths = globSync(['*/*.{jpg,webp}', 'large/*/*.{jpg,webp}']);
async function convert(input, path) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const coverage = keyPaper(data, info);
  if (coverage < 0.02 || coverage > 0.98) {
    console.warn('Retaining original background:', path);
    return null;
  }
  return sharp(data, { raw: info }).webp({ quality: 92, effort: 3 }).toBuffer();
}

async function worker() {
  while (paths.length) {
    const path = paths.pop();
    const input = readFileSync(path);
    const hash = createHash('sha256').update(input).digest('hex');
    if (!cache.has(hash)) cache.set(hash, convert(input, path));
    const output = await cache.get(hash);
    if (!output) continue;
    const target = path.replace(/\.jpg$/, '.webp');
    writeFileSync(target, output);
    if (path !== target) unlinkSync(path);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
