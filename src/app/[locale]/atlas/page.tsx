import { permanentRedirect } from 'next/navigation';
import { localeFrom, type LocalePage } from '@/lib/locale-route';
import { atlasPath } from '@/lib/site';

export default async function Page({ params }: LocalePage) {
  permanentRedirect(atlasPath(await localeFrom(params)));
}
