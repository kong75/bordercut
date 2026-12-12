# BorderCut edge quality audit

Keep v1 as the default and offer v2 through `refineEdges: true`.

December 12, 2026 · TypeScript, browser adapter, Dart and Flutter

BorderCut learns colors and gradients from each image’s perimeter. It runs locally and ships no trained model. The largest improvement in this review came from changing how edge pixels become transparent. The four showcase images are useful for visual comparisons, but none has an independently labeled mask.

## Findings and fixes

| Priority | Finding | Change and verification |
| --- | --- | --- |
| High | A dark rectangle on white could keep two fully opaque pixels of white outside the subject even at zero feather. The edge score that stopped a flood also contributed to opacity. | V2 separates the classification from opacity and estimates coverage from nearby contrast. Tests check the pixels immediately inside and outside the boundary with feather 0 and 2. |
| High | Treating already translucent RGB as a blend with the learned backdrop changed the color of retained pixels. Applying the resulting mask again in a consumer also squares input opacity. | Both engines preserve straight RGB on translucent inputs. Consumers should use the returned RGBA directly. Tests verify that source opacity is an upper bound and alpha, mask and image agree. |
| High | Invisible RGB on a transparent perimeter could determine which visible subject pixels disappeared. | V2 ignores transparent perimeter samples. If none remain visible, it preserves input opacity unless corrected. Test cases cover a black subject, hidden colors and manual corrections. |
| Medium | All 14 original shared cases used zero feather and missed default edge behavior. | Six shared v2 cases include antialiasing, a one-pixel line, a gradient, transparency and strokes. TypeScript and Dart match all 20 SHA-256 alpha fingerprints. |
| Medium | A large width × height product could overflow native integer validation in Dart and Flutter. Malformed null values could silently fall back to defaults. | Validate by division before allocating. Reject null JSON options in Dart and null guidance arrays in TypeScript. Tests exercise these paths. |
| Medium | Per-pixel distances were computed twice and the raw byte mask survived its last use. | The engines reuse distance calculations and mask storage. Turning off pale recovery and refinement avoids another four bytes per pixel. The TypeScript implementation shares the two blur passes and exterior flood logic. |

## Measured quality

Lower is better. Each metric is a mean absolute error on a 0–255 scale measured within the edge band.

| Test group | Cases | Opacity v1 | Opacity v2 | Composited RGB v1 | Composited RGB v2 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Development cases | 96 | 57.35 | 17.51 | 29.32 | 10.30 |
| White background subset | 24 | 49.76 | 2.38 | 25.85 | 3.04 |
| Dark background subset | 24 | 67.23 | 33.76 | 34.13 | 18.25 |
| Green background subset | 24 | 44.08 | 0.09 | 22.64 | 1.55 |
| Gradient subset | 24 | 68.34 | 33.80 | 34.64 | 18.37 |
| Separate stress cases | 32 | 62.27 | 18.98 | 33.94 | 12.61 |
| Noise only subset | 16 | 46.64 | 11.50 | 24.90 | 7.94 |
| Noise and JPEG subset | 16 | 77.89 | 26.45 | 42.98 | 17.28 |

On the 96 development cases, v2 reduced mean edge opacity error by **69.5%** and composited RGB error by **64.9%**. No case in either set worsened by more than 0.01 on either metric. The same shapes were used during development, so these percentages apply only to this test set.

The [quality script](../scripts/edge-quality.mjs) renders four shapes, four backdrops, three subject colors and two subpixel offsets. It estimates expected coverage independently with an 8 × 8 subpixel grid. The edge band includes pixels with an absolute shape-function value at most four. The RGB metric compares the result and the known subject composited separately onto black and white. Averages weight each case equally. Both modes use the default controls, changing only `refineEdges`.

The separate stress set uses a scalloped outline, four different colors, seeded noise and a second pass through JPEG quality 72. It was added after choosing the refinement parameters. Codec-dependent numbers can vary. CI runs the 96 deterministic cases and checks the average improvement, absolute error limits and individual regressions.

## Real images and remaining risks

- **Butterfly** — the bright fringe around the antennae is thinner. Some pale pixels remain near the wing. Pale recovery was disabled on both sides, as in the existing showcase.
- **Botanical print** — the thin leaves separate more cleanly. Pale material between stems can remain and faint tips can lose opacity.
- **Dark flower** — the difference is smaller. Inspect the petal boundary against white.
- **Apple** — the white rim is reduced. The contact shadow remains attached.

Sixteen development cases still had mean opacity error above 50. They were dark subjects on dark backgrounds and pale subjects on gradients. If classification misses a whole subject, refining partially covered boundary pixels cannot restore it. Use Keep or Remove guidance for ambiguous regions. Enclosed holes and shadows still require judgment.

Before considering a default change, measure independently labeled photographs with pale edges, hair, fur, glass, shadows and subjects touching the frame. Include high-resolution and mobile memory measurements. V2 scans up to 81 neighboring distances per partially covered edge pixel. Peak memory still grows with the pixel count, especially with strokes. Browser integrations should move large jobs to a [Web Worker](../examples/minimal-web).

## Compatibility and cost

- The default mode matched npm 0.2.0 alpha on 500 seeded randomized inputs. The 250 opaque inputs and all four showcase outputs at a maximum dimension of 1,024 pixels matched the old RGBA bytes. The intentional straight-RGB correction affects some translucent inputs.
- A separate cross-language check fed exactly the same decoded pixels to TypeScript and native Dart for the 96 development cases and four showcase images. The complete RGBA and alpha SHA-256 hashes matched for all 200 runs across the two modes. Platform codec differences are outside this comparison.
- The dependency-free [standalone bundles](size/latest.json) measured 7,980 bytes gzipped for the core and 8,838 including browser support, within budgets of 8,000 and 9,000. The core has only 20 bytes of headroom.
- The [default benchmark](benchmarks/latest.json) records 20 timed calls after five warmups per input and size. A separate exploratory run at 1,024 pixels alternated the old release, current v1 and v2. Over eleven timed calls per mode after four warmups, v2 medians ranged from 79 to 191 ms across the four examples. Timing varied enough that no speedup is claimed.
- Local checks covered 52 TypeScript tests, 28 Dart tests and six Flutter tests, both static analyzers, npm package installation and declarations, the browser bundle and Node example. The Flutter checks used SDK 3.47.7. CI pins 3.41.7.

## Reproduction

From the repository root with Node, Dart and Flutter installed, run the following commands.

```sh
npm ci
npm run check
npm run quality -- --stress --details
npm run compare:edges
npm run check:release
npm audit
flutter pub get
dart analyze packages/dart
dart test packages/dart
flutter analyze packages/flutter
flutter test packages/flutter
```

Open `build/edge-review/index.html` to compare crops and full cutouts on dark, white and checkerboard backgrounds. The viewer uses [the existing source images, crops and credits](showcase/README.md). The [v2 specification](../spec/algorithm-v2.md) records the exact coverage calculation. Run `npm run benchmark` separately on an idle machine to refresh the default timings.
