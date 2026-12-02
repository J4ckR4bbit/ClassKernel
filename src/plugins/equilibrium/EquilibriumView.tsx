import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppPick } from "../../store/appStore";
import { savePluginFile } from "../host";
import { canvasToPng, mm } from "../png";
import { formatFixed, formatNumber } from "../numbers";
import { enterFullscreen, restoreWindow } from "../../lib/teachingWindow";
import Icon from "../../components/Icon";
import Segmented from "../../components/Segmented";
import { printCanvas, seededRandom, sizeCanvas } from "../shared/canvas";
import { NumberField } from "../shared/SimControls";
import {
  Look,
  MODEL_GRAPH_H,
  MODEL_GRAPH_W,
  MODEL_H,
  MODEL_W,
  NO2_GRAPH_H,
  NO2_GRAPH_W,
  NO2_H,
  NO2_W,
  No2Sample,
  RACK_H,
  RACK_W,
  RackTube,
  drawModelGraph,
  drawNO2,
  drawNO2Graphs,
  drawRack,
  drawSnow,
  drawWater,
} from "./drawing";
import {
  BATHS,
  BOOK_TRANSFERS,
  CO_BATHS,
  CO_STOCK,
  Gas,
  NO2_TOTAL,
  TRANSFER_START,
  TUBES,
  Tube,
  WARM_TIME,
  addHCl,
  addSilverNitrate,
  addWater,
  blueShare,
  cobaltColourName,
  compress,
  kcNO2,
  no2Equilibrium,
  qcNO2,
  rateForward,
  rateReverse,
  settle,
  snowballs,
  stepNO2,
  transferEquilibrium,
  transfers,
} from "./equilibrium";
import { Bath, COBALT_ACTIONS, CobaltAction, MAX_ROUNDS, MAX_TRANSFERS, Model, Tab, Vessel, useEquilibrium } from "./equilibriumStore";
import "../shared/sim-controls.css";
import "./equilibrium.css";

