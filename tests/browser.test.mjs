import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { chromium, devices } from "playwright";
import sharp from "sharp";
import { build, preview } from "vite";
import { clueIds, clues, hints, symbols } from "../src/game/content.ts";
import { checkPhotograph } from "../tools/check-photograph.mjs";

const review = resolve("test-results/review");
const saveKey = "quiet-theatre.progress.v2";
const legacySaveKey = "quiet-theatre.progress.v1";
const original = new URL("../public/photograph.jpg", import.meta.url);
const servers = [];
const solution = ["MOON", "KEY", "MASK", "ROSE", "BELL", "STAR"];
const phoneWidths = [320, 360, 390];
const inspectionActions = {
  D1: "Open the wooden chest",
  D2: "Read the keeper’s journal",
  D3: "Unfold the lantern note",
  L1: "Read the prompt book",
  L2: "Open the catalogue drawer",
  O1: "Inspect the telescope collar",
  O2: "Read the calibration plate",
  O3: "Open the instrument drawer",
  T1: "Read the coupling plate",
  T2: "Open the box-keeper’s note",
};
let browser;
let rootUrl;
let projectUrl;

async function serve(base, folder) {
  const buildOptions = { outDir: resolve(".cache", "browser", folder), emptyOutDir: true };
  await build({ configFile: false, base, build: buildOptions, logLevel: "warn" });
  const server = await preview({
    configFile: false, base, build: buildOptions, logLevel: "warn",
    preview: { host: "127.0.0.1", port: 0, strictPort: true },
  });
  servers.push(server);
  return `http://127.0.0.1:${server.httpServer.address().port}${base}`;
}

before(async () => {
  await mkdir(review, { recursive: true });
  rootUrl = await serve("/", "root");
  projectUrl = await serve("/CharlotteGame/", "project");
  browser = await chromium.launch();
}, { timeout: 60_000 });

after(async () => {
  await browser?.close();
  await Promise.all(servers.map((server) => server.close()));
});

const button = (within, name) => within.getByRole("button", { name, exact: true });
const tooltip = (page) => page.getByRole("group", { name: "Scene hotspots" });
const paths = (page) => page.locator(".scene-artwork").getByRole("navigation", { name: "Paths from this room" });
const tools = (page) => page.getByRole("navigation", { name: "Game tools" });
const dialog = (page) => page.getByRole("dialog");

async function heading(page, name) {
  await page.getByRole("heading", { level: 1, name, exact: true }).waitFor();
}

async function closeDialog(page) {
  await page.keyboard.press("Escape");
  await dialog(page).waitFor({ state: "hidden" });
}

async function enterPassword(page) {
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("  eNcOrE  ");
  await password.press("Enter");
  await heading(page, "Landing dock");
}

async function assertNoHorizontalOverflow(page) {
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  assert.ok(fits, "The page must fit the viewport without horizontal scrolling");
  const activeDialog = dialog(page);
  if (await activeDialog.isVisible()) {
    assert.ok(await activeDialog.evaluate((element) => element.scrollWidth <= element.clientWidth), "Dialog contents must fit");
  }
}

async function screenshot(page, file) {
  await page.evaluate(() => document.fonts.ready);
  await assertNoHorizontalOverflow(page);
  await page.screenshot({ path: join(review, file), fullPage: true, animations: "disabled" });
}

function operate(control, touch) {
  return touch ? control.tap() : control.press("Enter");
}

const position = (page, index) => dialog(page).getByRole("button", { name: new RegExp(`^Position ${index + 1}, `) });
const palette = (page) => dialog(page).getByRole("region", { name: /Choose an emblem for position/ });

async function chooseArrangement(page, sequence, touch = false) {
  for (const [index, symbol] of sequence.entries()) {
    const control = position(page, index);
    if ((await control.getAttribute("aria-label")).endsWith(`, ${symbol}`)) continue;
    await operate(control, touch);
    await operate(button(palette(page), symbol), touch);
  }
}

