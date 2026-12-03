import assert from "node:assert/strict";
import test from "node:test";

test("queues one consented page view per route and stops after withdrawal", async (t) => {
  const id = "G-TEST123";
  const previousId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = id;
  const preference = new Map<string, string>();
  const analyticsWindow = Object.assign(new EventTarget(), {
    location: new URL("https://www.disparityproject.org/?utm_source=launch&search=ignored"),
    localStorage: {
      getItem: (key: string) => preference.get(key) ?? null,
      setItem: (key: string, value: string) => preference.set(key, value),
    },
    dataLayer: [] as IArguments[],
  });
  const scripts: unknown[] = [];
  const analyticsDocument = {
    cookie: "",
    referrer: "https://example.com/article?details=ignored",
    createElement: () => ({}),
    head: { appendChild: (element: unknown) => scripts.push(element) },
  };
  Object.assign(globalThis, { window: analyticsWindow, document: analyticsDocument });
  t.after(() => {
    if (previousId === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = previousId;
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });

  const { setAnalyticsConsent, syncAnalytics, trackAnalytics, trackPageView } = await import("../src/lib/analytics.ts");
  const commands = () => analyticsWindow.dataLayer.map(args => Array.from(args));
  const pageViews = () => commands().filter(([type, name]) => type === "event" && name === "page_view");

  syncAnalytics();
  trackPageView();
  assert.equal(scripts.length, 0);
  assert.deepEqual(commands(), []);

  setAnalyticsConsent("granted");
  trackPageView();
  trackPageView();
  assert.equal(scripts.length, 1);
  assert.equal(commands()[0][1], "default");
  assert.equal(commands().find(([type]) => type === "config")?.[2].send_page_view, false);
  assert.deepEqual(pageViews().map(event => event[2]), [{
    page_location: "https://www.disparityproject.org/?utm_source=launch",
    page_referrer: "https://example.com",
    send_to: id,
  }]);

  analyticsWindow.location = new URL("https://www.disparityproject.org/it/about#manifesto");
  trackPageView();
  assert.equal(pageViews().length, 2);
  assert.equal(pageViews()[1][2].page_location, "https://www.disparityproject.org/it/about");

  setAnalyticsConsent("denied");
  const commandsAtWithdrawal = commands().length;
  trackPageView();
  trackAnalytics("atlas_tour_start", { language: "it" });
  assert.equal(commands().length, commandsAtWithdrawal);
  assert.match(analyticsDocument.cookie, /Max-Age=0/);
});
