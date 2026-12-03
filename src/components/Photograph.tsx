import { finaleMessage } from "../game/content.ts";
import { stagePhotograph } from "../game/scenes.ts";
import { Icon } from "./Icon.tsx";

export function Photograph() {
  return (
    <div className="photograph-layout">
      <div className="photograph-mat"><img src={stagePhotograph.preview} alt={stagePhotograph.alt} /></div>
      <div className="photograph-letter">
        {finaleMessage.map((line) => <p key={line}>{line}</p>)}
        <div className="photograph-actions">
          <a className="button button-gold" href={stagePhotograph.original} download="photograph.jpg">
            <Icon name="download" />Download photograph
          </a>
          <a className="button button-quiet photograph-original" href={stagePhotograph.original} target="_blank" rel="noopener">Open original</a>
        </div>
      </div>
    </div>
  );
}
