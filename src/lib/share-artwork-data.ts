import { directoryPerson } from './billionaire-directory';
import { resolveFortune } from './fortunes';
import { archiveArtwork, atlasArtwork, featuredArtwork } from './share-artwork';
import { resolveShare } from './share-data';
import { getSiteOrigin } from './site';

export function resolveArtwork(id: string) {
  if (id.length > 180) return null;
  const result = resolveShare(id);
  if (result) return atlasArtwork(result.report);

  const domain = new URL(getSiteOrigin()).hostname;
  const view = resolveFortune(id);
  if (view) return featuredArtwork(view, domain);

  const [edition, locale, slug, scope, extra] = id.split('.');
  if (extra !== undefined || edition !== 'archive-2025' || (locale !== 'en' && locale !== 'it') || !slug || !scope) return null;
  const entry = directoryPerson(slug);
  return entry ? archiveArtwork(entry, locale, scope, domain) : null;
}
