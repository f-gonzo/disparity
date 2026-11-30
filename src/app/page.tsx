import { homeArtworkImage, homeMetadata } from '@/lib/home-artwork';
import Home from "@/components/Home";

export const metadata = homeMetadata('en', true, homeArtworkImage('en', true));

export default function Page() {
  return <Home locale="en" />;
}
