import { permanentRedirect } from 'next/navigation';
import HousingPage, { housingMetadata, type HousingSearch } from '@/components/housing/HousingPage';
import { housingCountry, housingQuery, housingYear } from '@/lib/housing';
import { localeFrom, localizedPaths, type LocalePage } from '@/lib/locale-route';
import { housingPath } from '@/lib/site';

export const generateStaticParams = localizedPaths;

export async function generateMetadata({ params }: LocalePage) {
  return housingMetadata(await localeFrom(params));
}

export default async function Page({ params, searchParams }: LocalePage & { searchParams: HousingSearch }) {
  const locale = await localeFrom(params);
  if (locale === 'en') {
    const query = await searchParams;
    permanentRedirect(housingPath(locale) + '?' + housingQuery(housingCountry(query.country), housingYear(query.year)));
  }
  return <HousingPage locale={locale} searchParams={searchParams} />;
}
