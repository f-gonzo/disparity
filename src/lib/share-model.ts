import { getTranslator } from './translations';
export { metricLabel } from './contracts';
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

export function shareCopy(locale: Locale) {
  const t = getTranslator(locale);
  return {
    metric: t("Share of net personal wealth", "Quota di ricchezza personale netta"),
    equivalent: t("Of the poorest adults, combined", "Degli adulti più poveri, messi insieme"),
    estimated: t("Estimate imputed by the source", "Stima imputata dalla fonte"),
    estimateMarker: '†',
  };
}
