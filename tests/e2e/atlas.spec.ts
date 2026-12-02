import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { artworkRevision } from "../../src/lib/share-version";

test("opens the English atlas, exports one territory and restores its pinned state", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1, name: "The wealth atlas" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Top 1%", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("94.4%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Top 0.1%", exact: true }).click();
  await expect(page.getByText("84.7%", { exact: true })).toBeVisible();
  await expect(page.getByText("≈ 4.65B adults")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Compare" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/f-gonzo/disparity");
  await expect(page.getByRole("button", { name: "SEC filings" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Billionaires" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").getByRole("link", { name: "Elon Musk" })).toBeVisible();
  await expect(page.getByText("≈ 5.49M adults")).toBeVisible();
  const figure = page.getByRole("complementary", { name: "Wealth equivalence" });
  const initialHeight = (await figure.boundingBox())!.height;
  for (const name of ["Ranking", "Breakdown", "Billionaires"]) {
    await page.getByRole("tab", { name }).click();
    expect((await figure.boundingBox())!.height).toBeCloseTo(initialHeight, 1);
  }
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  await expect(page.getByRole("slider")).toBeVisible();
  await expect(figure.getByRole("slider")).toHaveCount(0);
  expect((await figure.boundingBox())!.height).toBeCloseTo(initialHeight, 1);
  await page.getByRole("button", { name: "Timeline", exact: true }).click();

  const country = await request.get("/api/country", { headers: { "x-vercel-ip-country": "AU" } });
  expect(await country.json()).toEqual({ country: "AU" });
  await page.route("**/api/country", route => route.fulfill({ json: { country: "AU" } }));
  await page.getByRole("button", { name: "Your country" }).click();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("AU");
  await page.getByRole("button", { name: "Back to world" }).click();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("WO");
  await page.getByRole("tab", { name: "Billionaires" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Breakdown" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Breakdown" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Ranking" })).toHaveAttribute("aria-selected", "true");
  const rankingLink = page.getByRole("button", { name: "Full ranking" });
  await rankingLink.click();
  const ranking = page.getByRole("dialog", { name: "Most unequal countries" });
  await expect(ranking.getByRole("listitem")).toHaveCount(35);
  await ranking.getByRole("button", { name: /Canada/ }).click();
  await expect(page.getByRole("heading", { name: "Canada", exact: true })).toBeVisible();
  await expect(rankingLink).toBeFocused();
  await expect(page.getByText("≈ 16.3M adults")).toBeVisible();
  await page.getByRole("combobox", { name: "Territory" }).selectOption("US");
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("US");
  await expect(page.getByRole("slider")).toBeHidden();

  await expect(page.getByRole("heading", { name: "United States" })).toBeVisible();
  await expect(page.getByRole("paragraph").filter({ hasText: /^82\.2%$/ })).toBeVisible();
  await page.getByRole("tab", { name: "Billionaires" }).click();
  const fortunesButton = page.getByRole("button", { name: "Explore fortunes" });
  await fortunesButton.click();
  const fortunes = page.getByRole("dialog", { name: "Largest fortunes" });
  await expect(fortunes.getByRole("link", { name: /Elon Musk.*poorest/ })).toHaveAttribute("href", "/billionaires/elon_musk");
  await expect(fortunes.getByRole("link", { name: "Open the billionaire directory" })).toHaveAttribute("href", "/billionaires?country=US#billionaires");
  await page.keyboard.press("Escape");
  await expect(fortunes).toBeHidden();
  await expect(fortunesButton).toBeFocused();
  await page.getByRole("tab", { name: "Breakdown" }).click();
  await page.getByRole("button", { name: "Share breakdown" }).click();
  const topicDialog = page.getByRole("dialog", { name: "Share this view" });
  const topicLink = new URL(await topicDialog.getByRole("textbox", { name: "Link to this view" }).inputValue());
  expect(topicLink.pathname).toMatch(/~breakdown$/);
  const topic = await request.get("/api/share/" + topicLink.pathname.split("/").at(-1) + "?art=4");
  expect((await topic.json()).series.rows).toHaveLength(3);
  await page.goto(topicLink.pathname);
  await expect(page.getByRole("tab", { name: "Breakdown" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Full breakdown" }).click();
  const breakdown = page.getByRole("dialog", { name: "Who owns what?" });
  await expect(breakdown.getByRole("listitem")).toHaveCount(3);
  const poorest = breakdown.getByRole("listitem").filter({ hasText: /^Poorest/ });
  await expect(poorest).toContainText("Share of adults");
  await expect(poorest).toContainText("Share of net wealth");
  await breakdown.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Top 1%", exact: true }).click();
  await page.getByRole("button", { name: "Share", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Share this view" });
  const link = new URL(await dialog.getByRole("textbox", { name: "Link to this view" }).inputValue());
  expect(link.pathname).toMatch(/^\/s\/1\.en\.[^.]+\.US\._\.\d{4}\.top1$/);
  for (const [design, format, width, height] of [["Population grid", "Story", 1080, 1920], ["Wealth map", "Feed poster", 1080, 1350], ["Crowd zoom", "Wide card", 1200, 630]] as const) {
    await dialog.getByRole("button", { name: design }).click();
    await dialog.getByRole("button", { name: new RegExp(format) }).click();
    await dialog.getByRole("button", { name: "Create PNG" }).click();
    const downloadEvent = page.waitForEvent("download");
    await dialog.getByRole("link", { name: "Download PNG" }).click();
    const image = await readFile((await (await downloadEvent).path())!);
    expect(image.subarray(1, 4).toString()).toBe("PNG");
    expect(image.readUInt32BE(16)).toBe(width);
    expect(image.readUInt32BE(20)).toBe(height);
  }
  await dialog.getByText("Caption", { exact: true }).click();
  await expect(dialog.getByRole("textbox", { name: "Caption" })).toHaveValue(/United States.*poorest.*adults combined/);

  await page.goto(link.pathname);
  await expect(page.getByText("Shared view")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("US");
  await expect(page.getByRole("button", { name: "Top 1%", exact: true })).toHaveAttribute("aria-pressed", "true");
  const id = link.pathname.split("/").at(-1);
  const preview = await request.get(`/api/share/${id}/og`);
  expect(preview.ok()).toBe(true);
  expect(preview.headers()["content-type"]).toContain("image/png");
});

test("keeps older shared pairs readable and makes a playable MP4", async ({ page, request }) => {
  await page.goto("/s/1.it.wid-4a7e62bee5e4f843.US.IT.2024.top1");
  await expect(page.getByRole("heading", { name: "Italia", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stati Uniti", exact: true })).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const link = new URL(await page.getByRole("textbox", { name: "Link to this view" }).inputValue());
  const id = link.pathname.split("/").at(-1);
  const media = await request.get(`/api/share/${id}/video?design=8&style=crowd`, { timeout: 50_000 });
  expect(media.ok(), media.ok() ? undefined : await media.text()).toBe(true);
  expect(media.headers()["content-type"]).toContain("video/mp4");
  const bytes = await media.body();
  expect(bytes.subarray(4, 8).toString()).toBe("ftyp");
  expect(bytes.length).toBeLessThan(3_500_000);
  const header = bytes.indexOf("mvhd") + 4;
  expect(header).toBeGreaterThan(4);
  expect(bytes[header]).toBe(0);
  expect(bytes.readUInt32BE(header + 16) / bytes.readUInt32BE(header + 12)).toBe(15);
});

test("reveals the Italian timeline on demand and changes the year", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/it");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.getByRole("heading", { level: 1, name: "Atlante della ricchezza" })).toBeVisible();
  await page.getByRole("combobox", { name: "Territorio" }).selectOption("FR");
  await expect(page.getByRole("heading", { name: "Francia", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Esplora i patrimoni" }).click();
  await expect(page.getByRole("dialog", { name: "I maggiori patrimoni" }).getByRole("link", { name: /Bernard Arnault/ })).toBeVisible();
  await page.getByRole("button", { name: "Chiudi pannello" }).click();
  await expect(page.getByRole("slider")).toBeHidden();
  await page.getByRole("button", { name: "Cronologia" }).click();
  const slider = page.getByRole("slider", { name: "Anno di riferimento" });
  await expect(slider).toBeEnabled();
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", "2023");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole("link", { name: "Contribuisci", exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("link", { name: "Manifesto", exact: true }).click();
  await expect(page).toHaveURL("/it/about");
  await expect(page.getByRole("link", { name: "Manifesto", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: /impossibile da ignorare/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Un progetto politico e apartitico" })).toBeVisible();
  await expect(page.locator("blockquote")).toContainText("the authorizing magic is lost");
  await expect(page.getByRole("link", { name: "Oligarchy is worse than you think" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=4S25FfbFw4M");
  await expect(page.getByRole("link", { name: "Contribuisci su GitHub" })).toHaveAttribute("href", "https://github.com/f-gonzo/disparity/issues");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("opens a featured profile from the hero and exports its pinned story", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/it/billionaires");
  const detail = page.getByRole("link", { name: "Verifica e condividi" });
  await expect(detail).toHaveAttribute("href", "/p/2026-11.it.musk.WO");
  await page.getByRole("button", { name: "Profilo successivo" }).click();
  await expect(detail).toHaveAttribute("href", "/p/2026-11.it.bezos.WO");
  await page.getByRole("button", { name: "Profilo precedente" }).click();
  await detail.click();
  await expect(page.getByRole("heading", { level: 1, name: "Elon Musk" })).toBeVisible();
  await expect(page.getByText("2,35 miliardi", { exact: true })).toBeVisible();
  const portrait = await page.getByRole("img", { name: "Elon Musk" }).boundingBox();
  expect(portrait?.height).toBeLessThan(150);
  const scope = page.getByRole("combobox", { name: "Popolazione di confronto" });
  await scope.selectOption("IT");
  await expect(page.getByText("29,5 milioni", { exact: true })).toBeVisible();
  await scope.selectOption("MT");
  await expect(page.getByText("La fortuna supera", { exact: false })).toBeVisible();
  await scope.selectOption("IT");

  await page.getByRole("button", { name: "Condividi", exact: true }).click();
  const share = page.getByRole("dialog", { name: "Condividi questa vista" });
  await expect(share.getByRole("textbox", { name: "Link a questa vista" })).toHaveValue(/\/p\/2026-11\.it\.musk\.IT$/);
  await expect(share.getByRole("img", { name: /Elon Musk.*più poveri/ })).toBeVisible();
  const href = "/p/2026-11.it.musk.IT/image?format=story";
  const image = await request.get(href!);
  expect(image.ok()).toBe(true);
  const png = await image.body();
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);

  await page.goto("/p/2026-11.it.musk.IT");
  await expect(scope).toHaveValue("IT");
  const pinnedImage = new RegExp(String.raw`/p/2026-11\.it\.musk\.IT/image\?design=${artworkRevision}$`);
  await expect(page.locator("meta[property='og:image']").first()).toHaveAttribute("content", pinnedImage);
  await scope.selectOption("FR");
  await expect(page).toHaveURL(/\/p\/2026-11\.it\.musk\.FR$/);
  await page.getByRole("button", { name: "Lingue" }).click();
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/p\/2026-11\.en\.musk\.FR$/);
  await expect(page.getByRole("combobox", { name: "Population for comparison" })).toHaveValue("FR");
});

test("filters and searches the full archive and opens a profile without a portrait", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/billionaires");
  await page.getByRole("link", { name: "See the billionaires" }).click();
  await expect(page.getByText("24 of 4,119 entries")).toBeVisible();
  await page.getByRole("button", { name: "Show more names" }).click();
  await expect(page.getByText("48 of 4,119 entries")).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Elon Musk" }).getByText(/poorest [0-9.]+%/)).toBeVisible();

  await page.getByRole("combobox", { name: "Country" }).selectOption("FR");
  await expect(page.getByText("24 of 86 entries")).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Find a name" });
  await search.fill("Françoise Bettencourt");
  await search.press("Enter");
  await page.getByRole("link", { name: "Francoise Bettencourt Meyers" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Francoise Bettencourt Meyers" })).toBeVisible();
  await expect(page.getByText("L'Oréal").first()).toBeVisible();
  const scope = page.getByRole("combobox", { name: "Population for comparison" });
  await scope.selectOption("FR");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const share = page.getByRole("dialog", { name: "Share this view" });
  const link = new URL(await share.getByRole("textbox", { name: "Link to this view" }).inputValue());
  expect(link.searchParams.get("scope")).toBe("FR");
  await expect(scope).toHaveValue("FR");
  await expect(page).toHaveURL(/\?scope=FR$/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Languages" }).click();
  await page.getByRole("link", { name: "Italiano", exact: true }).click();
  await expect(page).toHaveURL(/\/it\/billionaires\/[^/]+\?scope=FR$/);
  await expect(page.getByRole("combobox", { name: "Popolazione di confronto" })).toHaveValue("FR");
  await page.getByRole("button", { name: "Lingue" }).click();
  await page.getByRole("link", { name: "English", exact: true }).click();
  await page.getByRole("link", { name: "Atlas", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(pageErrors).toEqual([]);
});

test("holds on one country at a time and keeps the pill clear of the mobile controls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/");
  const map = page.getByRole("group", { name: "Wealth map" });
  const play = map.getByRole("button", { name: "Play world tour" });
  const pause = map.getByRole("button", { name: "Pause world tour" });
  const unitedStates = map.getByText("United States", { exact: true });
  const canada = map.getByText("Canada", { exact: true });

  await expect(unitedStates).toHaveCount(0);
  await play.click();
  await expect(pause).toBeVisible();
  await page.clock.runFor(5_000);
  await expect(unitedStates).toBeVisible();
  await expect(map.getByText("92.0%", { exact: true })).toBeVisible();
  const pill = await unitedStates.locator("..").boundingBox();
  const controls = await pause.boundingBox();
  expect(pill!.y + pill!.height).toBeLessThan(controls!.y);
  await page.setViewportSize({ width: 701, height: 850 });
  const narrowDesktopPill = (await unitedStates.locator("..").boundingBox())!;
  const narrowDesktopControls = (await pause.boundingBox())!;
  expect(narrowDesktopPill.y + narrowDesktopPill.height).toBeLessThan(narrowDesktopControls.y);
  await page.clock.runFor(5_000);
  await expect(unitedStates).toBeVisible();
  await expect(canada).toHaveCount(0);
  await page.clock.runFor(4_000);
  await expect(unitedStates).toHaveCount(0);
  await expect(canada).toHaveCount(0);
  await page.clock.runFor(4_000);
  await expect(canada).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("WO");

  await pause.click();
  await expect(play).toBeVisible();
  await expect(canada).toHaveCount(0);
});

test("pans and zooms with trackpad, drag and pinch without selecting a country", async ({ page, browser }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const surface = page.getByRole("region", { name: "Interactive map" });
  await expect(surface.locator("canvas").first()).toBeAttached();
  const box = (await surface.boundingBox())!;
  const point = { x: box.x + box.width * .44, y: box.y + box.height * .39 };
  const original = await surface.screenshot();

  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(140, 45);
  await expect.poll(async () => (await surface.screenshot()).equals(original)).toBe(false);
  const panned = await surface.screenshot();
  await surface.dispatchEvent("wheel", { ctrlKey: true, deltaY: -90, clientX: point.x, clientY: point.y, cancelable: true });
  await expect.poll(async () => (await surface.screenshot()).equals(panned)).toBe(false);

  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 125, point.y + 24, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("WO");
  await page.getByRole("combobox", { name: "Territory" }).selectOption("GB");
  await expect(page.getByRole("heading", { name: "United Kingdom", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reset Atlantic view" }).click();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("WO");

  const mobile = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  try {
    await mobile.goto(page.url());
    const touchscreen = mobile.getByRole("region", { name: "Interactive map" });
    const bounds = (await touchscreen.boundingBox())!;
    const center = { x: bounds.x + bounds.width * .5, y: bounds.y + bounds.height * .45 };
    const client = await mobile.context().newCDPSession(mobile);
    const swipe = (offset: number) => [{ x: center.x + offset, y: center.y + offset / 3, id: 1 }];
    const beforeSwipe = await touchscreen.screenshot();
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: swipe(0) });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: swipe(25) });
    await expect.poll(async () => (await touchscreen.screenshot()).equals(beforeSwipe)).toBe(false);
    const firstMove = await touchscreen.screenshot();
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: swipe(85) });
    await expect.poll(async () => (await touchscreen.screenshot()).equals(firstMove)).toBe(false);
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(mobile.getByRole("combobox", { name: "Territory" })).toHaveValue("WO");
    const beforePinch = await touchscreen.screenshot();
    const fingers = (distance: number) => [
      { x: center.x - distance, y: center.y, id: 1 },
      { x: center.x + distance, y: center.y, id: 2 },
    ];
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(30) });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(62) });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(90) });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await touchscreen.screenshot()).equals(beforePinch)).toBe(false);
    await expect(mobile.getByRole("combobox", { name: "Territory" })).toHaveValue("WO");
  } finally {
    await mobile.close();
  }
});

test("switches languages without losing a territory and keeps the reference year inside the notes and timeline", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Territory" }).selectOption("CA");
  await expect(page.getByText("2024", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Languages" }).click();
  await page.getByRole("link", { name: "Français", exact: true }).click();
  await expect(page).toHaveURL(/\/s\/1\.fr\.[^.]+\.CA\._\.2024\.top1$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { name: "L’atlas du patrimoine" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Territoire" })).toHaveValue("CA");

  await page.getByRole("button", { name: "Chronologie", exact: true }).click();
  await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "2024");
  await page.getByRole("button", { name: "Chronologie", exact: true }).click();
  await page.getByRole("button", { name: "Méthodologie", exact: true }).click();
  await expect(page.getByRole("dialog").getByText("Année des données · 2024")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Partager", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Partager cette vue" })).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const result = await request.get(`/api/share/${id}?art=7`);
  expect(result.ok()).toBeTruthy();
  const art = await result.json();
  expect(art.basis).toBe("");
  expect(art.source).toContain("2024");
  expect(art.labels["Share Disparity ↗"]).toBe("Partager Disparity ↗");
});
