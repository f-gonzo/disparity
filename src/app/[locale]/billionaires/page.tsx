import EditorialHome from '@/components/editorial/EditorialHome';
import { homeArtworkImage, homeMetadata } from '@/lib/home-artwork';
import { localeFrom, type LocalePage } from '@/lib/locale-route';

export async function generateMetadata({ params }: LocalePage) {
  const locale = await localeFrom(params);
  return homeMetadata(locale, false, homeArtworkImage(locale, false));
}

export default async function Page({ params, searchParams }: LocalePage & { searchParams: Promise<{ country?: string }> }) {
  const [locale, { country }] = await Promise.all([localeFrom(params), searchParams]);
  return <EditorialHome locale={locale} country={country} />;
}
