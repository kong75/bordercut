# BorderCut portable specification

This directory defines the language-neutral contract shared by every BorderCut implementation.

- `algorithm-v1.md` describes the processing stages and compatibility rules.
- `algorithm-v2.md` describes the changes selected by `refineEdges: true`.
- `options.schema.json` defines public option names, ranges, and defaults.
- `fixture.schema.json` defines the portable conformance-fixture format, including synthetic gradients, ordered geometric regions, correction samples, correction strokes, and diagnostic assertions.

TypeScript is the reference implementation for both versions. The native Dart implementation passes the shared fixtures with byte-exact alpha output. Additional implementations must match the API contract and pass every fixture in the corresponding directory before claiming conformance.

Algorithm revisions are additive and versioned. The default remains version 1. The option and fixture schema IDs refer to the format version. Both algorithms use the same recipe format.

Schema changes that cannot be consumed by existing fixture renderers require a new fixture version. New cases using already-defined v1 shapes and fields do not change the algorithm version.
