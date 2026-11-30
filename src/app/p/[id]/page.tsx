import { artworkRevision } from '@/lib/share-version';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProfileLayout from '@/components/editorial/ProfileLayout';
import FeaturedFortune from '@/components/editorial/FeaturedFortune';
import { territoryName } from '@/lib/contracts';
import { fortuneEdition, fortuneAmount, fortuneCount, fortuneDate, fortunePath, fortunePercent, resolveFortune, wealthEquivalent } from '@/lib/fortunes';
import { getSiteOrigin } from '@/lib/site';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const view = resolveFortune(id);
  if (!view) return { robots: { index: false, follow: false } };

  const { person, locale, territory } = view;
  const it = locale === 'it';
  const edition = fortuneEdition(view.edition);
  const equivalent = wealthEquivalent(person.billions, territory, edition)!;
  const place = territoryName(territory, locale);
  const title = `${person.name} · ${fortuneAmount(person.billions, locale)} | Disparity`;
  const population = equivalent.exceedsTotal
    ? (it ? `oltre l’intera popolazione adulta (circa ${fortuneCount(equivalent.count, locale)})` : `more than the entire adult population (about ${fortuneCount(equivalent.count, locale)})`)
    : (it ? `il ${fortunePercent(equivalent.percentile, locale)} degli adulti più poveri (circa ${fortuneCount(equivalent.count, locale)})` : `the poorest ${fortunePercent(equivalent.percentile, locale)} of adults (about ${fortuneCount(equivalent.count, locale)})`);
  const description = `${place} · ${it ? 'Patrimonio netto equivalente a' : 'Equivalent net wealth for'} ${population}. Forbes ${fortuneDate(locale, edition)} · WID ${edition.distribution.year}.`;
  const url = new URL(fortunePath(view), getSiteOrigin()).href;
  const image = url + '/image?design=' + artworkRevision;

  return {
    title, description,
    alternates: { canonical: url, languages: { en: fortunePath({ ...view, locale: 'en' }), it: fortunePath({ ...view, locale: 'it' }) } },
    openGraph: { title, description, url, type: 'website', images: [{ url: image, width: 1200, height: 630, alt: description }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function FortunePage({ params }: Props) {
  const { id } = await params;
  const view = resolveFortune(id);
  if (!view) notFound();
  const alternateHref = fortunePath({ ...view, locale: view.locale === 'en' ? 'it' : 'en' });
  return (
    <ProfileLayout locale={view.locale} alternateHref={alternateHref} name={view.person.name}>
      <FeaturedFortune initial={view} />
    </ProfileLayout>
  );
}
