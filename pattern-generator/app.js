// ---------------------------------------------------------------------------
// Pattern Generator
//
// Generates a deterministic, seedable SVG pattern from a handful of
// parameters (columns / ratio / bands / offset / palette / margin / aspect).
// The seed first picks one of several composition "modes" (horizontal
// stripes, vertical stripes, plaid, a woven checker, a solid ground with
// pinstripes, or a windowpane grid) -- each a distinct textile archetype --
// then fills in that mode's structure. A final universal layer scatters a
// handful of small "flaw" flecks over the top, the way a real woven or
// printed textile carries little irregularities regardless of its weave.
// ---------------------------------------------------------------------------

const BASE_SIZE = 1080; // px, long edge of the generated artwork

const MODES = ["stripesH", "stripesV", "plaid", "weave", "ground", "grid"];

const PALETTES = {
  color: { bg: "#ece4d2", colors: ["#df7f2e", "#eab13c", "#c7b8e8", "#6a5fd6", "#4a6b3a"], accents: ["#3a5fa0", "#8f8a7a", "#1e1c1a"] },
  warm: { bg: "#f3e6d8", colors: ["#df7f2e", "#eab13c", "#c94f3d", "#f2c14e", "#8a3b2b"], accents: ["#2e4d6b", "#8f8a7a", "#1e1c1a"] },
  cool: { bg: "#e4e9ef", colors: ["#3c6b8f", "#5a4dcf", "#3c6b40", "#7fb0c9", "#2e4d6b"], accents: ["#c94f3d", "#8f8a7a", "#1e1c1a"] },
  mono: { bg: "#eceae4", colors: ["#2b2b2b", "#5c5c5c", "#8c8c8c", "#b8b8b8", "#3f3f3f"], accents: ["#3a5fa0", "#8f8a7a", "#0f0f0f"] },
  pastel: { bg: "#f7eee6", colors: ["#f6b8a2", "#f7dd7a", "#c9b6e4", "#a8d8c9", "#f2a6c1"], accents: ["#5a4dcf", "#8f8a7a", "#2b2b2b"] },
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

// -- shared helpers -----------------------------------------------------

function rect(x, y, w, h, fill) {
  return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0, w).toFixed(2)}" height="${Math.max(0, h).toFixed(2)}" fill="${fill}"/>`;
}

// Splits 1.0 into `n` jittered fractions. `variability` controls how uneven
// the split is: near 0 gives near-equal strips, higher values give the
// irregular width rhythm seen in woven/printed stripe fields.
function jitteredSplit(rng, n, variability) {
  const weights = [];
  for (let i = 0; i < n; i++) weights.push(0.4 + rng() * variability);
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => w / total);
}

function pickColor(rng, pool) {
  return pool[Math.floor(rng() * pool.length)];
}

// -- mode: stripesH -- horizontal weft-stripe field ------------------------

function buildStripesH(s) {
  const { seed, bands, ratio, palette } = s;
  const { bg, colors } = PALETTES[palette];
  const rng = rngFor(seed, 1001);
  const variability = clamp(3.2 - ratio * 0.4, 0.3, 3);
  const weights = jitteredSplit(rng, bands, variability);

  let prevColor = null;
  const rows = weights.map((h) => {
    let color;
    if (prevColor && rng() < 0.5) color = prevColor;
    else color = rng() < 0.22 ? bg : pickColor(rng, colors);
    prevColor = color;
    return { h, color };
  });
  return { rows };
}

function renderStripesH(data, g, originY) {
  const rects = [];
  let y = originY;
  data.rows.forEach((row) => {
    const rowH = row.h * g.innerH;
    rects.push(rect(g.marginX, y, g.innerW, rowH, row.color));
    y += rowH;
  });
  return rects;
}

// -- mode: stripesV -- vertical warp-stripe field with rare cross-bands ----

