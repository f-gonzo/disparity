import DirectoryProfilePage, { directoryMetadata, directoryScope, type DirectoryProfileProps } from '@/components/editorial/DirectoryProfilePage';
import { localeFrom } from '@/lib/locale-route';

type ProfilePage = Omit<DirectoryProfileProps, 'params'> & { params: Promise<{ id: string; locale: string }> };

export async function generateMetadata(props: ProfilePage) {
  return directoryMetadata(props, await localeFrom(props.params));
}

export default async function Page({ params, searchParams }: ProfilePage) {
  const [{ id }, locale, { scope }] = await Promise.all([params, localeFrom(params), searchParams]);
  return <DirectoryProfilePage id={id} locale={locale} scope={directoryScope(scope)} />;
}
