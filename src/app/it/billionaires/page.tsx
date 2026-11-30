import { homeArtworkImage } from '@/lib/home-artwork';
import EditorialHome from '@/components/editorial/EditorialHome';
import { homeMetadata } from '@/lib/site';

export const metadata = homeMetadata('it', false, homeArtworkImage('it', false));

export default async function Page({ searchParams }: { searchParams: Promise<{ country?: string }> }) {
  const { country } = await searchParams;
  return <EditorialHome locale="it" country={country} />;
}
