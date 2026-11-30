import assert from 'node:assert/strict';
import test from 'node:test';
import { shareMotion } from '../src/lib/share-motion.ts';

test('the graphic appears before the headline metric and makes space for the reveal', () => {
  assert.ok(Object.values(shareMotion(0)).every(value => value === 0));
  assert.deepEqual(shareMotion(Number.NaN), shareMotion(0));

  const opening = shareMotion(3);
  assert.ok(opening.sweep > 0 && opening.topic > 0);
  assert.equal(opening.collapse, 0);
  assert.equal(opening.amount, 0);

  const reveal = shareMotion(6.25);
  assert.equal(reveal.collapse, 1);
  assert.ok(reveal.amount > 0 && reveal.amount < 1);
  assert.equal(reveal.caption, 0);

  assert.ok(Object.values(shareMotion(10)).every(value => value === 1));
  assert.deepEqual(shareMotion(15), shareMotion(10));
});
