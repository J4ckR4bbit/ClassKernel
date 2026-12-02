// The equilibrium tool's set-up, kept outside the view so leaving the screen
// doesn't lose the transfers, the rounds or the tubes done. This computer
// remembers the choices (localStorage); the results last until the app closes.

import { create } from "zustand";

export type Tab = "models" | "no2" | "cobalt";
export type Model = "water" | "snow";
export type Vessel = "tube" | "syringe";
export type Bath = "hot" | "room" | "ice";
/** What is done to each of CE-05's tubes 2–7 (tube 1 is the control). */
export type CobaltAction = "hot" | "ice" | "water" | "hcl" | "silver" | "cycle";
export const COBALT_ACTIONS: CobaltAction[] = ["hot", "ice", "water", "hcl", "silver", "cycle"];

export interface EquilibriumParams {
  model: Model;
  /** The water-transfer tubes: the book's wide-and-narrow, or both the same. */
  sameTubes: boolean;
  pupils: number;
  vessel: Vessel;
}

export const DEFAULT_PARAMS: EquilibriumParams = { model: "water", sameTubes: false, pupils: 30, vessel: "tube" };

const PARAMS_KEY = "classkernel.equilibrium.params";

function loadParams(): EquilibriumParams {
  try {
    const saved = JSON.parse(localStorage.getItem(PARAMS_KEY) ?? "{}") as Partial<EquilibriumParams>;
    const out = { ...DEFAULT_PARAMS };
    if (saved.model === "water" || saved.model === "snow") out.model = saved.model;
    if (typeof saved.sameTubes === "boolean") out.sameTubes = saved.sameTubes;
    if (typeof saved.pupils === "number" && Number.isFinite(saved.pupils)) out.pupils = Math.min(40, Math.max(10, Math.round(saved.pupils)));
    if (saved.vessel === "tube" || saved.vessel === "syringe") out.vessel = saved.vessel;
    return out;
  } catch {
    return { ...DEFAULT_PARAMS };
  }
}

/** How far each cobalt tube has got: not yet done, done, or (tube 7) cooled and waiting to be warmed. */
export type CobaltStage = "todo" | "done" | "cooled";

export interface EquilibriumState {
  tab: Tab;
  params: EquilibriumParams;
  question: boolean;
  /** CE-02: how many transfers made; how many snowball rounds played, and the class's seed. */
  transfersDone: number;
  rounds: number;
  snowSeed: number;
  /** CE-05: each tube's stage, by action. */
  cobalt: Record<CobaltAction, CobaltStage>;

  setTab(tab: Tab): void;
  setParams(patch: Partial<EquilibriumParams>): void;
  setQuestion(on: boolean): void;
  transfer(count?: number): void;
  resetTransfers(): void;
  playRounds(count?: number): void;
  resetRounds(): void;
  setCobalt(action: CobaltAction, stage: CobaltStage): void;
  resetCobalt(): void;
}

export const MAX_TRANSFERS = 20;
export const MAX_ROUNDS = 12;

const freshCobalt = (): Record<CobaltAction, CobaltStage> => ({ hot: "todo", ice: "todo", water: "todo", hcl: "todo", silver: "todo", cycle: "todo" });

export const useEquilibrium = create<EquilibriumState>((set, get) => ({
  tab: "models",
  params: loadParams(),
  question: false,
  transfersDone: 0,
  rounds: 0,
  snowSeed: 1 + Math.floor(Math.random() * 1e6),
  cobalt: freshCobalt(),

  setTab: (tab) => set({ tab }),
  setParams: (patch) => {
    const before = get().params;
    const params = { ...before, ...patch };
    // A different tube or class starts the model again.
    const restart = params.sameTubes !== before.sameTubes || params.pupils !== before.pupils;
    set({ params, ...(restart ? { transfersDone: 0, rounds: 0 } : {}) });
  },
  setQuestion: (on) => set({ question: on }),
  transfer: (count = 1) => set({ transfersDone: Math.min(MAX_TRANSFERS, get().transfersDone + count) }),
  resetTransfers: () => set({ transfersDone: 0 }),
  playRounds: (count = 1) => set({ rounds: Math.min(MAX_ROUNDS, get().rounds + count) }),
  resetRounds: () => set({ rounds: 0, snowSeed: 1 + Math.floor(Math.random() * 1e6) }),
  setCobalt: (action, stage) => set({ cobalt: { ...get().cobalt, [action]: stage } }),
  resetCobalt: () => set({ cobalt: freshCobalt() }),
}));

useEquilibrium.subscribe((s, before) => {
  if (s.params === before.params) return;
  try {
    localStorage.setItem(PARAMS_KEY, JSON.stringify(s.params));
  } catch {
    // Not remembered on this computer; it still works until the app closes.
  }
});
