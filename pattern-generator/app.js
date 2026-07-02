// ---------------------------------------------------------------------------
// Pattern Generator
//
// Generates a deterministic, seedable, banded SVG pattern from a handful of
// parameters (columns / ratio / bands / offset / palette / margin / aspect).
// Every column is sliced into `bands` vertical segments; each segment rolls
// its own tiny RNG (derived from seed + column + segment + offset) to decide
// whether it draws a stack of blocks, a set of bars, a solid line, or stays
// empty. That per-segment independence plus the `offset` phase shift between
// neighbouring columns is what produces the interlocking, syncopated look.
// ---------------------------------------------------------------------------

const BASE_SIZE = 1080; // px, long edge of the generated artwork

const PALETTES = {
  color: { bg: "#ece4d2", colors: ["#df7f2e", "#eab13c", "#c7b8e8", "#6a5fd6", "#4a6b3a"] },
  warm: { bg: "#f3e6d8", colors: ["#df7f2e", "#eab13c", "#c94f3d", "#f2c14e", "#8a3b2b"] },
  cool: { bg: "#e4e9ef", colors: ["#3c6b8f", "#5a4dcf", "#3c6b40", "#7fb0c9", "#2e4d6b"] },
  mono: { bg: "#eceae4", colors: ["#2b2b2b", "#5c5c5c", "#8c8c8c", "#b8b8b8", "#3f3f3f"] },
  pastel: { bg: "#f7eee6", colors: ["#f6b8a2", "#f7dd7a", "#c9b6e4", "#a8d8c9", "#f2a6c1"] },
};

const ASPECTS = {
  "1:1": [1, 1],
  "4:5": [4, 5],
  "9:16": [9, 16],
  "16:9": [16, 9],
  "3:2": [3, 2],
};

// -- deterministic RNG -------------------------------------------------------

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashInts(...parts) {
  let h = 2166136261;
  for (const p of parts) {
    h = Math.imul(h ^ p, 16777619);
    h = h >>> 0;
  }
  return h >>> 0;
}

