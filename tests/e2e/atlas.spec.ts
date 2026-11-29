import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("opens the English atlas, exports one territory and restores its pinned state", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1, name: "The wealth atlas" })).toBeVisible();
  await expect(page.getByText("84.7%", { exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Compare" })).toHaveCount(0);
  await expect(page.getByRole("slider")).toBeHidden();
  await page.getByRole("combobox", { name: "Territory" }).selectOption("US");
  await expect(page.getByRole("heading", { name: "United States" })).toBeVisible();
  await expect(page.getByText("82.2%", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Elon Musk/ })).toHaveAttribute("href", "/billionaires/elon_musk");
  await page.getByRole("button", { name: "Top 1%", exact: true }).click();
  await page.getByRole("button", { name: "Share", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Share this view" });
  const link = new URL(await dialog.getByRole("textbox", { name: "Link to this view" }).inputValue());
  expect(link.pathname).toMatch(/^\/s\/1\.en\.[^.]+\.US\._\.\d{4}\.top1$/);
  await dialog.getByRole("button", { name: "Create PNG" }).click();
  const downloadEvent = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Download PNG" }).click();
  const image = await readFile((await (await downloadEvent).path())!);
  expect(image.subarray(1, 4).toString()).toBe("PNG");
  expect(image.readUInt32BE(16)).toBe(1080);
  expect(image.readUInt32BE(20)).toBe(1920);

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
  const media = await request.get(`/api/share/${id}/video`, { timeout: 50_000 });
  expect(media.ok(), media.ok() ? undefined : await media.text()).toBe(true);
  expect(media.headers()["content-type"]).toContain("video/mp4");
  const bytes = await media.body();
  expect(bytes.subarray(4, 8).toString()).toBe("ftyp");
  expect(bytes.length).toBeLessThan(3_500_000);
});

test("reveals the Italian timeline on demand and changes the year", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/it");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.getByRole("heading", { level: 1, name: "Atlante della ricchezza" })).toBeVisible();
  await page.getByRole("combobox", { name: "Territorio" }).selectOption("FR");
  await expect(page.getByRole("heading", { name: "Francia", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Bernard Arnault/ })).toBeVisible();
  await expect(page.getByRole("slider")).toBeHidden();
  await page.getByRole("button", { name: "Cronologia" }).click();
  const slider = page.getByRole("slider", { name: "Anno di riferimento" });
  await expect(slider).toBeEnabled();
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", "2023");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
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

  const href = await page.getByRole("link", { name: /Scarica Story PNG/ }).getAttribute("href");
  expect(href).toBe("/p/2026-11.it.musk.IT/image?format=story");
  const image = await request.get(href!);
  expect(image.ok()).toBe(true);
  const png = await image.body();
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);

  await page.goto("/p/2026-11.it.musk.IT");
  await expect(scope).toHaveValue("IT");
  await expect(page.locator("meta[property='og:image']").first()).toHaveAttribute("content", /\/p\/2026-11\.it\.musk\.IT\/image$/);
});

test("filters and searches the full archive and opens a profile without a portrait", async ({ page }) => {
  await page.goto("/billionaires");
  await page.getByRole("link", { name: "See the billionaires" }).click();
  await expect(page.getByText("24 of 4,119 entries")).toBeVisible();
  await page.getByRole("button", { name: "Show more names" }).click();
  await expect(page.getByText("48 of 4,119 entries")).toBeVisible();

  await page.getByRole("combobox", { name: "Country" }).selectOption("FR");
  await expect(page.getByText("24 of 86 entries")).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Find a name" });
  await search.fill("Françoise Bettencourt");
  await search.press("Enter");
  await page.getByRole("link", { name: "Francoise Bettencourt Meyers" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Francoise Bettencourt Meyers" })).toBeVisible();
  await expect(page.getByText("L'Oréal").first()).toBeVisible();
  await page.getByRole("combobox", { name: "Population for comparison" }).selectOption("FR");
  await page.getByRole("link", { name: "Atlas", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});