function buildStripesV(s) {
  const { seed, columns, bands, ratio, palette } = s;
  const { bg, colors } = PALETTES[palette];
  const accents = PALETTES[palette].accents;
  const rng = rngFor(seed, 2002);
  const variability = clamp(3.2 - ratio * 0.4, 0.3, 3);
  const weights = jitteredSplit(rng, columns, variability);

  let prevColor = null;
  const cols = weights.map((w) => {
    let color;
    if (prevColor && rng() < 0.45) color = prevColor;
    else color = rng() < 0.2 ? bg : pickColor(rng, colors);
    prevColor = color;
    return { w, color };
  });

  const crossCount = Math.round(clamp(bands / 6, 0, 3));
  const bandColor = pickColor(rng, accents);
  const crossbands = [];
  for (let i = 0; i < crossCount; i++) {
    crossbands.push({ yFrac: 0.05 + rng() * 0.9, hFrac: clamp(1 / (bands * 1.3), 0.015, 0.09), color: bandColor });
  }
  return { cols, crossbands };
}

function renderStripesV(data, g, originY) {
  const rects = [];
  let x = g.marginX;
  data.cols.forEach((col) => {
    const w = col.w * g.innerW;
    rects.push(rect(x, originY, w, g.innerH, col.color));
    x += w;
  });
  data.crossbands.forEach((cb) => {
    rects.push(rect(g.marginX, originY + cb.yFrac * g.innerH, g.innerW, cb.hFrac * g.innerH, cb.color));
  });
  return rects;
}

// -- mode: plaid -- vertical stripe cycle overlaid with bold cross-bands ---

function buildPlaid(s) {
  const { seed, columns, bands, ratio, offset, palette } = s;
  const { bg, colors } = PALETTES[palette];
  const rng = rngFor(seed, 3003);
  const cycle = [bg, pickColor(rng, colors), pickColor(rng, colors)];
  const variability = clamp(2.4 - ratio * 0.3, 0.25, 2.2);
  const weights = jitteredSplit(rng, columns, variability);
  const cols = weights.map((w, i) => ({ w, color: cycle[(i + offset) % cycle.length] }));

  const crossCount = Math.max(2, Math.round(bands / 4));
  const boldColor = pickColor(rng, colors);
  const crossbands = [];
  for (let i = 0; i < crossCount; i++) {
    const yFrac = clamp((i + 0.5) / crossCount + (rng() - 0.5) * 0.06, 0.01, 0.98);
    crossbands.push({ yFrac, hFrac: clamp(1 / (bands * 0.9), 0.02, 0.07), color: boldColor });
  }
  return { cols, crossbands };
}

// plaid shares its renderer with stripesV -- same "vertical stripes + full-width bands" shape
const renderPlaid = renderStripesV;

// -- mode: weave -- interlocking banded checker (blocks / bars / line / empty) --

const ROLE_PERSISTENCE = 0.6; // chance a segment repeats the previous segment's role,
                               // producing the long uniform runs seen in woven patterns

function buildWeave(s) {
  const { seed, columns, bands, offset, palette } = s;
  const colors = PALETTES[palette].colors;
  const cols = [];

  for (let c = 0; c < columns; c++) {
    const widthRoll = rngFor(seed, c, 9973)();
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

      const colorA = pickColor(rng, colors);
      const colorB = pickColor(rng, colors);
      segments.push({ role, colorA, colorB });
    }
    cols.push({ width, segments });
  }
  return { cols, bands };
}

function renderWeave(data, g, originY) {
  const segH = g.innerH / data.bands;
  const ratio = g.ratio;
  const subRows = 3; // fixed sub-division per segment for a finer, textile-like grain

  const totalWeight = data.cols.reduce((sum, col) => sum + col.width, 0);
  const unitW = g.innerW / totalWeight;

  const rects = [];
  let x0 = g.marginX;

  data.cols.forEach((col) => {
    const colW = col.width * unitW;
    const colX0 = x0;
    x0 += colW;

    col.segments.forEach((seg, i) => {
      const segY0 = originY + i * segH;

      if (seg.role === "blocks") {
        const subH = segH / subRows;
        for (let j = 0; j < subRows; j++) {
          const cellY = segY0 + j * subH;
          const mark = Math.min(colW, subH) * clamp(1 - (ratio - 1) * 0.1, 0.3, 0.95);
          const x = colX0 + (colW - mark) / 2;
          const y = cellY + (subH - mark) / 2;
          rects.push(rect(x, y, mark, mark, j % 2 === 0 ? seg.colorA : seg.colorB));
        }
      } else if (seg.role === "bars") {
        const subH = segH / subRows;
        const thickness = subH * clamp(1 - (ratio - 1) * 0.08, 0.25, 0.9);
        for (let j = 0; j < subRows; j++) {
          const cellY = segY0 + j * subH;
          const y = cellY + (subH - thickness) / 2;
          rects.push(rect(colX0, y, colW, thickness, j % 2 === 0 ? seg.colorA : seg.colorB));
        }
      } else if (seg.role === "line") {
        const lineW = colW * clamp(1 / ratio, 0.08, 0.6);
        const x = colX0 + (colW - lineW) / 2;
        rects.push(rect(x, segY0, lineW, segH, seg.colorA));
      }
      // 'empty' -> nothing, background shows through
    });
  });

  return rects;
}

