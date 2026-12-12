import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { removeBackground } from 'bordercut';
import sharp from 'sharp';
import { cases, loadPixels, root } from './showcase-utils.mjs';

// Use the same decoded input and options on both sides. The crops only change
// how pixels are displayed. Segmentation always runs on the entire image.
const details = {
  butterfly: [408, 227, 'Look at the light rim around the antennae.'],
  botanical: [50, 307, 'Check the pale material between the stem and the flower.'],
  flower: [177, 250, 'Try a light backdrop to inspect the low-contrast edges.'],
  apple: [742, 188, 'Check the white fringe. The contact shadow is still visible in the full image.'],
};

const sections = [];
for (const example of cases) {
  const input = await loadPixels(example, 1024);
  const { width, height } = input;
  const [left, top, note] = details[example.id];
  const sides = [];
  for (const refineEdges of [false, true]) {
    const { image } = removeBackground(input, { ...example.options, refineEdges });
    const pixels = sharp(image.data, { raw: { width, height, channels: 4 } });
    const png = async (pipeline) => (await pipeline.png().toBuffer()).toString('base64');
    const detail = await png(pixels.clone().extract({ left, top, width: 200, height: 130 }));
    const full = await png(pixels);
    const label = refineEdges ? 'Refined · v2' : 'Default · v1';
    sides.push(`<figure><figcaption>${label}</figcaption>
      <img class="crop" alt="${example.id} edge, ${label}" src="data:image/png;base64,${detail}">
      <img class="full" alt="${example.id}, ${label}" src="data:image/png;base64,${full}"></figure>`);
  }
  sections.push(`<section><h2>${example.title}</h2>
    <p>${width} × ${height} px · ${note}</p><div class="pair">${sides.join('')}</div></section>`);
}

const output = resolve(root, 'build/edge-review');
await mkdir(output, { recursive: true });
await writeFile(resolve(output, 'index.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BorderCut · Compare edges</title>
<style>
* {box-sizing:border-box}
body {margin:0 auto;padding:0 4vw 3rem;max-width:1320px;font:16px/1.5 system-ui;color:#23262c;background:#f6f5ef}
h1 {font-size:clamp(30px,4vw,50px);letter-spacing:-.045em;margin:2.4rem 0 .25rem}
h2 {font-size:clamp(18px,2.2vw,24px);margin:1.75rem 0 0;letter-spacing:-.02em}
p {color:#505762;margin:.3rem 0 1.2rem}
nav {display:flex;flex-wrap:wrap;gap:1rem;position:sticky;top:0;background:#f6f5ef;padding:1rem 0;border-block:1px solid #d6d4ca}
label {display:flex;align-items:center;gap:8px;font-weight:600}
select {font:inherit;font-size:15px;border:1px solid #adb1af;padding:5px 8px;border-radius:6px;background:white;color:inherit}
.pair {display:grid;grid-template-columns:1fr 1fr;gap:1vw}
figure {margin:0;min-width:0}
figcaption {font-weight:650;font-size:15px;margin-bottom:6px}
figure+figure figcaption,a {color:#00675f}
img {display:block;width:100%;background:#181725;border-radius:7px}
.crop {image-rendering:pixelated}
.full,body[data-view="full"] .crop {display:none}
body[data-view="full"] .full {display:block}
body[data-bg="light"] img {background:white}
body[data-bg="grid"] img {background:repeating-conic-gradient(#cacbcc 0 25%,#eee 0 50%) 0 0 / 22px 22px}
footer {font-size:14px;margin-top:2rem;border-top:1px solid #d6d4ca;padding-top:1rem}
</style>
<body><h1>BorderCut · Compare edges</h1>
<p>Each pair uses the same source and settings. Only the right side has edge refinement turned on.</p>
<nav aria-label="Comparison settings">
<label>View <select id="view"><option value="crop">Close-up</option><option value="full">Full image</option></select></label>
<label>Background <select id="bg"><option value="dark">Dark</option><option value="light">White</option><option value="grid">Checkerboard</option></select></label>
</nav><main>${sections.join('')}</main>
<footer>Images resized, cropped and processed with BorderCut. Pale recovery is off for the butterfly in both versions.<br>
<a href="https://commons.wikimedia.org/wiki/File:Papiliorex_Oberth%C3%BCr,_1886.JPG">Butterfly</a> by Notafly, 2010. Original and derivatives under
<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.
Botanical print by Pierre-Joseph Redouté and apple by Amada44, public domain.
Dark flower credited to Ameen Fahmy and Ibrahim Shabil / ShabilPhotos, CC0.
<a href="https://github.com/kong75/bordercut/tree/main/docs/showcase">Sources and credits</a>.</footer>
<script>
for (const control of document.querySelectorAll('select')) {
  const update = () => { document.body.dataset[control.id] = control.value }
  control.addEventListener('change', update)
  update()
}
</script></body></html>`);
console.log('Edge comparison written to', resolve(output, 'index.html'));
