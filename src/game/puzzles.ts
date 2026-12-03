import { clueIds, clues, doorPassword, positionNumbers, symbols, type ClueRule, type TheatreSymbol } from "./content.ts";

export function opensDoor(input: string) {
  return input.trim().toUpperCase() === doorPassword;
}

export function isTheatreSymbol(value: unknown): value is TheatreSymbol {
  return symbols.some((symbol) => symbol === value);
}

export function satisfiesClue(arrangement: readonly TheatreSymbol[], rule: ClueRule): boolean {
  switch (rule.kind) {
    case "absent":
      return !arrangement.includes(rule.symbol);
    case "not-at": {
      const index = arrangement.indexOf(rule.symbol);
      return index !== -1 && index !== rule.position - 1;
    }
    case "between": {
      const middle = arrangement.indexOf(rule.middle);
      const [left, right] = rule.ends.map((symbol) => arrangement.indexOf(symbol));
      return middle !== -1 && left !== -1 && right !== -1
        && Math.min(left, right) < middle && middle < Math.max(left, right);
    }
  }

  const [first, second] = rule.symbols.map((symbol) => arrangement.indexOf(symbol));
  if (first === -1 || second === -1) return false;
  if (rule.kind === "before") return first < second;
  const distance = Math.abs(first - second);
  return rule.kind === "adjacent" ? distance === 1 : distance > 1;
}

export function evaluateArrangement(value: unknown): "incomplete" | "invalid" | "duplicate" | "incorrect" | "correct" {
  if (!Array.isArray(value) || value.length !== positionNumbers.length) return "invalid";
  const arrangement: readonly unknown[] = value;
  if (arrangement.includes(null) || arrangement.includes(undefined)) return "incomplete";
  if (!arrangement.every(isTheatreSymbol)) return "invalid";
  if (new Set(arrangement).size !== arrangement.length) return "duplicate";
  return clueIds.every((id) => satisfiesClue(arrangement, clues[id].rule)) ? "correct" : "incorrect";
}
