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
  const [promptDismissed, setPromptDismissed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const language = useSyncExternalStore(subscribeToLanguage, () => document.documentElement.lang, () => "en");
  const locale = isLocale(language) ? language : "en";
  const copy = copyByLocale[locale];
  const open = settingsOpen || (choice === null && !promptDismissed);

  useEffect(() => {
    syncAnalytics();
  }, []);

  useEffect(() => {
    if (pathname && choice === "granted") trackPageView();
  }, [choice, pathname]);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open === open) return;
    if (open) {
      element.showModal();
      title.current?.focus();
    } else {
      element.close();
    }
  }, [open]);

  function dismiss() {
    setPromptDismissed(true);
    setSettingsOpen(false);
  }

  function choose(value: "granted" | "denied") {
    setAnalyticsConsent(value);
    dismiss();
  }

  return (
    <>
      {choice !== undefined && (
        <footer className={styles.footer} lang={locale}>
          <button type="button" className={styles.settings} aria-haspopup="dialog" onClick={() => setSettingsOpen(true)}>
            {copy.settings}
          </button>
        </footer>
      )}
      <dialog ref={dialog} className={styles.dialog} lang={locale} aria-labelledby={titleId} aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          dismiss();
        }}
        onClick={event => {
          if (event.target === event.currentTarget) dismiss();
        }}>
        <div className={styles.panel}>
          <header className={styles.heading}>
            <h2 ref={title} tabIndex={-1} id={titleId}>{copy.title}</h2>
            <button type="button" className={styles.close} aria-label={copy.close} onClick={dismiss}>
              <Icon name="close" />
            </button>
          </header>
          <p id={descriptionId}>{copy.description} <a href="https://policies.google.com/technologies/partner-sites">{copy.details}</a></p>
          {choice != null && <p className={styles.status} role="status">{choice === "granted" ? copy.active : copy.inactive}</p>}
          <div className={styles.actions}>
            <button type="button" onClick={() => choose("denied")}>{copy.reject}</button>
            <button type="button" onClick={() => choose("granted")}>{copy.accept}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
