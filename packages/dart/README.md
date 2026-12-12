# BorderCut for Dart

Dependency-free background removal for decoded RGBA pixels. This is a
native implementation of BorderCut algorithms v1 and v2, including smart local
Remove and Keep strokes. It performs no network requests and ships no model
weights.

The default is v1. Pass `options: const BorderCutOptions(refineEdges: true)`
to try v2 on edges with a visible fringe. Keep the default feather of 2 for
antialiased edges. Inspect pale details and low-contrast boundaries in both
modes. Read `result.diagnostics.algorithmVersion` for the selected mode.

```dart
import 'dart:typed_data';

import 'package:bordercut/bordercut.dart';

final result = removeBackground(
  PixelImage(
    width: width,
    height: height,
    data: Uint8ClampedList.fromList(rgbaBytes),
  ),
  guidance: const RemovalGuidance(
    strokes: [
      BrushStroke(
        kind: SampleKind.background,
        radius: 8,
        points: [
          StrokePoint(x: 24, y: 30),
          StrokePoint(x: 80, y: 42),
        ],
      ),
    ],
  ),
);

// result.image.data: transparent RGBA pixels
// result.alpha: one byte per pixel
// result.mask.data: grayscale RGBA preview mask
```

The core accepts pixels rather than image files so it stays usable in Dart
servers, command-line programs, and Flutter. Image decoding and encoding belong
in adapters. Flutter applications can use the sibling `bordercut_flutter`
package for codecs and isolate-backed processing.

Options match the language-neutral contract in `../../spec/options.schema.json`.
Samples and stroke points use image-pixel coordinates. Remove strokes can only
add nearby background; Keep strokes can only restore nearby foreground. Growth
is bounded and constrained by color continuity and edges.

## Development

From the repository root, use Flutter 3.41.7 to resolve the shared Dart/Flutter
workspace, then analyze and test the pure Dart package:

```bash
flutter pub get
dart analyze packages/dart
dart test packages/dart
cd packages/dart
dart pub publish --dry-run
```

Consumers of the published pure Dart package do not need Flutter.

The tests run the shared cross-language fixtures and require byte-for-byte alpha
compatibility with the TypeScript reference implementation.

Run publication checks from a clean checkout. The repository is private during
development; package publication is a separate maintainer decision.

MIT licensed. BorderCut is pre-1.0 alpha software.
