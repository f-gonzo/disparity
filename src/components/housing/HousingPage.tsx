import type { Metadata } from 'next';
import DocumentLocale from '@/components/DocumentLocale';
import LanguageMessages from '@/components/LanguageMessages';
import { housingCountry, housingYear } from '@/lib/housing';
import { languageLinks, type Locale } from '@/lib/locales';
import { housingPath } from '@/lib/site';
import { getTranslator, messages } from '@/lib/translations';
import HousingAnalysis from './HousingAnalysis';
import { housingDescription } from './housing-copy';

export function housingMetadata(locale: Locale): Metadata {
  const t = getTranslator(locale);
  return {
    title: t("The cost of housing", "Il costo dell’abitare"),
    description: housingDescription(t),
    alternates: { canonical: housingPath(locale), languages: languageLinks(housingPath) },
  };
}

export type HousingSearch = Promise<{ country?: string | string[]; year?: string | string[] }>;

export default async function HousingPage({ locale, searchParams }: { locale: Locale; searchParams: HousingSearch }) {
  const query = await searchParams;
  const country = housingCountry(query.country);
  const year = housingYear(query.year);
  return (
    <LanguageMessages dictionary={messages(locale)}>
      <DocumentLocale locale={locale} />
      <HousingAnalysis key={`${locale}-${country}-${year}`} locale={locale} initialCountry={country} initialYear={year} />
    </LanguageMessages>
  );
}