// -- mode: ground -- solid field with pinstripes ---------------------------

function buildGround(s) {
  const { seed, columns, ratio, palette } = s;
  const colors = PALETTES[palette].colors;
  const rng = rngFor(seed, 4004);
  const groundColor = pickColor(rng, colors);
  let stripeColor = pickColor(rng, colors);
  if (stripeColor === groundColor) stripeColor = colors[(colors.indexOf(groundColor) + 1) % colors.length];
  const stripeWFrac = clamp(0.12 / ratio, 0.01, 0.08);

  const positions = [];
  for (let i = 0; i < columns; i++) {
    positions.push(clamp((i + 0.5) / columns + (rng() - 0.5) * (0.5 / columns), 0.02, 0.98));
  }
  return { groundColor, stripeColor, stripeWFrac, positions };
}

function renderGround(data, g, originY) {
  const rects = [rect(g.marginX, originY, g.innerW, g.innerH, data.groundColor)];
  const w = data.stripeWFrac * g.innerW;
  data.positions.forEach((p) => {
    const x = g.marginX + p * g.innerW - w / 2;
    rects.push(rect(x, originY, w, g.innerH, data.stripeColor));
  });
  return rects;
}

// -- mode: grid -- windowpane lattice with sparsely filled cells -----------

function buildGrid(s) {
  const { seed, columns, bands, ratio, offset, palette } = s;
  const { colors, accents } = PALETTES[palette];
  const lineColor = pickColor(rngFor(seed, 5005), accents);
  const solidChance = clamp(0.18 - (ratio - 2) * 0.02, 0.05, 0.3);
  const stripeChance = solidChance + 0.18;

  const cells = [];
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < bands; r++) {
      const cellRng = rngFor(seed, c, r, offset, 6006);
      const roll = cellRng();
      let type = "empty";
      let color = null;
      if (roll < solidChance) {
        type = "solid";
        color = pickColor(cellRng, accents);
      } else if (roll < stripeChance) {
        type = "stripe";
        color = pickColor(cellRng, colors);
      }
      cells.push({ c, r, type, color });
    }
  }
  return { lineColor, cells, columns, bands };
}

function renderGrid(data, g, originY) {
  const rects = [];
  const colW = g.innerW / data.columns;
  const rowH = g.innerH / data.bands;
  const lineW = Math.max(1, Math.min(g.innerW, g.innerH) * 0.0018);

  for (let c = 0; c <= data.columns; c++) {
    rects.push(rect(g.marginX + c * colW - lineW / 2, originY, lineW, g.innerH, data.lineColor));
  }
  for (let r = 0; r <= data.bands; r++) {
    rects.push(rect(g.marginX, originY + r * rowH - lineW / 2, g.innerW, lineW, data.lineColor));
  }

  data.cells.forEach((cell) => {
    if (cell.type === "empty") return;
    const x0 = g.marginX + cell.c * colW;
    const y0 = originY + cell.r * rowH;
    if (cell.type === "solid") {
      const pad = colW * 0.12;
      rects.push(rect(x0 + pad, y0 + pad, colW - 2 * pad, rowH - 2 * pad, cell.color));
    } else {
      const subH = rowH / 3;
      const pad = colW * 0.12;
      for (let j = 0; j < 2; j++) {
        rects.push(rect(x0 + pad, y0 + subH * (j + 0.5) - subH * 0.18, colW - 2 * pad, subH * 0.36, cell.color));
      }
    }
  });
  return rects;
}

