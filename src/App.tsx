import { useLayoutEffect, useReducer, useRef, useState, useEffect } from "react";
import { Icon, type IconName } from "./components/Icon.tsx";
import { Wordplay } from "./components/Wordplay.tsx";
import { SceneView } from "./components/SceneView.tsx";
import { Inspection, Notebook, WorkingArrangement } from "./components/Notebook.tsx";
import { IslandMap } from "./components/IslandMap.tsx";
import { Mechanism } from "./components/Mechanism.tsx";
import { Photograph } from "./components/Photograph.tsx";
import { Hints } from "./components/Hints.tsx";
import { Modal, type ModalView } from "./components/Modal.tsx";
import { clues, type ClueId, type SceneId } from "./game/content.ts";
import { hasProgress, loadProgress, progressReducer, saveProgress } from "./game/progress.ts";
import { useIslandAudio } from "./game/audio.ts";

type PanelName = "journal" | "map" | "hints" | "settings" | "mechanism" | "photograph" | "resume" | "restart";
type Panel = { name: PanelName; parent?: Panel } | { name: "inspection"; record: ClueId; parent?: Panel };

function ToolButton({ name, icon, onClick, pressed, count, compact }: {
  name: string;
  icon: IconName;
  onClick: () => void;
  pressed?: boolean;
  count?: number;
  compact?: boolean;
}) {
  return (
    <button className={`tool-button${compact ? " tool-compact" : ""}`} aria-label={name} type="button" aria-pressed={pressed}
      onClick={onClick} title={name}>
      <Icon name={icon} size={20} />
      <span>{name}</span>
      {count !== undefined && <span className="tool-count" aria-hidden="true">{count}</span>}
    </button>
  );
}

