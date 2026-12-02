// Drawing the equilibrium practicals: the two models of CE-02 (two beakers of
// water; a snowball fight), the NO₂/N₂O₄ tube and syringe of CE-03 and CE-04
// with a close-up of the molecules, CE-05's rack of cobalt chloride tubes, and
// their graphs. Scene units throughout, so the screen and the 300 dpi PNG share
// the code; on paper the colour goes and the lines stay black.

import { niceScale } from "../scale";
import { formatFixed, formatNumber } from "../numbers";
import { INK, arrow, line, richText, seededRandom, text } from "../shared/canvas";
import { drawAxes, frame, plot } from "../shared/graph";
import { Gas, NO2_TOTAL, SnowRound, TRANSFER_START, TransferStep, Tube, blueShare, cobaltColour } from "./equilibrium";
import type { Bath, CobaltAction } from "./equilibriumStore";

export interface Look {
  screen: boolean;
  question: boolean;
}

const GREY = "#455a64";
const WATER = "#7fb8e6";
const FORWARD = "#c62828";
const REVERSE = "#1565c0";
const minus = (s: string) => s.replace(/^-/, "−");

// ---------- CE-02: the water-transfer model ----------

export const MODEL_W = 1000;
export const MODEL_H = 360;

function beaker(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: number, look: Look) {
  // Water first, then the glass over it.
  const level = h * fill;
  ctx.fillStyle = look.screen ? WATER : "#e8e8e8";
  ctx.fillRect(x + 3, y + h - level, w - 6, level - 3);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y);
  ctx.stroke();
}

export function drawWater(ctx: CanvasRenderingContext2D, steps: TransferStep[], sameTubes: boolean, look: Look) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const now = steps[steps.length - 1];
  const label = look.screen ? GREY : INK;
  const bw = 200;
  const bh = 220;
  const top = 70;
  const A = { x: 160, y: top };
  const B = { x: 640, y: top };
  beaker(ctx, A.x, A.y, bw, bh, now.a / (TRANSFER_START * 1.05), look);
  beaker(ctx, B.x, B.y, bw, bh, now.b / (TRANSFER_START * 1.05), look);
  // The tubes, dipped to the bottom.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  const tube = (x: number, w: number) => {
    ctx.strokeRect(x, top - 40, w, bh + 34);
  };
  tube(A.x + bw - 60, 30);
  tube(B.x + 40, sameTubes ? 30 : 16);
  text(ctx, "wide tube", A.x + bw - 45, top - 54, "center", 13, label);
  text(ctx, sameTubes ? "wide tube" : "narrow tube", B.x + (sameTubes ? 55 : 48), top - 54, "center", 13, label);
  text(ctx, "A: the reactants", A.x + bw / 2, top + bh + 26, "center", 16, INK, "700");
  text(ctx, "B: the products", B.x + bw / 2, top + bh + 26, "center", 16, INK, "700");
  if (!look.question) {
    text(ctx, `${formatNumber(now.a, 0)} cm³`, A.x + bw / 2, top + bh + 50, "center", 16, INK);
    text(ctx, `${formatNumber(now.b, 0)} cm³`, B.x + bw / 2, top + bh + 50, "center", 16, INK);
  }
  text(ctx, `transfer ${now.n}`, 500, 30, "center", 16, label, "700");
  if (now.n > 0) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = ctx.fillStyle = look.screen ? FORWARD : INK;
    arrow(ctx, 400, 140, 600, 140, 14);
    ctx.strokeStyle = ctx.fillStyle = look.screen ? REVERSE : INK;
    arrow(ctx, 600, 210, 400, 210, 14);
    if (!look.question) {
      text(ctx, `${formatNumber(now.forward, 0)} cm³`, 500, 122, "center", 15, look.screen ? FORWARD : INK, "700");
      text(ctx, `${formatNumber(now.reverse, 0)} cm³`, 500, 232, "center", 15, look.screen ? REVERSE : INK, "700");
    }
    text(ctx, "A → B", 500, 158, "center", 13, label);
    text(ctx, "B → A", 500, 192, "center", 13, label);
  }
}

// ---------- CE-02: the snowball fight ----------

