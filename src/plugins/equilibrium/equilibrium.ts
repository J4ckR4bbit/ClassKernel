// Chemical equilibrium for the G12 practicals: the water-transfer and
// snowball models of a dynamic equilibrium (CE-02), N₂O₄ ⇌ 2NO₂ with
// temperature and pressure (CE-03, CE-04), and the cobalt chloride
// equilibrium with heat, water, HCl and AgNO₃ (CE-05).
//
// Each is worked from its equilibrium constant, so Le Chatelier's principle
// falls out of the arithmetic rather than being written in: change a
// concentration and Q no longer equals K, change the temperature and K itself
// moves (van 't Hoff), and the mixture shifts until Q = K again.

export const R = 8.314;

// ---------- CE-02: models of a dynamic equilibrium ----------

/** The water-transfer model: what each tube takes from its beaker, as a fraction of the water in it. */
export const TUBES = { wide: 0.25, narrow: 0.1 };
export const TRANSFER_START = 800;
/** The transfers the practical book's table asks for. */
export const BOOK_TRANSFERS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15];

export interface TransferStep {
  n: number;
  a: number;
  b: number;
  /** Water moved A → B and B → A in the transfer that led here, cm³. */
  forward: number;
  reverse: number;
}

/**
 * Transfer water `count` times. A tube dipped to the bottom holds a column as
 * deep as the water, so it takes a fixed fraction of what is in the beaker:
 * the "rate" each way is proportional to the "concentration".
 */
export function transfers(count: number, fromA = TUBES.wide, fromB = TUBES.narrow, start = TRANSFER_START): TransferStep[] {
  const out: TransferStep[] = [{ n: 0, a: start, b: 0, forward: 0, reverse: 0 }];
  let a = start;
  let b = 0;
  for (let n = 1; n <= count; n++) {
    const forward = fromA * a;
    const reverse = fromB * b;
    a += reverse - forward;
    b += forward - reverse;
    out.push({ n, a, b, forward, reverse });
  }
  return out;
}

/** Where the water settles: fromA × A = fromB × B, so A : B = fromB : fromA. */
export function transferEquilibrium(fromA = TUBES.wide, fromB = TUBES.narrow, start = TRANSFER_START): { a: number; b: number } {
  const a = (start * fromB) / (fromA + fromB);
  return { a, b: start - a };
}

/** The snowball fight: the share of a side's snowballs thrown each round. A side with more snowballs throws more. */
export const THROW_SHARE = 0.3;

export interface SnowRound {
  n: number;
  reactants: number;
  products: number;
  forward: number;
  reverse: number;
}

/**
 * Rounds of the snowball fight. Each snowball on a side is thrown in a round
 * with probability `share`; `random` gives the scatter of a real class.
 */
export function snowballs(pupils: number, rounds: number, random: () => number, share = THROW_SHARE): SnowRound[] {
  let reactants = pupils * 2;
  let products = 0;
  const out: SnowRound[] = [{ n: 0, reactants, products, forward: 0, reverse: 0 }];
  const thrown = (k: number) => {
    let t = 0;
    for (let i = 0; i < k; i++) if (random() < share) t++;
    return t;
  };
  for (let n = 1; n <= rounds; n++) {
    const forward = thrown(reactants);
    const reverse = thrown(products);
    reactants += reverse - forward;
    products += forward - reverse;
    out.push({ n, reactants, products, forward, reverse });
  }
  return out;
}

// ---------- CE-03 / CE-04: N₂O₄(g) ⇌ 2NO₂(g), ΔH = +58 kJ·mol⁻¹ ----------

/** ΔH for the forward reaction, J·mol⁻¹, as the practical book gives it. */
export const NO2_DH = 58_000;
/** Kc at 25 °C, mol·dm⁻³ (the usual textbook value, 4,6 × 10⁻³). */
export const NO2_KC_298 = 4.6e-3;
/**
 * Activation energy of the forward reaction, J·mol⁻¹; the reverse's is
 * Ea − ΔH = 10 kJ·mol⁻¹. Both rate constants rise with temperature, the
 * endothermic (forward) one far more — the rate–time graph's jump.
 */
