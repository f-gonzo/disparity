import DirectoryProfilePage from '@/components/editorial/DirectoryProfilePage';
import { directoryPerson } from '@/lib/billionaire-directory';
import { directoryProfilePath } from '@/lib/billionaires';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const person = directoryPerson(id);
  return person
    ? { title: person.name + ' | Disparity', alternates: { canonical: directoryProfilePath(id, 'it'), languages: { en: directoryProfilePath(id, 'en'), it: directoryProfilePath(id, 'it') } } }
    : { robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <DirectoryProfilePage id={id} locale="it" />;
}
