import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clueIds, clues, positionNumbers, principalCast, sceneIds, symbols, understudies, type ClueId, type TheatreSymbol,
} from "../src/game/content.ts";
import { evaluateArrangement, opensDoor, satisfiesClue } from "../src/game/puzzles.ts";
import { decodeProgress, newProgress, progressReducer } from "../src/game/progress.ts";

const principals = ["BASS", "ACTOR", "TENOR", "CAR", "LEAF", "REST"];
const understudyAnswers = ["CORNET", "ORCA", "BASES", "STEER", "FLARE", "CARTON"];
const solution = ["MOON", "KEY", "MASK", "ROSE", "BELL", "STAR"] as const;
const legacySolution = ["KEY", "BELL", "STAR", "ROSE"] as const;

function extraLetter(principal: string, understudy: string) {
  const remaining = [...understudy];
  for (const letter of principal) {
    const index = remaining.indexOf(letter);
    if (index === -1) return null;
    remaining.splice(index, 1);
  }
  return remaining.length === 1 ? remaining[0] : null;
}

test("cast lengths and unique one-letter anagrams produce the accepted password", () => {
  assert.deepEqual(principalCast.map(({ length }) => length), principals.map((word) => word.length));
  assert.deepEqual(understudies.map(({ length }) => length), understudyAnswers.map((word) => word.length));

  const matches = principals.map((principal) => understudyAnswers.flatMap((understudy, index) => {
    const extra = extraLetter(principal, understudy);
    return extra ? [{ label: understudies[index].label, extra }] : [];
  }));
  assert.ok(matches.every((match) => match.length === 1), "Each principal has exactly one match");
  assert.deepEqual(matches.flat().map(({ label }) => label), ["C", "F", "A", "B", "E", "D"]);
  const password = matches.flat().map(({ extra }) => extra).join("");
  assert.equal(password, "ENCORE");
  assert.equal(opensDoor(" \teNcOrE "), true);
  assert.equal(opensDoor("ENCOR"), false);
  assert.equal(opensDoor("EN CORE"), false);
});

function* permutations(pool = [...symbols], built: TheatreSymbol[] = []): Generator<TheatreSymbol[]> {
  if (built.length === positionNumbers.length) {
    yield built;
    return;
  }
  for (const candidate of pool) {
    yield* permutations(pool.filter((symbol) => symbol !== candidate), [...built, candidate]);
  }
}

test("the implemented rules reproduce the independent verifier's unique solution and omission counts", () => {
  const candidates = [...permutations()];
  assert.equal(candidates.length, 5040);
  const matching = (subset: readonly ClueId[]) =>
    candidates.filter((candidate) => subset.every((id) => satisfiesClue(candidate, clues[id].rule)));
  assert.deepEqual(matching(clueIds), [solution]);
  assert.deepEqual(clueIds.map((omitted) => matching(clueIds.filter((id) => id !== omitted)).length), [2, 2, 2, 2, 2, 4, 2, 6, 2, 3]);
  assert.deepEqual(sceneIds.map((room) => matching(clueIds.filter((id) => clues[id].scene !== room)).length), [8, 4, 19, 4]);
  assert.deepEqual(sceneIds.map((_, index) => {
    const rooms = sceneIds.slice(0, index + 1);
    return matching(clueIds.filter((id) => rooms.includes(clues[id].scene))).length;
  }), [408, 44, 4, 1]);
  assert.deepEqual(candidates.filter((candidate) => evaluateArrangement(candidate) === "correct"), [solution]);
});

