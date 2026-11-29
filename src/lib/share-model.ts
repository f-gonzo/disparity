import { type Locale, type ReportState } from './contracts';

export interface SharePoint {
  name: string;
  share: number;
  equivalent?: number;
  people?: number;
  richest?: number;
  estimated: boolean;
}

export interface ShareReport {
  state: ReportState;
  primary: SharePoint;
  comparison: SharePoint | null;
  source: string;
  domain: string;
}

export function metricLabel(state: Pick<ReportState, 'metric' | 'locale'>): string {
  if (state.metric === 'top1') return 'Top 1%';
  return state.locale === 'it' ? 'Top 0,1%' : 'Top 0.1%';
}

export function shareCopy(locale: Locale) {
  if (locale === 'it') {
    return {
      kicker: 'ATLANTE DELLA RICCHEZZA',
      metric: 'Quota di ricchezza personale netta',
      equivalent: 'Degli adulti più poveri, messi insieme',
      source: 'Fonte',
      estimated: 'Stima imputata dalla fonte',
      estimateMarker: '†',
      back: 'Esplora l’atlante',
    };
  }
  return {
    kicker: 'THE WEALTH ATLAS',
    metric: 'Share of net personal wealth',
    equivalent: 'Of the poorest adults, combined',
    source: 'Source',
    estimated: 'Estimate imputed by the source',
    estimateMarker: '†',
    back: 'Explore the atlas',
  };
}
