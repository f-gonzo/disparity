import Home from "@/components/Home";
import { homeMetadata } from "@/lib/site";

export const metadata = homeMetadata("it");

export default function Page() {
  return <Home locale="it" />;
}
