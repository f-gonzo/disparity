import assert from 'node:assert/strict';
import test from 'node:test';
import { equivalentAdults, type WealthObservation } from '../src/lib/contracts.ts';
import { archiveEquivalent, FORTUNES, wealthEquivalent } from '../src/lib/fortunes.ts';

// 20 adults owe USD 1B in total, the next 30 own USD 3B, and the last 50 own USD 10B.
const fixture = {
  ...FORTUNES,
  distribution: {
    ...FORTUNES.distribution,
    percentiles: [0, 20, 50, 100],
    series: {
      ...FORTUNES.distribution.series,
      IT: { adults: 100, usd: [-50_000_000, 100_000_000, 200_000_000] },
    },
  },
};

test('fortune equivalence weights uneven brackets and carries negative net wealth forward', () => {
  assert.deepEqual(wealthEquivalent(0.5, 'IT', fixture), {
    count: 35, percentile: 35, lower: 20, upper: 50, exceedsTotal: false,
  });
  assert.deepEqual(wealthEquivalent(8, 'IT', fixture), {
    count: 80, percentile: 80, lower: 50, upper: 100, exceedsTotal: false,
  });
});

test('fortune equivalence distinguishes an exact boundary from exceeding the total', () => {
  assert.deepEqual(wealthEquivalent(2, 'IT', fixture), {
    count: 50, percentile: 50, lower: 20, upper: 50, exceedsTotal: false,
  });
  assert.deepEqual(wealthEquivalent(12, 'IT', fixture), {
    count: 100, percentile: 100, lower: 50, upper: 100, exceedsTotal: false,
  });
  assert.deepEqual(wealthEquivalent(13, 'IT', fixture), {
    count: 100, percentile: 100, lower: 100, upper: 100, exceedsTotal: true,
  });
});

test('fortune equivalence requires a positive finite fortune and a supported territory', () => {
  for (const amount of [0, -1, NaN, Infinity]) {
    assert.equal(wealthEquivalent(amount, 'IT', fixture), null);
  }
  assert.equal(wealthEquivalent(1, 'XX', fixture), null);
  assert.equal(wealthEquivalent(1, 'constructor', fixture), null);
});

test('archived fortunes convert millions of 2021 dollars to billions of 2024 dollars', () => {
  // USD 270.970B in 2021 dollars is USD 313.689B in 2024 dollars.
  const converted = wealthEquivalent(313.689, 'IT');
  assert.ok(converted && !converted.exceedsTotal);
  assert.deepEqual(archiveEquivalent(270_970, 'IT'), converted);
});

test('adult equivalence uses percentage points and preserves missing values', () => {
  const observation: WealthObservation = {
    year: 2024, top01: 0.1, top1: 0.3, top10: null, bottom50: null,
    adults: 200_000, equivalent: { top01: 25.25, top1: 60 },
  };
  assert.equal(equivalentAdults(observation, 'top01'), 50_500);
  assert.equal(equivalentAdults(observation, 'top1'), 120_000);
  assert.equal(equivalentAdults({ ...observation, equivalent: { top01: 0 } }, 'top01'), 0);
  assert.equal(equivalentAdults({ ...observation, equivalent: { top01: 0 } }, 'top1'), undefined);
  assert.equal(equivalentAdults({ ...observation, adults: undefined }, 'top1'), undefined);
  assert.equal(equivalentAdults(undefined, 'top1'), undefined);
});
