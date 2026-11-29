import { equivalentAdults, parseReportId, richestFraction, splitAtlasId, territoryName, type AtlasTopic, type ReportState, type WealthSnapshot } from './contracts';
import { type SharePoint, type ShareReport } from './share-model';
import { getSiteOrigin } from './site';
import { getSnapshot } from './wealth-data';

export const shareCacheControl = 'public, max-age=86400, s-maxage=31536000, immutable';

export function resolveShare(id: string): {
  report: ShareReport;
  snapshot: WealthSnapshot;
  topic?: AtlasTopic;
} | null {
  const parsed = splitAtlasId(id);
  const state = parsed && parseReportId(parsed.reportId);
  if (!state) return null;

  const snapshot = getSnapshot(state.revision);
  if (!snapshot) return null;

  const primary = getPoint(snapshot, state, state.territory);
  const comparison = state.comparison ? getPoint(snapshot, state, state.comparison) : null;
  if (!primary || (state.comparison && !comparison)) return null;

  return {
    snapshot,
    topic: parsed?.topic,
    report: {
      state,
      primary,
      comparison,
      source: snapshot.source.name,
      domain: new URL(getSiteOrigin()).host,
    },
  };
}

function getPoint(snapshot: WealthSnapshot, state: ReportState, territory: string): SharePoint | null {
  const observation = snapshot.territories[territory]?.find((point) => point.year === state.year);
  const share = observation?.[state.metric];
  if (share == null || !Number.isFinite(share)) return null;

  return {
    name: territoryName(territory, state.locale),
    share,
    equivalent: observation?.equivalent?.[state.metric],
    people: equivalentAdults(observation, state.metric),
    richest: observation?.adults === undefined ? undefined : observation.adults * richestFraction(state.metric),
    estimated: observation?.estimated === true,
  };
}
