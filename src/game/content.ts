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
  { label: "C", clue: "The foundations of something", length: 5 },
  { label: "D", clue: "To guide a vehicle", length: 5 },
  { label: "E", clue: "A sudden worsening of a medical condition", length: 5 },
  { label: "F", clue: "A cardboard container", length: 6 },
] as const;

export type PairLabel = (typeof understudies)[number]["label"];
export const doorPassword = "ENCORE";

export const symbols = ["KEY", "BELL", "MOON", "CROWN", "STAR", "ROSE"] as const;
export type TheatreSymbol = (typeof symbols)[number];
export type DialSequence = readonly [TheatreSymbol, TheatreSymbol, TheatreSymbol, TheatreSymbol];
export const initialDials: DialSequence = ["MOON", "CROWN", "BELL", "KEY"];

export const sceneIds = ["dock", "library", "observatory", "theatre"] as const;
export type SceneId = (typeof sceneIds)[number];
export const sceneNames: Record<SceneId, string> = {
  dock: "Landing dock",
  library: "Library",
  observatory: "Observatory",
  theatre: "Theatre",
};

export const recordIds = ["I", "II", "III", "IV"] as const;
export type RecordId = (typeof recordIds)[number];
export type Experiment = {
  id: RecordId;
  scene: SceneId;
  attempt: DialSequence;
  green: number;
  amber: number;
};

export const experiments: Record<RecordId, Experiment> = {
  I: { id: "I", scene: "dock", attempt: ["KEY", "BELL", "MOON", "CROWN"], green: 2, amber: 0 },
  II: { id: "II", scene: "library", attempt: ["CROWN", "STAR", "ROSE", "BELL"], green: 0, amber: 3 },
  III: { id: "III", scene: "observatory", attempt: ["BELL", "STAR", "CROWN", "KEY"], green: 0, amber: 3 },
  IV: { id: "IV", scene: "theatre", attempt: ["STAR", "MOON", "CROWN", "KEY"], green: 0, amber: 2 },
};

export const combinationRule = "The four dials must show four different symbols, read from left to right.";

export const hints = {
  wordplay: [
    "The two casts are connected by their letters.",
    "Rearrange each principal’s letters and add one to find an understudy.",
    "BASS can become BASES with an extra E. Keep the principals in their printed order.",
  ],
  adventure: [
    "Add the two lamp counts. That tells you how many symbols from an experiment belong to the final combination.",
    "The first experiment includes exactly two correct symbols. Which two symbols are missing from that experiment?",
    "STAR and ROSE both belong. The second experiment tells you that exactly one of CROWN and BELL belongs.",
    "Use the third record to establish KEY, then the fourth to exclude CROWN. The first record fixes KEY and BELL in place.",
  ],
  finale: [
    "Some details live outside the frame.",
    "A photograph can carry information about where it was made.",
    "Inspect the original JPEG’s EXIF GPS information.",
  ],
} as const;

export type HintGroup = keyof typeof hints;

export const finaleMessage = [
  "Every journey has a destination.",
  "When you stand in the place this photograph points to, your prize awaits.",
  "Tell Howie when you discover where that is.",
] as const;
