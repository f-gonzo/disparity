import { formatAdultCount } from './contracts';
import { formattingLocale, localePrefix, type Locale } from './locales';

export type PortraitCredit = { author: string; license: string; licenseUrl: string; source: string };
export type CompanyControlRow = { name: string; basis: 'majority' | 'joint' | 'family' | 'affiliates'; votes?: number; date: string; url: string };

export type BillionaireRow = {
  id: string;
  name: string;
  millions: number;
  country: string;
  business: string;
  portrait: string;
  industry: string;
  company: string;
  photo?: PortraitCredit;
  companies?: CompanyControlRow[];
  rank: number;
  worldEquivalent: number | null;
  worldPeople: number | null;
};

export const DIRECTORY_PAGE_SIZE = 24;
export const DIRECTORY_SOURCE = 'https://www.gapminder.org/data/documentation/billionaires-dataset/';

const iso3to2 = new Map(Object.entries({
  usa:'US', chn:'CN', ind:'IN', fra:'FR', esp:'ES', deu:'DE', ita:'IT', che:'CH', gbr:'GB', can:'CA',
  jpn:'JP', bra:'BR', rus:'RU', aus:'AU', mex:'MX', swe:'SE', idn:'ID', kor:'KR', hkg:'HK', twn:'TW',
  sau:'SA', are:'AE', sgp:'SG', nld:'NL', tha:'TH', mys:'MY', tur:'TR', zaf:'ZA', npl:'NP', nor:'NO',
  aut:'AT', bel:'BE', dnk:'DK', fin:'FI', irl:'IE', pol:'PL', cze:'CZ', grc:'GR', prt:'PT', lux:'LU',
  arg:'AR', chl:'CL', col:'CO', per:'PE', ven:'VE', phl:'PH', vnm:'VN', isr:'IL', nzl:'NZ', ukr:'UA',
  egy:'EG', nga:'NG', mar:'MA', tza:'TZ', bgd:'BD', kaz:'KZ', geo:'GE', mco:'MC', lie:'LI', cyp:'CY',
  rou:'RO', hun:'HU', svk:'SK', svn:'SI', hrv:'HR', bgr:'BG', est:'EE', ltu:'LT', lva:'LV', isl:'IS',
  lbn:'LB', omn:'OM', qat:'QA', kwt:'KW', bhs:'BS', blz:'BZ', pan:'PA', ury:'UY', ecu:'EC',
  dza:'DZ', zwe:'ZW', srb:'RS', arm:'AM', uzb:'UZ', pak:'PK', irn:'IR', irq:'IQ', mlt:'MT', mne:'ME',
  brb:'BB', kna:'KN', vct:'VC', tto:'TT', dma:'DM', hnd:'HN', gtm:'GT', slv:'SV', nic:'NI', cri:'CR',
  swz:'SZ', gbg:'GG', alb:'AL', pse:'PS', jor:'JO', kgz:'KG', aze:'AZ', mng:'MN', ago:'AO', eth:'ET', ken:'KE', bmu:'BM', mac:'MO',
}));

export function directoryCountry(country: string) {
  return iso3to2.get(country) ?? country.toUpperCase();
}

export function directoryCountryName(country: string, locale: Locale) {
  if (!country) return locale === 'it' ? 'Paese non indicato' : locale === 'en' ? 'Country not listed' : '—';
  return /^[A-Z]{2}$/.test(country) ? new Intl.DisplayNames(locale, { type: 'region' }).of(country) ?? country : country;
}

export function directoryProfilePath(id: string, locale: Locale) {
  return localePrefix(locale) + '/billionaires/' + encodeURIComponent(id);
}

export function directoryWorth(millions: number, locale: Locale) {
  if (formattingLocale(locale) !== locale) return 'USD ' + formatAdultCount(millions * 1e6, locale);
  if (locale !== 'en' && locale !== 'it') return new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD',
    currencyDisplay: 'narrowSymbol', notation: 'compact', maximumSignificantDigits: 4 }).format(millions * 1e6);
  const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(millions / 1000);
  return locale === 'it' ? `$${value} mld` : `$${value}B`;
}