// -- universal fleck layer -- small "flaw" dots on top of every mode -------

function buildFlecks(s) {
  const { seed, columns, bands, ratio, palette } = s;
  const accents = PALETTES[palette].accents;
  const rng = rngFor(seed, 55555);
  const density = clamp(0.9 - ratio * 0.08, 0.25, 0.9);
  const count = Math.round(clamp((columns + bands) / 2, 4, 30) * density * 0.5);

  const flecks = [];
  for (let i = 0; i < count; i++) {
    flecks.push({
      xFrac: rng(),
      yFrac: rng(),
      sizeFrac: 0.012 + rng() * 0.02,
      color: pickColor(rng, accents),
    });
  }
  return flecks;
}

function renderFlecks(flecks, g, originY) {
  return flecks.map((f) => {
    const size = f.sizeFrac * Math.min(g.innerW, g.innerH);
    return rect(g.marginX + f.xFrac * g.innerW - size / 2, originY + f.yFrac * g.innerH - size / 2, size, size, f.color);
  });
}

// -- mode dispatch ----------------------------------------------------------

const MODE_BUILDERS = {
  stripesH: buildStripesH,
  stripesV: buildStripesV,
  plaid: buildPlaid,
  weave: buildWeave,
  ground: buildGround,
  grid: buildGrid,
};

const MODE_RENDERERS = {
  stripesH: renderStripesH,
  stripesV: renderStripesV,
  plaid: renderPlaid,
  weave: renderWeave,
  ground: renderGround,
  grid: renderGrid,
};

function buildPattern(s) {
  const mode = MODES[Math.floor(rngFor(s.seed, 909090)() * MODES.length)];
  return { mode, data: MODE_BUILDERS[mode](s), flecks: buildFlecks(s) };
}

// -- SVG rendering ----------------------------------------------------------

function canvasSize(s) {
  const [aw, ah] = ASPECTS[s.aspect];
  if (aw >= ah) {
    return { w: BASE_SIZE, h: Math.round((BASE_SIZE * ah) / aw) };
  }
  return { w: Math.round((BASE_SIZE * aw) / ah), h: BASE_SIZE };
}

function computeGeometry(s) {
  const { w, h } = canvasSize(s);
  const marginX = w * s.margin;
  const marginY = h * s.margin;
  return { w, h, marginX, marginY, innerW: w - marginX * 2, innerH: h - marginY * 2, ratio: s.ratio };
}

function renderSVG(s, pattern, scrollFrac) {
  const g = computeGeometry(s);
  const bg = PALETTES[s.palette].bg;
  const scrollY = (scrollFrac || 0) * g.innerH;
  const renderMode = MODE_RENDERERS[pattern.mode];

  // Three vertically-tiled copies so the scrolled clip window is always full.
  const rects = [
    ...renderMode(pattern.data, g, g.marginY - g.innerH),
    ...renderMode(pattern.data, g, g.marginY),
    ...renderMode(pattern.data, g, g.marginY + g.innerH),
    ...renderFlecks(pattern.flecks, g, g.marginY - g.innerH),
    ...renderFlecks(pattern.flecks, g, g.marginY),
    ...renderFlecks(pattern.flecks, g, g.marginY + g.innerH),
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${g.w}" height="${g.h}" viewBox="0 0 ${g.w} ${g.h}">
  <defs>
    <clipPath id="inner-clip">
      <rect x="0" y="${g.marginY.toFixed(2)}" width="${g.w}" height="${g.innerH.toFixed(2)}"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="${g.w}" height="${g.h}" fill="${bg}"/>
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

function setRecordLabel(text, key) {
  els.recordBtn.textContent = "";
  const label = document.createElement("span");
  label.textContent = text + " ";
  els.recordBtn.appendChild(label);
  const kbd = document.createElement("kbd");
  kbd.textContent = key;
  els.recordBtn.appendChild(kbd);
}

async function startRecording() {
  if (typeof MediaRecorder === "undefined" || !els.captureCanvas.captureStream) {
    alert("Recording isn't supported in this browser/context.");
    return;
  }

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
  setRecordLabel("Stop", "L");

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
  setRecordLabel("Record", "L");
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
