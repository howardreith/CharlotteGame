import assert from "node:assert/strict";
import { test } from "node:test";
import { experiments, initialDials, principalCast, recordIds, symbols, understudies, type DialSequence, type Experiment } from "../src/game/content.ts";
import { evaluateDials, opensDoor, scoreExperiment } from "../src/game/puzzles.ts";
import { decodeProgress, newProgress, progressReducer } from "../src/game/progress.ts";

const principals = ["BASS", "ACTOR", "TENOR", "CAR", "LEAF", "REST"];
const understudyAnswers = ["CORNET", "ORCA", "BASES", "STEER", "FLARE", "CARTON"];
const solution: DialSequence = ["KEY", "BELL", "STAR", "ROSE"];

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

function* permutations(pool = [...symbols], built: DialSequence[number][] = []): Generator<DialSequence> {
  if (built.length === 4) {
    yield [built[0], built[1], built[2], built[3]];
    return;
  }
  for (const candidate of pool) {
    yield* permutations(pool.filter((symbol) => symbol !== candidate), [...built, candidate]);
  }
}

// Independently count overlaps by measuring the union of two sets of four symbols.
function satisfies(candidate: DialSequence, { attempt, green, amber }: Experiment) {
  let exact = 0;
  for (let slot = 0; slot < 4; slot += 1) {
    if (candidate[slot] === attempt[slot]) exact += 1;
  }
  const union = new Set([...attempt, ...candidate]).size;
  return exact === green && 8 - union === green + amber;
}

test("independent enumeration protects all four experiments and their omission counts", () => {
  const candidates = [...permutations()];
  assert.equal(candidates.length, 360);
  const records = recordIds.map((id) => experiments[id]);
  const matching = (subset: Experiment[]) => candidates.filter((candidate) => subset.every((record) => satisfies(candidate, record)));
  assert.deepEqual(matching(records), [solution]);
  assert.deepEqual(records.map((_, index) => matching(records.filter((__, other) => other !== index)).length), [8, 3, 2, 2]);
  assert.deepEqual(candidates.filter((candidate) => evaluateDials(candidate) === "correct"), [solution]);

  const nearMiss: DialSequence = ["KEY", "ROSE", "STAR", "CROWN"];
  assert.deepEqual(records.map((record) => satisfies(nearMiss, record)), [true, true, true, false]);
  assert.deepEqual(scoreExperiment(nearMiss, experiments.IV.attempt), { green: 0, amber: 3 });
  assert.equal(evaluateDials(nearMiss), "incorrect");
  assert.equal(evaluateDials(["KEY", "BELL", "KEY", "ROSE"]), "duplicate");
});

test("completion survives a reload during the curtain transition, even with no discoveries", () => {
  const unlocked = progressReducer(newProgress(), { type: "unlock", password: "ENCORE" });
  assert.deepEqual(unlocked.phase, "exploration");
  if (unlocked.phase !== "exploration") throw new Error("Could not open the door");
  const ready = { ...unlocked, scene: "theatre", dials: solution } as const;
  const opening = progressReducer(ready, { type: "activate" });
  assert.equal(opening.phase, "mechanism-complete");
  assert.equal(progressReducer(opening, { type: "finish-curtain" }).phase, "photograph");
  assert.deepEqual(decodeProgress(JSON.stringify(opening)), { ...ready, phase: "photograph" });
});

test("validation tolerates malformed, older, and partially corrupted saves", () => {
  assert.deepEqual(decodeProgress("{unfinished"), newProgress());
  assert.deepEqual(decodeProgress('{"version":0,"phase":"photograph"}'), newProgress());
  const recovered = decodeProgress(JSON.stringify({
    version: 1, phase: "photograph", scene: "impossible", records: ["I", "III", "I", 2, "unknown"],
    dials: ["BELL", "wrong"], notes: { principals: ["BASS", 20], pairs: ["C", "Z"] },
    hintCounts: { wordplay: 90, adventure: -7, finale: "2" }, sound: true, highlight: "true",
  }));
  assert.deepEqual(recovered, {
    ...newProgress(), phase: "exploration", scene: "dock", records: ["I", "III"],
    dials: ["BELL", ...initialDials.slice(1)],
    notes: { principals: ["BASS", "", "", "", "", ""], understudies: ["", "", "", "", "", ""], pairs: ["C", "", "", "", "", ""] },
    hintCounts: { wordplay: 3, adventure: 0, finale: 0 }, sound: true,
  });
});
