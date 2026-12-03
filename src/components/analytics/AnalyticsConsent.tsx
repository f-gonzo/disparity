"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Icon from "@/components/Icon";
import { setAnalyticsConsent, syncAnalytics, trackPageView, useAnalyticsConsent } from "@/lib/analytics";
import { isLocale } from "@/lib/locales";
import copyByLocale from "./consent-copy.json";
import styles from "./analytics.module.css";

function subscribeToLanguage(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => observer.disconnect();
}

export default function AnalyticsConsent() {
  const pathname = usePathname();
  const choice = useAnalyticsConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const settings = useRef<HTMLButtonElement>(null);
  const details = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const language = useSyncExternalStore(subscribeToLanguage, () => document.documentElement.lang, () => "en");
  const locale = isLocale(language) ? language : "en";
  const copy = copyByLocale[locale];
  const visible = choice === null || settingsOpen;

  useEffect(() => {
    syncAnalytics();
  }, []);

  useEffect(() => {
    if (pathname && choice === "granted") trackPageView();
  }, [choice, pathname]);

  useEffect(() => {
    if (settingsOpen) details.current?.focus({ preventScroll: true });
  }, [settingsOpen]);

  function closeDetails() {
    setDetailsOpen(false);
    if (settingsOpen) {
      setSettingsOpen(false);
      settings.current?.focus({ preventScroll: true });
    } else {
      details.current?.focus({ preventScroll: true });
    }
  }

  function choose(value: "granted" | "denied") {
    setAnalyticsConsent(value);
    setDetailsOpen(false);
    setSettingsOpen(false);
    requestAnimationFrame(() => settings.current?.focus({ preventScroll: true }));
  }

  if (choice === undefined) return null;

  return (
    <>
      {choice !== null && (
        <footer className={styles.footer} lang={locale}>
          <button ref={settings} type="button" className={styles.settings}
            aria-expanded={settingsOpen} onClick={() => {
              if (settingsOpen) closeDetails();
              else {
                setDetailsOpen(true);
                setSettingsOpen(true);
              }
            }}>
            {copy.settings}
          </button>
        </footer>
      )}
      {visible && (
        <>
          <div className={styles.clearance} aria-hidden="true" />
          <section className={styles.banner} lang={locale} aria-labelledby={titleId} onKeyDown={event => {
            if (event.key === "Escape" && (detailsOpen || settingsOpen)) {
              event.preventDefault();
              closeDetails();
            }
          }}>
            <div className={styles.bar}>
              <button ref={details} type="button" className={styles.details}
                aria-expanded={detailsOpen} aria-controls={descriptionId}
                onClick={detailsOpen ? closeDetails : () => setDetailsOpen(true)}>
                <span>
                  <span id={titleId}>{copy.title}</span>
                  <small>Google Analytics</small>
                </span>
                <Icon name="chevron-down" />
              </button>
              <button type="button" className={styles.choice} onClick={() => choose("denied")}>{copy.reject}</button>
              <button type="button" className={styles.choice} onClick={() => choose("granted")}>{copy.accept}</button>
            </div>
            <div className={styles.panel} id={descriptionId} hidden={!detailsOpen}>
              <button type="button" className={styles.close} aria-label={copy.close} onClick={closeDetails}>
                <Icon name="close" />
              </button>
              <p>{copy.description} <a href="https://policies.google.com/technologies/partner-sites">{copy.details}</a></p>
              {choice !== null && <p className={styles.status} role="status">{choice === "granted" ? copy.active : copy.inactive}</p>}
            </div>
          </section>
        </>
      )}
    </>
  );
}
