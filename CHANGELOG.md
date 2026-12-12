# Changelog

All notable changes to BorderCut are documented here. The project follows Semantic Versioning while recognizing that pre-1.0 APIs may change between minor releases.

## Unreleased

## 0.3.0 - 2026-12-12

### Added

- Opt into algorithm v2 with `refineEdges: true` in TypeScript and Dart. The v1 mask remains the default.
- Six shared reference masks, a synthetic edge quality check and a local comparison viewer.

### Fixed

- Preserve straight RGB on retained translucent pixels and avoid estimating a v2 background from fully transparent border samples.
- Reject explicit null guidance arrays in TypeScript, null JSON options in Dart and oversized RGBA dimensions in Dart and Flutter.

### Maintenance

- Freeze TypeScript defaults, reuse the raw mask during feathering and avoid allocating the distance buffer when both pale recovery and edge refinement are off.

## 0.2.1 - 2026-12-12

### Added

- Link to the [live browser demo](https://kong75.github.io/bordercut-web/) from the GitHub and npm READMEs. The algorithm and package API are unchanged.

### Maintenance

- Refresh development and example dependencies in the npm lockfile to resolve audit findings.

## 0.2.0 - 2026-09-15

### Fixed

- Build the TypeScript core declarations before type-checking consuming examples, so validation works from a clean checkout.
- Flutter codecs now convert correctly between the core's straight RGBA and native premultiplied RGBA, validate encoding inputs, and release native resources on codec initialization failures.

### Added

- Standalone core and browser ES modules, reproducible compressed-size reports, and CI gzip budgets of 8,000 and 9,000 bytes.
- Reproducible README before/after gallery with credited source assets and a TypeScript benchmark retaining raw timing samples and environment details.
- Optional `bordercut/browser` Blob-to-transparent-PNG adapter with focused tests.
- Web Worker processing in the minimal browser example, using transferable pixel buffers.
- Runnable Node + `sharp` file-to-PNG integration example and automated smoke test.
- Release-readiness validation, package-consumer smoke testing, governance documents, and contribution templates.
- Runtime validation for images, options, and correction guidance.
- Expanded portable fixtures covering gradients, enclosed holes, correction markers, lower-edge subjects, pale-subject recovery, and exterior openings.
- Smart, bounded local, color- and edge-aware remove/keep stroke guidance in the core package, portable fixtures, and reference example, with brush sizing, undo, and clear controls.
- Native pure-Dart algorithm-v1 package with byte-exact fixture compatibility.
- Separate Flutter codec and isolate adapter with transparent PNG helpers.
- Dart/Flutter analysis, tests, and dry-run archive validation in CI.
- Language-neutral algorithm v1 specification and JSON schemas.
- Shared cross-language conformance fixtures.
- Publishable `bordercut` workspace package.
- Minimal browser integration example.
- Pale-subject recovery and background/foreground correction markers.

### Changed

- Replace the similar bottle/cup illustrations with a butterfly photo, historical botanical artwork, and a dark-background flower; retain source credits, exact settings, and measured timings.
- Lead package documentation with the small footprint and local, offline execution model; list only implemented integrations.
- The npm package now builds during `prepack`, ships its TypeScript source alongside source maps, and declares its supported Node version.
- CI now uses least-privilege permissions, pinned actions, a Node support matrix, and dependency auditing.
- Correction strokes now run after global segmentation and apply sequentially, so Remove never raises alpha and Keep never lowers it.
- Reorganized the prototype into a package-oriented monorepo.

### Removed

- Unimplemented Go package placeholder and stale planned-port references.

## 0.1.0 - 2026-08-22

### Added

- Initial TypeScript background-removal prototype and browser interface.