async function checkArrangement(page, sequence) {
  for (const [index, symbol] of sequence.entries()) {
    assert.equal(await position(page, index).getAttribute("aria-label"), `Position ${index + 1}, ${symbol ?? "empty"}`);
  }
}

async function inspect(page, id, touch = false) {
  const action = inspectionActions[id];
  await operate(button(tooltip(page), action), touch);
  await dialog(page).getByRole("heading", { name: clues[id].title, exact: true }).waitFor();
  assert.ok(await dialog(page).getByText(clues[id].text, { exact: true }).isVisible());
  assert.ok(await dialog(page).getByText(clues[id].source, { exact: true }).isVisible());
  assert.ok(await dialog(page).getByText("Copied to your journal.").isVisible());
  if (touch) await button(dialog(page), "Close dialog").tap();
  else {
    await closeDialog(page);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), action);
  }
}

async function checkArtworkTargets(page) {
  const art = page.locator(".scene-artwork");
  for (const width of phoneWidths) {
    await page.setViewportSize({ width, height: 740 });
    await assertNoHorizontalOverflow(page);
    const failures = await art.evaluate((element) => {
      const frame = element.getBoundingClientRect();
      const targets = Array.from(element.querySelectorAll("button")).map((button) => ({
        button, name: button.getAttribute("aria-label"), box: button.getBoundingClientRect(),
      }));
      const failures = [];
      for (const [index, { button, name, box }] of targets.entries()) {
        if (box.width < 44 || box.height < 44) failures.push(`${name} is smaller than 44px`);
        if (box.left < frame.left || box.right > frame.right || box.top < frame.top || box.bottom > frame.bottom) {
          failures.push(`${name} extends beyond the artwork`);
        }
        for (const { name: other, box: otherBox } of targets.slice(index + 1)) {
          if (Math.min(box.right, otherBox.right) - Math.max(box.left, otherBox.left) > 0.5
            && Math.min(box.bottom, otherBox.bottom) - Math.max(box.top, otherBox.top) > 0.5) {
            failures.push(`${name} overlaps ${other}`);
          }
        }
        for (const [x, y] of [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]]) {
          const hit = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y);
          if (!button.contains(hit)) failures.push(`${name} cannot be tapped at (${x}, ${y})`);
        }
      }
      return failures;
    });
    assert.deepEqual(failures, [], `Artwork controls at ${width}px in ${await page.locator("h1").innerText()}`);
  }
}

async function checkPhonePositions(page) {
  for (const width of phoneWidths) {
    await page.setViewportSize({ width, height: 740 });
    await assertNoHorizontalOverflow(page);
    const positions = await dialog(page).getByRole("list", { name: "Positions 1 through 6" })
      .getByRole("listitem").evaluateAll((items) => items.map((item) => {
        const face = item.querySelector(".position-face").getBoundingClientRect();
        return { number: item.querySelector(".position-number").textContent, x: face.x, y: face.y, width: face.width, height: face.height };
      }));
    assert.deepEqual(positions.map(({ number }) => number), ["1", "2", "3", "4", "5", "6"]);
    for (const item of positions) assert.ok(item.width >= 44 && item.height >= 44);
    assert.deepEqual(positions.map(({ y }) => y), [positions[0].y, positions[0].y, positions[0].y, positions[3].y, positions[3].y, positions[3].y]);
    assert.ok(positions[0].x < positions[1].x && positions[1].x < positions[2].x && positions[0].y < positions[3].y);
  }
}

async function getDownload(page, base, name, touch = false) {
  const link = dialog(page).getByRole("link", { name: "Download photograph", exact: true });
  assert.equal(await link.getAttribute("href"), `${base}photograph.jpg`);
  const downloadStarted = page.waitForEvent("download");
  if (touch) await link.tap();
  else await link.click();
  const download = await downloadStarted;
  assert.equal(download.suggestedFilename(), "photograph.jpg");
  assert.equal(new URL(download.url()).pathname, `${base}photograph.jpg`);

  const savedFile = resolve("test-results", name);
  await download.saveAs(savedFile);
  const bytes = await readFile(savedFile);
  assert.deepEqual(bytes, await readFile(original), "Browser download matches the committed JPEG byte-for-byte");
  assert.equal((await sharp(bytes).metadata()).format, "jpeg");
  await sharp(bytes).stats(); // Decode the actual downloaded image data.
  await checkPhotograph(bytes);
}

