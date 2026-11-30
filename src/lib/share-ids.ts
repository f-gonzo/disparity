import { directoryProfilePath, type BillionaireRow } from './billionaires';
import type { Locale } from './contracts';
import { fortunePath, type FortuneView } from './fortunes';

export function archiveShareId(entry: BillionaireRow, locale: Locale, territory: string) {
  return `archive-2025.${locale}.${entry.id}.${territory}`;
}

export function archiveSharePath(id: string, locale: Locale, territory: string) {
  return directoryProfilePath(id, locale) + (territory === 'WO' ? '' : '?scope=' + territory);
}

export function fortuneShareId(view: FortuneView) {
  return fortunePath(view).slice(3);
}