export const NO2_EA = 68_000;
/**
 * The forward rate constant at 25 °C, s⁻¹. The real reaction settles in a
 * fraction of a millisecond; this one is slowed down to a few seconds so the
 * shift can be watched.
 */
export const NO2_KF_298 = 0.03;

/** Kc at temperature T (K), by van 't Hoff: an endothermic forward reaction has K rising with T. */
export function kcNO2(T: number): number {
  return NO2_KC_298 * Math.exp((-NO2_DH / R) * (1 / T - 1 / 298));
}

export function kForward(T: number): number {
  return NO2_KF_298 * Math.exp((-NO2_EA / R) * (1 / T - 1 / 298));
}

/** The reverse rate constant, dm³·mol⁻¹·s⁻¹: at equilibrium kf[N₂O₄] = kr[NO₂]², so kr = kf / Kc. */
export function kReverse(T: number): number {
  return kForward(T) / kcNO2(T);
}

export interface Gas {
  /** Concentrations, mol·dm⁻³. */
  n2o4: number;
  no2: number;
}

/** The mixture made from `total` mol·dm⁻³ of N₂O₄ (all of it, before any splits) at equilibrium at T. */
export function no2Equilibrium(total: number, T: number): Gas {
  // (2x)² / (total − x) = Kc  →  4x² + Kc·x − Kc·total = 0.
  const K = kcNO2(T);
  const x = (-K + Math.sqrt(K * K + 16 * K * total)) / 8;
  return { n2o4: total - x, no2: 2 * x };
}

export const qcNO2 = (g: Gas) => (g.no2 * g.no2) / g.n2o4;
export const rateForward = (g: Gas, T: number) => kForward(T) * g.n2o4;
export const rateReverse = (g: Gas, T: number) => kReverse(T) * g.no2 * g.no2;

/** Move the mixture on by dt seconds at temperature T, in small steps. */
export function stepNO2(g: Gas, T: number, dt: number): Gas {
  let { n2o4, no2 } = g;
  const steps = Math.max(1, Math.ceil(dt / 0.004));
  const h = dt / steps;
  const kf = kForward(T);
  const kr = kReverse(T);
  for (let i = 0; i < steps; i++) {
    const net = kf * n2o4 - kr * no2 * no2;
    n2o4 -= net * h;
    no2 += 2 * net * h;
  }
  return { n2o4: Math.max(0, n2o4), no2: Math.max(0, no2) };
}

/** Squeeze or let out the syringe: the same molecules in a new volume, so every concentration scales at once. */
export function compress(g: Gas, oldVolume: number, newVolume: number): Gas {
  const k = oldVolume / newVolume;
  return { n2o4: g.n2o4 * k, no2: g.no2 * k };
}

/** How the tube's gas starts: 0,040 mol·dm⁻³ of N₂O₄ before any splits, at 25 °C. */
export const NO2_TOTAL = 0.04;

/** The water baths of CE-03, °C. */
export const BATHS = { hot: 80, room: 25, ice: 0 };
/** How quickly the tube's gas takes the bath's temperature, s: quick, so the rates jump as the exam's graphs draw them. */
export const WARM_TIME = 0.25;

// ---------- CE-05: [Co(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CoCl₄]²⁻ + 6H₂O, ΔH > 0 ----------

/**
 * One test tube's contents, in mol: the cobalt as each complex, the free Cl⁻,
 * the water (it is a product in ethanol, so it counts in Kc) and the volume, dm³.
 */
export interface Tube {
  pink: number;
  blue: number;
  chloride: number;
  water: number;
  volume: number;
  /** AgCl precipitated, mol (white solid at the bottom). */
  agcl: number;
}

/** The forward reaction's ΔH, J·mol⁻¹: positive (the book gives only ΔH > 0); the size is illustrative. */
export const CO_DH = 60_000;

