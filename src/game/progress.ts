import {
  hints, initialDials, principalCast, recordIds, sceneIds, symbols, understudies,
  type DialSequence, type HintGroup, type PairLabel, type RecordId, type SceneId,
} from "./content.ts";
import { evaluateDials, opensDoor, rotateSymbol } from "./puzzles.ts";

export const storageKey = "quiet-theatre.progress.v1";
const version = 1;
export const noteLimit = 20;

type Notes = {
  principals: string[];
  understudies: string[];
  pairs: (PairLabel | "")[];
};

type Common = {
  version: typeof version;
  notes: Notes;
  records: RecordId[];
  dials: DialSequence;
  hintCounts: Record<HintGroup, number>;
  sound: boolean;
  highlight: boolean;
};

export type Progress = Common & (
  | { phase: "gate" }
  | { phase: "exploration" | "photograph"; scene: SceneId }
  | { phase: "mechanism-complete"; scene: "theatre" }
);

export type ProgressAction =
  | { type: "note"; cast: "principals" | "understudies"; index: number; value: string }
  | { type: "pair"; index: number; value: PairLabel | "" }
  | { type: "unlock"; password: string }
  | { type: "navigate"; scene: SceneId }
  | { type: "discover"; record: RecordId }
  | { type: "rotate"; index: number; direction: 1 | -1 }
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
    records: [], dials: initialDials,
    hintCounts: { wordplay: 0, adventure: 0, finale: 0 },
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
      return state.phase === "gate" || state.records.includes(action.record)
        ? state
        : { ...state, records: [...state.records, action.record] };
    case "rotate": {
      if (state.phase !== "exploration" || state.scene !== "theatre") return state;
      const [first, second, third, fourth] = state.dials.with(action.index, rotateSymbol(state.dials[action.index], action.direction));
      return { ...state, dials: [first, second, third, fourth] };
    }
    case "activate":
      return state.phase === "exploration" && state.scene === "theatre" && evaluateDials(state.dials) === "correct"
        ? { ...state, phase: "mechanism-complete", scene: "theatre" }
        : state;
    case "finish-curtain":
      return state.phase === "mechanism-complete" ? { ...state, phase: "photograph" } : state;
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
  if (saved.version !== version) return fresh;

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
      adventure: readHintCount("adventure"),
      finale: readHintCount("finale"),
    },
    sound: saved.sound === true,
    highlight: saved.highlight === true,
  };

  if (saved.phase !== "exploration" && saved.phase !== "mechanism-complete" && saved.phase !== "photograph") {
    return { ...progress, phase: "gate" };
  }

  const savedRecords: unknown[] = Array.isArray(saved.records) ? saved.records : [];
  const savedDials: unknown[] = Array.isArray(saved.dials) ? saved.dials : [];
  const readDial = (index: number) => {
    const dial = savedDials[index];
    return isChoice(symbols, dial) ? dial : initialDials[index];
  };
  const dials: DialSequence = [readDial(0), readDial(1), readDial(2), readDial(3)];
  const scene = isChoice(sceneIds, saved.scene) ? saved.scene : "dock";
  const records = recordIds.filter((record) => savedRecords.includes(record));
  const phase = saved.phase !== "exploration" && evaluateDials(dials) === "correct" ? "photograph" : "exploration";
  return { ...progress, phase, scene, records, dials };
}

export function loadProgress(): Progress {
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved ? decodeProgress(saved) : newProgress();
  } catch {
    return newProgress();
  }
}

export function saveProgress(state: Progress) {
  try {
    if (hasProgress(state)) window.localStorage.setItem(storageKey, JSON.stringify(state));
    else window.localStorage.removeItem(storageKey);
  } catch {
    // The current session can continue in memory if storage is unavailable.
  }
}
