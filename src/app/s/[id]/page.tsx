import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import DocumentLocale from '@/components/DocumentLocale';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import Atlas from '@/components/atlas/Atlas';
import styles from '@/components/share/share.module.css';
import { createReportId, formatShare } from '@/lib/contracts';
import { resolveShare } from '@/lib/share-data';
import { metricLabel, shareCopy } from '@/lib/share-model';
import { getSiteOrigin } from '@/lib/site';

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = resolveShare(id);
  if (!result) return { title: 'Disparity', robots: { index: false, follow: false } };

  const { state, primary, comparison, source } = result.report;
  const title = metricLabel(state) + ' · ' + primary.name + (comparison ? ' / ' + comparison.name : '');
  const values = [primary, ...(comparison ? [comparison] : [])]
    .map((point) => point.name + ' ' + formatShare(point.share, state.locale))
    .join(' · ');
  const description = shareCopy(state.locale).metric + ' · ' + values + ' · ' + state.year + ' · ' + source;
  const url = new URL('/s/' + id, getSiteOrigin()).href;
  const image = new URL('/api/share/' + id + '/og', getSiteOrigin()).href;

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        en: '/s/' + createReportId({ ...state, locale: 'en' }),
        it: '/s/' + createReportId({ ...state, locale: 'it' }),
      },
    },
    openGraph: {
      title: title + ' | Disparity',
      description,
      url,
      locale: state.locale === 'it' ? 'it_IT' : 'en_US',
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

  const { report, snapshot } = result;
  const { state } = report;
  const home = state.locale === 'it' ? '/it' : '/';
  const alternate = '/s/' + createReportId({ ...state, locale: state.locale === 'it' ? 'en' : 'it' });

  return (
    <div lang={state.locale}>
      <DocumentLocale locale={state.locale} />
      <SiteHeader locale={state.locale} alternateHref={alternate} />
      <main>
        <div className={styles.sharedCaption}>
          <Link href={home}>← {shareCopy(state.locale).back}</Link>
        </div>
        <Atlas snapshot={snapshot} locale={state.locale} initialState={state} fromShare />
      </main>
      <SiteFooter locale={state.locale} />
    </div>
  );
}
