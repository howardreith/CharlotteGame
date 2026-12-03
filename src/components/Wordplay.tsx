import { useState, type Dispatch, type FormEvent, type RefObject } from "react";
import playbillArt from "../assets/playbill.webp";
import { principalCast, understudies, type PairLabel } from "../game/content.ts";
import { noteLimit, type Progress, type ProgressAction } from "../game/progress.ts";
import { opensDoor } from "../game/puzzles.ts";
import { Icon } from "./Icon.tsx";

export function Wordplay({ notes, dispatch, headingRef }: {
  notes: Progress["notes"];
  dispatch: Dispatch<ProgressAction>;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (opensDoor(password)) dispatch({ type: "unlock", password });
    else setFeedback("The door stays closed. Give the password another try.");
  }

  return (
    <main className="playbill-layout" id="main-content" tabIndex={-1}>
      <aside className="playbill-art" aria-label="Dedication">
        <img src={playbillArt} width="840" height="1260" alt="" fetchPriority="high" />
        <span className="dedication">For Charlotte</span>
      </aside>
      <article className="playbill">
        <header className="playbill-heading">
          <div className="playbill-ornament" aria-hidden="true"><Icon name="theatre" size={32} /></div>
          <h1 ref={headingRef} tabIndex={-1}>The Understudies</h1>
          <p>Every understudy brings something extra to the performance.</p>
        </header>

        <div className="cast-sheets">
          <section className="cast-sheet" aria-labelledby="principals-title">
            <h2 id="principals-title">Principal cast</h2>
            <ol className="cast-list" role="list">
              {principalCast.map(({ clue, length }, index) => (
                <li className="cast-row principal-row" key={clue}>
                  <span className="cast-index" aria-hidden="true">{index + 1}</span>
                  <span className="cast-clue" id={`principal-clue-${index}`}>{clue}{"\u00a0"}<span className="answer-length">({length})</span></span>
                  <input className="scratch" aria-label={`Principal ${index + 1} scratch answer`} aria-describedby={`principal-clue-${index}`}
                    value={notes.principals[index]} maxLength={noteLimit} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                    onChange={(event) => dispatch({ type: "note", cast: "principals", index, value: event.target.value })} />
                  <select className="pair" aria-label={`Pair principal ${index + 1} with an understudy`} value={notes.pairs[index]}
                    onChange={(event) => dispatch({ type: "pair", index, value: event.target.value as PairLabel | "" })}>
                    <option value="">Pair</option>
                    {understudies.map(({ label }) => <option key={label} value={label}>{label}</option>)}
                  </select>
                </li>
              ))}
            </ol>
          </section>

          <section className="cast-sheet" aria-labelledby="understudies-title">
            <h2 id="understudies-title">Understudies</h2>
            <ol className="cast-list" type="A" role="list">
              {understudies.map(({ label, clue, length }, index) => (
                <li className="cast-row understudy-row" key={label}>
                  <span className="cast-index" aria-hidden="true">{label}</span>
                  <span className="cast-clue" id={`understudy-clue-${label}`}>{clue}{"\u00a0"}<span className="answer-length">({length})</span></span>
                  <input className="scratch" aria-label={`Understudy ${label} scratch answer`} aria-describedby={`understudy-clue-${label}`}
                    value={notes.understudies[index]} maxLength={noteLimit} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                    onChange={(event) => dispatch({ type: "note", cast: "understudies", index, value: event.target.value })} />
                </li>
              ))}
            </ol>
          </section>
        </div>
        <p className="scratch-note">Use the blanks and pairings as scratch work, if you like.</p>

        <form className="door-form" onSubmit={submit}>
          <label htmlFor="door-password">Password</label>
          <div className="door-controls">
            <input id="door-password" type="password" placeholder="Enter the password" value={password} autoComplete="off"
              spellCheck={false} autoCapitalize="none" aria-describedby="door-feedback"
              onChange={(event) => { setPassword(event.target.value); setFeedback(""); }} />
            <button className="button button-wine" type="submit">Open the door</button>
          </div>
          <p className="door-feedback" id="door-feedback" role="status">{feedback}</p>
        </form>
      </article>
    </main>
  );
}
