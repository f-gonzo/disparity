import Home from '@/components/Home';
import { atlasPath, homeMetadata } from '@/lib/site';

export const metadata = homeMetadata('it', true);

export default function Page() {
  return <Home locale="it" alternateHref={atlasPath('en')} />;
}
