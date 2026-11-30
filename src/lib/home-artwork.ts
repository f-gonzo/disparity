import { createReportId, type Locale } from './contracts';
import { FORTUNES } from './fortunes';
import { artworkRevision } from './share-version';
import { getLatestSnapshot } from './wealth-data';

export function homeArtworkId(locale: Locale, atlas: boolean) {
  if (!atlas) return `${FORTUNES.edition}.${locale}.${FORTUNES.people[0].id}.WO`;
  const snapshot = getLatestSnapshot();
  const year = snapshot.territories.WO.findLast(row => row.top01 !== null)?.year;
  return year && createReportId({ locale, revision: snapshot.revision, territory: 'WO', comparison: null, metric: 'top01', year });
}

export function homeArtworkImage(locale: Locale, atlas: boolean) {
  const id = homeArtworkId(locale, atlas);
  if (!id) return undefined;
  const leader = FORTUNES.people[0].name;
  return {
    url: '/api/share/' + id + '/og?design=' + artworkRevision,
    width: 1200, height: 630,
    alt: atlas ? (locale === 'it' ? 'Atlante mondiale della ricchezza' : 'World wealth atlas')
      : (locale === 'it' ? `Il patrimonio di ${leader} a confronto con gli adulti più poveri del mondo` : `${leader}’s fortune compared with the world’s poorest adults`),
  };
}
