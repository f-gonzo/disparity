import assert from "node:assert/strict";
import test from "node:test";

test("sets up the landing view, queues later route views and stops after withdrawal", async (t) => {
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
  const cookieWrites: string[] = [];
  const analyticsDocument = {
    set cookie(value: string) { cookieWrites.push(value); },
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
  assert.deepEqual(commands()[0].slice(0, 2), ["consent", "default"]);
  assert.deepEqual(commands()[1], ["set", {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: "www.disparityproject.org",
    cookie_expires: 15_552_000,
    cookie_update: false,
  }]);
  assert.deepEqual(commands()[2], ["set", {
    page_location: "https://www.disparityproject.org/?utm_source=launch",
    page_referrer: "https://example.com",
  }]);
  assert.equal(commands()[3][0], "js");
  assert.equal(pageViews().length, 0);

  analyticsWindow.location = new URL("https://www.disparityproject.org/it/about#manifesto");
  trackPageView();
  trackPageView();
  assert.deepEqual(pageViews().map(event => event[2]), [{
    page_location: "https://www.disparityproject.org/it/about",
    page_referrer: "https://www.disparityproject.org/?utm_source=launch",
    send_to: id,
  }]);

  cookieWrites.length = 0;
  setAnalyticsConsent("denied");
  const commandsAtWithdrawal = commands().length;
  trackPageView();
  trackAnalytics("atlas_tour_start", { language: "it" });
  assert.equal(commands().length, commandsAtWithdrawal);

  const writesAtWithdrawal = cookieWrites.splice(0);
  syncAnalytics();
  assert.deepEqual(cookieWrites, writesAtWithdrawal);
  for (const name of ["_ga", "_ga_TEST123"]) {
    assert(cookieWrites.includes(`${name}=; Max-Age=0; Path=/`));
    assert(cookieWrites.includes(`${name}=; Max-Age=0; Path=/; Domain=www.disparityproject.org`));
    assert(cookieWrites.includes(`${name}=; Max-Age=0; Path=/; Domain=disparityproject.org`));
  }
});
