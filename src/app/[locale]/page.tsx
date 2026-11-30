import { permanentRedirect } from 'next/navigation';
import Home from '@/components/Home';
import { homeArtworkImage, homeMetadata } from '@/lib/home-artwork';
import { localeFrom, localizedPaths, type LocalePage } from '@/lib/locale-route';

export const generateStaticParams = localizedPaths;

export async function generateMetadata({ params }: LocalePage) {
  const locale = await localeFrom(params);
  return homeMetadata(locale, true, homeArtworkImage(locale, true));
}

export default async function Page({ params }: LocalePage) {
  const locale = await localeFrom(params);
  if (locale === 'en') permanentRedirect('/');
  return <Home locale={locale} />;
}
