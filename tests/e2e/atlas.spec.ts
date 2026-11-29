import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("compare two countries, export a PNG and reopen the pinned view", async ({ page, request }) => {
  await page.goto("/atlas");
  await expect(page.getByRole("heading", { level: 1, name: "The wealth atlas" })).toBeVisible();
  await page.getByRole("combobox", { name: "Territory" }).selectOption("US");
  await page.getByRole("combobox", { name: "Compare" }).selectOption("IT");
  await page.getByRole("button", { name: "Top 1%", exact: true }).click();
  await page.getByRole("button", { name: "Share", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Share this view" });
  const link = new URL(await dialog.getByRole("textbox", { name: "Link to this view" }).inputValue());
  expect(link.pathname).toMatch(/^\/s\/1\.en\.[^.]+\.US\.IT\.\d{4}\.top1$/);

  await dialog.getByRole("button", { name: "Create PNG" }).click();
  const downloadEvent = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Download PNG" }).click();
  const download = await downloadEvent;
  const image = await readFile((await download.path())!);
  expect(image.subarray(1, 4).toString()).toBe("PNG");
  expect(image.readUInt32BE(16)).toBe(1080);
  expect(image.readUInt32BE(20)).toBe(1920);

  await page.goto(link.pathname);
  await expect(page.getByText("Shared view")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Territory" })).toHaveValue("US");
  await expect(page.getByRole("combobox", { name: "Compare" })).toHaveValue("IT");
  await expect(page.getByRole("button", { name: "Top 1%", exact: true })).toHaveAttribute("aria-pressed", "true");
  const id = link.pathname.split("/").at(-1);
  const preview = await request.get(`/api/share/${id}/og`);
  expect(preview.ok()).toBe(true);
  expect(preview.headers()["content-type"]).toContain("image/png");
  await expect(page.locator("meta[property='og:image']")).toHaveAttribute("content", new RegExp(`/api/share/${id}/og$`));
});

test("creates a playable server-side MP4 within the delivery budget", async ({ page, request }) => {
  await page.goto("/atlas");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const link = new URL(await page.getByRole("textbox", { name: "Link to this view" }).inputValue());
  const id = link.pathname.split("/").at(-1);
  const media = await request.get(`/api/share/${id}/video`, { timeout: 50_000 });
  expect(media.ok(), media.ok() ? undefined : await media.text()).toBe(true);
  expect(media.headers()["content-type"]).toContain("video/mp4");
  const bytes = await media.body();
  expect(bytes.subarray(4, 8).toString()).toBe("ftyp");
  expect(bytes.length).toBeLessThan(3_500_000);
});

test("mobile Italian view keeps filters, timeline and data available with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/it/atlas");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.getByRole("heading", { level: 1, name: "Atlante della ricchezza" })).toBeVisible();
  await page.getByRole("combobox", { name: "Territorio" }).selectOption("FR");
  await expect(page.getByRole("heading", { name: "Francia", exact: true })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Anno di riferimento" })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("opens a super-rich profile, compares from the bottom up and exports a pinned story", async ({ page, request }) => {
  await page.goto("/it");
  const card = page.getByRole("button", { name: "Verifica e condividi" });
  await card.click();
  const dialog = page.getByRole("dialog", { name: "Elon Musk" });
  await expect(dialog.getByText("2,35 miliardi", { exact: true })).toBeVisible();
  const scope = dialog.getByRole("combobox", { name: "Popolazione di confronto" });
  await scope.selectOption("IT");
  await expect(dialog.getByText("29,5 milioni", { exact: true })).toBeVisible();
  await scope.selectOption("MT");
  await expect(dialog.getByText("La fortuna supera", { exact: false })).toBeVisible();
  await scope.selectOption("IT");

  const href = await dialog.getByRole("link", { name: /Scarica Story PNG/ }).getAttribute("href");
  expect(href).toBe("/p/2026-11.it.musk.IT/image?format=story");
  const image = await request.get(href!);
  expect(image.ok()).toBe(true);
  const png = await image.body();
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);

  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();
  await page.goto("/p/2026-11.it.musk.IT");
  await expect(scope).toHaveValue("IT");
  await expect(page.locator("meta[property='og:image']").first()).toHaveAttribute("content", /\/p\/2026-11\.it\.musk\.IT\/image$/);

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ripartizione" }).click();
  await expect(page.getByRole("dialog", { name: "Chi possiede cosa?" })).toBeVisible();
});

test("opens in English and searches the full billionaire archive", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/One man\.\s*As rich as the\s*poorest 43%\./);
  await expect(page.getByRole("link", { name: "Atlas", exact: true })).toHaveAttribute("href", "/atlas");
  await page.getByRole("link", { name: "See the billionaires" }).click();
  await expect(page.getByText("24 of 4,119 entries")).toBeVisible();
  await page.getByRole("button", { name: "Show more names" }).click();
  await expect(page.getByText("48 of 4,119 entries")).toBeVisible();

  const search = page.getByRole("searchbox", { name: "Find a name" });
  await search.fill("Françoise Bettencourt");
  await search.press("Enter");
  await expect(page.getByRole("row").filter({ hasText: "Francoise Bettencourt" }).first()).toBeVisible();

  await search.clear();
  await expect(page.getByText("24 of 4,119 entries")).toBeVisible();
});
