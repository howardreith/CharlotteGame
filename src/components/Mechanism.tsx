import { useLayoutEffect, useRef, useState } from "react";
import { positionNumbers, symbols, type Arrangement, type TheatreSymbol } from "../game/content.ts";
import { evaluateArrangement } from "../game/puzzles.ts";
import { Icon } from "./Icon.tsx";
import { MechanismRules } from "./Notebook.tsx";

const activationFeedback = {
  incomplete: "Choose an emblem for each of the six positions.",
  invalid: "Use one of the seven emblems in each position.",
  duplicate: "The mechanism accepts each symbol only once.",
  incorrect: "The curtain stays still. Try another arrangement.",
};

export function Mechanism({ arrangement, completion, onSelect, onActivate, onJournal, onHints, onPhotograph }: {
  arrangement: Arrangement;
  completion?: "current" | "legacy";
  onSelect: (index: number, symbol: TheatreSymbol) => void;
  onActivate: () => void;
  onJournal: () => void;
  onHints: () => void;
  onPhotograph: () => void;
}) {
  const [activePosition, setActivePosition] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const positionButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const choiceButtons = useRef<(HTMLButtonElement | null)[]>([]);

  useLayoutEffect(() => {
    if (activePosition === null) return;
    const selected = arrangement[activePosition];
    choiceButtons.current[selected ? symbols.indexOf(selected) : 0]?.focus();
  }, [activePosition, arrangement]);

  function closePalette() {
    if (activePosition === null) return;
    setActivePosition(null);
    positionButtons.current[activePosition]?.focus();
  }

  function choose(symbol: TheatreSymbol) {
    if (activePosition === null) return;
    onSelect(activePosition, symbol);
    setFeedback("");
    closePalette();
  }

  function activate() {
    const result = evaluateArrangement(arrangement);
    if (result === "correct") onActivate();
    else setFeedback(activationFeedback[result]);
  }

  return (
    <div className="console-panel" onKeyDown={(event) => {
      if (event.key === "Escape" && activePosition !== null) {
        event.preventDefault();
        closePalette();
      }
    }}>
      <div className="console-instructions">
        {completion === "legacy" ? <p>The curtain is open from your earlier performance.</p>
          : completion === "current" ? <p>The mechanism is engaged. The curtain is open.</p>
          : <MechanismRules />}
      </div>

      {completion !== "legacy" && (
        <ol className="positions" aria-label="Positions 1 through 6" role="list">
          {positionNumbers.map((number, index) => {
            const symbol = arrangement[index];
            const isOpen = activePosition === index;
            const face = symbol
              ? <><Icon name={symbol} size={33} /><span>{symbol}</span></>
              : <><span className="empty-emblem" aria-hidden="true">·</span><span>Empty</span></>;
            return (
              <li key={number}>
                <span className="position-number" aria-hidden={!completion}>{number}</span>
                {completion ? <div className="position-face">{face}</div> : (
                  <button type="button" className="position-face" ref={(button) => { positionButtons.current[index] = button; }}
                    aria-label={`Position ${number}, ${symbol ?? "empty"}`} aria-expanded={isOpen}
                    aria-controls={isOpen ? "symbol-palette" : undefined}
                    onClick={() => { if (isOpen) closePalette(); else setActivePosition(index); }}>
                    {face}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {activePosition !== null && (
        <section className="symbol-palette" id="symbol-palette" aria-labelledby="symbol-palette-heading">
          <h3 id="symbol-palette-heading">Choose an emblem for position {positionNumbers[activePosition]}</h3>
          <div className="symbol-choices">
            {symbols.map((symbol, index) => (
              <button type="button" className="symbol-choice" key={symbol}
                ref={(button) => { choiceButtons.current[index] = button; }}
                aria-pressed={arrangement[activePosition] === symbol} onClick={() => choose(symbol)}>
                <Icon name={symbol} size={23} /><span>{symbol}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!completion && <p className="console-feedback" role="status">{feedback}</p>}
      <div className="console-actions">
        <button type="button" className="button button-dark" onClick={onJournal}><Icon name="journal" /> Journal</button>
        {!completion && <button type="button" className="button button-dark" onClick={onHints}><Icon name="hint" /> Hints</button>}
        {completion ? (
          <button type="button" className="button button-gold" onClick={onPhotograph}><Icon name="photo" />Inspect the photograph</button>
        ) : (
          <button type="button" className="button button-gold activate-button" onClick={activate}>Activate</button>
        )}
      </div>
    </div>
  );
}
