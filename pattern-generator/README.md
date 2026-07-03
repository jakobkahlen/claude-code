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
| **Columns** | Vertical division count — used by every mode that has vertical structure (stripe count, grid columns, pinstripe count). |
| **Ratio** | A general boldness/contrast knob — higher values make stripes more regular, marks thinner, and accents sparser (its exact effect depends on the current mode). |
| **Bands** | Horizontal division count — row/segment count for modes with horizontal structure. |
| **Offset** | Per-column phase shift, so neighbouring columns land out of sync in the modes that use it (`weave`, `plaid`, `grid`) — this is what produces an interlocking, syncopated look instead of a plain grid. |
| **Palette** | Named color set (`color`, `warm`, `cool`, `mono`, `pastel`), each with its own background tone. |
| **Margin** | Outer padding as a fraction of canvas size. |
| **Loop length (s)** | Duration of one animation cycle. |
| **Aspect Ratio** | Canvas proportions (Square, Instagram 4:5, Story 9:16, Widescreen 16:9, Landscape 3:2). |
| **Animate** | Continuously scrolls the pattern vertically; because the content is tiled with period equal to the inner canvas height, the scroll wraps perfectly every `Loop length` seconds. |
| **Export [E]** | Downloads the current frame as a standalone `.svg` file. |
| **Record [L]** | Captures one full animation loop to a `.webm` video (renders the SVG to a canvas each frame via `MediaRecorder`). |

## How the pattern is built

`app.js` is the whole app. Generation happens in two steps:

1. **Mode selection.** The seed picks one of six composition "modes" — each
   a distinct textile archetype, not just a recolored variant of the others:
   - `stripesH` — horizontal weft-stripe field with irregular band widths.
   - `stripesV` — vertical warp-stripe field, occasionally crossed by a bold
     full-width band.
   - `plaid` — a repeating vertical stripe cycle overlaid with several bold
     cross-bands, forming a tartan/windowpane grid.
   - `weave` — an interlocking banded checker (blocks / bars / solid line /
     empty per segment, with short-run persistence so a motif holds for a
     few segments — the original "brick weave" look).
   - `ground` — a solid field with a handful of thin pinstripes.
   - `grid` — a windowpane lattice of thin grid lines where a sparse subset
     of cells are filled solid or given a small stripe accent.

2. **Universal flecks.** Regardless of mode, a handful of small "flaw" dots
   (in a palette's `accents` colors) are scattered on top — the way a real
   woven or printed textile carries small irregularities no matter its weave.

Each mode has a `build*()` function that turns the sliders into a plain,
resolution-independent data structure (fractional widths/positions, not
pixels) and a matching `render*()` function that turns that data into SVG
rects for a given canvas geometry. `renderSVG()` dispatches to the right
pair via the `MODE_BUILDERS` / `MODE_RENDERERS` maps. Because the build step
only stores fractions, margin/aspect-ratio changes can re-render instantly
without regenerating the pattern. The same data structure is reused for the
live DOM preview, the exported `.svg`, and the frames captured for video
recording, so all three outputs always match.

## Extending

- Add a new palette by adding an entry to the `PALETTES` object (needs a
  `bg`, a `colors` array, and an `accents` array for flecks/grid-lines/flaws).
- Add a new composition mode by writing a `build*()`/`render*()` pair (see
  any existing mode for the shape), adding it to `MODE_BUILDERS` /
  `MODE_RENDERERS`, and listing its name in `MODES`.
- Add a new aspect ratio by adding an entry to `ASPECTS`.
