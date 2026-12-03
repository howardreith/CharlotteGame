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

The dock journal explains the rules and gives Experiment I. The library archive page carries II, the observatory calibration plate III, and the theatre console card IV. Each inspected record is automatically copied into the keeper's journal. The island map can take Charlotte to any of the four places.

Each experiment describes a left-to-right sequence. Green counts symbols in the correct position. Amber counts symbols in a different position. The combination contains four distinct symbols from KEY, BELL, MOON, CROWN, STAR, and ROSE.

| Record | Attempt | Green | Amber |
| --- | --- | ---: | ---: |
| I | KEY, BELL, MOON, CROWN | 2 | 0 |
| II | CROWN, STAR, ROSE, BELL | 0 | 3 |
| III | BELL, STAR, CROWN, KEY | 0 | 3 |
| IV | STAR, MOON, CROWN, KEY | 0 | 2 |

### Deduction

1. Record I contains exactly two correct symbols. STAR and ROSE, the two symbols outside that experiment, must both be present.
2. Record II contains three correct symbols including STAR and ROSE, so exactly one of CROWN and BELL is present.
3. Record III contains three correct symbols including STAR and exactly one of CROWN and BELL, so KEY must also be present.
4. Record IV already contains its two correct symbols, STAR and KEY. MOON and CROWN are absent.
5. BELL is therefore present. Record I fixes KEY first and BELL second.
6. Record II has zero symbols in place, so ROSE cannot be third. STAR is third and ROSE is fourth.

The solution is **KEY, BELL, STAR, ROSE**. Of 360 possible distinct sequences, one satisfies all records. Removing I, II, III, or IV leaves 8, 3, 2, or 2 candidates, respectively. KEY, ROSE, STAR, CROWN fits I–III and fails IV. The mechanism accepts the correct sequence as soon as Charlotte enters it, even if her journal is incomplete.

### Adventure hints

1. Add the two lamp counts. That tells you how many symbols from an experiment belong to the final combination.
2. The first experiment includes exactly two correct symbols. Which two symbols are missing from that experiment?
3. STAR and ROSE both belong. The second experiment tells you that exactly one of CROWN and BELL belongs.
4. Use the third record to establish KEY, then the fourth to exclude CROWN. The first record fixes KEY and BELL in place.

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

### Final hints

1. Some details live outside the frame.
2. A photograph can carry information about where it was made.
3. Inspect the original JPEG’s EXIF GPS information.

### Replace the JPEG or change the coordinates

1. Choose a locally available JPEG, PNG, or WebP that carries no visible location clues. Use art you own or are allowed to redistribute.
2. Edit `tools/photograph.destination.json` if the destination changes. Use signed decimal degrees. A negative longitude selects `W`, and a negative latitude selects `S`.
3. Run `npm ci`, then `npm run photo:prepare -- "path/to/your-image.jpg"`. The script applies the source orientation, creates a clean JPEG and a separate WebP preview, then uses the dev-only ExifTool binary to write the four standard GPS fields. An independent reader verifies both references, the unsigned longitude, and the decoded signed coordinates before the files are installed. [ExifTool GPS tags](https://exiftool.org/TagNames/GPS.html)
4. If the subject changes, update the photo description in `src/game/scenes.ts` and the provenance in `docs/Art-and-audio.md`. Keep the output named `photograph.jpg`.
5. Commit `public/photograph.jpg` and `src/assets/photograph-preview.webp` together with any relevant configuration or description changes. Run `npm run build` and `npm run test:browser` to verify the new file through the actual download.

The display preview is copied to the small print on the stage and to the inspection panel. Both download links serve the exact bytes of `public/photograph.jpg`. A host that strips image metadata will break the clue, so check the file once after deploying to the eventual host.

## Reset and review

Open **Settings → Restart → Restart game**. A resumed session also offers **Restart** on the **Welcome back** dialog. Closing the confirmation keeps the save. The game resets only `quiet-theatre.progress.v1` for this origin. In a browser that blocks local storage, progress lasts for the open page.

Use a new browser profile or private window for a fresh start alongside a completed playthrough. Browse the production build and try a final download on the device Charlotte is most likely to use. The expected duration is a design target of 5–10 minutes for the playbill and 10–20 minutes for the island.
