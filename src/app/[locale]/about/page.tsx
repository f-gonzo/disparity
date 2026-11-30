import About, { aboutMetadata } from '@/components/About';
import { localeFrom, localizedPaths, type LocalePage } from '@/lib/locale-route';

export const generateStaticParams = localizedPaths;

export async function generateMetadata({ params }: LocalePage) {
  return aboutMetadata(await localeFrom(params));
}

export default async function Page({ params }: LocalePage) {
  return <About locale={await localeFrom(params)} />;
}
