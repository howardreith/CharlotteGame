import {
  clueIds, clues, hints, positionNumbers, principalCast, sceneIds, understudies,
  type Arrangement, type ClueId, type HintGroup, type PairLabel, type SceneId, type TheatreSymbol,
} from "./content.ts";
import { evaluateArrangement, isTheatreSymbol, opensDoor } from "./puzzles.ts";

export const storageKey = "quiet-theatre.progress.v2";
const legacyStorageKey = "quiet-theatre.progress.v1";
const version = 2;
const legacySolution = ["KEY", "BELL", "STAR", "ROSE"] as const;
export const noteLimit = 20;
export const journalNoteLimit = 2000;

type Notes = {
  principals: string[];
  understudies: string[];
  pairs: (PairLabel | "")[];
};

type Common = {
  version: typeof version;
  notes: Notes;
  records: ClueId[];
  arrangement: Arrangement;
  journalNotes: string;
  hintCounts: Record<HintGroup, number>;
  sound: boolean;
  highlight: boolean;
};

export type Progress = Common & (
  | { phase: "gate" }
  | { phase: "exploration"; scene: SceneId; revisionPending?: boolean }
  | { phase: "photograph"; scene: SceneId; completion: "current" | "legacy" }
  | { phase: "mechanism-complete"; scene: "theatre" }
);

export type ProgressAction =
  | { type: "note"; cast: "principals" | "understudies"; index: number; value: string }
  | { type: "pair"; index: number; value: PairLabel | "" }
  | { type: "unlock"; password: string }
  | { type: "navigate"; scene: SceneId }
  | { type: "discover"; record: ClueId }
  | { type: "select-symbol"; index: number; symbol: TheatreSymbol }
  | { type: "journal-note"; value: string }
  | { type: "acknowledge-revision" }
  | { type: "activate" }
  | { type: "finish-curtain" }
  | { type: "hint"; group: HintGroup }
  | { type: "sound"; enabled: boolean }
  | { type: "highlight"; enabled: boolean }
  | { type: "restart" };

export function newProgress(): Progress {
  return {
    version, phase: "gate",
    notes: {
      principals: principalCast.map(() => ""),
      understudies: understudies.map(() => ""),
      pairs: principalCast.map(() => ""),
    },
    records: [], arrangement: positionNumbers.map(() => null), journalNotes: "",
    hintCounts: { wordplay: 0, adventure: 0 },
    sound: false, highlight: false,
  };
}

export function hasProgress(state: Progress) {
  return state.phase !== "gate"
    || Object.values(state.notes).some((fields) => fields.some((value) => value.trim()))
    || Object.values(state.hintCounts).some(Boolean)
    || state.sound || state.highlight;
}

export function progressReducer(state: Progress, action: ProgressAction): Progress {
  switch (action.type) {
    case "note":
      return { ...state, notes: { ...state.notes, [action.cast]: state.notes[action.cast].with(action.index, action.value.slice(0, noteLimit)) } };
    case "pair":
      return { ...state, notes: { ...state.notes, pairs: state.notes.pairs.with(action.index, action.value) } };
    case "unlock":
      return state.phase === "gate" && opensDoor(action.password)
        ? { ...state, phase: "exploration", scene: "dock" }
        : state;
    case "navigate":
      return state.phase === "exploration" || state.phase === "photograph"
        ? { ...state, scene: action.scene }
        : state;
    case "discover":
      return (state.phase === "exploration" || state.phase === "photograph")
        && clues[action.record].scene === state.scene && !state.records.includes(action.record)
        ? { ...state, records: [...state.records, action.record] }
        : state;
    case "select-symbol":
      return state.phase === "exploration" && state.scene === "theatre"
        ? { ...state, arrangement: state.arrangement.with(action.index, action.symbol) }
        : state;
    case "journal-note":
      return { ...state, journalNotes: action.value.slice(0, journalNoteLimit) };
    case "acknowledge-revision":
      return state.phase === "exploration" && state.revisionPending
        ? { ...state, revisionPending: false }
        : state;
    case "activate":
      return state.phase === "exploration" && state.scene === "theatre" && evaluateArrangement(state.arrangement) === "correct"
        ? { ...state, phase: "mechanism-complete", scene: "theatre" }
        : state;
    case "finish-curtain":
      return state.phase === "mechanism-complete" ? { ...state, phase: "photograph", completion: "current" } : state;
    case "hint":
      return {
        ...state,
        hintCounts: { ...state.hintCounts, [action.group]: Math.min(state.hintCounts[action.group] + 1, hints[action.group].length) },
      };
    case "sound":
      return { ...state, sound: action.enabled };
    case "highlight":
      return { ...state, highlight: action.enabled };
    case "restart":
      return newProgress();
  }
}

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" ? value as Record<string, unknown> : {};
}

