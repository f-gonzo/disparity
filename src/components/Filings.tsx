"use client";

import { useEffect, useState } from "react";
import type { FilingsResponse, Locale } from "@/lib/contracts";

const tickers: Record<string, string> = {
  Amazon: "AMZN",
  Meta: "META",
  Nvidia: "NVDA",
  NVIDIA: "NVDA",
};

function displayDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value));
}

function displayCheck(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(value));
}

export default function Filings({ locale }: { locale: Locale }) {
  const italian = locale === "it";
  const [data, setData] = useState<FilingsResponse | null>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    async function refresh() {
      if (running || document.visibilityState === "hidden") return;
      running = true;
      try {
        const response = await fetch("/api/filings", { signal: controller.signal });
        if (!response.ok) throw new Error("Filings unavailable");
        const result = await response.json() as FilingsResponse;
        setData(result);
      } catch {
        if (!controller.signal.aborted) {
          setData((previous) => previous?.items.length
            ? { ...previous, status: "stale" }
            : { checkedAt: null, status: "unavailable", items: [] });
        }
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const statusLabels = italian
    ? { current: "Aggiornato", stale: "Ultimi dati disponibili", unavailable: "Fonte indisponibile" }
    : { current: "Up to date", stale: "Last available results", unavailable: "Source unavailable" };
  const limit = 8;
  const items = data?.items ?? [];
  const visibleItems = expanded ? items : items.slice(0, limit);

  return (
    <section className="filings-section" id="filings" aria-labelledby="filings-title">
      <div className="site-width">
        <div className="section-heading">
          <div>
            <h2 id="filings-title">{italian ? "Partecipazioni dichiarate" : "Disclosed shareholdings"}</h2>
            <p>{italian
              ? "Le operazioni riportate dagli insider di Amazon, Meta e Nvidia nei documenti pubblici della SEC."
              : "Transactions reported by Amazon, Meta, and Nvidia insiders in public SEC filings."}</p>
          </div>
          <div className="feed-meta" aria-live="polite">
            <span className="feed-status" data-status={data?.status ?? "loading"}>
              {data ? statusLabels[data.status] : italian ? "Controllo in corso" : "Checking filings"}
            </span>
            {data?.checkedAt && <span>{italian ? "Ultimo controllo" : "Last checked"} <time dateTime={data.checkedAt}>{displayCheck(data.checkedAt, locale)} UTC</time></span>}
          </div>
        </div>
        <div className="filing-table">
          <div className="filing-head" aria-hidden="true">
            <span>{italian ? "Società e soggetto" : "Company and insider"}</span>
            <span>{italian ? "Operazione" : "Transaction"}</span>
            <span>{italian ? "Azioni" : "Shares"}</span>
            <span>{italian ? "Deposito" : "Filed"}</span>
            <span />
          </div>
          {visibleItems.length ? (
            <ul id="filing-results">
              {visibleItems.map((item) => (
                <li key={item.id}>
                  <span className="filing-company"><span className="ticker">{tickers[item.company] ?? item.company}</span><span>{item.person ?? item.company}</span></span>
                  <span>{filingAction(item.action, locale)}</span>
                  <span className="filing-number">{item.shares === null ? "—" : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(item.shares)}</span>
                  <time dateTime={item.date}>{displayDate(item.date, locale)}</time>
                  <a href={item.url} target="_blank" rel="noreferrer" aria-label={italian ? `Apri documento SEC di ${item.company}` : `Open SEC filing for ${item.company}`}>↗</a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="filing-empty">
              {!data
                ? italian ? "Caricamento dei documenti SEC…" : "Loading SEC filings…"
                : data.status === "unavailable"
                  ? italian ? "Impossibile caricare i documenti. I dati dell’atlante restano disponibili." : "Could not load the filings. Atlas data is still available."
                  : italian ? "Nessun documento recente per queste società." : "No recent filings for these companies."}
            </p>
          )}
        </div>
        <div className="filing-links">
          {items.length > limit && (
            <button type="button" aria-expanded={expanded} aria-controls="filing-results" onClick={() => setExpanded((current) => !current)}>
              {expanded ? italian ? "Mostra meno" : "Show fewer" : italian ? "Mostra tutte le operazioni" : "Show all transactions"}
            </button>
          )}
          <a href="https://www.sec.gov/about/forms/form4data.pdf" target="_blank" rel="noreferrer">
            {italian ? "Fonte e definizione del modulo" : "Source and form definition"} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function filingAction(action: string | null, locale: Locale) {
  if (action === null) return locale === "it" ? "Deposito Form 4" : "Form 4 filing";
  if (locale === "en") return action;
  const translations: Record<string, string> = {
    Purchase: "Acquisto",
    Sale: "Vendita",
    "Grant or award": "Assegnazione",
    "Disposition to issuer": "Cessione all’emittente",
    "Tax withholding or exercise payment": "Ritenuta o pagamento di esercizio",
    "Exercise or conversion": "Esercizio o conversione",
    Gift: "Donazione",
  };
  return translations[action] ?? action;
}