export default function App() {
  const [restored] = useState(loadProgress);
  const [progress, dispatch] = useReducer(progressReducer, restored);
  const [panel, setPanel] = useState<Panel | null>(() => hasProgress(restored) ? { name: "resume" } : null);
  const [restartCount, setRestartCount] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const { phase, sound, highlight } = progress;
  const scene = progress.phase === "gate" ? null : progress.scene;
  const completion = progress.phase === "photograph" ? progress.completion : undefined;
  const hintGroup = phase === "gate" ? "wordplay" : phase === "exploration" ? "adventure" : null;
  const audio = useIslandAudio(sound, scene === "dock" || scene === "observatory");

  useLayoutEffect(() => { saveProgress(progress); }, [progress]);

  useEffect(() => {
    if (phase !== "mechanism-complete") return;
    const timer = window.setTimeout(() => dispatch({ type: "finish-curtain" }), 1500);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const location = `${phase}:${scene ?? "playbill"}`;
  const lastLocation = useRef(location);
  useEffect(() => {
    if (location === lastLocation.current) return;
    lastLocation.current = location;
    if (!panel) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [location, panel]);

  function open(name: PanelName, canGoBack = false) {
    setPanel((current) => ({ name, parent: canGoBack && current ? current : undefined }));
  }
  function close() {
    setPanel(panel?.parent ?? null);
    if (panel?.name === "resume") {
      dispatch({ type: "acknowledge-revision" });
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    }
  }
  function navigate(next: SceneId) {
    dispatch({ type: "navigate", scene: next });
    setPanel(null);
  }
  function toggleSound() {
    if (!sound) audio.begin();
    dispatch({ type: "sound", enabled: !sound });
  }
  function inspect(record: ClueId) {
    dispatch({ type: "discover", record });
    setPanel({ name: "inspection", record });
  }
  function openCurtain() {
    setPanel(null);
    dispatch({ type: "activate" });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) dispatch({ type: "finish-curtain" });
    else audio.cue("curtain");
  }
  function restart() {
    dispatch({ type: "restart" });
    setRestartCount((count) => count + 1);
    setPanel(null);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    });
  }

  function getModal(): ModalView | null {
    switch (panel?.name) {
      case "resume":
        return { key: "resume", title: "Welcome back", size: "small", content: (
          <>
            <p>{progress.phase === "exploration" && progress.revisionPending
              ? "The curtain puzzle has been revised. Your wordplay notes and room were saved. Look for new records around the island."
              : "Pick up where you left off."}</p>
            <div className="modal-actions">
              <button className="button button-wine" type="button" onClick={close}>Continue</button>
              <button className="button button-paper" type="button" onClick={() => open("restart", true)}>Restart</button>
            </div>
          </>
        ) };
      case "restart":
        return { key: "restart", title: "Restart the game?", size: "small", content: (
          <>
            <p>Starting over clears your notes, discoveries, and settings in this browser.</p>
            <div className="modal-actions">
              <button className="button button-paper" type="button" onClick={close}>Keep playing</button>
              <button className="button button-wine" type="button" onClick={restart}>Restart game</button>
            </div>
          </>
        ) };
      case "settings":
        return { key: "settings", title: "Settings", size: "small", content: (
          <div className="settings-controls">
            <label className="setting"><span>Ambient sound</span><input type="checkbox" checked={sound} onChange={toggleSound} /></label>
            <label className="setting"><span>Highlight scene hotspots</span>
              <input type="checkbox" checked={highlight} onChange={(event) => dispatch({ type: "highlight", enabled: event.target.checked })} />
            </label>
            <button className="button button-paper" type="button" onClick={() => open("restart", true)}>Restart</button>
          </div>
        ) };
      case "hints":
        return hintGroup && { key: "hints", title: "Hints", size: "small", content: (
          <Hints group={hintGroup} count={progress.hintCounts[hintGroup]} onReveal={() => dispatch({ type: "hint", group: hintGroup })} />
        ) };
      case "map":
        return scene && { key: "map", title: "Island map", content: <IslandMap current={scene} onNavigate={navigate} /> };
      case "journal":
        return {
          key: "journal", title: "The keeper’s journal", size: "wide",
          headerContent: completion !== "legacy" && <WorkingArrangement arrangement={progress.arrangement} />,
          content: <Notebook records={progress.records} notes={progress.journalNotes}
            onNotesChange={(value) => dispatch({ type: "journal-note", value })} />,
        };
      case "inspection": {
        const info = clues[panel.record];
        return { key: panel.record, title: info.title, variant: info.material ?? "paper",
          content: <Inspection record={panel.record} /> };
      }
      case "mechanism":
        return { key: "mechanism", title: "The curtain mechanism", variant: "brass", size: "wide", content: (
          <Mechanism arrangement={progress.arrangement} completion={completion} onSelect={(index, symbol) => {
            dispatch({ type: "select-symbol", index, symbol });
            audio.cue("click");
          }} onActivate={openCurtain} onJournal={() => open("journal", true)}
            onHints={() => open("hints", true)} onPhotograph={() => open("photograph", true)} />
        ) };
      case "photograph":
        return phase === "photograph" ? { key: "photograph", title: "The photograph", variant: "photograph", size: "wide",
          content: <Photograph /> } : null;
      default:
        return null;
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to the game</a>
      <header className="site-header">
        <div className="site-header-inner" data-adventure={phase !== "gate"}>
          <div className="wordmark"><Icon name="theatre" size={29} /><span>The Quiet Theatre</span></div>
          <nav className="game-tools" aria-label="Game tools">
            {phase === "photograph" && <ToolButton name="Photograph" icon="photo" onClick={() => open("photograph")} />}
            {phase !== "gate" && <ToolButton name="Journal" icon="journal" count={progress.records.length} onClick={() => open("journal")} />}
            {phase !== "gate" && <ToolButton name="Map" icon="map" onClick={() => open("map")} />}
            {hintGroup && <ToolButton name="Hints" icon="hint" onClick={() => open("hints")} />}
          </nav>
          <div className="preferences" role="group" aria-label="Preferences">
            {phase !== "gate" && <ToolButton compact name="Sound" icon={sound ? "sound" : "mute"} pressed={sound} onClick={toggleSound} />}
            <ToolButton compact name="Settings" icon="settings" onClick={() => open("settings")} />
          </div>
        </div>
      </header>

      {progress.phase === "gate" ? (
        <Wordplay notes={progress.notes} dispatch={dispatch} headingRef={heading} key={restartCount} />
      ) : (
        <SceneView sceneId={progress.scene} phase={progress.phase} records={progress.records} highlight={highlight} headingRef={heading}
          onInspect={inspect} onNavigate={navigate} onConsole={() => open("mechanism")} onPhotograph={() => open("photograph")}
          onSkip={() => dispatch({ type: "finish-curtain" })} />
      )}
      <Modal view={getModal()} onClose={close} />
    </>
  );
}
