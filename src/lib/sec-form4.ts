import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { Filing } from './contracts';

const ACTIONS: Record<string, string> = {
  A: 'Grant or award',
  D: 'Disposition to issuer',
  F: 'Tax withholding or exercise payment',
  G: 'Gift',
  M: 'Exercise or conversion',
  P: 'Purchase',
  S: 'Sale',
};

const parser = new XMLParser({ parseTagValue: false, processEntities: false });

export function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function elements(value: unknown): unknown[] {
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

export function getString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function parseOwnershipDocument(xml: string, filing: Pick<Filing, 'id' | 'company' | 'date' | 'url'>): Filing[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new Error('Invalid SEC ownership document.');
  }
  const document = record(record(parser.parse(xml)).ownershipDocument);
  if (!Object.hasOwn(document, 'issuer')) throw new Error('Missing SEC ownership document.');
  const owners = elements(document.reportingOwner)
    .map((owner) => getString(record(record(owner).reportingOwnerId).rptOwnerName))
    .filter((owner): owner is string => owner !== null);
  const person = [...new Set(owners)].join(', ') || null;
  const rows = elements(record(document.nonDerivativeTable).nonDerivativeTransaction);
  if (!rows.length) return [{ ...filing, person, action: null, shares: null }];

  return rows.map((item, index) => {
    const row = record(item);
    const code = getString(record(row.transactionCoding).transactionCode);
    const rawShares = getString(record(record(row.transactionAmounts).transactionShares).value);
    const shareText = rawShares?.replaceAll(',', '') ?? '';
    const quantity = /^\d+(?:\.\d+)?$/.test(shareText) ? Number(shareText) : NaN;
    return {
      ...filing,
      id: `${filing.id}:${index + 1}`,
      person,
      action: code ? (ACTIONS[code] ?? `Form 4 code ${code}`) : null,
      shares: Number.isFinite(quantity) ? quantity : null,
    };
  });
}
