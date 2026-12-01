import { describe, expect, it } from "vitest";
import { soluteById } from "./chemistry";
import { concordance, flaskConcentrationFrom, readBurette, titreVolume } from "./titres";
import { useTitration } from "./titrationStore";

const T = (initial: number, final: number) => ({ initial, final });

describe("concordant titres", () => {
  it("leaves out the rough titre and averages the accurate ones that agree within 0,10 cm³", () => {
    // The skills-practice question: rough 25,40; then 24,65, 24,40 and 24,45 cm³.
    const titres = [T(0, 25.4), T(0.5, 25.15), T(0.2, 24.6), T(1, 25.45)];
    expect(titres.map(titreVolume)).toEqual([25.4, 24.65, 24.4, 24.45]);
    const c = concordance(titres);
    expect(c.concordant).toEqual([2, 3]);
    expect(c.average).toBeCloseTo(24.425, 9);
  });

  it("needs two accurate titres that agree; the rough one never counts", () => {
    expect(concordance([T(0, 24.4)]).average).toBeNull();
    expect(concordance([T(0, 24.4), T(0, 24.45)]).average).toBeNull();
    expect(concordance([T(0, 24.4), T(0, 24.45), T(0, 24.8)]).average).toBeNull();
    expect(concordance([T(0, 30), T(0, 24.45), T(0, 24.55)]).concordant).toEqual([1, 2]);
    // Exactly 0,10 apart still agrees.
    expect(concordance([T(0, 30), T(0.1, 24.5), T(0.05, 24.55)]).average).toBeCloseTo(24.45, 9);
  });

  it("reads the burette to two decimals ending in 0 or 5", () => {
    expect(readBurette(24.37)).toBe(24.35);
    expect(readBurette(24.38)).toBe(24.4);
    expect(readBurette(0)).toBe(0);
  });

  it("works the flask's concentration out from the titre, with the mole ratio", () => {
    const naoh = soluteById("naoh");
    const h2so4 = soluteById("h2so4");
    // 25,0 cm³ of NaOH against 0,100 mol·dm⁻³ H₂SO₄, titre 12,30 cm³: c(NaOH) = 0,0984 mol·dm⁻³.
    const setup = { burette: { solute: h2so4, concentration: 0.1 }, flask: { solute: naoh, concentration: 0.1, volume: 25 } };
    expect(flaskConcentrationFrom(setup, 12.3)).toBeCloseTo(0.0984, 9);
    const hcl = soluteById("hcl");
    expect(flaskConcentrationFrom({ burette: { solute: hcl, concentration: 0.1 }, flask: { solute: naoh, concentration: 0.1, volume: 25 } }, 25)).toBeCloseTo(0.1, 12);
  });
});

describe("recording titres in the store", () => {
  it("records the readings, and the next titration refills near zero with a fresh flask", () => {
    const st = useTitration.getState();
    st.clearTitres();
    st.reset();
    st.add(24.37);
    st.recordTitre();
    let s = useTitration.getState();
    expect(s.titres).toEqual([{ initial: 0, final: 24.35 }]);
    s.nextTitration();
    s = useTitration.getState();
    expect(s.added).toBe(0);
    expect(s.startReading).toBeGreaterThanOrEqual(0);
    expect(s.startReading).toBeLessThanOrEqual(1.5);
    expect(Math.round(s.startReading * 20)).toBeCloseTo(s.startReading * 20, 9);
    // The burette still runs dry at 50 cm³.
    s.add(60);
    expect(useTitration.getState().added).toBeCloseTo(50 - s.startReading, 9);
    useTitration.getState().reset();
    useTitration.getState().clearTitres();
  });
});
