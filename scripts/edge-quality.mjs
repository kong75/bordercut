import assert from 'node:assert/strict';
import { removeBackground } from 'bordercut';

// Render known coverage independently of the segmentation code. Each shape's
// function is negative inside. Subpixel shifts keep edges off the integer grid.
const shapes = {
  rectangle: (x, y) => Math.max(Math.abs(x) - 27, Math.abs(y) - 21),
  circle: (x, y) => Math.hypot(x, y) - 26.3,
  diagonal: (x, y) => Math.max(Math.abs(x + y * 0.42) - 18, Math.abs(y - x * 0.42) - 29),
  strands: (x, y) => Math.max(Math.abs(y) - 27,
    Math.min(...[0.5, 1, 1.5, 2].map((r, i) => Math.abs(x - y * 0.2 + 24 - i * 16) - r))),
};
const backdrops = {
  white: () => [255, 255, 255],
  dark: () => [12, 16, 24],
  chroma: () => [20, 204, 50],
  gradient: (x, y) => [190 + x / 2, 207 + y / 3, 214 + x / 4],
};
const subjects = [[10, 12, 18], [218, 60, 42], [232, 230, 226]];
const width = 96;
const height = 96;

function render(distance, background, color, shift) {
  const data = new Uint8ClampedArray(width * height * 4);
  const boundary = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - width / 2 + shift;
      const dy = y - height / 2 + shift;
      const d = distance(dx, dy);
      let coverage = Number(d < 0);
      const nearEdge = Math.abs(d) <= 4;
      if (nearEdge) {
        let inside = 0;
        for (let i = 0; i < 8; i++) {
          for (let j = 0; j < 8; j++) {
            if (distance(dx + (i - 3.5) / 8, dy + (j - 3.5) / 8) <= 0) inside++;
          }
        }
        coverage = inside / 64;
      }
      const index = y * width + x;
      const bg = background(x, y);
      for (let c = 0; c < 3; c++) {
        data[4 * index + c] = Math.round(coverage * color[c] + (1 - coverage) * bg[c]);
      }
      data[4 * index + 3] = 255;
      if (nearEdge) boundary.push([index, coverage]);
    }
  }
  return { image: { width, height, data }, boundary };
}

function errors(result, boundary, color) {
  let alpha = 0;
  let composite = 0;
  for (const [i, coverage] of boundary) {
    const a = result.alpha[i] / 255;
    alpha += Math.abs(a - coverage) * 255;
    for (const backdrop of [0, 255]) {
      for (let c = 0; c < 3; c++) {
        const actual = a * result.image.data[4 * i + c] + (1 - a) * backdrop;
        const target = coverage * color[c] + (1 - coverage) * backdrop;
        composite += Math.abs(actual - target) / 6;
      }
    }
  }
  return [alpha / boundary.length, composite / boundary.length];
}

const rows = [];
for (const [shape, distance] of Object.entries(shapes)) {
  for (const [backdrop, background] of Object.entries(backdrops)) {
    for (const color of subjects) {
      for (const shift of [0.5, 0.21]) {
        const { image, boundary } = render(distance, background, color, shift);
        const baseline = errors(removeBackground(image), boundary, color);
        const refined = errors(removeBackground(image, { refineEdges: true }), boundary, color);
        rows.push({ shape, backdrop, color, shift, baseline, refined });
      }
    }
  }
}

const average = (set, mode, channel) =>
  set.reduce((sum, row) => sum + row[mode][channel], 0) / set.length;
const summary = (set) => ({
  cases: set.length,
  alphaV1: average(set, 'baseline', 0).toFixed(2),
  alphaV2: average(set, 'refined', 0).toFixed(2),
  rgbV1: average(set, 'baseline', 1).toFixed(2),
  rgbV2: average(set, 'refined', 1).toFixed(2),
  worseAlpha: set.filter(r => r.refined[0] > r.baseline[0] + 0.01).length,
  worseRGB: set.filter(r => r.refined[1] > r.baseline[1] + 0.01).length,
});
console.table(Object.fromEntries([
  ['all', summary(rows)],
  ...Object.keys(shapes).map(k => [k, summary(rows.filter(r => r.shape === k))]),
  ...Object.keys(backdrops).map(k => [k, summary(rows.filter(r => r.backdrop === k))]),
]));
if (process.argv.includes('--details')) console.log(JSON.stringify(rows));
// Bound absolute errors as well as the improvement over the legacy mask.
for (const [channel, ceiling] of [20, 12].entries()) {
  const refined = average(rows, 'refined', channel);
  assert.ok(refined < ceiling && refined < average(rows, 'baseline', channel) / 2);
  for (const row of rows) {
    assert.ok(row.refined[channel] <= row.baseline[channel] + 1, JSON.stringify(row));
  }
}

// Separate from the tuning set. Leave codec-dependent results out of CI.
if (process.argv.includes('--stress')) {
  const { default: sharp } = await import('sharp');
  const stress = [];
  const scallop = (x, y) => Math.hypot(x, y) - 28 - 4 * Math.sin(7 * Math.atan2(y, x));
  for (const [backdrop, background] of Object.entries(backdrops)) {
    for (const color of [[45, 94, 178], [248, 235, 221], [34, 36, 38], [90, 158, 50]]) {
      const { image, boundary } = render(scallop, background, color, 0.37);
      let seed = 8721;
      for (let i = 0; i < image.data.length; i++) {
        if (i % 4 === 3) continue;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        image.data[i] += (seed >>> 28) - 7;
      }
      const jpeg = await sharp(image.data, { raw: { width, height, channels: 4 } })
        .jpeg({ quality: 72 }).toBuffer();
      const decoded = await sharp(jpeg).ensureAlpha().raw().toBuffer();
      for (const [kind, input] of [['noise', image], ['noise+jpeg', {
        width, height, data: new Uint8ClampedArray(decoded),
      }]]) {
        const baseline = errors(removeBackground(input), boundary, color);
        const refined = errors(removeBackground(input, { refineEdges: true }), boundary, color);
        stress.push({ kind, backdrop, color, baseline, refined });
      }
    }
  }
  console.table({
    stress: summary(stress),
    noise: summary(stress.filter(r => r.kind === 'noise')),
    jpeg: summary(stress.filter(r => r.kind === 'noise+jpeg')),
  });
  if (process.argv.includes('--details')) console.log(JSON.stringify(stress));
}
