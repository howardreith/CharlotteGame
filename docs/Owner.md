# Owner guide for Howie

This guide contains both solutions and the destination. Share the game URL with Charlotte. The checkout is public, so someone who opens the repository or inspects the client files can find the answers and the reward. Only `dist/` belongs on the static host.

## The Understudies

Solve the clues and match each principal to the understudy that contains the same letters plus one. Read the extras in the principal cast's printed order. The password is **ENCORE**. Case and surrounding spaces are ignored, and the scratch fields and pairings are optional.

| Principal | Answer | Understudy | Answer | Extra |
| --- | --- | --- | --- | --- |
| 1 | BASS | C | BASES | E |
| 2 | ACTOR | F | CARTON | N |
| 3 | TENOR | A | CORNET | C |
| 4 | CAR | B | ORCA | O |
| 5 | LEAF | E | FLARE | R |
| 6 | REST | D | STEER | E |

The understudies appear as A, B, C, D, E, F, in that order.

### Wordplay hints

1. The two casts are connected by their letters.
2. Rearrange each principal’s letters and add one to find an understudy.
3. BASS can become BASES with an extra E. Keep the principals in their printed order.

## The island and the curtain

Charlotte finds ten records across the four rooms. Each inspected record is copied into the journal, which also shows her numbered arrangement and scratch notes. The arrows on the artwork lead to adjoining rooms, and the island map can take her to any room.

The six numbered positions take six distinct emblems from KEY, BELL, MOON, CROWN, STAR, ROSE, and MASK. One emblem is unused. Every record describes the same final arrangement. A clue about a symbol’s position requires that symbol to be present. Neighbors occupy consecutive numbers, including 3 and 4 on the two-row phone layout.

| Record | Artifact | Clue | Arrangements without it |
| --- | --- | --- | ---: |
| D1 | Arrival manifest in the wooden chest | The CROWN was cut from the performance. It is not used in the sequence. | 2 |
| D2 | Keeper’s journal | The KEY is not the first cue. | 2 |
| D3 | Lantern note | The ROSE and the STAR must not be next to one another. | 2 |
| L1 | Prompt book | The KEY comes before the STAR. | 2 |
| L2 | Cast-order card in the catalogue drawer | The KEY and the STAR are on opposite sides of the BELL. There may be other symbols in the gaps. | 2 |
| O1 | Telescope alignment note | The MOON comes before the ROSE. | 4 |
| O2 | Final-cue marker on the calibration plate | The ROSE is not the final cue. | 2 |
| O3 | Separation card in the instrument drawer | The KEY and the ROSE must not be next to one another. | 6 |
| T1 | Coupling plate beside the mechanism | The BELL and the STAR occupy neighboring positions. | 2 |
| T2 | Box-keeper’s note | The MOON and the ROSE must not be next to one another. | 3 |

### Deduction

1. The library puts KEY before BELL before STAR. The dock rules out KEY first, which leaves KEY in positions 2–4 and STAR in positions 4–6.
2. MOON precedes ROSE with at least one position between them, and ROSE is before the final cue. ROSE can be third, fourth, or fifth.
3. ROSE third would occupy one of KEY’s three possible positions and touch the other two. ROSE fifth would do the same to STAR’s three positions. ROSE is therefore fourth.
4. ROSE in fourth leaves KEY in second and STAR in sixth. Position 3 is next to ROSE, as is position 5.
5. MOON goes first because it precedes ROSE with at least one cue in between and KEY occupies second. BELL goes fifth, next to STAR.
6. MASK fills third because the manifest excludes CROWN.

The solution is **MOON · KEY · MASK · ROSE · BELL · STAR**. It is the only arrangement of 5,040 that satisfies all ten clues. Omitting the dock, library, observatory, or theatre clues leaves 8, 4, 19, or 4 arrangements respectively. Without the manifest, CROWN could occupy third. Without the coupling plate, BELL and MASK could exchange positions. The mechanism accepts the correct arrangement even with an incomplete journal.

### Adventure hints

1. Combine the two library notes. They establish an order for KEY, BELL, and STAR.
2. KEY cannot be first. In that three-symbol order, KEY has only three possible positions, and so does STAR. Write those possibilities down.
3. MOON is before ROSE but not next to it, and ROSE is not last. ROSE can therefore only be in position 3, 4, or 5.
4. If ROSE were third, none of KEY's possible positions would work. If ROSE were fifth, none of STAR's possible positions would work.
5. ROSE must be fourth. Its neighbor restrictions now place KEY second and STAR sixth. Use the remaining records to place MOON and BELL, then fill the last gap.

## The photograph

The original JPEG points to the Charing Cross area in central London. Tell Charlotte what the prize is personally after she reports what she found. The prize is a London trip to see two musicals.

| EXIF field | Stored value |
| --- | --- |
| GPSLatitude | Magnitude `51.50734` |
| GPSLatitudeRef | `N` |
| GPSLongitude | Magnitude `0.12768` |
| GPSLongitudeRef | `W` |
| Decoded signed coordinates | `51.50734, -0.12768` |

The coordinates were assigned for the puzzle. The still life was generated and depicts a fictional setting.

### Replace the JPEG or change the coordinates

1. Choose a locally available JPEG, PNG, or WebP that carries no visible location clues. Use art you own or are allowed to redistribute.
2. Edit `tools/photograph.destination.json` if the destination changes. Use signed decimal degrees. A negative longitude selects `W`, and a negative latitude selects `S`.
3. Run `npm ci`, then `npm run photo:prepare -- "path/to/your-image.jpg"`. The script applies the source orientation, creates a clean JPEG and a separate WebP preview, then uses the dev-only ExifTool binary to write the four standard GPS fields. An independent reader verifies both references, the unsigned longitude, and the decoded signed coordinates before the files are installed. [ExifTool GPS tags](https://exiftool.org/TagNames/GPS.html)
4. If the subject changes, update the photo description in `src/game/scenes.ts` and the provenance in `docs/Art-and-audio.md`. Keep the output named `photograph.jpg`.
5. Commit `public/photograph.jpg` and `src/assets/photograph-preview.webp` together with any relevant configuration or description changes. Run `npm run build` and `npm run test:browser` to verify the new file through the actual download.

The display preview is copied to the small print on the stage and to the inspection panel. Both download links serve the exact bytes of `public/photograph.jpg`. A host that strips image metadata will break the clue, so check the file once after deploying to the eventual host.

## Reset and review

Open **Settings → Restart → Restart game**. A resumed session also offers **Restart** on the **Welcome back** dialog. Closing the confirmation keeps the save. Restart clears the game's `quiet-theatre.progress.v1` and `quiet-theatre.progress.v2` keys for this origin. In a browser that blocks local storage, progress lasts for the open page.

Version-one island saves keep the unlocked gate, room, wordplay work and hints, and preferences. The revised island starts with fresh records, an empty arrangement, and fresh adventure hints. A completed version-one save keeps photograph access.

Use a new browser profile or private window for a fresh start alongside a completed playthrough.
