"use client";

import { useSyncExternalStore } from "react";

const configuredId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";
const analyticsId = /^G-[A-Z0-9]+$/.test(configuredId) ? configuredId : undefined;
const storageKey = "disparity:analytics-consent";
const cookieLifetime = 60 * 60 * 24 * 180;
const denied = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

type Consent = "granted" | "denied";
type AnalyticsEvents = {
  atlas_open: { language: string; entry: "atlas" | "shared" };
  atlas_country_select: { country_code: string; atlas_view: "wealth" | "housing" };
  atlas_tour_start: { language: string };
  share: { method: "copy_link" | "copy_quote" | "native_link" | "native_file"; content_type: "atlas" | "editorial" };
};

declare global {
  interface Window {
    dataLayer?: IArguments[];
    gtag?: (...args: unknown[]) => void;
    [property: `ga-disable-${string}`]: boolean | undefined;
  }
}

let inMemoryChoice: Consent | null = null;
let active = false;
let initialized = false;
let lastPagePath: string | undefined;
let lastPageLocation: string | undefined;
const listeners = new Set<() => void>();

function readChoice(): Consent | null {
  if (inMemoryChoice) return inMemoryChoice;
  try {
    const value = window.localStorage.getItem(storageKey);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function onStorage(event: StorageEvent) {
  if (event.storageArea !== window.localStorage || (event.key !== storageKey && event.key !== null)) return;
  inMemoryChoice = null;
  syncAnalytics();
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  if (!analyticsId) return () => {};
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useAnalyticsConsent() {
  return useSyncExternalStore(subscribe, readChoice, () => undefined);
}

export function setAnalyticsConsent(choice: Consent) {
  inMemoryChoice = choice;
  try {
    window.localStorage.setItem(storageKey, choice);
  } catch {
    // The preference still applies to the current document.
  }
  syncAnalytics();
  listeners.forEach(listener => listener());
}

export function syncAnalytics() {
  if (!analyticsId) return;
  const disableKey = `ga-disable-${analyticsId}` as const;
  const granted = readChoice() === "granted";

  if (!granted) {
    window[disableKey] = true;
    if (active) {
      active = false;
      lastPageLocation = undefined;
      window.gtag?.("consent", "update", denied);
    }
    const hostname = window.location.hostname;
    // The first production tag could set cookies on the parent domain.
    const cookieDomains = new Set([hostname, hostname.replace(/^www\./, "")]);
    for (const name of ["_ga", `_ga_${analyticsId.slice(2)}`]) {
      const expired = `${name}=; Max-Age=0; Path=/`;
      document.cookie = expired;
      for (const domain of cookieDomains) document.cookie = `${expired}; Domain=${domain}`;
    }
    return;
  }

  if (active) return;
  active = true;
  window[disableKey] = false;
  window.dataLayer ??= [];
  window.gtag ??= function () {
    // The Google tag consumes the arguments object as a queued command.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  const gtag = window.gtag;

  if (!initialized) {
    gtag("consent", "default", denied);
    gtag("set", {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: window.location.hostname,
      cookie_expires: cookieLifetime,
      cookie_update: false,
    });
    setPageContext();
    gtag("js", new Date());
  }
  gtag("consent", "update", { ...denied, analytics_storage: "granted" });
  if (initialized) return;
  initialized = true;
  gtag("config", analyticsId);

  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + analyticsId;
  document.head.appendChild(script);
}

function setPageContext() {
  const current = new URL(window.location.href);
  const location = new URL(current.origin);
  location.pathname = current.pathname;
  for (const parameter of ["utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_content", "utm_term"]) {
    const value = current.searchParams.get(parameter);
    if (value) location.searchParams.set(parameter, value);
  }
  const referrer = lastPageLocation ?? (document.referrer ? new URL(document.referrer).origin : "");
  lastPagePath = current.pathname;
  lastPageLocation = location.href;
  const page = { page_location: location.href, page_referrer: referrer };
  window.gtag?.("set", page);
  return page;
}

export function trackPageView() {
  if (!analyticsId || readChoice() !== "granted") return;
  syncAnalytics();
  // The Google tag counts the landing page. Report later App Router paths here.
  if (window.location.pathname === lastPagePath) return;
  const page = setPageContext();
  window.gtag?.("event", "page_view", { ...page, send_to: analyticsId });
}

export function trackAnalytics<Name extends keyof AnalyticsEvents>(name: Name, parameters: AnalyticsEvents[Name]) {
  if (!analyticsId || readChoice() !== "granted") return;
  trackPageView();
  window.gtag?.("event", name, { ...parameters, send_to: analyticsId });
}
