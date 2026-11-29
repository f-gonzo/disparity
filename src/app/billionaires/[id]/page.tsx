import DirectoryProfilePage, { directoryMetadata, directoryScope, type DirectoryProfileProps } from '@/components/editorial/DirectoryProfilePage';

export function generateMetadata(props: DirectoryProfileProps) {
  return directoryMetadata(props, 'en');
}

export default async function Page({ params, searchParams }: DirectoryProfileProps) {
  const [{ id }, { scope }] = await Promise.all([params, searchParams]);
  return <DirectoryProfilePage id={id} locale="en" scope={directoryScope(scope)} />;
}
