import assert from 'node:assert/strict';
import test from 'node:test';
import { parseOwnershipDocument } from '../src/lib/sec-form4.ts';

const filing = {
  id: '0000000000-26-000001',
  company: 'Example issuer',
  date: '2026-11-20',
  url: 'https://www.sec.gov/Archives/edgar/data/example',
};

const issuer = '<issuer><issuerName>Example issuer</issuerName></issuer>';
const owner = '<reportingOwner><reportingOwnerId><rptOwnerName>Example Person</rptOwnerName></reportingOwnerId></reportingOwner>';

test('SEC Form 4 extraction retains separate Table I transactions and decimals', () => {
  const xml = `<ownershipDocument>${issuer}${owner}<nonDerivativeTable>
    <nonDerivativeTransaction>
      <transactionCoding><transactionCode>S</transactionCode></transactionCoding>
      <transactionAmounts><transactionShares><value>125.50</value></transactionShares></transactionAmounts>
    </nonDerivativeTransaction>
    <nonDerivativeTransaction>
      <transactionCoding><transactionCode>G</transactionCode></transactionCoding>
    </nonDerivativeTransaction>
  </nonDerivativeTable></ownershipDocument>`;
  const result = parseOwnershipDocument(xml, filing);
  assert.deepEqual(result, [
    { ...filing, id: `${filing.id}:1`, person: 'Example Person', action: 'Sale', shares: 125.5 },
    { ...filing, id: `${filing.id}:2`, person: 'Example Person', action: 'Gift', shares: null },
  ]);
});

test('SEC filings without Table I rows keep source metadata', () => {
  const xml = `<ownershipDocument>${issuer}${owner}<derivativeTable /></ownershipDocument>`;
  assert.deepEqual(parseOwnershipDocument(xml, filing), [
    { ...filing, person: 'Example Person', action: null, shares: null },
  ]);
  assert.throws(() => parseOwnershipDocument('<html>unavailable</html>', filing));
});