function isChoice<T>(choices: readonly T[], value: unknown): value is T {
  return choices.some((choice) => choice === value);
}

function readNotes(raw: unknown, count: number) {
  const saved: unknown[] = Array.isArray(raw) ? raw : [];
  return Array.from({ length: count }, (_, index) => {
    const value = saved[index];
    return typeof value === "string" ? value.slice(0, noteLimit) : "";
  });
}

export function decodeProgress(raw: string): Progress {
  const fresh = newProgress();
  let saved: Record<string, unknown>;
  try {
    saved = object(JSON.parse(raw));
  } catch {
    return fresh;
  }
  const legacy = saved.version === 1;
  if (!legacy && saved.version !== version) return fresh;

  const notes = object(saved.notes);
  const pairLabels = understudies.map(({ label }) => label);
  const savedPairs: unknown[] = Array.isArray(notes.pairs) ? notes.pairs : [];
  const hintCounts = object(saved.hintCounts);
  const readHintCount = (group: HintGroup) => {
    const count = hintCounts[group];
    return typeof count === "number" && Number.isInteger(count)
      ? Math.max(0, Math.min(count, hints[group].length))
      : 0;
  };
  const progress: Common = {
    ...fresh,
    notes: {
      principals: readNotes(notes.principals, principalCast.length),
      understudies: readNotes(notes.understudies, understudies.length),
      pairs: principalCast.map((_, index) => {
        const pair = savedPairs[index];
        return isChoice(pairLabels, pair) ? pair : "";
      }),
    },
    hintCounts: {
      wordplay: readHintCount("wordplay"),
      adventure: legacy ? 0 : readHintCount("adventure"),
    },
    sound: saved.sound === true,
    highlight: saved.highlight === true,
  };

  if (saved.phase !== "exploration" && saved.phase !== "mechanism-complete" && saved.phase !== "photograph") {
    return { ...progress, phase: "gate" };
  }

  const scene = isChoice(sceneIds, saved.scene) ? saved.scene : "dock";
  if (legacy) {
    const dials: unknown[] = Array.isArray(saved.dials) ? saved.dials : [];
    const completed = saved.phase !== "exploration" && dials.length === legacySolution.length
      && legacySolution.every((symbol, index) => dials[index] === symbol);
    return completed
      ? { ...progress, phase: "photograph", completion: "legacy", scene: saved.phase === "mechanism-complete" ? "theatre" : scene }
      : { ...progress, phase: "exploration", scene, revisionPending: true };
  }

  const savedRecords: unknown[] = Array.isArray(saved.records) ? saved.records : [];
  const savedArrangement: unknown[] = Array.isArray(saved.arrangement) ? saved.arrangement : [];
  const island = {
    ...progress,
    records: clueIds.filter((record) => savedRecords.includes(record)),
    arrangement: positionNumbers.map((position) => {
      const symbol = savedArrangement[position - 1];
      return isTheatreSymbol(symbol) ? symbol : null;
    }),
    journalNotes: typeof saved.journalNotes === "string" ? saved.journalNotes.slice(0, journalNoteLimit) : "",
  };
  if (saved.phase === "photograph" && saved.completion === "legacy") {
    return { ...island, phase: "photograph", completion: "legacy", scene };
  }
  if (saved.phase !== "exploration" && evaluateArrangement(saved.arrangement) === "correct") {
    return { ...island, phase: "photograph", completion: "current", scene: saved.phase === "mechanism-complete" ? "theatre" : scene };
  }
  return { ...island, phase: "exploration", scene, revisionPending: saved.revisionPending === true };
}

export function loadProgress(): Progress {
  try {
    const storage = window.localStorage;
    const saved = storage.getItem(storageKey) ?? storage.getItem(legacyStorageKey);
    return saved ? decodeProgress(saved) : newProgress();
  } catch {
    return newProgress();
  }
}

export function saveProgress(state: Progress) {
  try {
    const storage = window.localStorage;
    if (hasProgress(state)) storage.setItem(storageKey, JSON.stringify(state));
    else storage.removeItem(storageKey);
    storage.removeItem(legacyStorageKey);
  } catch {
    // The current session can continue in memory if storage is unavailable.
  }
}
