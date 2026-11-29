import Home from '@/components/Home';
import { atlasPath, homeMetadata } from '@/lib/site';

export const metadata = homeMetadata('en', true);

export default function Page() {
  return <Home locale="en" alternateHref={atlasPath('it')} />;
}
