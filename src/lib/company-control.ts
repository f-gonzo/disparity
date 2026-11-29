import controls from '../../data/billionaires/company-control.json';
import type { CompanyControlRow } from './billionaires';

export const controlByPerson = controls as Partial<Record<string, CompanyControlRow[]>>;

const archiveId: Partial<Record<string, string>> = {
  musk: 'elon_musk',
  page: 'larry_page',
  dell: 'michael_dell',
  brin: 'sergey_brin',
};

export function featuredCompanyControl(id: string) {
  const slug = archiveId[id];
  return slug ? controlByPerson[slug] : undefined;
}