test("the mechanism requires six distinct valid emblems and rejects both near misses", () => {
  const bellThird = ["MOON", "KEY", "BELL", "ROSE", "MASK", "STAR"] as const;
  const crownThird = ["MOON", "KEY", "CROWN", "ROSE", "BELL", "STAR"] as const;
  const violated = (candidate: readonly TheatreSymbol[]) => clueIds.filter((id) => !satisfiesClue(candidate, clues[id].rule));
  assert.deepEqual(violated(bellThird), ["T1"]);
  assert.deepEqual(violated(crownThird), ["D1"]);
  assert.equal(evaluateArrangement(bellThird), "incorrect");
  assert.equal(evaluateArrangement(crownThird), "incorrect");
  assert.equal(evaluateArrangement([...solution.slice(0, 5), "BELL"]), "duplicate");
  assert.equal(evaluateArrangement([...solution.slice(0, 5), null]), "incomplete");
  assert.equal(evaluateArrangement([...solution.slice(0, 5), "SUN"]), "invalid");
  assert.equal(evaluateArrangement(solution.slice(1)), "invalid");
  assert.equal(evaluateArrangement([...solution, "CROWN"]), "invalid");
  assert.equal(evaluateArrangement(null), "invalid");

  for (const id of clueIds) {
    const rule = clues[id].rule;
    if (rule.kind === "absent") continue;
    const required = rule.kind === "not-at" ? [rule.symbol]
      : rule.kind === "between" ? [rule.middle, ...rule.ends]
      : rule.symbols;
    for (const symbol of required) {
      const omitted = solution.map((item) => item === symbol ? "CROWN" : item);
      assert.equal(satisfiesClue(omitted, rule), false, `${id} requires ${symbol}`);
    }
  }
});

test("completion survives a reload during the curtain transition, even with no discoveries", () => {
  const unlocked = progressReducer(newProgress(), { type: "unlock", password: "ENCORE" });
  assert.deepEqual(unlocked.phase, "exploration");
  if (unlocked.phase !== "exploration") throw new Error("Could not open the door");
  const ready = { ...unlocked, scene: "theatre", arrangement: solution } as const;
  const opening = progressReducer(ready, { type: "activate" });
  assert.equal(opening.phase, "mechanism-complete");
  assert.equal(progressReducer(opening, { type: "finish-curtain" }).phase, "photograph");
  assert.deepEqual(decodeProgress(JSON.stringify(opening)), { ...ready, phase: "photograph", completion: "current" });
});

test("validation tolerates malformed and partially corrupted saves", () => {
  assert.deepEqual(decodeProgress("{unfinished"), newProgress());
  assert.deepEqual(decodeProgress('{"version":0,"phase":"photograph"}'), newProgress());
  const recovered = decodeProgress(JSON.stringify({
    version: 2, phase: "photograph", scene: "impossible", records: ["D1", "O3", "D1", "I", 2, "unknown"],
    arrangement: ["BELL", "wrong"], notes: { principals: ["BASS", 20], pairs: ["C", "Z"] },
    hintCounts: { wordplay: 90, adventure: -7 }, sound: true, highlight: "true",
  }));
  assert.deepEqual(recovered, {
    ...newProgress(), phase: "exploration", scene: "dock", records: ["D1", "O3"], revisionPending: false,
    arrangement: ["BELL", null, null, null, null, null],
    notes: { principals: ["BASS", "", "", "", "", ""], understudies: ["", "", "", "", "", ""], pairs: ["C", "", "", "", "", ""] },
    hintCounts: { wordplay: 3, adventure: 0 }, sound: true,
  });
});

test("version one saves retain wordplay and preferences, and preserve earned photograph access", () => {
  const old = {
    version: 1, scene: "observatory", records: ["I", "III"], dials: legacySolution,
    notes: { principals: ["BASS"], pairs: ["C"] }, hintCounts: { wordplay: 2, adventure: 3 },
    sound: true, highlight: true,
  };
  const pending = decodeProgress(JSON.stringify({ ...old, phase: "exploration" }));
  assert.deepEqual(pending, {
    ...newProgress(), phase: "exploration", scene: "observatory", revisionPending: true,
    notes: { ...newProgress().notes, principals: ["BASS", "", "", "", "", ""], pairs: ["C", "", "", "", "", ""] },
    hintCounts: { wordplay: 2, adventure: 0 }, sound: true, highlight: true,
  });
  assert.equal(decodeProgress(JSON.stringify({ ...old, phase: "photograph", dials: ["KEY", "BELL"] })).phase, "exploration");

  for (const phase of ["photograph", "mechanism-complete"]) {
    const completed = decodeProgress(JSON.stringify({ ...old, phase }));
    assert.equal(completed.phase, "photograph");
    if (completed.phase !== "photograph") throw new Error("Could not resume the photograph");
    assert.equal(completed.completion, "legacy");
    assert.equal(completed.scene, phase === "photograph" ? "observatory" : "theatre");
    assert.deepEqual(completed.records, []);
    assert.deepEqual(completed.arrangement, newProgress().arrangement);
    assert.deepEqual(decodeProgress(JSON.stringify(completed)), completed);
  }
});
