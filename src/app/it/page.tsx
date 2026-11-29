import EditorialHome from "@/components/editorial/EditorialHome";
import { homeMetadata } from "@/lib/site";

export const metadata = homeMetadata("it");

export default function Page() {
  return <EditorialHome locale="it" />;
}
