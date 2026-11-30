import { homeArtworkImage } from '@/lib/home-artwork';
import Home from "@/components/Home";
import { homeMetadata } from "@/lib/site";

export const metadata = homeMetadata('it', true, homeArtworkImage('it', true));

export default function Page() {
  return <Home locale="it" />;
}
