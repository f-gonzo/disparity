import { homeArtworkImage } from '@/lib/home-artwork';
import Home from "@/components/Home";
import { homeMetadata } from "@/lib/site";

export const metadata = homeMetadata('en', true, homeArtworkImage('en', true));

export default function Page() {
  return <Home locale="en" />;
}
