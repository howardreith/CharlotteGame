import {
  clueIds, clues, combinationRule, mechanismPremise, positionNumbers, sceneIds, sceneNames,
  type Arrangement, type ClueId,
} from "../game/content.ts";
import { journalNoteLimit } from "../game/progress.ts";
import { Icon } from "./Icon.tsx";

export function MechanismRules() {
  return (
    <div className="mechanism-rules">
      <p>{combinationRule}</p>
      <details className="record-rules">
        <summary>How to read the records</summary>
        <p>All the records describe the same final arrangement, and every record is true. When a record describes a symbol’s position, that symbol is present.</p>
        <dl>
          <dt>Before</dt><dd>Any earlier numbered position.</dd>
          <dt>Next to</dt><dd>Consecutive positions, such as 3 and 4. Positions 1 and 6 are at opposite ends.</dd>
          <dt>Opposite sides</dt><dd>One symbol appears before the middle symbol and the other after it. There may be gaps.</dd>
        </dl>
      </details>
    </div>
  );
}

export function WorkingArrangement({ arrangement }: { arrangement: Arrangement }) {
  return (
    <section className="working-arrangement" aria-labelledby="arrangement-heading">
      <h3 id="arrangement-heading">Working arrangement</h3>
      <ol className="arrangement-preview" role="list">
        {positionNumbers.map((number, index) => {
          const symbol = arrangement[index];
          return (
            <li key={number}>
              <span>{number}</span>
              {symbol && <Icon name={symbol} size={17} />}
              <strong>{symbol ?? "Empty"}</strong>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Notebook({ records, notes, onNotesChange }: {
  records: readonly ClueId[];
  notes: string;
  onNotesChange: (value: string) => void;
}) {
  return (
    <>
      <MechanismRules />
      <div className="journal-notes">
        <label htmlFor="journal-notes">Scratch notes</label>
        <textarea id="journal-notes" rows={3} maxLength={journalNoteLimit} value={notes}
          onChange={(event) => onNotesChange(event.target.value)} />
      </div>
      <p className="records-summary">{records.length} of {clueIds.length} records collected <span>· {clueIds.length - records.length} remaining</span></p>
      <div className="records-grid">
        {sceneIds.map((scene) => {
          const roomClues = clueIds.filter((id) => clues[id].scene === scene);
          const discovered = roomClues.filter((id) => records.includes(id));
          return (
            <section className="journal-room" key={scene} aria-labelledby={`journal-${scene}`}>
              <div className="journal-room-heading">
                <h3 id={`journal-${scene}`}>{sceneNames[scene]}</h3>
                <p>{discovered.length} of {roomClues.length} collected · {roomClues.length - discovered.length} remaining</p>
              </div>
              {discovered.map((id) => (
                <article className="journal-record" key={id}>
                  <h4>{clues[id].title}</h4>
                  <p className="record-source">{clues[id].source}</p>
                  <p>{clues[id].text}</p>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function Inspection({ record }: { record: ClueId }) {
  const clue = clues[record];
  return (
    <>
      <article className="record-card">
        <header className="record-heading">
          <span>Final cue sequence</span>
          <span className="record-source">{clue.source}</span>
        </header>
        {record === "D1" && (
          <div className="manifest-stamp" aria-hidden="true">
            <Icon name="CROWN" size={23} /><s>CROWN</s><strong>Returned</strong>
          </div>
        )}
        <p className="record-fact">{clue.text}</p>
      </article>
      {record === "D2" && (
        <div className="keeper-instructions">
          <p>{mechanismPremise}</p>
          <MechanismRules />
        </div>
      )}
      <p className="copied-record"><Icon name="journal" size={19} /> Copied to your journal.</p>
    </>
  );
}
