import { doorPassword, experiments, symbols, type DialSequence } from "./content.ts";

export function opensDoor(input: string) {
  return input.trim().toUpperCase() === doorPassword;
}

export function scoreExperiment(candidate: DialSequence, attempt: DialSequence) {
  const inPlace = attempt.filter((symbol, index) => candidate[index] === symbol).length;
  const shared = attempt.filter((symbol) => candidate.includes(symbol)).length;
  return { green: inPlace, amber: shared - inPlace };
}

export function evaluateDials(dials: DialSequence): "duplicate" | "incorrect" | "correct" {
  if (new Set(dials).size !== dials.length) return "duplicate";

  const fitsRecords = Object.values(experiments).every(({ attempt, green, amber }) => {
    const score = scoreExperiment(dials, attempt);
    return score.green === green && score.amber === amber;
  });
  return fitsRecords ? "correct" : "incorrect";
}

export function rotateSymbol(symbol: DialSequence[number], direction: -1 | 1) {
  const index = (symbols.indexOf(symbol) + direction + symbols.length) % symbols.length;
  return symbols[index];
}
