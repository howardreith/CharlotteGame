import { combinationRule, experiments, recordIds, sceneNames, type Experiment, type RecordId } from "../game/content.ts";
import { Icon } from "./Icon.tsx";

export function MechanismRules() {
  return (
    <div className="mechanism-rules">
      <p>{combinationRule}</p>
      <dl className="lamp-key">
        <div><dt><span className="lamp lamp-green" aria-hidden="true" />Green</dt><dd>A correct symbol in the correct position.</dd></div>
        <div><dt><span className="lamp lamp-amber" aria-hidden="true" />Amber</dt><dd>A correct symbol in a different position.</dd></div>
      </dl>
      <p>The lamps count the whole attempt. Symbols counted in neither category are absent.</p>
    </div>
  );
}

export function RecordCard({ experiment }: { experiment: Experiment }) {
  return (
    <section className="record-card" aria-label={`Experiment ${experiment.id}`}>
      <header className="record-heading">
        <h3>Experiment {experiment.id}</h3>
        <span>{sceneNames[experiment.scene]}</span>
      </header>
      <ol className="record-sequence" aria-label="Attempt, left to right" role="list">
        {experiment.attempt.map((symbol) => (
          <li key={symbol}><Icon name={symbol} size={26} /><span>{symbol}</span></li>
        ))}
      </ol>
      <div className="record-counts" role="group" aria-label="Lamp totals">
        <span><i className="lamp lamp-green" aria-hidden="true" />{experiment.green} in place</span>
        <span className="count-separator" aria-hidden="true">/</span>
        <span><i className="lamp lamp-amber" aria-hidden="true" />{experiment.amber} elsewhere</span>
      </div>
    </section>
  );
}

export function Notebook({ records }: { records: readonly RecordId[] }) {
  if (!records.length) {
    return <p className="empty-notebook">Records you inspect will appear here. The keeper’s journal at the dock has instructions for the curtain mechanism.</p>;
  }

  return (
    <>
      {records.includes("I") && <MechanismRules />}
      <p className="records-summary">{records.length} of {recordIds.length} experiments collected</p>
      <div className="records-grid">
        {recordIds.filter((id) => records.includes(id)).map((id) => <RecordCard key={id} experiment={experiments[id]} />)}
      </div>
    </>
  );
}

export function Inspection({ record }: { record: RecordId }) {
  return (
    <>
      {record === "I" && <MechanismRules />}
      <RecordCard experiment={experiments[record]} />
      <p className="copied-record"><Icon name="journal" size={19} /> Copied to your journal.</p>
    </>
  );
}
