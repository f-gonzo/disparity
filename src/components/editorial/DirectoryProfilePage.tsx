import { notFound } from 'next/navigation';
import { directoryPerson } from '@/lib/billionaire-directory';
import { directoryProfilePath } from '@/lib/billionaires';
import type { Locale } from '@/lib/contracts';
import DirectoryFortune from './DirectoryFortune';
import ProfileLayout from './ProfileLayout';

export default function DirectoryProfilePage({ id, locale }: { id: string; locale: Locale }) {
  const person = directoryPerson(id);
  if (!person) notFound();
  return (
    <ProfileLayout locale={locale} name={person.name} alternateHref={directoryProfilePath(id, locale === 'en' ? 'it' : 'en')}>
      <DirectoryFortune entry={person} locale={locale} />
    </ProfileLayout>
  );
}
