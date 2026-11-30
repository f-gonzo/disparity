import { homeArtworkImage } from '@/lib/home-artwork';
import EditorialHome from '@/components/editorial/EditorialHome';
import { homeMetadata } from '@/lib/site';

export const metadata = homeMetadata('en', false, homeArtworkImage('en', false));

export default async function Page({ searchParams }: { searchParams: Promise<{ country?: string }> }) {
  const { country } = await searchParams;
  return <EditorialHome locale="en" country={country} />;
}
