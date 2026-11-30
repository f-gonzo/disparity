import { artworkRevision } from '@/lib/share-version';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { directoryCountryName } from '@/lib/billionaires';
import { directoryPerson } from '@/lib/billionaire-directory';
import { languageLinks, type Locale } from '@/lib/locales';
import { hasFortuneTerritory } from '@/lib/fortunes';
import { archiveArtwork } from '@/lib/share-artwork';
import { archiveShareId, archiveSharePath } from '@/lib/share-ids';
import { getSiteOrigin } from '@/lib/site';
import DirectoryFortune from './DirectoryFortune';
import ProfileLayout from './ProfileLayout';

export type DirectoryProfileProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ scope?: string | string[] }>;
};

export function directoryScope(value: string | string[] | undefined) {
  return typeof value === 'string' && hasFortuneTerritory(value) ? value : 'WO';
}

export async function directoryMetadata({ params, searchParams }: DirectoryProfileProps, locale: Locale): Promise<Metadata> {
  const [{ id }, { scope }] = await Promise.all([params, searchParams]);
  const person = directoryPerson(id);
  if (!person) return { robots: { index: false, follow: false } };

  const territory = directoryScope(scope);
  const path = archiveSharePath(id, locale, territory);
  const artwork = archiveArtwork(person, locale, territory, new URL(getSiteOrigin()).hostname);
  const title = person.name + ' | Disparity';
  const description = artwork?.quote;
  const image = '/api/share/' + archiveShareId(person, locale, territory) + '/og?design=' + artworkRevision;
  return {
    title, description,
    alternates: { canonical: path, languages: languageLinks(language => archiveSharePath(id, language, territory)) },
    openGraph: { title, description, url: path, type: 'website', images: [{ url: image, width: 1200, height: 630, alt: description }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default function DirectoryProfilePage({ id, locale, scope }: { id: string; locale: Locale; scope: string }) {
  const person = directoryPerson(id);
  if (!person) notFound();
  return (
    <ProfileLayout locale={locale} name={person.name} alternates={languageLinks(language => archiveSharePath(id, language, scope))}>
      <DirectoryFortune key={id + scope} entry={person} locale={locale} initialScope={scope} countryName={directoryCountryName(person.country, locale)} />
    </ProfileLayout>
  );
}
