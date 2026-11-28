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

export function homeMetadata(locale: Locale): Metadata {
  const title = locale === "it" ? "Disparity — Atlante della ricchezza" : "Disparity — The wealth atlas";
  const description = locale === "it"
    ? "Esplora chi possiede la ricchezza del mondo, confronta i paesi e condividi quello che scopri."
    : "Explore who owns the world’s wealth, compare countries, and share what you find.";
  const path = homePath(locale);

  return {
    title,
    description,
    alternates: { canonical: path, languages: { en: "/", it: "/it", "x-default": "/" } },
    openGraph: {
      title,
      description,
      url: path,
      locale: locale === "it" ? "it_IT" : "en_US",
      type: "website",
      siteName: "Disparity",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
