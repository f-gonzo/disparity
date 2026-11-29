import type { Metadata } from "next";
import type { Locale } from "./contracts";

export function getSiteOrigin(): string {
  const configured = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (configured) return new URL(configured.startsWith("https://") || configured.startsWith("http://") ? configured : `https://${configured}`).origin;
  return "http://localhost:3000";
}

export function homePath(locale: Locale): string {
  return locale === "it" ? "/it" : "/";
}

export function atlasPath(locale: Locale): string {
  return locale === 'it' ? '/it/atlas' : '/atlas';
}

export function homeMetadata(locale: Locale, atlas = false): Metadata {
  const it = locale === 'it';
  const route = atlas ? atlasPath : homePath;
  const title = atlas
    ? (it ? 'Atlante della ricchezza | Disparity' : 'The wealth atlas | Disparity')
    : (it ? 'Disparity | La ricchezza di uno' : 'Disparity | One man’s wealth');
  const description = atlas
    ? (it ? 'Esplora la distribuzione della ricchezza e confronta il mondo, gli Stati Uniti e i paesi UE.'
      : 'Explore wealth inequality across the world, the United States and the EU.')
    : (it ? 'Quanto vale una fortuna rispetto a quella degli adulti più poveri del mondo? Esplora il confronto e l’archivio dei miliardari.'
      : 'How much of the world’s poorest population does one fortune equal? Explore the comparison and the billionaire directory.');
  const path = route(locale);

  return {
    title,
    description,
    alternates: { canonical: path, languages: { en: route('en'), it: route('it'), 'x-default': route('en') } },
    openGraph: { title, description, url: path, locale: it ? 'it_IT' : 'en_US', type: 'website', siteName: 'Disparity' },
    twitter: { card: 'summary_large_image', title, description },
  };
}
