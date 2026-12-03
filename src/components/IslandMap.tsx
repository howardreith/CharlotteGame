import { sceneIds, sceneNames, type SceneId } from "../game/content.ts";

export function IslandMap({ current, onNavigate }: { current: SceneId; onNavigate: (scene: SceneId) => void }) {
  return (
    <div className="island-map" role="group" aria-label="Island locations">
      <svg className="map-paths" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
        <path d="M26 75Q47 66 74 75M74 75Q67 47 74 25M74 25Q51 35 26 25M74 75Q43 60 26 25" />
      </svg>
      {sceneIds.map((id) => (
        <button type="button" key={id} className={`map-node map-${id}`} aria-current={id === current ? "location" : undefined}
          onClick={() => onNavigate(id)}>
          <span>{sceneNames[id]}</span>
          {id === current && <small>You are here</small>}
        </button>
      ))}
    </div>
  );
}
