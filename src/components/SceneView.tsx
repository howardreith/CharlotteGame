import type { CSSProperties, RefObject } from "react";
import { sceneNames, type SceneId } from "../game/content.ts";
import { curtainConsole, scenes, stagePhotograph } from "../game/scenes.ts";
import { Icon, type IconName } from "./Icon.tsx";

type SceneAction = {
  point: readonly [number, number];
  label: string;
  icon: IconName;
  run: () => void;
};

function Hotspot({ action }: { action: SceneAction }) {
  const [x, y] = action.point;
  return (
    <button className="hotspot" style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}
      type="button" onClick={action.run} aria-label={action.label}>
      <span className="hotspot-mark"><Icon name={action.icon} size={16} /></span>
      <span className="hotspot-caption" aria-hidden="true">{action.label}</span>
    </button>
  );
}

export function SceneView({ sceneId, phase, highlight, headingRef, onInspect, onNavigate, onConsole, onPhotograph, onSkip }: {
  sceneId: SceneId;
  phase: "exploration" | "mechanism-complete" | "photograph";
  highlight: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onInspect: () => void;
  onNavigate: (scene: SceneId) => void;
  onConsole: () => void;
  onPhotograph: () => void;
  onSkip: () => void;
}) {
  const scene = scenes[sceneId];
  const isTheatre = sceneId === "theatre";
  const opening = phase === "mechanism-complete";
  const curtainsOpen = isTheatre && phase !== "exploration";
  const actions: SceneAction[] = [{ ...scene.inspection, icon: "inspect", run: onInspect }];
  if (isTheatre) actions.unshift({ ...curtainConsole, icon: "dial", run: onConsole });
  if (curtainsOpen) actions.unshift({ ...stagePhotograph, icon: "photo", run: onPhotograph });

  const description = curtainsOpen ? "The curtain parts. In the pool of stage light, a photograph waits." : scene.description;

  return (
    <main className="scene-shell" id="main-content" tabIndex={-1}>
      <header className="scene-heading">
        <h1 ref={headingRef} tabIndex={-1}>{sceneNames[sceneId]}</h1>
        <p aria-live="polite">{description}</p>
      </header>

      <figure className="scene-frame">
        <div className="scene-artwork" key={sceneId} data-highlight={highlight}>
          <img className="scene-image" src={curtainsOpen ? stagePhotograph.art : scene.art}
            alt={curtainsOpen ? stagePhotograph.stageAlt : scene.alt} width="1560" height="878" fetchPriority="high" />
          {curtainsOpen && <img className="stage-print" src={stagePhotograph.preview} alt="" />}
          {opening ? (
            <>
              <div className="curtain-animation" aria-hidden="true">
                <img className="curtain-panel curtain-left" src={scene.art} alt="" />
                <img className="curtain-panel curtain-right" src={scene.art} alt="" />
              </div>
              <button type="button" className="button button-dark scene-skip" onClick={onSkip}>Skip curtain opening</button>
            </>
          ) : (
            <>
              <div className="scene-hotspots" role="group" aria-label="Scene hotspots">
                {actions.map((action) => <Hotspot action={action} key={action.label} />)}
              </div>
              <nav className="scene-paths" aria-label="Paths from this room">
                {scene.paths.map(({ destination, point: [x, y], direction }) => (
                  <button type="button" className="scene-path" key={destination} data-direction={direction}
                    style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}
                    aria-label={`Go to ${sceneNames[destination]}`} onClick={() => onNavigate(destination)}>
                    <Icon name="arrow" size={20} />{sceneNames[destination]}
                  </button>
                ))}
              </nav>
            </>
          )}
        </div>
      </figure>
    </main>
  );
}
