# The Quiet Theatre

A two-part puzzle hunt for Charlotte. An evening playbill leads to an island where ten records across four rooms reveal how to set a six-position curtain mechanism. The game runs as a static site and saves progress in the current browser.

## Run locally

Install Node.js 22.18 or newer, then run these commands from the checkout.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To preview a production build, run these commands.

```sh
npm run build
npm run preview
```

Open `http://127.0.0.1:4173/`. Use **Settings → Restart → Restart game** for a fresh playthrough. Saves belong to the browser profile and the site's origin, including its port.

## Test

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:browser
```

The Node tests enumerate all 5,040 arrangements, check the effect of omitting each clue or room, and cover wordplay and save migration. The browser tests build the site with both `/` and `/CharlotteGame/`, serve those builds on loopback, and use Chromium for desktop keyboard and phone-sized touch play. They check scene hit targets at 320, 360, and 390 pixels and independently verify the GPS fields and original bytes of the JPEG saved through the game. Review screenshots are saved under `test-results/review/`.

## Host the static build

Build with the base that matches the final URL. Serve the contents of `dist/` as-is from that location. The app uses in-page navigation, so a project subdirectory needs no route rewrites.

| URL location | Build command | Local production preview |
| --- | --- | --- |
| Domain root | `npm run build` | `npm run preview` |
| GitHub Pages project | `npm run build -- --base=/CharlotteGame/` | `npm run preview -- --base=/CharlotteGame/` |

For a future GitHub Pages deployment, configure Pages to publish from a GitHub Actions workflow, build with the project base above, and use `dist/` as the Pages artifact. The published entry URL would be `https://howardreith.github.io/CharlotteGame/`. Use that full entry URL when preparing the QR code. Serve `photograph.jpg` as an ordinary static JPEG and exclude it from image optimization or metadata stripping. [Vite's static deployment guide](https://vite.dev/guide/static-deploy.html#github-pages)

## Maintain the game

- The owner guide contains the solutions, all hints, and the JPEG replacement procedure. It stays outside the site's build output and is visible in the public repository. [Owner guide](docs/Owner.md)
- The credits list the provenance of the art, sound, and fonts. [Art and audio credits](docs/Art-and-audio.md)
- `src/game/content.ts` holds clue text, relational rules, hints, and symbols. `src/game/scenes.ts` holds the room art and hotspot positions. `src/game/puzzles.ts` and `src/game/progress.ts` handle evaluation and progress.

React and React DOM are the site's runtime dependencies. Vite builds the site and TypeScript checks the code. The local tooling uses Playwright for browser interaction, Sharp for preparing display assets and decoding the downloaded JPEG, ExifTool for writing GPS tags, and ExifReader to check them independently.
