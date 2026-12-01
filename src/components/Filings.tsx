"use client";

import Icon from '@/components/Icon';
import { formattingLocale } from '@/lib/locales';
import type { Translate } from "@/lib/translate";
import { useTranslations } from "@/components/LanguageMessages";
import { useEffect, useState } from "react";
import type { FilingsResponse, Locale } from "@/lib/contracts";

const tickers: Record<string, string> = {
  Amazon: "AMZN",
  Meta: "META",
  Nvidia: "NVDA",
  NVIDIA: "NVDA",
};

function displayDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(formattingLocale(locale), { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value));
}

function displayCheck(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(formattingLocale(locale), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(value));
}

export default function Filings({ locale }: { locale: Locale }) {
  const t = useTranslations(locale);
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

  const statusLabels = {
    current: t("Up to date", "Aggiornato"),
    stale: t("Last available results", "Ultimi dati disponibili"),
    unavailable: t("Source unavailable", "Fonte indisponibile"),
  };
  const limit = 8;
  const items = data?.items ?? [];
  const visibleItems = expanded ? items : items.slice(0, limit);

  return (
    <div className="filings-section" id="filings">
      <div className="section-heading">
        <div>

          <p>{t("Transactions reported by Amazon, Meta, and Nvidia insiders in public SEC filings.", "Le operazioni riportate dagli insider di Amazon, Meta e Nvidia nei documenti pubblici della SEC.")}</p>
        </div>
        <div className="feed-meta" aria-live="polite">
          <span className="feed-status" data-status={data?.status ?? "loading"}>
            {data ? statusLabels[data.status] : t("Checking filings", "Controllo in corso")}
          </span>
          {data?.checkedAt && <span>{t("Last checked", "Ultimo controllo")} <time dateTime={data.checkedAt}>{displayCheck(data.checkedAt, locale)} UTC</time></span>}
        </div>
      </div>
      <div className="filing-table">
        <div className="filing-head" aria-hidden="true">
          <span>{t("Company and insider", "Società e soggetto")}</span>
          <span>{t("Transaction", "Operazione")}</span>
          <span>{t("Shares", "Azioni")}</span>
          <span>{t("Filed", "Deposito")}</span>
          <span />
        </div>
        {visibleItems.length ? (
          <ul id="filing-results">
            {visibleItems.map((item) => (
              <li key={item.id}>
                <span className="filing-company"><span className="ticker">{tickers[item.company] ?? item.company}</span><span>{item.person ?? item.company}</span></span>
                <span>{filingAction(item.action, t)}</span>
                <span className="filing-number">
                  <span className="filing-number-label">{t("Shares", "Azioni")}</span>
                  {item.shares === null ? "—" : new Intl.NumberFormat(formattingLocale(locale), { maximumFractionDigits: 2 }).format(item.shares)}
                </span>
                <time dateTime={item.date}>{displayDate(item.date, locale)}</time>
                <a href={item.url} target="_blank" rel="noreferrer" aria-label={t("Open SEC filing for {company}", "Apri documento SEC di {company}", { company: item.company })}><Icon name="arrow-up-right" /></a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="filing-empty">
            {!data
              ? t("Loading SEC filings…", "Caricamento dei documenti SEC…")
              : data.status === "unavailable"
                ? t("Could not load the filings. Atlas data is still available.", "Impossibile caricare i documenti. I dati dell’atlante restano disponibili.")
                : t("No recent filings for these companies.", "Nessun documento recente per queste società.")}
          </p>
        )}
      </div>
      <div className="filing-links">
        {items.length > limit && (
          <button type="button" aria-expanded={expanded} aria-controls="filing-results" onClick={() => setExpanded((current) => !current)}>
            {expanded ? t("Show fewer", "Mostra meno") : t("Show all transactions", "Mostra tutte le operazioni")}
          </button>
        )}
        <a href="https://www.sec.gov/about/forms/form4data.pdf" target="_blank" rel="noreferrer">
          {t("Source and form definition", "Fonte e definizione del modulo")} <Icon name="arrow-up-right" />
        </a>
      </div>
    </div>
  );
}

function filingAction(action: string | null, t: Translate) {
  if (action === null) return t("Form 4 filing", "Deposito Form 4");
  const labels: Record<string, string> = {
    Purchase: t("Purchase", "Acquisto"),
    Sale: t("Sale", "Vendita"),
    "Grant or award": t("Grant or award", "Assegnazione"),
    "Disposition to issuer": t("Disposition to issuer", "Cessione all’emittente"),
    "Tax withholding or exercise payment": t("Tax withholding or exercise payment", "Ritenuta o pagamento di esercizio"),
    "Exercise or conversion": t("Exercise or conversion", "Esercizio o conversione"),
    Gift: t("Gift", "Donazione"),
  };
  return labels[action] ?? action;
}
