import { useState } from "react";
import { combinationRule, type DialSequence } from "../game/content.ts";
import { evaluateDials } from "../game/puzzles.ts";
import { Icon } from "./Icon.tsx";

export function Mechanism({ dials, complete, onRotate, onActivate, onJournal, onHints, onPhotograph }: {
  dials: DialSequence;
  complete: boolean;
  onRotate: (index: number, direction: -1 | 1) => void;
  onActivate: () => void;
  onJournal: () => void;
  onHints: () => void;
  onPhotograph: () => void;
}) {
  const [feedback, setFeedback] = useState("");

  function rotate(index: number, direction: -1 | 1) {
    setFeedback("");
    onRotate(index, direction);
  }

  function activate() {
    switch (evaluateDials(dials)) {
      case "correct": onActivate(); break;
      case "duplicate": setFeedback("The mechanism accepts each symbol only once."); break;
      case "incorrect": setFeedback("The curtain stays still. Try another arrangement."); break;
    }
  }

  return (
    <>
      <div className="console-instructions">
        <p>{complete ? "The mechanism is engaged. The curtain is open." : combinationRule}</p>
        {!complete && <p id="dial-instructions">Tap a dial to turn it. The arrow keys turn it either way.</p>}
      </div>
      <ol className="dials" aria-label="Dials in order, left to right" role="list">
        {dials.map((symbol, index) => (
          <li key={index}>
            <span className="dial-number">{index + 1}</span>
            {complete ? (
              <div className="dial dial-set"><Icon name={symbol} size={39} /><span>{symbol}</span></div>
            ) : (
              <>
                <button type="button" className="dial" aria-label={`Dial ${index + 1}, ${symbol}`} aria-describedby="dial-instructions"
                  onClick={() => rotate(index, 1)} onKeyDown={(event) => {
                    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                      event.preventDefault();
                      rotate(index, -1);
                    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                      event.preventDefault();
                      rotate(index, 1);
                    }
                  }}>
                  <Icon name={symbol} size={39} /><span>{symbol}</span>
                </button>
                <span className="sr-only" aria-live="polite">Dial {index + 1}, {symbol}</span>
              </>
            )}
          </li>
        ))}
      </ol>

      {!complete && <p className="console-feedback" role="status">{feedback}</p>}
      <div className="console-actions">
        <button type="button" className="button button-dark" onClick={onJournal}><Icon name="journal" /> Journal</button>
        {!complete && <button type="button" className="button button-dark" onClick={onHints}><Icon name="hint" /> Hints</button>}
        {complete ? (
          <button type="button" className="button button-gold" onClick={onPhotograph}><Icon name="photo" />Inspect the photograph</button>
        ) : (
          <button type="button" className="button button-gold activate-button" onClick={activate}>Activate</button>
        )}
      </div>
    </>
  );
}