const PRINT_MM_PER_UNIT = 0.15;
const K = (celsius: number) => celsius + 273;
/** The syringe: full, and pushed in to half. */
const SYRINGE_FULL = 50;
const SYRINGE_IN = 25;
const sci = (v: number) => {
  if (v === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = v / 10 ** e;
  const sup = (n: number) => String(n).replace(/-/g, "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
  return e >= -2 && e <= 2 ? formatFixed(v, Math.max(0, 3 - e)) : `${formatFixed(m, 2)} × 10${sup(e)}`;
};

// ---------- CE-05's tubes ----------

const STOCK = settle(CO_STOCK, 298);

/** What the book's table says was done to each tube. */
const COBALT_DONE: Record<CobaltAction, string> = {
  hot: "Stood in hot water for 1 minute",
  ice: "Stood in ice water for 1 minute",
  water: "10 drops of water added",
  hcl: "5 drops of concentrated HCl added (by your teacher)",
  silver: "5 drops of silver nitrate solution added",
  cycle: "Tube 3, then warmed again",
};

const COBALT_BUTTONS: Record<Exclude<CobaltAction, "cycle">, string> = {
  hot: "stand it in hot water",
  ice: "stand it in ice water",
  water: "add 10 drops of water",
  hcl: "add 5 drops of concentrated HCl",
  silver: "add 5 drops of silver nitrate",
};

const COBALT_WHY: Record<CobaltAction, string> = {
  hot: "Heating favours the endothermic reaction, the forward reaction (ΔH > 0), which absorbs the extra heat: more blue [CoCl₄]²⁻. Kc increases.",
  ice: "Cooling favours the exothermic reaction, the reverse reaction, which releases heat: more pink [Co(H₂O)₆]²⁺. Kc decreases.",
  water: "Water is a product: adding it increases its concentration, so the reverse reaction is favoured to use some of it up — more pink. Kc is unchanged.",
  hcl: "HCl adds Cl⁻, an ion already in the equilibrium (the common-ion effect). [Cl⁻] increases, so the forward reaction is favoured to use it up — more blue. Kc is unchanged.",
  silver: "Ag⁺(aq) + Cl⁻(aq) → AgCl(s), a white precipitate: [Cl⁻] decreases, so the reverse reaction is favoured to replace it — more pink. Kc is unchanged.",
  cycle: "Cooled, it turned pink; warmed again, it is purple once more. The equilibrium shifts either way: the reaction is reversible, and at the same temperature it returns to the same equilibrium.",
};

/** A tube's equilibrium contents for an action at a stage. */
function cobaltTube(action: CobaltAction, stage: "todo" | "done" | "cooled"): { tube: Tube; bath: Bath } {
  if (stage === "todo") return { tube: STOCK, bath: "room" };
  switch (action) {
    case "hot":
      return { tube: settle(STOCK, K(CO_BATHS.hot)), bath: "hot" };
    case "ice":
      return { tube: settle(STOCK, K(CO_BATHS.ice)), bath: "ice" };
    case "water":
      return { tube: settle(addWater(STOCK), 298), bath: "room" };
    case "hcl":
      return { tube: settle(addHCl(STOCK), 298), bath: "room" };
    case "silver":
      return { tube: settle(addSilverNitrate(STOCK), 298), bath: "room" };
    case "cycle":
      return stage === "cooled" ? { tube: settle(STOCK, K(CO_BATHS.ice)), bath: "ice" } : { tube: settle(settle(STOCK, K(CO_BATHS.ice)), 298), bath: "room" };
  }
}

/** Which reaction a change favoured, from the shares of blue before and after. */
function favoured(before: number, after: number): string {
  if (Math.abs(after - before) < 0.02) return "neither (no change)";
  return after > before ? "forward (towards blue [CoCl₄]²⁻)" : "reverse (towards pink [Co(H₂O)₆]²⁺)";
}

// ---------- CE-03/04's explanations ----------

function no2Why(event: string): string {
  switch (event) {
    case "hot":
      return "Heating favours the endothermic reaction — the forward reaction, N₂O₄ → 2NO₂ (ΔH = +58 kJ·mol⁻¹) — which absorbs the extra heat. More brown NO₂ forms: the tube darkens. Kc increases with temperature for an endothermic forward reaction. Both rates increase, the forward rate more, until they are equal again.";
    case "ice":
      return "Cooling favours the exothermic reaction — the reverse reaction, 2NO₂ → N₂O₄ — which releases heat. NO₂ is used up: the tube lightens. Kc decreases. Both rates decrease, the forward rate more, until they are equal again.";
    case "room":
      return "Back at 25 °C, Kc returns to its value at 25 °C, and the mixture returns to the same equilibrium as the control: the colours match again.";
    case "in":
      return "Pushing the plunger in halves the volume: every concentration doubles at once, so the gas first looks darker — that is concentration, not a shift. The higher pressure then favours the reaction that makes fewer gas moles: the reverse reaction (2 mol NO₂ → 1 mol N₂O₄). The colour lightens, but ends darker than at the start. Kc is unchanged.";
    case "out":
      return "Pulling the plunger out doubles the volume: the concentrations halve and the gas first looks lighter. The lower pressure favours the reaction that makes more gas moles: the forward reaction (1 mol N₂O₄ → 2 mol NO₂), so the gas darkens a little again. Kc is unchanged.";
    default:
      return "";
  }
}

/**
 * Chemical equilibrium for the G12 practicals: the water-transfer and snowball
 * models (CE-02), N₂O₄ ⇌ 2NO₂ with temperature and pressure (CE-03, CE-04),
 * and cobalt chloride with heat, water, HCl and AgNO₃ (CE-05).
 */
export default function EquilibriumView() {
  const { showToast } = useAppPick("showToast");
  const s = useEquilibrium();
  const { tab, params: p, question: q } = s;
  const [classView, setClassView] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const pictureRef = useRef<HTMLCanvasElement | null>(null);
  const graphRef = useRef<HTMLCanvasElement | null>(null);
  const classViewRef = useRef(classView);
  classViewRef.current = classView;

  // ---------- CE-02's data ----------
  // The book's wide tube from A and narrow from B; "the same width" makes both wide.
  const fromA = TUBES.wide;
  const fromB = p.sameTubes ? TUBES.wide : TUBES.narrow;
  const steps = useMemo(() => transfers(s.transfersDone, fromA, fromB), [s.transfersDone, fromA, fromB]);
  const rounds = useMemo(() => snowballs(p.pupils, s.rounds, seededRandom(s.snowSeed)), [p.pupils, s.rounds, s.snowSeed]);

  // ---------- CE-03/04's gas ----------
  const gas = useRef<Gas>(no2Equilibrium(NO2_TOTAL, 298));
  const celsius = useRef(25);
  const bath = useRef<Bath>("room");
  const volume = useRef(SYRINGE_FULL);
  const clock = useRef(0);
  const samples = useRef<No2Sample[]>([]);
  const events = useRef<Array<{ t: number; label: string }>>([]);
  const [lastNo2, setLastNo2] = useState<string>("");
  const [, setTick] = useState(0);
  const readoutClock = useRef(0);

  // ---------- CE-05's shown colours (each tube eases to its new equilibrium) ----------
  const shown = useRef<Record<string, number>>({});
  const [lastCobalt, setLastCobalt] = useState<CobaltAction | null>(null);

  const rackTubes = (): RackTube[] => {
    const st = useEquilibrium.getState();
    return [{ key: "control", tube: STOCK, bath: "room" }, ...COBALT_ACTIONS.map((a): RackTube => ({ key: a, ...cobaltTube(a, st.cobalt[a]) }))];
  };

  const resetGas = useCallback(() => {
    gas.current = no2Equilibrium(NO2_TOTAL, 298);
    celsius.current = 25;
    bath.current = "room";
    volume.current = SYRINGE_FULL;
    clock.current = 0;
    samples.current = [];
    events.current = [];
    setLastNo2("");
  }, []);

  const look = (): Look => ({ screen: true, question: useEquilibrium.getState().question });

  const draw = () => {
    const st = useEquilibrium.getState();
    const fit = classViewRef.current;
    const lk = look();
    if (st.tab === "models") {
      const pic = pictureRef.current && sizeCanvas(pictureRef.current, MODEL_W, MODEL_H, fit);
      const water = st.params.model === "water";
      if (pic) {
        if (water) drawWater(pic, steps, st.params.sameTubes, lk);
        else drawSnow(pic, rounds, lk);
      }
      const gr = graphRef.current && sizeCanvas(graphRef.current, MODEL_GRAPH_W, MODEL_GRAPH_H, fit);
      if (gr) {
        if (water) drawModelGraph(gr, steps, "water", { n: Math.max(15, st.transfersDone), total: TRANSFER_START }, lk);
        else
          drawModelGraph(
            gr,
            rounds.map((r) => ({ n: r.n, a: r.reactants, b: r.products, forward: r.forward, reverse: r.reverse })),
            "snow",
            { n: Math.max(6, st.rounds), total: st.params.pupils * 2 },
            lk,
          );
      }
    } else if (st.tab === "no2") {
      const pic = pictureRef.current && sizeCanvas(pictureRef.current, NO2_W, NO2_H, fit);
      if (pic)
        drawNO2(pic, { vessel: st.params.vessel, gas: gas.current, control: no2Equilibrium(NO2_TOTAL, 298), bath: bath.current, celsius: celsius.current, volume: volume.current, time: clock.current }, lk);
      const gr = graphRef.current && sizeCanvas(graphRef.current, NO2_GRAPH_W, NO2_GRAPH_H, fit);
      if (gr) drawNO2Graphs(gr, samples.current, events.current, clock.current, lk);
    } else {
      const pic = pictureRef.current && sizeCanvas(pictureRef.current, RACK_W, RACK_H, fit);
      if (pic) {
        const tubes = rackTubes().map((t) => {
          const share = shown.current[t.key] ?? blueShare(t.tube);
          const co = t.tube.pink + t.tube.blue;
          return { ...t, tube: { ...t.tube, blue: share * co, pink: (1 - share) * co } };
        });
        drawRack(pic, tubes, lk);
      }
    }
  };

  // ---------- the animation ----------
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = useEquilibrium.getState();
      if (st.tab === "no2") {
        clock.current += dt;
        const target = BATHS[bath.current];
        celsius.current += (target - celsius.current) * (1 - Math.exp(-dt / WARM_TIME));
        const T = K(celsius.current);
        gas.current = stepNO2(gas.current, T, dt);
        const lastSample = samples.current[samples.current.length - 1];
        if (!lastSample || clock.current - lastSample.t >= 0.05) {
          samples.current.push({ t: clock.current, no2: gas.current.no2, n2o4: gas.current.n2o4, forward: rateForward(gas.current, T), reverse: rateReverse(gas.current, T) });
          if (samples.current.length > 1200) samples.current.splice(0, samples.current.length - 1200);
        }
        readoutClock.current += dt;
        if (readoutClock.current > 0.2) {
          readoutClock.current = 0;
          setTick((n) => n + 1);
        }
      } else if (st.tab === "cobalt") {
        for (const t of rackTubes()) {
          const target = blueShare(t.tube);
          const cur = shown.current[t.key] ?? target;
          shown.current[t.key] = cur + (target - cur) * (1 - Math.exp(-dt / 0.7));
        }
      }
      draw();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [steps, rounds]);

  // ---------- CE-03/04's actions ----------

  const setBath = (b: Bath) => {
    if (bath.current === b) return;
    bath.current = b;
    events.current.push({ t: clock.current, label: b === "hot" ? "into hot water" : b === "ice" ? "into ice water" : "back to 25 °C" });
    setLastNo2(b);
  };
  const plunger = (to: number) => {
    if (volume.current === to) return;
    gas.current = compress(gas.current, volume.current, to);
    volume.current = to;
    events.current.push({ t: clock.current, label: to < SYRINGE_FULL ? "plunger in" : "plunger out" });
    setLastNo2(to < SYRINGE_FULL ? "in" : "out");
  };
  const setVessel = (v: Vessel) => {
    s.setParams({ vessel: v });
    resetGas();
  };

  // ---------- CE-05's actions ----------

  const doCobalt = (a: CobaltAction) => {
    const stage = useEquilibrium.getState().cobalt[a];
    if (a === "cycle" && stage === "todo") s.setCobalt(a, "cooled");
    else s.setCobalt(a, "done");
    setLastCobalt(a);
  };

  // ---------- class view, saving ----------

  const openClassView = () => {
    setClassView(true);
    void enterFullscreen();
  };
  const closeClassView = useCallback(() => {
    setClassView(false);
    void restoreWindow();
  }, []);
  useEffect(() => {
    if (!classView) return;
    const onKey = (k: KeyboardEvent) => {
      if (k.key === "Escape") closeClassView();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [classView, closeClassView]);
  useEffect(() => () => void (classViewRef.current && restoreWindow()), []);

  const save = async (what: "picture" | "graph") => {
    setBusy(true);
    setStatus("Saving…");
    try {
      const st = useEquilibrium.getState();
      const lk: Look = { screen: false, question: st.question };
      let canvas: HTMLCanvasElement;
      let name: string;
      if (st.tab === "models") {
        const water = st.params.model === "water";
        const [W, H] = what === "picture" ? [MODEL_W, MODEL_H] : [MODEL_GRAPH_W, MODEL_GRAPH_H];
        const out = printCanvas(W, H, mm(PRINT_MM_PER_UNIT));
        canvas = out.canvas;
        if (what === "picture") {
          if (water) drawWater(out.ctx, steps, st.params.sameTubes, lk);
          else drawSnow(out.ctx, rounds, lk);
        } else if (water) drawModelGraph(out.ctx, steps, "water", { n: Math.max(15, st.transfersDone), total: TRANSFER_START }, lk);
        else
          drawModelGraph(
            out.ctx,
            rounds.map((r) => ({ n: r.n, a: r.reactants, b: r.products, forward: r.forward, reverse: r.reverse })),
            "snow",
            { n: Math.max(6, st.rounds), total: st.params.pupils * 2 },
            lk,
          );
        name = `${water ? "water_transfer" : "snowball_fight"}_${what}.png`;
      } else if (st.tab === "no2") {
        const [W, H] = what === "picture" ? [NO2_W, NO2_H] : [NO2_GRAPH_W, NO2_GRAPH_H];
        const out = printCanvas(W, H, mm(PRINT_MM_PER_UNIT));
        canvas = out.canvas;
        if (what === "picture")
          drawNO2(out.ctx, { vessel: st.params.vessel, gas: gas.current, control: no2Equilibrium(NO2_TOTAL, 298), bath: bath.current, celsius: celsius.current, volume: volume.current, time: clock.current }, lk);
        else drawNO2Graphs(out.ctx, samples.current, events.current, clock.current, lk);
        name = what === "picture" ? `no2_${st.params.vessel}.png` : "no2_concentration_and_rate_graphs.png";
      } else {
        const out = printCanvas(RACK_W, RACK_H, mm(PRINT_MM_PER_UNIT));
        canvas = out.canvas;
        drawRack(out.ctx, rackTubes(), lk);
        name = "cobalt_chloride_tubes.png";
      }
      const bytes = await canvasToPng(canvas);
      const outcome = await savePluginFile({ name, extension: "png", label: "PNG image", bytes });
      setStatus(outcome.message);
      if (outcome.ok) showToast(`Saved ${name}`);
    } catch (err) {
      console.error("Equilibrium picture save failed", err);
      setStatus(`Could not save the picture: ${err}`);
    } finally {
      setBusy(false);
    }
  };

  // ---------- controls ----------

  const questionButton = (
    <button onClick={() => s.setQuestion(!q)}>
      <Icon name={q ? "visibility" : "quiz"} size={20} /> {q ? "Show the answers" : "Question mode"}
    </button>
  );

  const topPanel = (
    <div className="panel">
      <div className="sim-seg">
        <Segmented<Tab>
          small
          label="Which practical"
          options={[
            { value: "models", label: "Models" },
            { value: "no2", label: "NO₂ ⇌ N₂O₄" },
            { value: "cobalt", label: "Cobalt chloride" },
          ]}
          value={tab}
          onChange={(v) => s.setTab(v)}
        />
      </div>
      <div className="row sim-row">
        {questionButton}
        <button onClick={openClassView} title="Fill the screen so the class can see it">
          <Icon name="co_present" size={20} /> Show to class
        </button>
      </div>
      <div className="row sim-row">
        <button className="small" disabled={busy} onClick={() => void save("picture")}>
          <Icon name="save" size={18} /> Save the picture…
        </button>
        {tab !== "cobalt" && (
          <button className="small" disabled={busy} onClick={() => void save("graph")}>
            <Icon name="save" size={18} /> Save the graphs…
          </button>
        )}
      </div>
      {status && <div className="sim-status muted">{status}</div>}
    </div>
  );

  const modelButtons =
    p.model === "water" ? (
      <div className="row sim-row">
        <button className="primary" disabled={s.transfersDone >= MAX_TRANSFERS} onClick={() => s.transfer(1)}>
          Transfer once
        </button>
        <button disabled={s.transfersDone >= 15} onClick={() => s.transfer(15 - s.transfersDone)}>
          Up to 15
        </button>
        <button disabled={s.transfersDone === 0} onClick={s.resetTransfers}>
          <Icon name="restart_alt" size={20} /> Start again
        </button>
      </div>
    ) : (
      <div className="row sim-row">
        <button className="primary" disabled={s.rounds >= MAX_ROUNDS} onClick={() => s.playRounds(1)}>
          Play a round
        </button>
        <button disabled={s.rounds >= 6} onClick={() => s.playRounds(6 - s.rounds)}>
          Up to 6
        </button>
        <button disabled={s.rounds === 0} onClick={s.resetRounds}>
          <Icon name="restart_alt" size={20} /> Start again
        </button>
      </div>
    );

  const modelControls = (
    <>
      {topPanel}
      <div className="panel">
        <h3>The model</h3>
        <div className="sim-seg">
          <Segmented<Model>
            small
            label="Model"
            options={[
              { value: "water", label: "Water transfer" },
              { value: "snow", label: "Snowball fight" },
            ]}
            value={p.model}
            onChange={(v) => s.setParams({ model: v })}
          />
        </div>
        {modelButtons}
        {p.model === "water" ? (
          <>
            <label className="sim-check">
              <input type="checkbox" checked={p.sameTubes} onChange={(e) => s.setParams({ sameTubes: e.target.checked })} />
              Both tubes the same width
            </label>
            <p className="muted sim-note">
              Each tube, dipped to the bottom, holds a column as deep as the water: it takes {p.sameTubes ? "a quarter" : "a quarter (wide) or a tenth (narrow)"} of what is in its beaker. The
              more water, the more moved — like a rate that depends on concentration.
            </p>
          </>
        ) : (
          <>
            <NumberField label="Pupils" unit="" value={p.pupils} min={10} max={40} step={1} decimals={0} slider onChange={(v) => s.setParams({ pupils: Math.round(v) })} />
            <p className="muted sim-note">Each pupil starts with two snowballs on the reactant side. In a round, each snowball on a side has the same chance of being thrown over the line, so the side with more throws more.</p>
          </>
        )}
      </div>
    </>
  );

  const no2Controls = (
    <>
      {topPanel}
      <div className="panel">
        <h3>N₂O₄(g) ⇌ 2NO₂(g)   ΔH = +58 kJ·mol⁻¹</h3>
        <div className="sim-seg">
          <Segmented<Vessel>
            small
            label="Vessel"
            options={[
              { value: "tube", label: "Sealed tube (temperature)" },
              { value: "syringe", label: "Syringe (pressure)" },
            ]}
            value={p.vessel}
            onChange={setVessel}
          />
        </div>
        {p.vessel === "tube" ? (
          <div className="row sim-row">
            <button className={bath.current === "hot" ? "primary" : ""} onClick={() => setBath("hot")}>
              Hot water (80 °C)
            </button>
            <button className={bath.current === "ice" ? "primary" : ""} onClick={() => setBath("ice")}>
              Ice water (0 °C)
            </button>
            <button className={bath.current === "room" ? "primary" : ""} onClick={() => setBath("room")}>
              Back to 25 °C
            </button>
          </div>
        ) : (
          <div className="row sim-row">
            <button className="primary" disabled={volume.current === SYRINGE_IN} onClick={() => plunger(SYRINGE_IN)}>
              Push the plunger in
            </button>
            <button className="primary" disabled={volume.current === SYRINGE_FULL} onClick={() => plunger(SYRINGE_FULL)}>
              Pull it out
            </button>
          </div>
        )}
        <div className="row sim-row">
          <button onClick={resetGas}>
            <Icon name="restart_alt" size={20} /> Start again
          </button>
        </div>
        <p className="muted sim-note">
          {p.vessel === "tube"
            ? "Three sealed tubes hold the same mixture: the control stays at room temperature; the other goes into the hot or the ice water."
            : "The syringe is sealed at the nozzle, so pushing the plunger in squeezes the same gas into half the volume, at 25 °C."}
        </p>
      </div>
    </>
  );

  const cobaltControls = (
    <>
      {topPanel}
      <div className="panel">
        <h3>The tubes</h3>
        <p className="muted sim-note">Tube 1 is the control. Do each of the others, and compare it with tube 1.</p>
        <div className="eq-actions">
          {COBALT_ACTIONS.map((a, i) => {
            const stage = s.cobalt[a];
            const label =
              a === "cycle" ? (stage === "todo" ? "Tube 7: cool it in ice water" : stage === "cooled" ? "Tube 7: warm it again" : "Tube 7: done") : `Tube ${i + 2}: ${COBALT_BUTTONS[a]}`;
            return (
              <button key={a} className={stage === "done" ? "" : "primary"} disabled={stage === "done"} onClick={() => doCobalt(a)}>
                {label}
              </button>
            );
          })}
        </div>
        <div className="row sim-row">
          <button onClick={() => {
            s.resetCobalt();
            setLastCobalt(null);
          }}>
            <Icon name="restart_alt" size={20} /> Fresh tubes
          </button>
        </div>
      </div>
    </>
  );

  // ---------- readouts and notes ----------

  const hidden = "?";
  const T = K(celsius.current);
  const kc = kcNO2(T);
  const qc = qcNO2(gas.current);
  const no2Readouts = (
    <div className="sim-readouts">
      <div className="sim-readout">
        <span className="sim-readout-label">Temperature</span>
        <span className="sim-readout-value">{formatFixed(celsius.current, 0)} °C</span>
      </div>
      <div className="sim-readout">
        <span className="sim-readout-label">[NO₂]</span>
        <span className="sim-readout-value">{q ? hidden : `${formatFixed(gas.current.no2, 4)} mol·dm⁻³`}</span>
      </div>
      <div className="sim-readout">
        <span className="sim-readout-label">[N₂O₄]</span>
        <span className="sim-readout-value">{q ? hidden : `${formatFixed(gas.current.n2o4, 4)} mol·dm⁻³`}</span>
      </div>
      <div className="sim-readout">
        <span className="sim-readout-label">Kc</span>
        <span className="sim-readout-value">{q ? hidden : sci(kc)}</span>
      </div>
      <div className="sim-readout">
        <span className="sim-readout-label">Qc</span>
        <span className="sim-readout-value">{q ? hidden : sci(qc)}</span>
      </div>
    </div>
  );

  const qcStatus = Math.abs(qc - kc) / kc < 0.02 ? "Qc = Kc: at equilibrium, the forward and reverse rates are equal." : qc > kc ? "Qc > Kc: the reverse reaction is faster until Qc = Kc." : "Qc < Kc: the forward reaction is faster until Qc = Kc.";

  const modelTable =
    p.model === "water" ? (
      <div className="table-scroll">
        <table className="data eq-table">
          <tbody>
            <tr>
              <th>Transfer</th>
              {BOOK_TRANSFERS.map((n) => (
                <td key={n} className="eq-num">
                  {n}
                </td>
              ))}
            </tr>
            {(["a", "b"] as const).map((k) => (
              <tr key={k}>
                <th>Volume in {k.toUpperCase()} (cm³)</th>
                {BOOK_TRANSFERS.map((n) => (
                  <td key={n} className="eq-num">
                    {n <= s.transfersDone ? formatNumber(steps[n][k], 0) : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="table-scroll">
        <table className="data eq-table">
          <tbody>
            <tr>
              <th>Round</th>
              {rounds.map((r) => (
                <td key={r.n} className="eq-num">
                  {r.n}
                </td>
              ))}
            </tr>
            <tr>
              <th>Snowballs on the reactant side</th>
              {rounds.map((r) => (
                <td key={r.n} className="eq-num">
                  {r.reactants}
                </td>
              ))}
            </tr>
            <tr>
              <th>Snowballs on the product side</th>
              {rounds.map((r) => (
                <td key={r.n} className="eq-num">
                  {r.products}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    );

  const eqWater = transferEquilibrium(fromA, fromB);
  const modelNotes = (
    <>
      <h3>Results</h3>
      {modelTable}
      {!q && (
        <>
          <h3 style={{ marginTop: 14 }}>What it shows</h3>
          <dl className="sim-steps">
            <dt>Eventually</dt>
            <dd>
              {p.model === "water"
                ? `The volumes stop changing — at about ${formatNumber(eqWater.a, 0)} cm³ in A and ${formatNumber(eqWater.b, 0)} cm³ in B. They are ${p.sameTubes ? "equal here, because the tubes are the same width; with different tubes they are not" : "not equal: equilibrium does not mean equal amounts"}.`
                : "The numbers on each side stop changing, apart from a little scatter from round to round. They need not be equal."}
            </dd>
            <dt>Still moving</dt>
            <dd>
              {p.model === "water"
                ? "Water is still transferred both ways, but A → B now equals B → A: the forward and reverse rates are equal."
                : "Snowballs are still thrown both ways, the same number each way per round: the forward and reverse rates are equal."}
            </dd>
            <dt>Dynamic equilibrium</dt>
            <dd>A dynamic equilibrium is reached in a closed system when the rate of the forward reaction equals the rate of the reverse reaction: the concentrations of the reactants and products then stay constant.</dd>
            <dt>The model</dt>
            <dd>
              {p.model === "water"
                ? "The volume in each beaker stands for a concentration; the volume moved in a transfer, for the rate of a reaction. More water, more moved: a higher concentration, a faster rate."
                : "The snowballs on a side stand for a concentration; the snowballs thrown in a round, for a rate. A side with more snowballs throws more, because each pupil can pick one up sooner."}
            </dd>
          </dl>
        </>
      )}
    </>
  );

  const no2Notes = (
    <>
      <p className="sim-now">{q ? "Question mode: explain what happens before showing the answers." : qcStatus}</p>
      {!q && lastNo2 && (
        <>
          <h3>Why</h3>
          <p className="eq-explain">{no2Why(lastNo2)}</p>
        </>
      )}
      <h3 style={{ marginTop: 14 }}>Exam points</h3>
      <dl className="sim-steps">
        <dt>Le Chatelier</dt>
        <dd>When the equilibrium in a closed system is disturbed, the system will reinstate a new equilibrium by favouring the reaction that will oppose the disturbance.</dd>
        <dt>Kc</dt>
        <dd>Only temperature changes Kc. For an endothermic forward reaction Kc increases with temperature; a change in pressure or concentration shifts the position of equilibrium but leaves Kc the same.</dd>
        <dt>Pressure</dt>
        <dd>Increasing the pressure favours the reaction that produces fewer moles of gas. For H₂(g) + I₂(g) ⇌ 2HI(g) the moles of gas are equal on both sides, so pressure has no effect on the position of equilibrium.</dd>
        <dt>Rate–time graphs</dt>
        <dd>A temperature change moves both rates the same way (up for heating), the rate of the endothermic reaction more. A sudden pressure change makes both jump at once, then they come together again.</dd>
      </dl>
    </>
  );

  const rows = COBALT_ACTIONS.map((a, i) => {
    const { tube } = cobaltTube(a, s.cobalt[a]);
    const before = blueShare(STOCK);
    const after = blueShare(tube);
    return { a, n: i + 2, stage: s.cobalt[a], before, after };
  });
  const cobaltNotes = (
    <>
      <h3>Results</h3>
      <div className="table-scroll">
        <table className="data eq-table eq-cobalt">
          <thead>
            <tr>
              <th>Tube</th>
              <th>What is done</th>
              <th>Colour change</th>
              <th>Which reaction is favoured?</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>Control</td>
              <td>— (purple)</td>
              <td>—</td>
            </tr>
            {rows.map((r) => (
              <tr key={r.a}>
                <td>{r.n}</td>
                <td>{COBALT_DONE[r.a]}</td>
                <td>{r.stage === "todo" ? "" : r.stage === "cooled" ? `purple → ${cobaltColourName(r.after)} (now warm it)` : r.a === "cycle" ? `purple → pink → ${cobaltColourName(r.after)}` : `purple → ${cobaltColourName(r.after)}`}</td>
                <td>{r.stage === "done" ? (q ? "?" : r.a === "cycle" ? "reverse, then forward" : favoured(r.before, r.after)) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!q && lastCobalt && (
        <>
          <h3 style={{ marginTop: 14 }}>Why — tube {COBALT_ACTIONS.indexOf(lastCobalt) + 2}</h3>
          <p className="eq-explain">{s.cobalt[lastCobalt] === "cooled" ? COBALT_WHY.ice : COBALT_WHY[lastCobalt]}</p>
        </>
      )}
      <h3 style={{ marginTop: 14 }}>Exam points</h3>
      <dl className="sim-steps">
        <dt>The control</dt>
        <dd>Every tube is compared with tube 1, kept as it was: the only difference is the change made.</dd>
        <dt>Common ion</dt>
        <dd>Concentrated HCl and the equilibrium share the Cl⁻ ion: adding it shifts the equilibrium forward — the common-ion effect.</dd>
        <dt>Kc</dt>
        <dd>Only the temperature changes Kc: heating (tube 2) increases it, cooling (tube 3) decreases it. Water, HCl and AgNO₃ shift the position of equilibrium but leave Kc unchanged.</dd>
      </dl>
    </>
  );

  // ---------- the board ----------

  const board = (
    <div className={`sim-board ${classView ? "class-view" : ""} eq-board-${tab}`}>
      <div className={`sim-canvas-box ${tab === "cobalt" ? "sim-wide" : ""}`}>
        <canvas ref={pictureRef} className="sim-canvas sim-picture" role="img" aria-label={tab === "models" ? "The model of a dynamic equilibrium" : tab === "no2" ? "NO₂ and N₂O₄ in a tube or syringe" : "Seven tubes of cobalt chloride in a rack"} />
      </div>
      {tab !== "cobalt" && (
        <div className="sim-canvas-box">
          <canvas ref={graphRef} className="sim-canvas" role="img" aria-label={tab === "models" ? "Amounts and rates against time" : "Concentration and rate against time"} />
        </div>
      )}
      {tab === "no2" && no2Readouts}
      {classView && (
        <div className="sim-class-bar">
          {tab === "models" && (p.model === "water" ? <button className="primary" onClick={() => s.transfer(1)}>Transfer once</button> : <button className="primary" onClick={() => s.playRounds(1)}>Play a round</button>)}
          {tab === "no2" && p.vessel === "tube" && (
            <>
              <button onClick={() => setBath("hot")}>Hot water</button>
              <button onClick={() => setBath("ice")}>Ice water</button>
              <button onClick={() => setBath("room")}>25 °C</button>
            </>
          )}
          {tab === "no2" && p.vessel === "syringe" && (
            <>
              <button onClick={() => plunger(SYRINGE_IN)}>Push in</button>
              <button onClick={() => plunger(SYRINGE_FULL)}>Pull out</button>
            </>
          )}
          {questionButton}
          <button onClick={closeClassView} title="Back to the controls (Esc)" aria-label="Back to the controls">
            <Icon name="close" size={20} /> Close
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className={`sim-tool equilibrium ${classView ? "class-view" : ""}`}>
      {!classView && <div className="sim-controls">{tab === "models" ? modelControls : tab === "no2" ? no2Controls : cobaltControls}</div>}
      <div className="sim-main">
        {board}
        {!classView && <div className="panel sim-notes">{tab === "models" ? modelNotes : tab === "no2" ? no2Notes : cobaltNotes}</div>}
      </div>
    </div>
  );
}
