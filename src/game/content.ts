export const principalCast = [
  { clue: "A low male singing voice", length: 4 },
  { clue: "A performer playing a role", length: 5 },
  { clue: "A high male singing voice", length: 5 },
  { clue: "An automobile", length: 3 },
  { clue: "A plant’s flat, photosynthetic organ", length: 4 },
  { clue: "A musical indication of silence", length: 4 },
] as const;

export const understudies = [
  { label: "A", clue: "A trumpet-like brass instrument", length: 6 },
  { label: "B", clue: "A killer whale", length: 4 },
  { label: "C", clue: "Substances that neutralize acids.", length: 5 },
  { label: "D", clue: "Control a ship's direction.", length: 5 },
  { label: "E", clue: "A burst of gas and energy from the sun.", length: 5 },
  { label: "F", clue: "A cardboard container, such as for milk.", length: 6 },
] as const;

export type PairLabel = (typeof understudies)[number]["label"];
export const doorPassword = "ENCORE";

export const symbols = ["KEY", "BELL", "MOON", "CROWN", "STAR", "ROSE", "MASK"] as const;
export type TheatreSymbol = (typeof symbols)[number];
export const positionNumbers = [1, 2, 3, 4, 5, 6] as const;
export type Arrangement = readonly (TheatreSymbol | null)[];

export const sceneIds = ["dock", "library", "observatory", "theatre"] as const;
export type SceneId = (typeof sceneIds)[number];
export const sceneNames: Record<SceneId, string> = {
  dock: "Landing dock",
  library: "Library",
  observatory: "Observatory",
  theatre: "Theatre",
};

export const clueIds = ["D1", "D2", "D3", "L1", "L2", "O1", "O2", "O3", "T1", "T2"] as const;
export type ClueId = (typeof clueIds)[number];
type SymbolPair = readonly [TheatreSymbol, TheatreSymbol];
export type ClueRule =
  | { kind: "absent"; symbol: TheatreSymbol }
  | { kind: "not-at"; symbol: TheatreSymbol; position: (typeof positionNumbers)[number] }
  | { kind: "between"; middle: TheatreSymbol; ends: SymbolPair }
  | { kind: "before" | "adjacent" | "separated"; symbols: SymbolPair };

type Clue = {
  scene: SceneId;
  title: string;
  source: string;
  text: string;
  rule: ClueRule;
  material?: "plate";
};

export const clues: Record<ClueId, Clue> = {
  D1: {
    scene: "dock", title: "Arrival manifest", source: "Wooden chest",
    text: "The CROWN was cut from the performance. It is not used in the sequence.",
    rule: { kind: "absent", symbol: "CROWN" },
  },
  D2: {
    scene: "dock", title: "Keeper’s journal", source: "Beside the lantern",
    text: "The KEY is not the first cue.",
    rule: { kind: "not-at", symbol: "KEY", position: 1 },
  },
  D3: {
    scene: "dock", title: "Lantern note", source: "Lantern mounting plate",
    text: "The ROSE and the STAR must not be next to one another.",
    rule: { kind: "separated", symbols: ["ROSE", "STAR"] },
  },
  L1: {
    scene: "library", title: "Prompt book", source: "Open on the desk",
    text: "The KEY comes before the STAR.",
    rule: { kind: "before", symbols: ["KEY", "STAR"] },
  },
  L2: {
    scene: "library", title: "Cast-order card", source: "Catalogue drawer",
    text: "The KEY and the STAR are on opposite sides of the BELL. There may be other symbols in the gaps.",
    rule: { kind: "between", middle: "BELL", ends: ["KEY", "STAR"] },
  },
  O1: {
    scene: "observatory", title: "Telescope alignment note", source: "Telescope collar", material: "plate",
    text: "The MOON comes before the ROSE.",
    rule: { kind: "before", symbols: ["MOON", "ROSE"] },
  },
  O2: {
    scene: "observatory", title: "Final-cue marker", source: "Brass calibration plate", material: "plate",
    text: "The ROSE is not the final cue.",
    rule: { kind: "not-at", symbol: "ROSE", position: 6 },
  },
  O3: {
    scene: "observatory", title: "Separation card", source: "Instrument drawer",
    text: "The KEY and the ROSE must not be next to one another.",
    rule: { kind: "separated", symbols: ["KEY", "ROSE"] },
  },
  T1: {
    scene: "theatre", title: "Coupling plate", source: "Beside the curtain mechanism", material: "plate",
    text: "The BELL and the STAR occupy neighboring positions.",
    rule: { kind: "adjacent", symbols: ["BELL", "STAR"] },
  },
  T2: {
    scene: "theatre", title: "Box-keeper’s note", source: "Royal box railing",
    text: "The MOON and the ROSE must not be next to one another.",
    rule: { kind: "separated", symbols: ["MOON", "ROSE"] },
  },
};

export const mechanismPremise = "Seven emblems remain, but only six belong to the final company. Restore their order and the curtain will rise. The keeper left the final instructions among the island’s books, instruments, and backstage papers.";
export const combinationRule = "Fill all six numbered positions with different symbols. One of the seven symbols will be left out. Read the arrangement in position order, 1 through 6.";

export const hints = {
  wordplay: [
    "The two casts are connected by their letters.",
    "Rearrange each principal’s letters and add one to find an understudy.",
    "BASS can become BASES with an extra E. Keep the principals in their printed order.",
  ],
  adventure: [
    "Combine the two library notes. They establish an order for KEY, BELL, and STAR.",
    "KEY cannot be first. In that three-symbol order, KEY has only three possible positions, and so does STAR. Write those possibilities down.",
    "MOON is before ROSE but not next to it, and ROSE is not last. ROSE can therefore only be in position 3, 4, or 5.",
    "If ROSE were third, none of KEY's possible positions would work. If ROSE were fifth, none of STAR's possible positions would work.",
    "ROSE must be fourth. Its neighbor restrictions now place KEY second and STAR sixth. Use the remaining records to place MOON and BELL, then fill the last gap.",
  ],
} as const;

export type HintGroup = keyof typeof hints;

export const finaleMessage = [
  "Every journey has a destination.",
  "When you stand in the place this photograph points to, your prize awaits.",
  "Tell Howie when you discover where that is.",
] as const;
