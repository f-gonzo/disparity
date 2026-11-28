import { unstable_cache } from 'next/cache';
import fallback from '../../data/sec-form4-fallback.json';
import type { Filing, FilingsResponse } from './contracts';
import { getString, parseOwnershipDocument, record } from './sec-form4';

const REFRESH_SECONDS = 15 * 60;
const FILINGS_PER_COMPANY = 2;
const REQUEST_TIMEOUT_MS = 4_000;
const ISSUERS = [
  { name: 'Amazon', cik: '1018724' },
  { name: 'Meta', cik: '1326801' },
  { name: 'Nvidia', cik: '1045810' },
] as const;

type Issuer = (typeof ISSUERS)[number];
type FilingMetadata = { id: string; company: string; date: string; url: string; xmlUrl: string };
type CachedFilings = { checkedAt: string; items: Filing[] };

function stringColumn(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function listCompanyFilings(issuer: Issuer, input: unknown): FilingMetadata[] {
  const recent = record(record(record(input).filings).recent);
  const forms = stringColumn(recent.form);
  const accessions = stringColumn(recent.accessionNumber);
  const dates = stringColumn(recent.filingDate);
  const documents = stringColumn(recent.primaryDocument);
  if (!forms.length || ![accessions, dates, documents].every((column) => column.length === forms.length)) {
    throw new Error(`Invalid SEC submissions response for ${issuer.name}.`);
  }

  const seen = new Set<string>();
  const filings: FilingMetadata[] = [];
  for (let index = 0; index < forms.length && filings.length < FILINGS_PER_COMPANY; index += 1) {
    if (forms[index] !== '4' && forms[index] !== '4/A') continue;
    const accession = accessions[index];
    const date = dates[index];
    const documentPath = getString(documents[index]);
    const document = documentPath?.split('/').at(-1);
    if (typeof accession !== 'string' || !/^\d{10}-\d{2}-\d{6}$/.test(accession) || seen.has(accession)) continue;
    if (!isDate(date) || !documentPath || !document || !/^(?:xslF345X\d+\/)?[a-zA-Z\d._-]+\.xml$/i.test(documentPath)) continue;

    const archive = `https://www.sec.gov/Archives/edgar/data/${issuer.cik}/${accession.replaceAll('-', '')}`;
    seen.add(accession);
    filings.push({
      id: accession,
      company: issuer.name,
      date,
      url: `${archive}/${documentPath}`,
      xmlUrl: `${archive}/${document}`,
    });
  }
  return filings;
}

async function fetchSec(url: string, accept: string): Promise<Response> {
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const userAgent = process.env.SEC_USER_AGENT?.trim() || `Disparity (${productionHost ? `https://${productionHost}` : 'https://disparity.vercel.app'})`;
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { 'User-Agent': userAgent, Accept: accept },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`SEC request failed (${response.status}).`);
  return response;
}

async function downloadCompanyFilings(issuer: Issuer): Promise<FilingMetadata[]> {
  const cik = issuer.cik.padStart(10, '0');
  const response = await fetchSec(`https://data.sec.gov/submissions/CIK${cik}.json`, 'application/json');
  return listCompanyFilings(issuer, await response.json());
}

async function enrichFiling({ xmlUrl, ...filing }: FilingMetadata): Promise<Filing[]> {
  try {
    const response = await fetchSec(xmlUrl, 'application/xml, text/xml');
    const xml = await response.text();
    return parseOwnershipDocument(xml, filing);
  } catch (error) {
    console.warn('SEC Form 4 detail unavailable', filing.id, error);
    return [{ ...filing, person: null, action: null, shares: null }];
  }
}

async function refreshFilings(): Promise<CachedFilings> {
  const lists = await Promise.all(ISSUERS.map(downloadCompanyFilings));
  const documents = await Promise.all(lists.flat().map(enrichFiling));
  const items = documents.flat().sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));
  return { checkedAt: new Date().toISOString(), items };
}

const cachedRefresh = unstable_cache(refreshFilings, ['sec-form4-v1'], { revalidate: REFRESH_SECONDS });
let lastValid: CachedFilings | null = null;
let pending: Promise<CachedFilings> | null = null;

export async function getFilings(): Promise<FilingsResponse> {
  try {
    pending ??= cachedRefresh().finally(() => { pending = null; });
    const result = await pending;
    lastValid = result;
    const ageSeconds = (Date.now() - Date.parse(result.checkedAt)) / 1_000;
    return { ...result, status: ageSeconds <= REFRESH_SECONDS ? 'current' : 'stale' };
  } catch (error) {
    console.warn('SEC filings unavailable', error);
    return { ...(lastValid ?? fallback), status: 'stale' };
  }
}
