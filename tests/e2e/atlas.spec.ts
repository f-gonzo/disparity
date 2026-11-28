import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("compare two countries, export a PNG and reopen the pinned view", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "The shape of wealth." })).toBeVisible();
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

test("mobile Italian view keeps filters, timeline and data available with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/it");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.getByRole("heading", { level: 1, name: "La forma della ricchezza." })).toBeVisible();
  await page.getByRole("combobox", { name: "Territorio" }).selectOption("FR");
  await expect(page.getByRole("heading", { name: "Francia", exact: true })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Anno di riferimento" })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
