import { homeArtworkImage, homeMetadata } from '@/lib/home-artwork';
import Home from "@/components/Home";

export const metadata = homeMetadata('it', true, homeArtworkImage('it', true));

export default function Page() {
  return <Home locale="it" />;
}
