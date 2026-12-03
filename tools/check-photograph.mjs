import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ExifReader from "exifreader";

export async function readDestination() {
  return JSON.parse(await readFile(new URL("./photograph.destination.json", import.meta.url), "utf8"));
}

export async function checkPhotograph(bytes) {
  const destination = await readDestination();
  assert.equal(bytes.subarray(0, 2).toString("hex"), "ffd8", "JPEG start marker");
  assert.equal(bytes.subarray(-2).toString("hex"), "ffd9", "JPEG end marker");

  const { exif, gps } = ExifReader.load(bytes, { expanded: true });
  assert.equal(exif?.GPSLatitudeRef?.value?.[0], destination.latitude < 0 ? "S" : "N");
  assert.equal(exif?.GPSLongitudeRef?.value?.[0], destination.longitude < 0 ? "W" : "E");

  const longitudeMagnitude = exif.GPSLongitude.value.reduce((total, [numerator, denominator], index) => (
    total + numerator / denominator / 60 ** index
  ), 0);
  assert.ok(Math.abs(longitudeMagnitude - Math.abs(destination.longitude)) < 1e-7, "Unsigned EXIF longitude");
  assert.ok(Math.abs(gps?.Latitude - destination.latitude) < 1e-7, "Decoded signed latitude");
  assert.ok(Math.abs(gps?.Longitude - destination.longitude) < 1e-7, "Decoded signed longitude");
}
