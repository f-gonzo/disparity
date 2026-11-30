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
  return homePath(locale);
}

export function billionairesPath(locale: Locale): string {
  return locale === 'it' ? '/it/billionaires' : '/billionaires';
}

export function aboutPath(locale: Locale): string {
  return locale === 'it' ? '/it/about' : '/about';
}

export function homeMetadata(locale: Locale, atlas = true, image?: { url: string; width: number; height: number; alt: string }): Metadata {
  const it = locale === 'it';
  const route = atlas ? atlasPath : billionairesPath;
  const title = atlas
    ? (it ? 'Atlante della ricchezza | Disparity' : 'The wealth atlas | Disparity')
    : (it ? 'Disparity | La ricchezza di uno' : 'Disparity | One man’s wealth');
  const description = atlas
    ? (it ? 'Esplora la distribuzione della ricchezza e confronta 35 paesi e il mondo intero.'
      : 'Explore wealth inequality across 35 countries and the world as a whole.')
    : (it ? 'Quanto vale una fortuna rispetto a quella degli adulti più poveri del mondo? Esplora il confronto e l’archivio dei miliardari.'
      : 'How much of the world’s poorest population does one fortune equal? Explore the comparison and the billionaire directory.');
  const path = route(locale);

  return {
    title,
    description,
    alternates: { canonical: path, languages: { en: route('en'), it: route('it'), 'x-default': route('en') } },
    openGraph: { title, description, url: path, locale: it ? 'it_IT' : 'en_US', type: 'website', siteName: 'Disparity', images: image ? [image] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : undefined },
  };
}