test("desktop production playthrough, reloads and original JPEG at the project base path", { timeout: 90_000 }, async (t) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  const rewardResponses = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    const pathname = new URL(response.url()).pathname;
    if (response.status() >= 400) errors.push(`${response.status()} ${pathname}`);
    if (pathname.endsWith("/photograph.jpg")) rewardResponses.push(pathname);
  });

  await page.goto(projectUrl);
  await heading(page, "The Understudies");
  for (const clue of [
    "Substances that neutralize acids.",
    "Control a ship's direction.",
    "A burst of gas and energy from the sun.",
    "A cardboard container, such as for milk.",
  ]) assert.ok(await page.getByText(clue).isVisible());
  await screenshot(page, "01-wordplay.png");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to the game");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "main-content");

  const principal = page.getByLabel("Principal 1 scratch answer", { exact: true });
  const understudy = page.getByLabel("Understudy C scratch answer", { exact: true });
  const pair = page.getByLabel("Pair principal 1 with an understudy", { exact: true });
  const password = page.getByLabel("Password", { exact: true });
  assert.equal(await password.getAttribute("type"), "text");
  await principal.fill("BASS");
  await understudy.fill("BASES");
  await pair.selectOption("C");
  await password.fill("OVERTURE");
  await password.press("Enter");
  assert.match(await page.getByRole("status").textContent(), /door stays closed/);
  assert.equal(await principal.inputValue(), "BASS");
  assert.equal(await pair.inputValue(), "C");

  await button(tools(page), "Hints").focus();
  await page.keyboard.press("Enter");
  assert.equal(await dialog(page).getByText("The two casts are connected by their letters.").count(), 0);
  await page.keyboard.press("Tab");
  assert.ok(await dialog(page).evaluate((element) => element.contains(document.activeElement)));
  await button(dialog(page), "Reveal a hint").click();
  assert.ok(await dialog(page).getByText("The two casts are connected by their letters.").isVisible());
  assert.equal(await dialog(page).getByText(/Rearrange each principal/).count(), 0);
  await closeDialog(page);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Hints");

  await page.reload();
  await button(dialog(page), "Continue").click();
  assert.equal(await principal.inputValue(), "BASS");
  assert.equal(await understudy.inputValue(), "BASES");
  assert.equal(await pair.inputValue(), "C");
  await button(tools(page), "Hints").click();
  assert.ok(await dialog(page).getByText("The two casts are connected by their letters.").isVisible());
  await closeDialog(page);
  await enterPassword(page);

  await screenshot(page, "02-landing-dock.png");
  assert.equal(await page.locator(".scene-frame figcaption").count(), 0);
  await inspect(page, "D3");
  await button(tools(page), "Journal").press("Enter");
  assert.ok(await dialog(page).getByText(/1 of 10 records collected/).isVisible());
  assert.ok(await dialog(page).getByText("1 of 3 collected · 2 remaining", { exact: true }).isVisible());
  assert.equal(await dialog(page).getByText(clues.D1.text, { exact: true }).count(), 0);
  await closeDialog(page);
  await inspect(page, "D1");
  await inspect(page, "D2");
  await inspect(page, "D3"); // Reopening a record should not add a second copy.
  await button(paths(page), "Go to Library").press("Enter");
  await heading(page, "Library");
  await inspect(page, "L2");
  await inspect(page, "L1");
  await button(tools(page), "Map").press("Enter");
  assert.ok(await dialog(page).locator('[aria-current="location"]').getByText("Library", { exact: true }).isVisible());
  await closeDialog(page);
  await button(paths(page), "Go to Observatory").press("Enter");
  await heading(page, "Observatory");
  await inspect(page, "O2");
  await inspect(page, "O3");
  await inspect(page, "O1");

  await button(paths(page), "Go to Theatre").press("Enter");
  await heading(page, "Theatre");
  await inspect(page, "T2");
  await inspect(page, "T1");
  await button(tools(page), "Journal").press("Enter");
  assert.ok(await dialog(page).getByText(/10 of 10 records collected/).isVisible());
  assert.deepEqual(await dialog(page).getByRole("heading", { level: 4 }).allTextContents(), clueIds.map((id) => clues[id].title));
  await screenshot(page, "03-journal.png");
  await closeDialog(page);

  await button(tooltip(page), "Inspect the curtain mechanism").press("Enter");
  await button(dialog(page), "Activate").press("Enter");
  assert.ok(await dialog(page).getByText("Choose an emblem for each of the six positions.").isVisible());
  await position(page, 0).press("Enter");
  assert.deepEqual(await palette(page).getByRole("button").allTextContents(), [...symbols]);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "KEY");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Position 1, MOON");
  await position(page, 0).press("Enter");
  await page.keyboard.press("Escape");
  assert.equal(await palette(page).count(), 0);
  assert.ok(await dialog(page).isVisible());

  const duplicate = ["MOON", "MOON", "MASK", "ROSE", "BELL", "STAR"];
  await chooseArrangement(page, duplicate);
  await button(dialog(page), "Activate").press("Enter");
  assert.ok(await dialog(page).getByText("The mechanism accepts each symbol only once.").isVisible());
  await checkArrangement(page, duplicate);

  const nearMisses = [
    ["MOON", "KEY", "CROWN", "ROSE", "BELL", "STAR"],
    ["MOON", "KEY", "BELL", "ROSE", "MASK", "STAR"],
  ];
  for (const nearMiss of nearMisses) {
    await chooseArrangement(page, nearMiss);
    await button(dialog(page), "Activate").press("Enter");
    assert.equal(await dialog(page).getByRole("status").textContent(), "The curtain stays still. Try another arrangement.");
    await checkArrangement(page, nearMiss);
  }
  const working = nearMisses[1];
  const note = "Compare the possibilities for positions 3 and 5.";
  await button(dialog(page), "Journal").press("Enter");
  assert.deepEqual(await dialog(page).locator(".arrangement-preview strong").allTextContents(), working);
  assert.ok(await dialog(page).getByText(/10 of 10 records collected/).isVisible());
  await dialog(page).getByLabel("Scratch notes").fill(note);
  await page.keyboard.press("Escape");
  await checkArrangement(page, working);
  await button(dialog(page), "Hints").press("Enter");
  assert.equal(await dialog(page).getByText(hints.adventure[0], { exact: true }).count(), 0);
  await button(dialog(page), "Reveal a hint").press("Enter");
  assert.ok(await dialog(page).getByText(hints.adventure[0], { exact: true }).isVisible());
  assert.equal(await dialog(page).getByText(hints.adventure[1], { exact: true }).count(), 0);
  await page.keyboard.press("Escape");
  await checkArrangement(page, working);
  assert.deepEqual(rewardResponses, []);
  assert.equal(await page.getByRole("link", { name: "Download photograph" }).count(), 0);

  await page.reload();
  await button(dialog(page), "Continue").click();
  await heading(page, "Theatre");
  await button(tooltip(page), "Inspect the curtain mechanism").press("Enter");
  await checkArrangement(page, working);
  await button(dialog(page), "Journal").press("Enter");
  assert.equal(await dialog(page).getByLabel("Scratch notes").inputValue(), note);
  await page.keyboard.press("Escape");
  await button(dialog(page), "Hints").press("Enter");
  assert.ok(await dialog(page).getByText(hints.adventure[0], { exact: true }).isVisible());
  await page.keyboard.press("Escape");

  await chooseArrangement(page, solution);
  await button(dialog(page), "Activate").press("Enter");
  await button(page, "Skip curtain opening").waitFor();
  await button(tooltip(page), "Inspect the photograph").waitFor();
  assert.equal(await button(tools(page), "Hints").count(), 0);
  await screenshot(page, "08-open-stage.png");
  await button(tooltip(page), "Inspect the curtain mechanism").press("Enter");
  assert.ok(await dialog(page).getByText("The mechanism is engaged. The curtain is open.").isVisible());
  await screenshot(page, "04-completed-mechanism.png");
  await closeDialog(page);

  await button(tooltip(page), "Inspect the photograph").press("Enter");
  for (const sentence of [
    "Every journey has a destination.",
    "When you stand in the place this photograph points to, your prize awaits.",
    "Tell Howie when you discover where that is.",
  ]) assert.ok(await dialog(page).getByText(sentence, { exact: true }).isVisible());
  assert.equal(await dialog(page).getByText(/London|GPS|EXIF|musical/i).count(), 0);
  assert.equal(await button(dialog(page), "Hints").count(), 0);
  await screenshot(page, "05-photograph.png");
  await getDownload(page, "/CharlotteGame/", "project-photograph.jpg");

  await page.reload();
  await button(dialog(page), "Continue").click();
  await button(tools(page), "Photograph").click();
  assert.ok(await dialog(page).getByRole("link", { name: "Download photograph" }).isVisible());
  assert.equal(await button(dialog(page), "Hints").count(), 0);
  assert.deepEqual(errors, []);
});

