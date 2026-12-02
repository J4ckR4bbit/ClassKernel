import { describe, expect, it } from "vitest";
import {
  BOOK_TRANSFERS,
  CO_STOCK,
  LN_K_298,
  NO2_TOTAL,
  addHCl,
  addSilverNitrate,
  addWater,
  blueShare,
  cobaltColour,
  cobaltColourName,
  compress,
  kForward,
  kReverse,
  kcNO2,
  lnKCobalt,
  lnQ,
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

const K = (c: number) => c + 273;

describe("CE-02: the water-transfer model", () => {
  const steps = transfers(15);

  it("starts with 800 cm³ in A and none in B, and keeps 800 cm³ in all", () => {
    expect(steps[0]).toMatchObject({ a: 800, b: 0 });
    for (const s of steps) expect(s.a + s.b).toBeCloseTo(800, 9);
    expect(BOOK_TRANSFERS[BOOK_TRANSFERS.length - 1]).toBe(15);
  });

  it("levels off where the two transfers are equal, with the volumes not equal", () => {
    const eq = transferEquilibrium();
    const last = steps[15];
    expect(Math.abs(last.a - eq.a)).toBeLessThan(2);
    expect(last.forward).toBeCloseTo(last.reverse, 0);
    expect(eq.a).not.toBeCloseTo(eq.b, 0);
    // Tubes the same width: equal volumes.
    expect(transferEquilibrium(0.2, 0.2).a).toBeCloseTo(400, 9);
  });

  it("the forward 'rate' falls and the reverse rises, until they meet", () => {
    expect(steps[1].forward).toBeGreaterThan(steps[5].forward);
    expect(steps[1].reverse).toBeLessThan(steps[5].reverse);
  });
});

describe("CE-02: the snowball fight", () => {
  it("keeps every snowball and settles near half each side, still throwing both ways", () => {
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const rounds = snowballs(30, 12, random);
    for (const r of rounds) expect(r.reactants + r.products).toBe(60);
    const last = rounds[12];
    expect(last.products).toBeGreaterThan(20);
    expect(last.products).toBeLessThan(40);
    expect(last.forward).toBeGreaterThan(0);
    expect(last.reverse).toBeGreaterThan(0);
  });
});

describe("CE-03 / CE-04: N₂O₄ ⇌ 2NO₂", () => {
  it("Kc rises with temperature: the forward reaction is endothermic", () => {
    expect(kcNO2(298)).toBeCloseTo(4.6e-3, 12);
    expect(kcNO2(K(80))).toBeGreaterThan(kcNO2(298));
    expect(kcNO2(K(0))).toBeLessThan(kcNO2(298));
  });

  it("at equilibrium Qc = Kc and the two rates are equal", () => {
    const g = no2Equilibrium(NO2_TOTAL, 298);
    expect(qcNO2(g)).toBeCloseTo(kcNO2(298), 10);
    expect(rateForward(g, 298)).toBeCloseTo(rateReverse(g, 298), 10);
    expect(g.n2o4 + g.no2 / 2).toBeCloseTo(NO2_TOTAL, 12);
  });

  it("hot water darkens the tube (more NO₂), ice water lightens it", () => {
    const room = no2Equilibrium(NO2_TOTAL, 298).no2;
    expect(no2Equilibrium(NO2_TOTAL, K(80)).no2).toBeGreaterThan(room);
    expect(no2Equilibrium(NO2_TOTAL, K(0)).no2).toBeLessThan(room);
  });

  it("stepping in time reaches the new equilibrium, conserving the nitrogen", () => {
    let g = no2Equilibrium(NO2_TOTAL, 298);
    for (let i = 0; i < 200; i++) g = stepNO2(g, K(80), 0.05);
    const eq = no2Equilibrium(NO2_TOTAL, K(80));
    expect(g.no2).toBeCloseTo(eq.no2, 5);
    expect(g.n2o4 + g.no2 / 2).toBeCloseTo(NO2_TOTAL, 9);
  });

  it("pushing the plunger in: darker at once, then lighter as it shifts to fewer moles — still darker than before", () => {
    const start = no2Equilibrium(NO2_TOTAL, 298);
    const squeezed = compress(start, 2, 1);
    expect(squeezed.no2).toBeCloseTo(2 * start.no2, 12);
    expect(qcNO2(squeezed)).toBeGreaterThan(kcNO2(298));
    // Reverse faster than forward until it settles.
    expect(rateReverse(squeezed, 298)).toBeGreaterThan(rateForward(squeezed, 298));
    let g = squeezed;
    for (let i = 0; i < 800; i++) g = stepNO2(g, 298, 0.05);
    expect(g.no2).toBeLessThan(squeezed.no2);
    expect(g.no2).toBeGreaterThan(start.no2);
    expect(qcNO2(g)).toBeCloseTo(kcNO2(298), 6);
  });

  it("the reverse reaction's activation energy stays positive, and kr = kf / Kc", () => {
    expect(kReverse(330)).toBeCloseTo(kForward(330) / kcNO2(330), 9);
    expect(kForward(K(80)) / kForward(298)).toBeGreaterThan(kReverse(K(80)) / kReverse(298));
    expect(kReverse(K(80))).toBeGreaterThan(kReverse(298));
  });
});

describe("CE-05: cobalt chloride", () => {
  const stock = settle(CO_STOCK, 298);

  it("the stock is purple, at equilibrium at 25 °C", () => {
    expect(blueShare(stock)).toBeCloseTo(0.5, 6);
    expect(lnQ(stock)).toBeCloseTo(LN_K_298, 6);
    expect(cobaltColourName(blueShare(stock))).toBe("purple");
  });

  it("heat turns it blue, ice pink, and warming the cooled tube brings the purple back", () => {
    const hot = settle(CO_STOCK, K(70));
    const cold = settle(CO_STOCK, K(0));
    expect(cobaltColourName(blueShare(hot))).toMatch(/blu/);
    expect(cobaltColourName(blueShare(cold))).toBe("pink");
    expect(blueShare(settle(cold, 298))).toBeCloseTo(0.5, 6);
    expect(lnKCobalt(K(70))).toBeGreaterThan(LN_K_298);
  });

  it("water turns it pink, concentrated HCl blue (the common ion), silver nitrate pink", () => {
    expect(cobaltColourName(blueShare(settle(addWater(stock), 298)))).toBe("pink");
    expect(cobaltColourName(blueShare(settle(addHCl(stock), 298)))).toBe("blue");
    const ag = settle(addSilverNitrate(stock), 298);
    expect(cobaltColourName(blueShare(ag))).toBe("pink");
    expect(ag.agcl).toBeGreaterThan(0);
  });

  it("only temperature changes Kc: an addition moves Q, and the shift brings it back to the same K", () => {
    const watered = addWater(stock);
    expect(lnQ(watered)).toBeGreaterThan(LN_K_298);
    expect(lnQ(settle(watered, 298))).toBeCloseTo(LN_K_298, 6);
  });

  it("colours run from pink to blue", () => {
    expect(cobaltColour(0)).toBe("rgb(244, 143, 177)");
    expect(cobaltColour(1)).toBe("rgb(30, 70, 190)");
  });
});