/**
 * A 5 cm³ tube of the purple stock at 25 °C: 0,01 mol·dm⁻³ of cobalt, half as
 * each complex, in 0,05 mol·dm⁻³ Cl⁻ and 10 mol·dm⁻³ water.
 */
export const CO_STOCK: Tube = { pink: 2.5e-5, blue: 2.5e-5, chloride: 2.5e-4, water: 0.05, volume: 0.005, agcl: 0 };

export const conc = (n: number, t: Tube) => n / t.volume;

/** Qc = [CoCl₄²⁻][H₂O]⁶ / ([Co(H₂O)₆²⁺][Cl⁻]⁴), worked in logarithms (the powers are large). */
export function lnQ(t: Tube): number {
  return Math.log(conc(t.blue, t)) + 6 * Math.log(conc(t.water, t)) - Math.log(conc(t.pink, t)) - 4 * Math.log(conc(t.chloride, t));
}

/** ln Kc at 25 °C, from the stock (it was made at equilibrium). */
export const LN_K_298 = lnQ(CO_STOCK);

/** ln Kc at T (K): endothermic, so Kc rises on heating. */
export function lnKCobalt(T: number): number {
  return LN_K_298 - (CO_DH / R) * (1 / T - 1 / 298);
}

/**
 * The tube at equilibrium at T: shift ξ mol of pink to blue (negative: blue to
 * pink) until Q = K. Q rises steadily with ξ, so a bisection finds it.
 */
export function settle(t: Tube, T: number): Tube {
  const target = lnKCobalt(T);
  const at = (xi: number): Tube => ({ ...t, pink: t.pink - xi, blue: t.blue + xi, chloride: t.chloride - 4 * xi, water: t.water + 6 * xi });
  let lo = -Math.min(t.blue, t.water / 6) * (1 - 1e-12);
  let hi = Math.min(t.pink, t.chloride / 4) * (1 - 1e-12);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (lnQ(at(mid)) < target) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2);
}

/** The share of the cobalt as blue [CoCl₄]²⁻. */
export const blueShare = (t: Tube) => t.blue / (t.pink + t.blue);

/** One drop, dm³. */
export const DROP = 5e-5;

/** 10 drops of water: 0,50 cm³, 0,028 mol of H₂O. */
export function addWater(t: Tube, drops = 10): Tube {
  const v = drops * DROP;
  return { ...t, water: t.water + (v * 1000) / 18, volume: t.volume + v };
}

/**
 * Drops of concentrated (about 12 mol·dm⁻³) hydrochloric acid: Cl⁻ — the
 * common ion — and the acid's own water (it is about 63 % water by mass).
 */
export function addHCl(t: Tube, drops = 5): Tube {
  const v = drops * DROP;
  return { ...t, chloride: t.chloride + v * 12, water: t.water + (v * 1180 * 0.63) / 18, volume: t.volume + v };
}

/**
 * Drops of 1 mol·dm⁻³ silver nitrate: Ag⁺ + Cl⁻ → AgCl(s), taking free Cl⁻
 * out of the solution, and the solution's water with it.
 */
export function addSilverNitrate(t: Tube, drops = 5): Tube {
  const v = drops * DROP;
  const ag = v * 1;
  const taken = Math.min(ag, t.chloride * 0.999);
  return { ...t, chloride: t.chloride - taken, agcl: t.agcl + taken, water: t.water + (v * 1000) / 18, volume: t.volume + v };
}

/** The bath temperatures of CE-05, °C. */
export const CO_BATHS = { hot: 70, room: 25, ice: 0 };

/** A colour between pink and blue for the share of blue, mixed as light through the tube. */
export function cobaltColour(share: number): string {
  const pink = [244, 143, 177];
  const blue = [30, 70, 190];
  const k = Math.max(0, Math.min(1, share));
  const c = pink.map((p, i) => Math.round(p + (blue[i] - p) * k));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** The colour a learner would write down for that share. */
export function cobaltColourName(share: number): string {
  return share < 0.25 ? "pink" : share < 0.38 ? "pinkish purple" : share < 0.62 ? "purple" : share < 0.8 ? "bluish purple" : "blue";
}
