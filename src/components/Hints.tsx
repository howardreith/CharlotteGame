import { hints, type HintGroup } from "../game/content.ts";
import { Icon } from "./Icon.tsx";

export function Hints({ group, count, onReveal }: { group: HintGroup; count: number; onReveal: () => void }) {
  const available = hints[group];
  return (
    <>
      {count > 0 && (
        <ol className="hint-list" aria-live="polite">
          {available.slice(0, count).map((hint) => <li key={hint}>{hint}</li>)}
        </ol>
      )}
      {count === 0 && <p className="hint-intro">Open a hint when you’d like a nudge.</p>}
      {count < available.length && (
        <button className="button button-wine" type="button" onClick={onReveal}>
          <Icon name="hint" size={19} />{count === 0 ? "Reveal a hint" : "Reveal the next hint"}
        </button>
      )}
    </>
  );
}
