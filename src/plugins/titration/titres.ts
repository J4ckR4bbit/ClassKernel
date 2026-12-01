// A learner's titres, as in the practical book's table: a rough titration,
// then accurate ones until two agree within 0,10 cm³. Kept apart from the view
// so the rules (which titres are concordant, the average, the concentration
// from it) are tested in Node.

import { Setup } from "./chemistry";

export interface Titre {
  /** Burette readings, cm³, read to the nearest 0,05 as at the bench. */
  initial: number;
  final: number;
}

/** How closely accurate titres must agree to be concordant, cm³. */
export const CONCORDANT_WITHIN = 0.1;

/** A burette reading as a learner records it: to two decimals, the last 0 or 5. */
export function readBurette(v: number): number {
  return Math.round(v * 20) / 20;
}

export const titreVolume = (t: Titre) => Math.round((t.final - t.initial) * 100) / 100;

export interface Concordance {
  /** Indices (into the titres) of the concordant accurate titres; the rough one (index 0) is never among them. */
  concordant: number[];
  /** Their average, cm³, or null while fewer than two agree. */
  average: number | null;
}

/**
 * The largest set of accurate titres (all but the first, the rough one) that
 * lie within 0,10 cm³ of one another, and their average. Ties go to the set
 * found first (the earlier titres).
 */
export function concordance(titres: Titre[]): Concordance {
  const accurate = titres.map((t, i) => ({ i, v: titreVolume(t) })).slice(1);
  let best: number[] = [];
  for (const low of accurate) {
    const set = accurate.filter((a) => a.v >= low.v - 1e-9 && a.v <= low.v + CONCORDANT_WITHIN + 1e-9).map((a) => a.i);
    if (set.length > best.length) best = set;
  }
  if (best.length < 2) return { concordant: [], average: null };
  const average = best.reduce((sum, i) => sum + titreVolume(titres[i]), 0) / best.length;
  return { concordant: best, average };
}

/**
 * The flask's concentration from a titre, for full neutralisation:
 * n(flask) × its equivalents = n(burette) × its equivalents, so
 * c_flask = c_burette × V_titre × e_burette / (e_flask × V_flask).
 */
export function flaskConcentrationFrom(setup: Setup, titre: number): number {
  return (setup.burette.concentration * titre * setup.burette.solute.equivalents) / (setup.flask.solute.equivalents * setup.flask.volume);
}
