import { usesHousingPurchaseReference, type HousingMetric } from '@/lib/housing';
import { formattingLocale, type Locale } from '@/lib/locales';
import type { Translate } from '@/lib/translate';

export const housingDescription = (t: Translate) => t(
  "Explore how much of a paycheck goes to rent and how many annual salaries it takes to buy a home.",
  "Scopri quanta parte dello stipendio va in affitto e quanti stipendi annui servono per comprare casa.",
);

export function housingMetricName(t: Translate, metric: HousingMetric, country?: string) {
  if (metric === 'rent') return t("Rent", "Affitto");
  return country && usesHousingPurchaseReference(country, metric)
    ? t("Entry-level home", "Abitazione di fascia economica")
    : t("First home", "Prima casa");
}

export const housingMetricUnit = (t: Translate, metric: HousingMetric) => metric === 'rent'
  ? t("of average gross monthly pay", "dello stipendio lordo medio mensile")
  : t("average gross annual salaries", "stipendi lordi medi annui");

export function housingFormattedRatio(value: number, metric: HousingMetric, locale: Locale) {
  return metric === 'rent'
    ? new Intl.NumberFormat(formattingLocale(locale), { style: 'percent', maximumFractionDigits: 1 }).format(value / 100)
    : new Intl.NumberFormat(formattingLocale(locale), { maximumFractionDigits: 1 }).format(value) + '×';
}

export function housingCurrency(value: number, currency: string, locale: Locale, signed = false) {
  return new Intl.NumberFormat(formattingLocale(locale), {
    style: 'currency', currency, currencyDisplay: currency === 'USD' || currency === 'CAD' ? 'code' : 'symbol',
    maximumFractionDigits: 0, signDisplay: signed ? 'exceptZero' : 'auto',
  }).format(value);
}

export function housingSigned(value: number, locale: Locale) {
  return new Intl.NumberFormat(formattingLocale(locale), {
    maximumFractionDigits: 1, signDisplay: 'exceptZero',
  }).format(value);
}

export const housingWageSource = {
  label: 'OECD · Average annual wages',
  url: 'https://www.oecd.org/en/data/indicators/average-annual-wages.html',
};

export function housingDefinition(country: string, metric: HousingMetric, t: Translate) {
  if (country === 'US') return metric === 'rent'
    ? t("Average gross rent includes tenants’ utility costs. The Census Bureau did not publish its standard annual estimate for 2020.", "L’affitto lordo medio include le utenze a carico degli inquilini. Per il 2020 lo U.S. Census Bureau non ha pubblicato la stima annuale standard.")
    : t("Typical estimated value of lower-priced homes, averaged over the year. This serves as an entry-level price reference.", "Valore tipico stimato delle abitazioni nella fascia di prezzo più bassa, calcolato come media dell’anno. È un prezzo di riferimento per chi cerca una casa in questa fascia.");
  if (country === 'CA') return metric === 'rent'
    ? t("Average October rent in purpose-built rental buildings with at least three units in surveyed urban areas.", "Affitto medio a ottobre negli edifici costruiti per l’affitto con almeno tre unità, nelle aree urbane rilevate.")
    : t("Upper price threshold for the cheapest 20% of newly built detached and semi-detached homes sold in surveyed metropolitan areas in December. Survey boundaries changed in 2023.", "Soglia massima di prezzo del 20% meno caro delle case nuove indipendenti e abbinate vendute a dicembre nelle aree metropolitane rilevate. La copertura geografica è cambiata nel 2023.");
  if (country === 'IT') return metric === 'rent'
    ? t("Average rent paid by renting households in their main dwelling, including subsidised rents.", "Canone medio pagato dalle famiglie in affitto per l’abitazione principale, inclusi i canoni agevolati.")
    : t("Average price of purchases with first-home tax relief, from individuals and businesses.", "Prezzo medio delle compravendite con agevolazione prima casa, da privati e imprese.");
  if (country === 'GB') return metric === 'rent'
    ? t("Average private rent in the United Kingdom across new and existing tenancies.", "Canone medio nel mercato privato del Regno Unito, per contratti nuovi e in corso.")
    : [
      t("Average first-time buyer price in Great Britain, compared with average pay across the United Kingdom.", "Prezzo medio pagato da chi compra per la prima volta in Gran Bretagna, rapportato allo stipendio medio dell’intero Regno Unito."),
      t("HM Land Registry reports a calculation error in first-time buyer prices before January 2026. Treat these figures as provisional.", "HM Land Registry segnala un errore di calcolo nei prezzi per chi compra per la prima volta prima di gennaio 2026. Questi dati sono da considerare provvisori."),
    ].join(' ');
  return metric === 'rent'
    ? t("Standardised average rent for newly registered private tenancies in Ireland.", "Canone medio standardizzato dei nuovi contratti privati registrati in Irlanda.")
    : t("Average sale price paid by first-time buyers purchasing a home to live in, from stamp duty records.", "Prezzo medio pagato da chi acquista per la prima volta una casa in cui vivere, dai registri dell’imposta di bollo.");
}

export const housingSources: Record<string, Record<HousingMetric, { label: string; url: string }>> = {
  US: {
    rent: { label: 'U.S. Census Bureau · American Community Survey', url: 'https://www.census.gov/programs-surveys/acs/data/summary-file.html' },
    purchase: { label: 'Zillow Research · ZHVI Bottom Tier', url: 'https://www.zillow.com/research/data/' },
  },
  CA: {
    rent: { label: 'Canada Mortgage and Housing Corporation · Rental Market Survey', url: 'https://www03.cmhc-schl.gc.ca/hmip-pimh/#Profile/1/1/Canada' },
    purchase: { label: 'Canada Mortgage and Housing Corporation · Market Absorption Survey', url: 'https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data/data-tables/housing-market-data/market-absorption-statistics-canada-provinces-cmas-large-cas' },
  },
  IT: {
    rent: { label: 'Istat', url: 'https://www.istat.it/comunicato-stampa/spese-per-consumi-delle-famiglie-anno-2025/' },
    purchase: { label: 'Consiglio Nazionale del Notariato', url: 'https://dsn.notariato.it/dsn/contenuti/dettagli-materiali/2016-2025/Tabelle/valori-economici/dettagli-materiali-tabella66.html' },
  },
  GB: {
    rent: { label: 'Office for National Statistics', url: 'https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/priceindexofprivaterentsukmonthlypricestatistics' },
    purchase: { label: 'HM Land Registry', url: 'https://www.gov.uk/government/statistical-data-sets/uk-house-price-index-data-downloads-september-2026' },
  },
  IE: {
    rent: { label: 'RTB / ESRI', url: 'https://rtb.ie/data-insights/rtb-research-reports/rtb-esri-rent-index/' },
    purchase: { label: 'Central Statistics Office Ireland · HPM03', url: 'https://data.cso.ie/table/HPM03' },
  },
};
