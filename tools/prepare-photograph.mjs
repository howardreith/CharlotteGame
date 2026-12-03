import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { exiftool } from "exiftool-vendored";
import sharp from "sharp";
import { checkPhotograph, readDestination } from "./check-photograph.mjs";

const [source, extra] = process.argv.slice(2);
if (!source || extra) {
  console.error("Usage: npm run photo:prepare -- <source image>");
  process.exit(1);
}

const publicFolder = fileURLToPath(new URL("../public/", import.meta.url));
const artworkFolder = fileURLToPath(new URL("../src/assets/", import.meta.url));
const destination = await readDestination();
if (!Number.isFinite(destination.latitude) || Math.abs(destination.latitude) > 90
  || !Number.isFinite(destination.longitude) || Math.abs(destination.longitude) > 180) {
  throw new Error("Set valid signed coordinates in tools/photograph.destination.json.");
}

const temporary = await mkdtemp(join(tmpdir(), "quiet-theatre-photo-"));
try {
  const photograph = join(temporary, "photograph.jpg");
  const preview = join(temporary, "photograph-preview.webp");
  // Normalize the orientation and strip source metadata before setting the puzzle's GPS tags.
  await sharp(resolve(source)).autoOrient().flatten({ background: "#201c19" }).jpeg({ quality: 92, mozjpeg: true }).toFile(photograph);
  await sharp(photograph).resize({ width: 980, withoutEnlargement: true }).webp({ quality: 85 }).toFile(preview);

  await exiftool.write(photograph, {
    "GPS:GPSLatitude": Math.abs(destination.latitude),
    "GPS:GPSLatitudeRef": destination.latitude < 0 ? "S" : "N",
    "GPS:GPSLongitude": Math.abs(destination.longitude),
    "GPS:GPSLongitudeRef": destination.longitude < 0 ? "W" : "E",
  });
  await checkPhotograph(await readFile(photograph));

  await mkdir(publicFolder, { recursive: true });
  await mkdir(artworkFolder, { recursive: true });
  await copyFile(photograph, join(publicFolder, "photograph.jpg"));
  await copyFile(preview, join(artworkFolder, "photograph-preview.webp"));
  console.log("Prepared the original JPEG and its display preview. EXIF GPS verified.");
} finally {
  await exiftool.end();
  await rm(temporary, { recursive: true, force: true });
}