function rngFor(seed, ...parts) {
  return mulberry32(hashInts(seed, ...parts));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// -- state --------------------------------------------------------------

const state = {
  seed: 46634,
  columns: 6,
  ratio: 2,
  bands: 12,
  offset: 4,
  palette: "color",
  margin: 0.1,
  loopLength: 5,
  aspect: "4:5",
  animate: false,
};

const seedHistory = [state.seed];
let seedHistoryIndex = 0;

// -- pattern generation ---------------------------------------------------

const ROLE_PERSISTENCE = 0.6; // chance a segment repeats the previous segment's role,
                               // producing the long uniform runs seen in woven patterns

// Builds an array of columns, each an array of `bands` segment descriptors,
// plus a relative width weight per column (narrow "spacer" columns next to
// wide "block" columns are what gives the reference image its rhythm).
function buildPattern(s) {
  const { seed, columns, bands, offset, palette } = s;
  const colors = PALETTES[palette].colors;
  const cols = [];

  for (let c = 0; c < columns; c++) {
    const widthRng = rngFor(seed, c, 9973);
    const widthRoll = widthRng();
    const width = widthRoll < 0.22 ? 0.4 : widthRoll < 0.32 ? 1.7 : 1;

    const segments = [];
    let prevRole = null;
    for (let seg = 0; seg < bands; seg++) {
      const rng = rngFor(seed, c, seg + offset * c);
      let role;
      if (prevRole && rng() < ROLE_PERSISTENCE) {
        role = prevRole;
      } else {
        const roleRoll = rng();
        if (roleRoll < 0.34) role = "blocks";
        else if (roleRoll < 0.62) role = "bars";
        else if (roleRoll < 0.86) role = "line";
        else role = "empty";
      }
      prevRole = role;

      const colorA = colors[Math.floor(rng() * colors.length)];
      const colorB = colors[Math.floor(rng() * colors.length)];
      segments.push({ role, colorA, colorB });
    }
    cols.push({ width, segments });
  }
  return cols;
}

// -- SVG rendering ----------------------------------------------------------

function canvasSize(s) {
  const [aw, ah] = ASPECTS[s.aspect];
  if (aw >= ah) {
    return { w: BASE_SIZE, h: Math.round((BASE_SIZE * ah) / aw) };
  }
  return { w: Math.round((BASE_SIZE * aw) / ah), h: BASE_SIZE };
}

// Renders one full tile of content (no scroll offset) as an array of SVG
// element strings, given a vertical origin `originY` for the tile.
function renderTileRects(s, cols, originY) {
  const { w, h } = canvasSize(s);
  const marginX = w * s.margin;
  const marginY = h * s.margin;
  const innerW = w - marginX * 2;
  const innerH = h - marginY * 2;
  const segH = innerH / s.bands;
  const ratio = s.ratio;
  const subRows = 3; // fixed sub-division per segment for a finer, textile-like grain

  const totalWeight = cols.reduce((sum, col) => sum + col.width, 0);
  const unitW = innerW / totalWeight;

  const rects = [];
  let x0 = marginX;

  cols.forEach((col) => {
    const colW = col.width * unitW;
    const colX0 = x0;
    x0 += colW;

    col.segments.forEach((seg, i) => {
      const segY0 = originY + i * segH;
      // cull early if this segment's tile is nowhere near the visible area
      if (segY0 + segH < marginY - innerH || segY0 > marginY + innerH * 2) return;

      if (seg.role === "blocks") {
        const subH = segH / subRows;
        for (let j = 0; j < subRows; j++) {
          const cellY = segY0 + j * subH;
          const mark = Math.min(colW, subH) * clamp(1 - (ratio - 1) * 0.1, 0.3, 0.95);
          const x = colX0 + (colW - mark) / 2;
          const y = cellY + (subH - mark) / 2;
          const color = j % 2 === 0 ? seg.colorA : seg.colorB;
          rects.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${mark.toFixed(2)}" height="${mark.toFixed(2)}" fill="${color}"/>`);
        }
      } else if (seg.role === "bars") {
        const subH = segH / subRows;
        const thickness = subH * clamp(1 - (ratio - 1) * 0.08, 0.25, 0.9);
        for (let j = 0; j < subRows; j++) {
          const cellY = segY0 + j * subH;
          const y = cellY + (subH - thickness) / 2;
          const color = j % 2 === 0 ? seg.colorA : seg.colorB;
          rects.push(`<rect x="${colX0.toFixed(2)}" y="${y.toFixed(2)}" width="${colW.toFixed(2)}" height="${thickness.toFixed(2)}" fill="${color}"/>`);
        }
      } else if (seg.role === "line") {
        const lineW = colW * clamp(1 / ratio, 0.08, 0.6);
        const x = colX0 + (colW - lineW) / 2;
        rects.push(`<rect x="${x.toFixed(2)}" y="${segY0.toFixed(2)}" width="${lineW.toFixed(2)}" height="${segH.toFixed(2)}" fill="${seg.colorA}"/>`);
      }
      // 'empty' -> nothing, background shows through
    });
  });

  return rects;
}

function renderSVG(s, cols, scrollFrac) {
  const { w, h } = canvasSize(s);
  const marginY = h * s.margin;
  const innerH = h - marginY * 2;
  const bg = PALETTES[s.palette].bg;

  const scrollY = (scrollFrac || 0) * innerH;

  // Three vertically-tiled copies so the scrolled clip window is always full.
  const rects = [
    ...renderTileRects(s, cols, marginY - innerH),
    ...renderTileRects(s, cols, marginY),
    ...renderTileRects(s, cols, marginY + innerH),
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <clipPath id="inner-clip">
      <rect x="0" y="${marginY.toFixed(2)}" width="${w}" height="${innerH.toFixed(2)}"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}"/>
  <g clip-path="url(#inner-clip)" transform="translate(0, ${scrollY.toFixed(2)})">
    ${rects.join("\n    ")}
  </g>
</svg>`;
}

// -- app wiring ---------------------------------------------------------

const els = {
  panel: document.querySelector(".panel"),
  toggleControls: document.getElementById("toggleControls"),
  newSeedBtn: document.getElementById("newSeedBtn"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  seedInput: document.getElementById("seedInput"),
  columns: document.getElementById("columns"),
  columnsVal: document.getElementById("columnsVal"),
  ratio: document.getElementById("ratio"),
  ratioVal: document.getElementById("ratioVal"),
  bands: document.getElementById("bands"),
  bandsVal: document.getElementById("bandsVal"),
  offset: document.getElementById("offset"),
  offsetVal: document.getElementById("offsetVal"),
  palette: document.getElementById("palette"),
  margin: document.getElementById("margin"),
  marginVal: document.getElementById("marginVal"),
  loopLength: document.getElementById("loopLength"),
  aspect: document.getElementById("aspect"),
  animate: document.getElementById("animate"),
  exportBtn: document.getElementById("exportBtn"),
  recordBtn: document.getElementById("recordBtn"),
  canvasWrap: document.getElementById("canvasWrap"),
  captureCanvas: document.getElementById("captureCanvas"),
};

let currentPattern = buildPattern(state);
let animFrame = null;
let animStart = null;
let recorder = null;
let recording = false;

function syncControlsFromState() {
  els.seedInput.value = state.seed;
  els.columns.value = state.columns;
  els.columnsVal.textContent = state.columns;
  els.ratio.value = state.ratio;
  els.ratioVal.textContent = state.ratio.toFixed(1);
  els.bands.value = state.bands;
  els.bandsVal.textContent = state.bands;
  els.offset.value = state.offset;
  els.offsetVal.textContent = state.offset;
  els.palette.value = state.palette;
  els.margin.value = state.margin;
  els.marginVal.textContent = state.margin.toFixed(2);
  els.loopLength.value = state.loopLength;
  els.aspect.value = state.aspect;
  els.animate.checked = state.animate;
  els.prevBtn.disabled = seedHistoryIndex <= 0;
  els.nextBtn.disabled = seedHistoryIndex >= seedHistory.length - 1;
}

function regenerate() {
  currentPattern = buildPattern(state);
  render();
}

function render(scrollFrac) {
  els.canvasWrap.innerHTML = renderSVG(state, currentPattern, scrollFrac || 0);
}

function pushSeed(seed) {
  // truncate any forward history, like browser navigation
  seedHistory.splice(seedHistoryIndex + 1);
  seedHistory.push(seed);
  seedHistoryIndex = seedHistory.length - 1;
  state.seed = seed;
  syncControlsFromState();
  regenerate();
}

function newSeed() {
  pushSeed(Math.floor(Math.random() * 90000) + 10000);
}

function goPrev() {
  if (seedHistoryIndex <= 0) return;
  seedHistoryIndex--;
  state.seed = seedHistory[seedHistoryIndex];
  syncControlsFromState();
  regenerate();
}

function goNext() {
  if (seedHistoryIndex >= seedHistory.length - 1) return;
  seedHistoryIndex++;
  state.seed = seedHistory[seedHistoryIndex];
  syncControlsFromState();
  regenerate();
}

// -- animation loop -------------------------------------------------------

function animationTick(ts) {
  if (animStart === null) animStart = ts;
  const elapsed = (ts - animStart) / 1000;
  const frac = (elapsed / state.loopLength) % 1;
  render(frac);
  animFrame = requestAnimationFrame(animationTick);
}

function startAnimation() {
  if (animFrame !== null) return;
  animStart = null;
  animFrame = requestAnimationFrame(animationTick);
}

function stopAnimation() {
  if (animFrame !== null) cancelAnimationFrame(animFrame);
  animFrame = null;
  render(0);
}

// -- export -----------------------------------------------------------------

function exportSVG() {
  const svgString = renderSVG(state, currentPattern, 0);
  const blob = new Blob([svgString], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pattern-${state.seed}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

// -- record (webm capture of the animated loop) ------------------------

function svgToImage(svgString) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = reject;
    img.src = url;
  });
}

async function startRecording() {
  const { w, h } = canvasSize(state);
  const canvas = els.captureCanvas;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const wasAnimating = state.animate;
  state.animate = true;

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  recorder = new MediaRecorder(stream, { mimeType });
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pattern-${state.seed}.webm`;
    a.click();
    URL.revokeObjectURL(url);
    state.animate = wasAnimating;
    if (!wasAnimating) stopAnimation();
  };

  recording = true;
  els.recordBtn.textContent = "";
  const label = document.createElement("span");
  label.textContent = "Stop ";
  els.recordBtn.appendChild(label);
  const kbd = document.createElement("kbd");
  kbd.textContent = "L";
  els.recordBtn.appendChild(kbd);

  recorder.start();

  const start = performance.now();
  const durationMs = state.loopLength * 1000;

  async function frameLoop(ts) {
    if (!recording) return;
    const elapsed = ts - start;
    const frac = (elapsed / durationMs) % 1;
    const svgString = renderSVG(state, currentPattern, frac);
    try {
      const img = await svgToImage(svgString);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
    } catch (e) {
      // ignore a dropped frame
    }
    if (elapsed >= durationMs) {
      stopRecording();
      return;
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
}

function stopRecording() {
  if (!recording) return;
  recording = false;
  if (recorder && recorder.state !== "inactive") recorder.stop();
  els.recordBtn.textContent = "";
  const label = document.createElement("span");
  label.textContent = "Record ";
  els.recordBtn.appendChild(label);
  const kbd = document.createElement("kbd");
  kbd.textContent = "L";
  els.recordBtn.appendChild(kbd);
}

// -- event bindings -----------------------------------------------------

els.toggleControls.addEventListener("click", () => {
  els.panel.classList.toggle("collapsed");
});

els.newSeedBtn.addEventListener("click", newSeed);
els.prevBtn.addEventListener("click", goPrev);
els.nextBtn.addEventListener("click", goNext);

els.seedInput.addEventListener("change", () => {
  const v = parseInt(els.seedInput.value, 10);
  if (!Number.isNaN(v)) pushSeed(v);
});

els.columns.addEventListener("input", () => {
  state.columns = parseInt(els.columns.value, 10);
  els.columnsVal.textContent = state.columns;
  regenerate();
});

els.ratio.addEventListener("input", () => {
  state.ratio = parseFloat(els.ratio.value);
  els.ratioVal.textContent = state.ratio.toFixed(1);
  regenerate();
});

els.bands.addEventListener("input", () => {
  state.bands = parseInt(els.bands.value, 10);
  els.bandsVal.textContent = state.bands;
  regenerate();
});

els.offset.addEventListener("input", () => {
  state.offset = parseInt(els.offset.value, 10);
  els.offsetVal.textContent = state.offset;
  regenerate();
});

els.palette.addEventListener("change", () => {
  state.palette = els.palette.value;
  regenerate();
});

els.margin.addEventListener("input", () => {
  state.margin = parseFloat(els.margin.value);
  els.marginVal.textContent = state.margin.toFixed(2);
  render(0);
});

els.loopLength.addEventListener("change", () => {
  const v = parseFloat(els.loopLength.value);
  if (!Number.isNaN(v) && v > 0) state.loopLength = v;
});

els.aspect.addEventListener("change", () => {
  state.aspect = els.aspect.value;
  render(0);
});

els.animate.addEventListener("change", () => {
  state.animate = els.animate.checked;
  if (state.animate) startAnimation();
  else stopAnimation();
});

els.exportBtn.addEventListener("click", exportSVG);
els.recordBtn.addEventListener("click", () => {
  if (recording) stopRecording();
  else startRecording();
});

window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
  if (e.key === "g" || e.key === "G") newSeed();
  else if (e.key === "e" || e.key === "E") exportSVG();
  else if (e.key === "l" || e.key === "L") {
    if (recording) stopRecording();
    else startRecording();
  }
});

// -- init -----------------------------------------------------------------

syncControlsFromState();
render(0);
