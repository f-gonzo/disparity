import About, { aboutMetadata } from '@/components/About';

export const metadata = aboutMetadata('it');

export default function Page() {
  return <About locale="it" />;
}