test("phone playthrough and clear artwork hit targets at 320, 360 and 390 pixels", { timeout: 60_000 }, async (t) => {
  const context = await browser.newContext({ ...devices["iPhone 13"], reducedMotion: "reduce", acceptDownloads: true });
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(rootUrl);
  await assertNoHorizontalOverflow(page);
  assert.ok((await page.locator(".scratch").evaluateAll((fields) => fields.map((field) => field.value))).every((value) => value === ""));
  await page.getByLabel("Password", { exact: true }).fill("encore");
  await button(page, "Open the door").tap();
  await heading(page, "Landing dock");

  await checkArtworkTargets(page);
  await inspect(page, "D1", true);

  const sound = button(page.getByRole("group", { name: "Preferences" }), "Sound");
  await sound.tap();
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  await button(page, "Settings").tap();
  await dialog(page).getByRole("checkbox", { name: "Highlight scene hotspots" }).tap();
  await button(dialog(page), "Close dialog").tap();
  await page.reload();
  await button(dialog(page), "Continue").tap();
  assert.equal(await sound.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".scene-artwork").getAttribute("data-highlight"), "true");
  await sound.tap();

  await button(paths(page), "Go to Library").tap();
  await heading(page, "Library");
  await checkArtworkTargets(page);
  await screenshot(page, "09-phone-library.png");
  await button(paths(page), "Go to Landing dock").tap();
  await heading(page, "Landing dock");
  await button(paths(page), "Go to Library").tap();
  await button(paths(page), "Go to Observatory").tap();
  await heading(page, "Observatory");
  await checkArtworkTargets(page);
  await inspect(page, "O3", true);
  await button(paths(page), "Go to Theatre").tap();
  await heading(page, "Theatre");
  await checkArtworkTargets(page);
  await inspect(page, "T1", true);
  await button(tooltip(page), "Inspect the curtain mechanism").tap();
  await checkPhonePositions(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await position(page, 0).tap();
  await assertNoHorizontalOverflow(page);
  const choiceSizes = await palette(page).getByRole("button").evaluateAll((choices) => choices.map((choice) => {
    const { width, height } = choice.getBoundingClientRect();
    return [width, height];
  }));
  assert.equal(choiceSizes.length, 7);
  assert.ok(choiceSizes.every(([width, height]) => width >= 44 && height >= 44));
  await screenshot(page, "11-phone-emblem-picker.png");
  await button(palette(page), "MOON").tap();
  await page.setViewportSize({ width: 390, height: 740 });
  await chooseArrangement(page, solution, true);
  await screenshot(page, "06-phone-mechanism.png");
  await button(dialog(page), "Journal").tap();
  assert.ok(await dialog(page).getByText(/3 of 10 records collected/).isVisible());
  await screenshot(page, "10-phone-journal.png");
  await dialog(page).getByRole("heading", { name: "Coupling plate", exact: true }).scrollIntoViewIfNeeded();
  assert.ok(await dialog(page).locator(".working-arrangement").evaluate((arrangement) => {
    const { left, top, width, height } = arrangement.getBoundingClientRect();
    return arrangement.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  }));
  await button(dialog(page), "Close dialog").tap();
  await checkArrangement(page, solution);

  await button(dialog(page), "Activate").tap();
  await checkArtworkTargets(page);
  await button(tooltip(page), "Inspect the photograph").tap();
  assert.equal(await button(page, "Skip curtain opening").count(), 0);
  await screenshot(page, "07-phone-photograph.png");
  await getDownload(page, "/", "phone-photograph.jpg", true);

  const popupOpened = page.waitForEvent("popup");
  await dialog(page).getByRole("link", { name: "Open original", exact: true }).tap();
  const popup = await popupOpened;
  await popup.waitForLoadState();
  assert.equal(new URL(popup.url()).pathname, "/photograph.jpg");
  assert.ok(await popup.locator("img").evaluate((image) => image.naturalWidth > 0));
  await popup.close();

  await page.reload();
  await button(dialog(page), "Continue").tap();
  await checkArtworkTargets(page);
  for (const width of phoneWidths) {
    await page.setViewportSize({ width, height: 740 });
    await button(tooltip(page), "Inspect the photograph").tap();
    await assertNoHorizontalOverflow(page);
    assert.ok(await dialog(page).getByRole("link", { name: "Download photograph" }).isVisible());
    await button(dialog(page), "Close dialog").tap();
  }
  assert.deepEqual(errors, []);
});

