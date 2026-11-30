import { getTranslator } from "@/lib/translations";
import { languageLinks } from '@/lib/locales';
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
  const t = getTranslator(locale);
  const edition = fortuneEdition(view.edition);
  const equivalent = wealthEquivalent(person.billions, territory, edition)!;
  const place = territoryName(territory, locale);
  const title = `${person.name} · ${fortuneAmount(person.billions, locale)} | Disparity`;
  const population = equivalent.exceedsTotal
    ? (t("more than the entire adult population (about {arg1})", "oltre l’intera popolazione adulta (circa {arg1})", { arg1: fortuneCount(equivalent.count, locale) }))
    : (t("the poorest {arg1} of adults (about {arg2})", "il {arg1} degli adulti più poveri (circa {arg2})", { arg1: fortunePercent(equivalent.percentile, locale), arg2: fortuneCount(equivalent.count, locale) }));
  const description = `${place} · ${t("Equivalent net wealth for", "Patrimonio netto equivalente a")} ${population}. Forbes ${fortuneDate(locale, edition)} · WID.`;
  const url = new URL(fortunePath(view), getSiteOrigin()).href;
  const image = url + '/image?design=' + artworkRevision;

  return {
    title, description,
    alternates: { canonical: url, languages: languageLinks(locale => fortunePath({ ...view, locale })) },
    openGraph: { title, description, url, type: 'website', images: [{ url: image, width: 1200, height: 630, alt: description }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function FortunePage({ params }: Props) {
  const { id } = await params;
  const view = resolveFortune(id);
  if (!view) notFound();
  const alternates = languageLinks(locale => fortunePath({ ...view, locale }));
  return (
    <ProfileLayout locale={view.locale} alternates={alternates} name={view.person.name}>
      <FeaturedFortune initial={view} />
    </ProfileLayout>
  );
}
