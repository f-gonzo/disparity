import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { createReportId, parseReportId, richestFraction, splitAtlasId, TERRITORIES, wealthBrackets } from "../src/lib/contracts.ts";
import { isLocale, locales, territoryLanguages } from "../src/lib/locales.ts";
import type { ReportState } from "../src/lib/contracts.ts";

const report: ReportState = {
  locale: "it", revision: "wid-1234", territory: "WO",
  comparison: "IT", year: 2024, metric: "top01",
};

test("a versioned link carries all the selections", () => {
  assert.deepEqual(parseReportId(createReportId(report)), report);
  const single = { ...report, comparison: null };
  assert.deepEqual(parseReportId(createReportId(single)), single);
});

test("the atlas includes 35 territories and a global aggregate", () => {
  assert.equal(new Set(TERRITORIES).size, 36);
  assert.equal(TERRITORIES.includes("WO"), true);
  assert.equal(TERRITORIES.includes("US"), true);
  assert.equal(TERRITORIES.includes("CA"), true);
});

test("report links reject invalid revisions, locations and periods", () => {
  for (const overrides of [
    { revision: "../secret" }, { comparison: "WO" }, { territory: "XX" }, { year: 9999 },
  ]) assert.equal(parseReportId(createReportId({ ...report, ...overrides })), null);
});

test("five exclusive groups preserve negative wealth and the cumulative top 1%", () => {
  const top1 = 0.34;
  const brackets = wealthBrackets({ year: 2024, top01: 0.17, top1, top10: 0.71, bottom50: -0.01 });
  const { top01, next09, next9, middle40, bottom50 } = brackets;
  assert.equal(bottom50, -0.01);
  assert.ok(Math.abs(top01! + next09! - top1) < 1e-12);
  assert.ok(Math.abs(top01! + next09! + next9! + middle40! + bottom50! - 1) < 1e-12);
});

test("missing wealth addresses only the derived groups that depend on it", () => {
  assert.deepEqual(
    wealthBrackets({ year: 2024, top01: null, top1: 0.25, top10: 0.75, bottom50: null }),
    { top01: null, next09: null, next9: 0.5, middle40: null, bottom50: null },
  );
});

test("topic links keep the report identifier and select a known section", () => {
  assert.deepEqual(splitAtlasId(createReportId(report, "ranking")), { reportId: createReportId(report), topic: "ranking" });
  assert.equal(splitAtlasId(createReportId(report) + "~unknown"), null);
  assert.equal(richestFraction("top01"), .001);
  assert.equal(richestFraction("top1"), .01);
});

test("each covered territory has a supported language and localized links preserve the snapshot", () => {
  for (const territory of TERRITORIES) {
    const available = territoryLanguages[territory] ?? [];
    assert.ok(available.length, territory);
    for (const locale of available) {
      assert.ok(isLocale(locale));
      const value = { ...report, locale, territory, comparison: null };
      assert.deepEqual(parseReportId(createReportId(value)), value);
    }
  }
  assert.equal(parseReportId(createReportId(report).replace('.it.', '.zz.')), null);
});


test("every added language has the same share and interface keys with intact placeholders", () => {
  const dictionaries: Record<string, Record<string, string>> = JSON.parse(
    readFileSync(new URL("../src/lib/messages/translations.json", import.meta.url), "utf8"),
  );
  const keys = Object.keys(dictionaries.fr).sort();
  for (const locale of locales.filter(locale => locale !== "en" && locale !== "it")) {
    assert.deepEqual(Object.keys(dictionaries[locale]).sort(), keys);
    for (const key of keys) {
      const tokens = (value: string) => [...new Set(value.match(/\{\w+\}/g) ?? [])].sort();
      assert.deepEqual(tokens(dictionaries[locale][key]), tokens(key), locale + " " + key);
    }
  }
});