test("corrupted storage, cancelable restart and in-memory play with blocked storage", { timeout: 45_000 }, async (t) => {
  const context = await browser.newContext();
  const blocked = await browser.newContext();
  t.after(async () => { await context.close(); await blocked.close(); });
  await context.addInitScript((key) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "true");
    localStorage.setItem(key, "{incomplete");
    localStorage.setItem("unrelated-game-data", "keep");
  }, saveKey);
  const page = await context.newPage();
  await page.goto(rootUrl);
  await heading(page, "The Understudies");
  assert.equal(await dialog(page).count(), 0);
  await page.getByLabel("Principal 1 scratch answer", { exact: true }).fill("BASS");
  await page.reload();
  await button(dialog(page), "Restart").click();
  await button(dialog(page), "Keep playing").click();
  await button(dialog(page), "Continue").click();
  assert.equal(await page.getByLabel("Principal 1 scratch answer", { exact: true }).inputValue(), "BASS");
  await enterPassword(page);
  await button(page, "Settings").click();
  await button(dialog(page), "Restart").click();
  await button(dialog(page), "Restart game").click();
  await heading(page, "The Understudies");
  assert.equal(await page.getByLabel("Principal 1 scratch answer", { exact: true }).inputValue(), "");
  assert.deepEqual(await page.evaluate((key) => [localStorage.getItem(key), localStorage.getItem("unrelated-game-data")], saveKey), [null, "keep"]);

  await blocked.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Storage is blocked", "SecurityError"); },
  }));
  const memoryPage = await blocked.newPage();
  const errors = [];
  memoryPage.on("pageerror", (error) => errors.push(error.message));
  await memoryPage.goto(rootUrl);
  await enterPassword(memoryPage);
  await inspect(memoryPage, "D2");
  await button(tools(memoryPage), "Journal").click();
  assert.ok(await dialog(memoryPage).getByText(/1 of 10 records collected/).isVisible());
  await closeDialog(memoryPage);
  await button(tools(memoryPage), "Map").click();
  await button(dialog(memoryPage), "Theatre").click();
  await button(tooltip(memoryPage), "Inspect the curtain mechanism").click();
  await chooseArrangement(memoryPage, solution);
  await button(dialog(memoryPage), "Activate").click();
  await button(memoryPage, "Skip curtain opening").click();
  await button(tooltip(memoryPage), "Inspect the photograph").click();
  assert.ok(await dialog(memoryPage).getByRole("link", { name: "Download photograph" }).isVisible());
  assert.deepEqual(errors, []);
});

