import { languageLinks } from '@/lib/locales';
import { artworkRevision } from '@/lib/share-version';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Home from '@/components/Home';
import { approximateAdults, createReportId, formatShare } from '@/lib/contracts';
import { atlasTopicArtwork } from '@/lib/atlas-topic-artwork';
import { resolveShare } from '@/lib/share-data';
import { metricLabel, shareCopy } from '@/lib/share-model';
import { getSiteOrigin } from '@/lib/site';

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = resolveShare(id);
  if (!result) return { title: 'Disparity', robots: { index: false, follow: false } };

  const { state, primary, comparison, source } = result.report;
  const topicArt = result.topic && atlasTopicArtwork(result.report, result.snapshot, result.topic);
  const title = topicArt ? topicArt.title : metricLabel(state) + ' · ' + primary.name + (comparison ? ' / ' + comparison.name : '');
  const values = [primary, ...(comparison ? [comparison] : [])]
    .map((point) => point.name + ' ' + formatShare(point.equivalent == null ? point.share : point.equivalent / 100, state.locale) + (point.people == null ? '' : ' · ' + approximateAdults(point.people, state.locale)))
    .join(' · ');
  const copy = shareCopy(state.locale);
  const description = topicArt ? topicArt.quote : (primary.equivalent == null ? copy.metric : copy.equivalent) + ' · ' + values + ' · ' + source;
  const url = new URL('/s/' + id, getSiteOrigin()).href;
  const image = new URL('/api/share/' + id + '/og?design=' + artworkRevision, getSiteOrigin()).href;

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: languageLinks(locale => '/s/' + createReportId({ ...state, locale }, result.topic)),
    },
    openGraph: {
      title: title + ' | Disparity',
      description,
      url,
      locale: state.locale === 'en' ? 'en_US' : state.locale === 'it' ? 'it_IT' : state.locale,
      type: 'website',
      siteName: 'Disparity',
      images: [{ url: image, width: 1200, height: 630, alt: description }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function SharedPage({ params }: PageProps) {
  const { id } = await params;
  const result = resolveShare(id);
  if (!result) notFound();

  const { report, snapshot, topic } = result;
  const { state } = report;
  return <Home locale={state.locale} initialState={state} snapshot={snapshot} initialTopic={topic} />;
}