export function drawSnow(ctx: CanvasRenderingContext2D, rounds: SnowRound[], look: Look) {
  const now = rounds[rounds.length - 1];
  const label = look.screen ? GREY : INK;
  ctx.fillStyle = look.screen ? "#eef4fb" : "#fff";
  ctx.fillRect(60, 50, 880, 240);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 50, 880, 240);
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  line(ctx, 500, 44, 500, 296);
  ctx.setLineDash([]);
  const dots = (n: number, x0: number, seed: number) => {
    const rand = seededRandom(seed);
    for (let i = 0; i < n; i++) {
      const x = x0 + 24 + rand() * 380;
      const y = 70 + rand() * 200;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.strokeStyle = look.screen ? "#78909c" : INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  };
  dots(now.reactants, 60, 11);
  dots(now.products, 500, 29);
  text(ctx, "reactants", 280, 30, "center", 16, INK, "700");
  text(ctx, "products", 720, 30, "center", 16, INK, "700");
  text(ctx, `round ${now.n}`, 500, 320, "center", 16, label, "700");
  if (!look.question) {
    text(ctx, `${now.reactants} snowballs`, 280, 312, "center", 15, INK);
    text(ctx, `${now.products} snowballs`, 720, 312, "center", 15, INK);
    if (now.n > 0) text(ctx, `thrown last round: ${now.forward} →   ← ${now.reverse}`, 500, 344, "center", 14, label);
  }
}

// ---------- CE-02: the graphs ----------

export const MODEL_GRAPH_W = 1000;
export const MODEL_GRAPH_H = 560;

