import dockArt from "../assets/dock.webp";
import libraryArt from "../assets/library.webp";
import observatoryArt from "../assets/observatory.webp";
import theatreArt from "../assets/theatre.webp";
import openTheatreArt from "../assets/theatre-open.webp";
import photographPreview from "../assets/photograph-preview.webp";
import type { RecordId, SceneId } from "./content.ts";

type Point = readonly [xPercent: number, yPercent: number];
type Inspection = { point: Point; label: string; title: string; record: RecordId };
type Scene = {
  art: string;
  alt: string;
  description: string;
  inspection: Inspection;
  paths: readonly SceneId[];
};

export const scenes: Record<SceneId, Scene> = {
  dock: {
    art: dockArt,
    alt: "A lantern and leather journal on a blustery wooden dock, with a path climbing from the misty sea.",
    description: "A lantern burns beside the keeper’s journal. The tide slips beneath the boards.",
    inspection: { point: [29, 68], label: "Read the dock journal", title: "The dock journal", record: "I" },
    paths: ["library"],
  },
  library: {
    art: libraryArt,
    alt: "Shelves of old books surround a lamplit desk with an open archive page and an arched window behind it.",
    description: "Warm lamplight falls across an open page. Beyond the window, the coast is almost lost in fog.",
    inspection: { point: [60, 71], label: "Read the archive page", title: "The archive page", record: "II" },
    paths: ["dock", "observatory", "theatre"],
  },
  observatory: {
    art: observatoryArt,
    alt: "A brass telescope on a pedestal overlooks the sea. A broad calibration plate is fixed to its base.",
    description: "A brass instrument points out to sea. Its calibration plate catches the light.",
    inspection: { point: [67, 69], label: "Read the calibration plate", title: "The calibration plate", record: "III" },
    paths: ["library", "theatre"],
  },
  theatre: {
    art: theatreArt,
    alt: "Empty velvet seats face a closed red curtain. A brass console with four dials stands in the aisle.",
    description: "The curtain hangs still. A brass console stands at the foot of the stage.",
    inspection: { point: [70, 78], label: "Read the console card", title: "The console card", record: "IV" },
    paths: ["library", "observatory"],
  },
};

export const dockPath = { point: [73, 45] as Point, label: "Follow the path to the library" };
export const curtainConsole = { point: [57.5, 73.5] as Point, label: "Inspect the curtain mechanism" };
export const stagePhotograph = {
  point: [50, 42] as Point,
  label: "Inspect the photograph",
  art: openTheatreArt,
  stageAlt: "The opened curtains frame a small photograph on a warmly lit table at centre stage.",
  preview: photographPreview,
  alt: "A deep red rose with green leaves resting on the edge of a weathered stone bench.",
  original: `${import.meta.env.BASE_URL}photograph.jpg`,
};
