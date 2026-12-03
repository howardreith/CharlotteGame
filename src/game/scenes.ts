import dockArt from "../assets/dock.webp";
import libraryArt from "../assets/library.webp";
import observatoryArt from "../assets/observatory.webp";
import theatreArt from "../assets/theatre.webp";
import openTheatreArt from "../assets/theatre-open.webp";
import photographPreview from "../assets/photograph-preview.webp";
import type { ClueId, SceneId } from "./content.ts";

type Point = readonly [xPercent: number, yPercent: number];
type Inspection = {
  record: ClueId;
  point: Point;
  compactPoint?: Point;
  label: string;
  icon: "inspect" | "journal" | "note" | "drawer";
};
type RoomPath = { destination: SceneId; point: Point; direction: "left" | "right" | "up" | "down" };
type Scene = {
  art: string;
  alt: string;
  description: string;
  inspections: readonly Inspection[];
  paths: readonly RoomPath[];
};

export const scenes: Record<SceneId, Scene> = {
  dock: {
    art: dockArt,
    alt: "A lantern and leather journal on a blustery wooden dock, with a path climbing from the misty sea.",
    description: "The keeper’s journal rests on a wooden chest. A folded note is tucked behind the lantern bracket.",
    inspections: [
      { record: "D1", point: [22, 84], compactPoint: [13, 84], label: "Open the wooden chest", icon: "drawer" },
      { record: "D2", point: [29, 68], label: "Read the keeper’s journal", icon: "journal" },
      { record: "D3", point: [10, 29], label: "Unfold the lantern note", icon: "note" },
    ],
    paths: [{ destination: "library", point: [73, 45], direction: "up" }],
  },
  library: {
    art: libraryArt,
    alt: "Shelves of old books surround a lamplit desk with an open archive page and an arched window behind it.",
    description: "Lamplight falls across an open prompt book. Small catalogue drawers line the wall behind it.",
    inspections: [
      { record: "L1", point: [60, 71], label: "Read the prompt book", icon: "journal" },
      { record: "L2", point: [74, 25], label: "Open the catalogue drawer", icon: "drawer" },
    ],
    paths: [
      { destination: "observatory", point: [4, 45], direction: "left" },
      { destination: "dock", point: [32, 87], direction: "down" },
      { destination: "theatre", point: [96, 59], direction: "right" },
    ],
  },
  observatory: {
    art: observatoryArt,
    alt: "A brass telescope on a pedestal overlooks the sea. A broad calibration plate is fixed to its base.",
    description: "A brass instrument points out to sea. Its calibration plate catches the light.",
    inspections: [
      { record: "O1", point: [55, 24], label: "Inspect the telescope collar", icon: "note" },
      { record: "O2", point: [65, 71], label: "Read the calibration plate", icon: "inspect" },
      { record: "O3", point: [91, 63], label: "Open the instrument drawer", icon: "drawer" },
    ],
    paths: [
      { destination: "library", point: [4, 79], direction: "left" },
      { destination: "theatre", point: [96, 16], direction: "right" },
    ],
  },
  theatre: {
    art: theatreArt,
    alt: "Empty velvet seats face a closed red curtain. A brass console with six selectors stands in the aisle. A note hangs from the left box railing.",
    description: "The curtain hangs still behind the six-position console. An envelope hangs from the royal box.",
    inspections: [
      { record: "T1", point: [70, 78], label: "Read the coupling plate", icon: "inspect" },
      { record: "T2", point: [10, 20], label: "Open the box-keeper’s note", icon: "note" },
    ],
    paths: [
      { destination: "library", point: [4, 57], direction: "left" },
      { destination: "observatory", point: [96, 16], direction: "right" },
    ],
  },
};

export const curtainConsole = { point: [53, 74] as Point, label: "Inspect the curtain mechanism" };
export const stagePhotograph = {
  point: [50, 42] as Point,
  label: "Inspect the photograph",
  art: openTheatreArt,
  stageAlt: "The opened curtains frame a small photograph on a warmly lit table at centre stage. The six-position console stands in the aisle.",
  preview: photographPreview,
  alt: "A deep red rose with green leaves resting on the edge of a weathered stone bench.",
  original: `${import.meta.env.BASE_URL}photograph.jpg`,
};