/** The amounts against transfer (or round), and the "rates" each way below: they meet at equilibrium. */
export function drawModelGraph(
  ctx: CanvasRenderingContext2D,
  points: Array<{ n: number; a: number; b: number; forward: number; reverse: number }>,
  kind: "water" | "snow",
  span: { n: number; total: number },
  look: Look,
) {
  const unit = kind === "water" ? "volume (cm³)" : "snowballs";
  const xLabel = kind === "water" ? "transfer" : "round";
  const xs = niceScale(0, span.n, true, 8);
  const top = frame(90, MODEL_GRAPH_W - 60, 40, 250, xs, niceScale(0, span.total, true, 5));
  drawAxes(ctx, top, { xLabel, yLabel: unit, values: true, screen: look.screen });
  const series = (f: typeof top, pts: Array<[number, number]>, colour: string) => {
    plot(ctx, f, pts, look.screen ? colour : INK, 2.4, colour === REVERSE || colour === "#2e7d32" ? [8, 5] : []);
    ctx.fillStyle = look.screen ? colour : INK;
    for (const [x, y] of pts) {
      ctx.beginPath();
      ctx.arc(f.X(x), f.Y(y), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  series(top, points.map((p) => [p.n, p.a]), "#6a1b9a");
  series(top, points.map((p) => [p.n, p.b]), "#2e7d32");
  text(ctx, kind === "water" ? "A (reactants)" : "reactant side", top.right - 10, top.top + 10, "right", 14, look.screen ? "#6a1b9a" : INK, "700");
  text(ctx, kind === "water" ? "B (products), dashed" : "product side, dashed", top.right - 10, top.top + 30, "right", 14, look.screen ? "#2e7d32" : INK, "700");

  const moved = points.slice(1);
  const rateMax = Math.max(1, ...moved.map((p) => Math.max(p.forward, p.reverse)));
  const bottom = frame(90, MODEL_GRAPH_W - 60, 320, 510, xs, niceScale(0, rateMax * 1.1, true, 4));
  drawAxes(ctx, bottom, { xLabel, yLabel: kind === "water" ? "moved each transfer (cm³)" : "thrown each round", values: true, screen: look.screen });
  if (moved.length) {
    series(bottom, moved.map((p) => [p.n, p.forward]), FORWARD);
    series(bottom, moved.map((p) => [p.n, p.reverse]), REVERSE);
    text(ctx, kind === "water" ? "forward: A → B" : "forward: reactants → products", bottom.right - 10, bottom.top + 10, "right", 14, look.screen ? FORWARD : INK, "700");
    text(ctx, kind === "water" ? "reverse: B → A, dashed" : "reverse: products → reactants, dashed", bottom.right - 10, bottom.top + 30, "right", 14, look.screen ? REVERSE : INK, "700");
  }
}

// ---------- CE-03 / CE-04: NO₂ and N₂O₄ ----------

export const NO2_W = 1000;
export const NO2_H = 380;

/** How brown the gas looks: [NO₂] through the glass. */
function brown(no2: number, look: Look): string {
  const a = Math.min(0.95, no2 / 0.06);
  return look.screen ? `rgba(139, 69, 19, ${a.toFixed(3)})` : `rgba(0, 0, 0, ${(a * 0.6).toFixed(3)})`;
}

function sealedTube(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, no2: number, look: Look) {
  const w = 44;
  ctx.fillStyle = look.screen ? "#fffde7" : "#fff";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w, h, [10, 10, w / 2, w / 2]);
  ctx.fill();
  ctx.fillStyle = brown(no2, look);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bathBeaker(ctx: CanvasRenderingContext2D, x: number, y: number, bath: Bath, look: Look) {
  if (bath === "room") return;
  const w = 150;
  const h = 170;
  ctx.fillStyle = look.screen ? (bath === "hot" ? "rgba(239, 83, 80, 0.22)" : "rgba(144, 202, 249, 0.45)") : "#f2f2f2";
  ctx.fillRect(x - w / 2, y, w, h);
  if (bath === "ice") {
    ctx.strokeStyle = look.screen ? "#90a4ae" : INK;
    ctx.lineWidth = 1.5;
    for (const [dx, dy] of [
      [-52, 20],
      [36, 46],
      [-40, 104],
      [44, 120],
    ])
      ctx.strokeRect(x + dx - 12, y + dy, 24, 20);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - 20);
  ctx.lineTo(x - w / 2, y + h);
  ctx.lineTo(x + w / 2, y + h);
  ctx.lineTo(x + w / 2, y - 20);
  ctx.stroke();
}

/** A close-up of the gas: molecules in a circle, as many as the concentrations say. */
function closeUp(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, g: Gas, t: number, look: Look) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  const per = 30 / NO2_TOTAL;
  const nNO2 = Math.round(g.no2 * per);
  const nN2O4 = Math.round(g.n2o4 * per);
  const rand = seededRandom(7);
  const place = () => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * (r - 12);
    const phase = rand() * 6.28;
    return { x: cx + Math.cos(a) * d + 4 * Math.sin(t * 1.7 + phase), y: cy + Math.sin(a) * d + 4 * Math.cos(t * 1.3 + phase) };
  };
  for (let i = 0; i < nN2O4; i++) {
    const p = place();
    ctx.fillStyle = look.screen ? "#f0e68c" : "#fff";
    ctx.strokeStyle = look.screen ? "#9e9d24" : INK;
    ctx.lineWidth = 1.2;
    for (const dx of [-5, 5]) {
      ctx.beginPath();
      ctx.arc(p.x + dx, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  for (let i = 0; i < nNO2; i++) {
    const p = place();
    ctx.fillStyle = look.screen ? "#8b4513" : "#555";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface No2Scene {
  vessel: "tube" | "syringe";
  gas: Gas;
  control: Gas;
  bath: Bath;
  /** The tube's temperature now, °C. */
  celsius: number;
  /** The syringe's volume, cm³. */
  volume: number;
  time: number;
}

export function drawNO2(ctx: CanvasRenderingContext2D, s: No2Scene, look: Look) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const label = look.screen ? GREY : INK;
  if (s.vessel === "tube") {
    sealedTube(ctx, 150, 90, 200, s.control.no2, look);
    text(ctx, "control", 150, 316, "center", 15, INK, "700");
    text(ctx, "25 °C", 150, 336, "center", 14, label);
    bathBeaker(ctx, 420, 140, s.bath, look);
    sealedTube(ctx, 420, 90, 200, s.gas.no2, look);
    text(ctx, s.bath === "hot" ? "in hot water" : s.bath === "ice" ? "in ice water" : "at room temperature", 420, 336, "center", 15, INK, "700");
    if (!look.question) text(ctx, `${formatFixed(s.celsius, 0)} °C`, 420, 358, "center", 14, label);
  } else {
    // A syringe on its side, sealed at the nozzle: the gas fills it up to the plunger.
    const x0 = 80;
    const full = 480;
    const len = (full * s.volume) / 60;
    const y = 160;
    const h = 90;
    ctx.fillStyle = look.screen ? "#fffde7" : "#fff";
    ctx.fillRect(x0, y, len, h);
    ctx.fillStyle = brown(s.gas.no2, look);
    ctx.fillRect(x0, y, len, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x0, y, full + 20, h);
    ctx.fillStyle = INK;
    ctx.fillRect(x0 - 26, y + h / 2 - 8, 26, 16);
    ctx.fillStyle = look.screen ? "#90a4ae" : "#ccc";
    ctx.fillRect(x0 + len, y + 6, 12, h - 12);
    ctx.fillRect(x0 + len + 12, y + h / 2 - 7, 200, 14);
    ctx.fillRect(x0 + len + 200, y + 10, 14, h - 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0 + len, y + 6, 12, h - 12);
    for (let v = 10; v <= 60; v += 10) {
      const x = x0 + (full * v) / 60;
      line(ctx, x, y, x, y + 12);
      text(ctx, `${v}`, x, y - 12, "center", 12, label);
    }
    text(ctx, "cm³", x0 + full + 30, y - 12, "left", 12, label);
    text(ctx, "sealed", x0 - 14, y + h + 22, "center", 13, label);
    text(ctx, `${formatNumber(s.volume, 0)} cm³ of gas at 25 °C`, x0 + full / 2, y + h + 40, "center", 15, INK, "700");
  }
  closeUp(ctx, 800, 190, 140, s.gas, s.time, look);
  text(ctx, "close up", 800, 26, "center", 15, label, "700");
  ctx.fillStyle = look.screen ? "#8b4513" : "#555";
  ctx.beginPath();
  ctx.arc(700, 352, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, "NO₂ (brown)", 712, 352, "left", 13, label);
  ctx.fillStyle = look.screen ? "#f0e68c" : "#fff";
  ctx.strokeStyle = look.screen ? "#9e9d24" : INK;
  for (const dx of [-5, 5]) {
    ctx.beginPath();
    ctx.arc(830 + dx, 352, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  text(ctx, "N₂O₄ (pale yellow)", 846, 352, "left", 13, label);
}

export const NO2_GRAPH_W = 1000;
export const NO2_GRAPH_H = 560;
/** Seconds of history the graphs show. */
export const NO2_SPAN = 14;

export interface No2Sample {
  t: number;
  no2: number;
  n2o4: number;
  forward: number;
  reverse: number;
}

/** Concentration against time, and the two rates against time, with each change marked. */
export function drawNO2Graphs(ctx: CanvasRenderingContext2D, samples: No2Sample[], events: Array<{ t: number; label: string }>, now: number, look: Look) {
  const t0 = Math.max(0, now - NO2_SPAN);
  const shown = samples.filter((s) => s.t >= t0);
  const xs = { min: 0, max: NO2_SPAN, step: 2 };
  const tick = (v: number) => formatNumber(v + Math.floor(t0), 0);
  const cMax = Math.max(0.05, ...shown.map((s) => Math.max(s.no2, s.n2o4)));
  const top = frame(100, NO2_GRAPH_W - 60, 40, 240, xs, niceScale(0, cMax * 1.1, true, 4));
  drawAxes(ctx, top, { xLabel: "t (s)", yLabel: "concentration (mol·dm⁻³)", values: true, screen: look.screen, xTick: tick });
  const rMax = Math.max(1e-4, ...shown.map((s) => Math.max(s.forward, s.reverse)));
  const bottom = frame(100, NO2_GRAPH_W - 60, 320, 510, xs, niceScale(0, rMax * 1.1, true, 4));
  drawAxes(ctx, bottom, {
    xLabel: "t (s)",
    yLabel: "rate (mol·dm⁻³·s⁻¹)",
    values: true,
    screen: look.screen,
    xTick: tick,
    yTick: (v) => (v === 0 ? "0" : minus(formatFixed(v * 1000, 1))),
  });
  text(ctx, "× 10⁻³", bottom.left - 8, bottom.top - 18, "right", 12, look.screen ? GREY : INK);
  const at = (s: No2Sample) => s.t - Math.floor(t0);
  for (const [f, key, colour, dash] of [
    [top, "no2", "#8b4513", []],
    [top, "n2o4", "#9e9d24", [8, 5]],
    [bottom, "forward", FORWARD, []],
    [bottom, "reverse", REVERSE, [8, 5]],
  ] as const) {
    plot(ctx, f, shown.map((s): [number, number] => [at(s), s[key]]), look.screen ? colour : INK, 2.4, [...dash]);
  }
  text(ctx, "[NO₂]", top.right - 10, top.top + 8, "right", 14, look.screen ? "#8b4513" : INK, "700");
  text(ctx, "[N₂O₄], dashed", top.right - 10, top.top + 28, "right", 14, look.screen ? "#9e9d24" : INK, "700");
  text(ctx, "forward: N₂O₄ → 2NO₂", bottom.right - 10, bottom.top + 8, "right", 14, look.screen ? FORWARD : INK, "700");
  text(ctx, "reverse: 2NO₂ → N₂O₄, dashed", bottom.right - 10, bottom.top + 28, "right", 14, look.screen ? REVERSE : INK, "700");
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = look.screen ? "#78909c" : INK;
  ctx.lineWidth = 1.2;
  for (const e of events) {
    if (e.t < t0) continue;
    const x = top.X(e.t - Math.floor(t0));
    line(ctx, x, top.top, x, bottom.bottom);
    text(ctx, e.label, x + 5, top.top + 52, "left", 12, look.screen ? GREY : INK, "700");
  }
  ctx.setLineDash([]);
}

// ---------- CE-05: the rack of cobalt chloride tubes ----------

export const RACK_W = 1000;
export const RACK_H = 380;

export const COBALT_LABELS: Record<CobaltAction | "control", string> = {
  control: "control",
  hot: "hot water",
  ice: "ice water",
  water: "+ water",
  hcl: "+ conc. HCl",
  silver: "+ AgNO₃",
  cycle: "cooled, then warmed",
};

export interface RackTube {
  key: CobaltAction | "control";
  tube: Tube;
  /** A bath to draw round it now. */
  bath: Bath;
}

export function drawRack(ctx: CanvasRenderingContext2D, tubes: RackTube[], look: Look) {
  ctx.lineJoin = "round";
  const label = look.screen ? GREY : INK;
  const gap = 130;
  const x0 = 110;
  // The rack.
  ctx.fillStyle = look.screen ? "#d7ccc8" : "#eee";
  ctx.fillRect(40, 240, 920, 26);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 240, 920, 26);
  tubes.forEach((t, i) => {
    const x = x0 + i * gap;
    if (t.bath !== "room") {
      ctx.fillStyle = look.screen ? (t.bath === "hot" ? "rgba(239, 83, 80, 0.25)" : "rgba(144, 202, 249, 0.5)") : "#f2f2f2";
      ctx.fillRect(x - 46, 120, 92, 160);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 46, 100);
      ctx.lineTo(x - 46, 280);
      ctx.lineTo(x + 46, 280);
      ctx.lineTo(x + 46, 100);
      ctx.stroke();
      text(ctx, t.bath === "hot" ? "70 °C" : "0 °C", x + 21, 112, "left", 11, label);
    }
    const w = 34;
    const top = 60;
    const h = 220;
    const liquid = 150 * Math.min(1.25, t.tube.volume / 0.005);
    ctx.fillStyle = look.screen ? cobaltColour(blueShare(t.tube)) : "#ddd";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, top + h - liquid, w, liquid, [0, 0, w / 2, w / 2]);
    ctx.fill();
    if (t.tube.agcl > 0) {
      ctx.fillStyle = "#fafafa";
      ctx.beginPath();
      ctx.roundRect(x - w / 2 + 2, top + h - 22, w - 4, 20, [0, 0, w / 2, w / 2]);
      ctx.fill();
      ctx.strokeStyle = "#9e9e9e";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, top, w, h, [0, 0, w / 2, w / 2]);
    ctx.stroke();
    text(ctx, `${i + 1}`, x, 300, "center", 18, INK, "700");
    text(ctx, COBALT_LABELS[t.key], x, 324, "center", 13, label);
    if (t.tube.agcl > 0) text(ctx, "white AgCl", x, 344, "center", 12, label);
  });
  richText(ctx, "[Co(H₂O)₆]²⁺ (pink) + 4Cl⁻ ⇌ [CoCl₄]²⁻ (blue) + 6H₂O     ΔH > 0", 500, 24, "center", 16, INK, "700");
}
