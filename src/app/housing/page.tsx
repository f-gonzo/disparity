import HousingPage, { housingMetadata, type HousingSearch } from '@/components/housing/HousingPage';

export const metadata = housingMetadata('en');

export default function Page({ searchParams }: { searchParams: HousingSearch }) {
  return <HousingPage locale="en" searchParams={searchParams} />;
}
