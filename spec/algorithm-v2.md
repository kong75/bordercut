# BorderCut algorithm v2

Set `refineEdges` to `true` to select v2. The default remains [v1](algorithm-v1.md).
Both use the same RGBA input, correction rules and output contract. Diagnostics
report the selected version. The following changes apply to v1's numbered stages.

## Perimeter and classification

In stage 1, omit samples with alpha zero, including corner samples. If no visible
samples remain, report an empty color list, zero noise, and the fallback mode
`solid`. Start with the entire image retained. Skip background detection, pale
recovery, automatic island removal and interior classification. Manual samples
and strokes still apply. Without corrections, preserve the input alpha.

In stage 4, store a single-precision distance D per pixel, before applying
protection or correction weights. Use the root mean square of the three RGB
channel differences, on a 0–255 scale. Compare with the predicted spatial color
when a gradient plane is enabled, otherwise take the smallest distance to a
cluster center. D is zero when source alpha is below 8 or no background was
learned. Reuse this same distance for pale recovery.

## Edge coverage

At stage 11, set foreground to 255 and background to zero. The edge protection
score affects classification only. Blur this byte mask horizontally and then
vertically with the selected feather radius. Repeat end values outside the
image and round the mean after each pass. Divide the resulting byte by 255 to
get coverage C. A radius of zero leaves a binary mask.

Only for `0 < C < 1`, find the minimum L and maximum H of D in a 9 × 9 window
centered on the pixel and clipped to the image. Keep C if H equals L. Otherwise
use the following equations, where N is the background noise reported by the
engine and F is the positive feather radius.

```text
estimate = (D - L) / (H - L)
t        = clamp((H - 2*L - 3*N - 8) / 24, 0, 1)
weight   = t*t*(3 - 2*t) * min(1, 2/F)
coverage = C + (estimate - C)*weight
```

A uniform patch lacks an edge reference. Low contrast, noise and wider
feathering reduce the influence of the estimate. The estimate and its weight
depend only on the source and options. The mapping is nondecreasing in C, so
the directional guarantees on appended strokes still hold.

## Output

At stage 12, round `coverage * 255 * (sourceAlphaByte / 255)` to the nearest
byte, with halves rounded up. Use the result for the alpha array, output image
alpha and all three channels of the opaque grayscale mask. Zero RGB where the
output alpha is zero. For retained translucent inputs, keep the straight RGB.

For originally opaque pixels with a learned background and coverage strictly
between 0.06 and 0.98, use the v1 background color correction with unrounded
coverage. Other retained pixels keep their RGB. Check the [shared v2
fixtures](../fixtures/v2/cases.json) for exact reference masks.
