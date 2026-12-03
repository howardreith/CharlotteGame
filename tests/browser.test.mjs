import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { chromium, devices } from "playwright";
import sharp from "sharp";
import { build, preview } from "vite";
import { checkPhotograph } from "../tools/check-photograph.mjs";

const review = resolve("test-results/review");
const saveKey = "quiet-theatre.progress.v1";
const original = new URL("../public/photograph.jpg", import.meta.url);
const servers = [];
const solution = ["KEY", "BELL", "STAR", "ROSE"];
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

async function chooseDials(page, sequence, touch = false) {
  for (const [index, symbol] of sequence.entries()) {
    const position = dialog(page).getByRole("button", { name: new RegExp(`^Dial ${index + 1}, `) });
    for (let turn = 0; turn <= 5; turn += 1) {
      const selected = (await position.getAttribute("aria-label")).split(", ")[1];
      if (selected === symbol) break;
      assert.ok(turn < 5, `Dial ${index + 1} did not reach ${symbol}`);
      if (touch) await position.tap();
      else await position.click();
    }
  }
}

async function checkDials(page, sequence) {
  for (const [index, symbol] of sequence.entries()) {
    assert.ok(await button(dialog(page), `Dial ${index + 1}, ${symbol}`).isVisible());
  }
}

async function inspect(page, action, experiment, symbols, inPlace, elsewhere) {
  await button(tooltip(page), action).click();
  const record = dialog(page).getByRole("region", { name: `Experiment ${experiment}`, exact: true });
  await record.waitFor();
  assert.deepEqual(await record.getByRole("listitem").allTextContents(), symbols);
  assert.ok(await record.getByText(`${inPlace} in place`, { exact: true }).isVisible());
  assert.ok(await record.getByText(`${elsewhere} elsewhere`, { exact: true }).isVisible());
  assert.ok(await dialog(page).getByText("Copied to your journal.").isVisible());
  await closeDialog(page);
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
    "Liquids that are the opposite of acids.",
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
  await inspect(page, "Read the dock journal", "I", ["KEY", "BELL", "MOON", "CROWN"], 2, 0);
  await button(paths(page), "Go to Library").press("Enter");
  await heading(page, "Library");
  await inspect(page, "Read the archive page", "II", ["CROWN", "STAR", "ROSE", "BELL"], 0, 3);
  await button(tools(page), "Map").click();
  assert.ok(await dialog(page).locator('[aria-current="location"]').getByText("Library", { exact: true }).isVisible());
  await closeDialog(page);
  await button(paths(page), "Go to Observatory").click();
  await heading(page, "Observatory");
  await inspect(page, "Read the calibration plate", "III", ["BELL", "STAR", "CROWN", "KEY"], 0, 3);

  await button(paths(page), "Go to Theatre").click();
  await heading(page, "Theatre");
  await inspect(page, "Read the console card", "IV", ["STAR", "MOON", "CROWN", "KEY"], 0, 2);
  await button(tools(page), "Journal").click();
  assert.ok(await dialog(page).getByText("4 of 4 experiments collected").isVisible());
  await screenshot(page, "03-journal.png");
  await page.setViewportSize({ width: 320, height: 740 });
  await assertNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await closeDialog(page);

  await button(tooltip(page), "Inspect the curtain mechanism").click();
  await button(dialog(page), "Dial 1, MOON").focus();
  await page.keyboard.press("ArrowLeft");
  await checkDials(page, ["BELL", "CROWN", "BELL", "KEY"]);
  await button(dialog(page), "Activate").click();
  assert.ok(await dialog(page).getByText("The mechanism accepts each symbol only once.").isVisible());
  await checkDials(page, ["BELL", "CROWN", "BELL", "KEY"]);

  const nearMiss = ["KEY", "ROSE", "STAR", "CROWN"];
  await chooseDials(page, nearMiss);
  await button(dialog(page), "Activate").click();
  assert.ok(await dialog(page).getByText("The curtain stays still. Try another arrangement.").isVisible());
  assert.equal(await dialog(page).getByText(/in place|elsewhere/).count(), 0);
  await checkDials(page, nearMiss);
  await button(dialog(page), "Journal").click();
  assert.ok(await dialog(page).getByText("4 of 4 experiments collected").isVisible());
  await page.keyboard.press("Escape");
  await checkDials(page, nearMiss);
  assert.deepEqual(rewardResponses, []);
  assert.equal(await page.getByRole("link", { name: "Download photograph" }).count(), 0);

  await page.reload();
  await button(dialog(page), "Continue").click();
  await heading(page, "Theatre");
  await button(tooltip(page), "Inspect the curtain mechanism").click();
  await checkDials(page, nearMiss);

  await chooseDials(page, solution);
  await button(dialog(page), "Activate").click();
  await button(page, "Skip curtain opening").waitFor();
  await button(tooltip(page), "Inspect the photograph").waitFor();
  assert.equal(await button(tools(page), "Hints").count(), 0);
  await screenshot(page, "08-open-stage.png");
  await button(tooltip(page), "Inspect the curtain mechanism").click();
  assert.ok(await dialog(page).getByText("The mechanism is engaged. The curtain is open.").isVisible());
  await screenshot(page, "04-completed-mechanism.png");
  await closeDialog(page);

  await button(tooltip(page), "Inspect the photograph").click();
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

test("phone production build with touch, reduced motion, and no required scratch work or discoveries", { timeout: 60_000 }, async (t) => {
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

  const dock = button(tooltip(page), "Read the dock journal");
  const art = await page.getByRole("img", { name: /wooden dock/ }).boundingBox();
  const mark = await dock.boundingBox();
  assert.ok(mark.width >= 44 && mark.height >= 44);
  assert.ok(Math.abs((mark.x + mark.width / 2 - art.x) / art.width - 0.29) < 0.01);
  assert.ok(Math.abs((mark.y + mark.height / 2 - art.y) / art.height - 0.68) < 0.01);
  await dock.tap();
  assert.ok(await dialog(page).getByRole("heading", { name: "Experiment I" }).isVisible());
  await assertNoHorizontalOverflow(page);
  await button(dialog(page), "Close dialog").tap();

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
  await screenshot(page, "09-phone-library.png");
  await button(paths(page), "Go to Landing dock").tap();
  await heading(page, "Landing dock");
  await button(paths(page), "Go to Library").tap();
  await button(paths(page), "Go to Theatre").tap();
  await heading(page, "Theatre");
  await button(tooltip(page), "Inspect the curtain mechanism").tap();
  await chooseDials(page, solution, true);
  await screenshot(page, "06-phone-dials.png");
  await button(dialog(page), "Activate").tap();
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
  await inspect(memoryPage, "Read the dock journal", "I", ["KEY", "BELL", "MOON", "CROWN"], 2, 0);
  await button(tools(memoryPage), "Journal").click();
  assert.ok(await dialog(memoryPage).getByText("1 of 4 experiments collected").isVisible());
  await closeDialog(memoryPage);
  await button(tools(memoryPage), "Map").click();
  await button(dialog(memoryPage), "Theatre").click();
  await button(tooltip(memoryPage), "Inspect the curtain mechanism").click();
  await chooseDials(memoryPage, solution);
  await button(dialog(memoryPage), "Activate").click();
  await button(memoryPage, "Skip curtain opening").click();
  await button(tooltip(memoryPage), "Inspect the photograph").click();
  assert.ok(await dialog(memoryPage).getByRole("link", { name: "Download photograph" }).isVisible());
  assert.deepEqual(errors, []);
});
