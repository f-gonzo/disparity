"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { setAnalyticsConsent, syncAnalytics, trackPageView, useAnalyticsConsent } from "@/lib/analytics";
import { isLocale } from "@/lib/locales";
import copyByLocale from "./consent-copy.json";
import styles from "./analytics.module.css";

function subscribeToLanguage(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => observer.disconnect();
}

export default function AnalyticsConsent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const choice = useAnalyticsConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settings = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const language = useSyncExternalStore(subscribeToLanguage, () => document.documentElement.lang, () => "en");
  const locale = isLocale(language) ? language : "en";
  const copy = copyByLocale[locale];

  useEffect(() => {
    syncAnalytics();
  }, []);

  useEffect(() => {
    if (pathname && choice === "granted") trackPageView();
  }, [choice, pathname]);

  useEffect(() => {
    if (settingsOpen) title.current?.focus();
  }, [settingsOpen]);

  function choose(value: "granted" | "denied") {
    setAnalyticsConsent(value);
    if (settingsOpen) closeSettings();
  }

  function closeSettings() {
    setSettingsOpen(false);
    requestAnimationFrame(() => settings.current?.focus({ preventScroll: true }));
  }

  const controls = choice !== undefined && (
    <div className={styles.controls} lang={locale} data-consent-pending={choice === null || undefined}>
      {choice !== null && (
        <button ref={settings} className={styles.settings} type="button" aria-expanded={settingsOpen}
          onClick={() => settingsOpen ? closeSettings() : setSettingsOpen(true)}>
          {copy.settings}
        </button>
      )}
      {(choice === null || settingsOpen) && (
        <section className={styles.panel} aria-labelledby="analytics-consent-title" onKeyDown={event => {
          if (event.key === "Escape" && settingsOpen) closeSettings();
        }}>
          <h2 ref={title} tabIndex={-1} id="analytics-consent-title">{copy.title}</h2>
          <p>{copy.description} <a href="https://policies.google.com/technologies/partner-sites">{copy.details}</a></p>
          <div className={styles.actions}>
            <button type="button" onClick={() => choose("denied")}>{copy.reject}</button>
            <button type="button" onClick={() => choose("granted")}>{copy.accept}</button>
          </div>
          {choice !== null && <p className={styles.status} role="status">{choice === "granted" ? copy.active : copy.inactive}</p>}
        </section>
      )}
    </div>
  );

  return (
    <>
      {choice === null && (
        <a className="skip-link" href="#analytics-consent-title" lang={locale} onClick={event => {
          event.preventDefault();
          title.current?.focus();
        }}>
          {copy.title}
        </a>
      )}
      {choice === null && controls}
      {children}
      {choice !== null && choice !== undefined && <footer>{controls}</footer>}
    </>
  );
}
