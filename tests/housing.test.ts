import assert from 'node:assert/strict';
import test from 'node:test';
import { housingAmount, housingChange, housingCountries, housingCountry, housingData, housingRatioAt, housingYear, latestHousingYear, usesHousingPurchaseReference } from '../src/lib/housing.ts';

test('rent burden uses monthly wages and the ten-year change distinguishes currency from percentage points', () => {
  assert.equal(housingAmount('IT', 2025, 'rent'), 438);
  assert.equal(housingAmount('IT', 2015, 'rent'), 430.56);
  assert.equal(housingRatioAt('IT', 2025, 'rent')?.toFixed(2), '15.13');
  const change = housingChange('IT', 2025, 'rent');
  assert.equal(change?.baseline, 2015);
  assert.equal(change?.amount.toFixed(2), '7.44');
  assert.equal(change?.amountPercent.toFixed(2), '1.73');
  assert.equal(change?.ratio.toFixed(2), '-2.40');
});

test('first-home prices use annual wages and preserve gaps in the decade baseline', () => {
  assert.equal(housingRatioAt('IE', 2025, 'purchase')?.toFixed(2), '6.49');
  assert.equal(housingChange('IE', 2025, 'purchase')?.ratio.toFixed(2), '1.84');
  assert.equal(housingChange('IT', 2025, 'purchase'), undefined);
  assert.equal(housingChange('IT', 2025, 'purchase', 2016)?.baseline, 2016);
  assert.equal(housingRatioAt('IT', 2015, 'purchase'), undefined);
});

test('North American affordability uses a full decade and distinguishes entry-level prices from first-home sales', () => {
  for (const [country, rent, rentRatio, rentChange, price, priceRatio, purchaseChange] of [
    ['US', 1721.45, '23.75', '1.85', 191892.36, '2.21', '0.61'],
    ['CA', 1488, '20.86', '4.05', 550000, '6.43', '0.71'],
  ] as const) {
    assert.equal(housingAmount(country, 2025, 'rent'), rent);
    assert.equal(housingRatioAt(country, 2025, 'rent')?.toFixed(2), rentRatio);
    assert.equal(housingChange(country, 2025, 'rent')?.baseline, 2015);
    assert.equal(housingChange(country, 2025, 'rent')?.ratio.toFixed(2), rentChange);
    assert.equal(housingAmount(country, 2025, 'purchase'), price);
    assert.equal(housingRatioAt(country, 2025, 'purchase')?.toFixed(2), priceRatio);
    assert.equal(housingChange(country, 2025, 'purchase')?.ratio.toFixed(2), purchaseChange);
    assert.equal(usesHousingPurchaseReference(country, 'purchase'), true);
    assert.equal(usesHousingPurchaseReference(country, 'rent'), false);
  }
  assert.equal(usesHousingPurchaseReference('IT', 'purchase'), false);
  assert.equal(housingRatioAt('US', 2020, 'rent'), undefined);
  assert.ok(housingRatioAt('US', 2020, 'purchase'));
});

test('the housing snapshot has ordered annual observations and invalid selections fall back', () => {
  for (const country of housingCountries) {
    const { years } = housingData[country];
    assert.deepEqual(years.map(row => row.year), Array.from({ length: 11 }, (_, index) => 2015 + index));
    assert.ok(years.every(row => row.annualWage > 0 && (row.rent === undefined || row.rent > 0) && (row.purchase === undefined || row.purchase > 0)));
    assert.deepEqual(years.filter(row => row.rent === undefined).map(row => row.year), country === 'US' ? [2020] : []);
  }
  assert.equal(housingCountry('XX'), 'IT');
  assert.equal(housingCountry('US'), 'US');
  assert.equal(housingCountry('CA'), 'CA');
  assert.equal(housingCountry('IE'), 'IE');
  assert.equal(housingYear('2015'), 2015);
  assert.equal(housingYear('2015/'), latestHousingYear);
});
