# Pattern Generator

A small, dependency-free tool for generating seedable, banded SVG patterns —
inspired by the classic "generative art control panel" layout (sliders on the
left, live canvas on the right, seed navigation, export/record).

## Running it

Any static file server works:

```bash
cd pattern-generator
python3 -m http.server 5500
# then open http://127.0.0.1:5500
```

or `npx serve .`, or the VS Code "Live Server" extension.

## Controls

| Control | Effect |
| --- | --- |
| **New Seed [G]** | Draws a new random seed and regenerates the pattern. |
| **Prev / Next** | Step back/forward through the seed history (like browser navigation). |
| **Seed** | Manually set the RNG seed; the whole pattern is a pure function of this value plus the sliders below. |
| **Columns** | Number of vertical tracks. |
| **Ratio** | Mark/gap duty cycle — higher values make blocks, bars, and lines thinner relative to their cell. |
| **Bands** | Number of vertical segments per column; each segment independently rolls a motif (blocks / bars / solid line / empty). |
| **Offset** | Per-column phase shift applied to the segment RNG, so neighbouring columns' motifs land out of sync — this is what produces the interlocking, syncopated look instead of a plain grid. |
| **Palette** | Named color set (`color`, `warm`, `cool`, `mono`, `pastel`), each with its own background tone. |
| **Margin** | Outer padding as a fraction of canvas size. |
| **Loop length (s)** | Duration of one animation cycle. |
| **Aspect Ratio** | Canvas proportions (Square, Instagram 4:5, Story 9:16, Widescreen 16:9, Landscape 3:2). |
| **Animate** | Continuously scrolls the pattern vertically; because the content is tiled with period equal to the inner canvas height, the scroll wraps perfectly every `Loop length` seconds. |
| **Export [E]** | Downloads the current frame as a standalone `.svg` file. |
| **Record [L]** | Captures one full animation loop to a `.webm` video (renders the SVG to a canvas each frame via `MediaRecorder`). |

## How the pattern is built

`app.js` is the whole app: a deterministic PRNG (`mulberry32`, seeded via an
FNV-style hash of seed/column/segment/offset), a `buildPattern()` step that
turns the sliders into a plain data structure (per-column width weight +
per-segment motif/colors, with short-run persistence so a motif tends to
continue for a few segments rather than flickering every row), and a
`renderSVG()` step that turns that data into an SVG string. The same data
structure is reused for the live DOM preview, the exported `.svg`, and the
frames captured for video recording, so all three outputs always match.

## Extending

- Add a new palette by adding an entry to the `PALETTES` object.
- Add a new motif by adding a branch in `renderTileRects()` and a slice of
  probability in `buildPattern()`'s role roll.
- Add a new aspect ratio by adding an entry to `ASPECTS`.