test("legacy saves migrate in the browser and an interrupted opening restores the photograph", { timeout: 35_000 }, async (t) => {
  const oldSave = {
    version: 1, phase: "exploration", scene: "observatory", records: ["I", "III"],
    dials: ["KEY", "BELL", "STAR", "ROSE"], notes: { principals: ["BASS"], pairs: ["C"] },
    hintCounts: { wordplay: 1, adventure: 4 }, sound: true, highlight: true,
  };

  async function restore(key, save) {
    const context = await browser.newContext();
    t.after(() => context.close());
    await context.addInitScript(({ key, save }) => {
      if (sessionStorage.getItem("migration-test-started")) return;
      sessionStorage.setItem("migration-test-started", "yes");
      localStorage.setItem(key, JSON.stringify(save));
    }, { key, save });
    const page = await context.newPage();
    await page.goto(rootUrl);
    return page;
  }

  const pending = await restore(legacySaveKey, oldSave);
  await dialog(pending).getByText(/The curtain puzzle has been revised/).waitFor();
  await button(dialog(pending), "Continue").click();
  await heading(pending, "Observatory");
  const saved = await pending.evaluate(({ saveKey, legacySaveKey }) => ({
    legacy: localStorage.getItem(legacySaveKey),
    current: JSON.parse(localStorage.getItem(saveKey)),
  }), { saveKey, legacySaveKey });
  assert.equal(saved.legacy, null);
  assert.equal(saved.current.version, 2);
  assert.deepEqual(saved.current.records, []);
  assert.deepEqual(saved.current.arrangement, [null, null, null, null, null, null]);
  assert.equal(saved.current.journalNotes, "");
  assert.deepEqual(saved.current.hintCounts, { wordplay: 1, adventure: 0 });
  assert.equal(saved.current.notes.principals[0], "BASS");
  assert.equal(saved.current.notes.pairs[0], "C");
  assert.equal(saved.current.sound, true);
  assert.equal(saved.current.highlight, true);
  await pending.reload();
  await dialog(pending).getByText("Pick up where you left off.", { exact: true }).waitFor();

  const completed = await restore(legacySaveKey, { ...oldSave, phase: "photograph" });
  await button(dialog(completed), "Continue").click();
  await button(tools(completed), "Journal").click();
  assert.ok(await dialog(completed).getByText(/0 of 10 records collected/).isVisible());
  assert.equal(await dialog(completed).getByText("Working arrangement").count(), 0);
  await closeDialog(completed);
  await button(paths(completed), "Go to Theatre").click();
  await button(tooltip(completed), "Inspect the curtain mechanism").click();
  assert.ok(await dialog(completed).getByText("The curtain is open from your earlier performance.").isVisible());
  await button(dialog(completed), "Inspect the photograph").click();
  assert.ok(await dialog(completed).getByRole("link", { name: "Download photograph" }).isVisible());
  await completed.reload();
  await button(dialog(completed), "Continue").click();
  assert.ok(await button(tools(completed), "Photograph").isVisible());
  assert.equal(await button(tools(completed), "Hints").count(), 0);

  const interrupted = await restore(saveKey, { version: 2, phase: "mechanism-complete", scene: "theatre", arrangement: solution });
  await button(dialog(interrupted), "Continue").click();
  await button(tooltip(interrupted), "Inspect the photograph").click();
  assert.ok(await dialog(interrupted).getByRole("link", { name: "Download photograph" }).isVisible());
});
