import About, { aboutMetadata } from '@/components/About';

export const metadata = aboutMetadata('en');

export default function Page() {
  return <About locale="en" />;
}
