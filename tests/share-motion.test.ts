import assert from 'node:assert/strict';
import test from 'node:test';
import { shareMotion } from '../src/lib/share-motion.ts';

test('the benchmark, comparison and proof settle within 10 seconds of a 15-second clip', () => {
  const start = { anchor: 0, sweep: 0, result: 0, proof: 0 };
  const finish = { anchor: 1, sweep: 1, result: 1, proof: 1 };
  assert.deepEqual(shareMotion(0), start);
  assert.deepEqual(shareMotion(Number.NaN), start);
  assert.deepEqual(shareMotion(10), finish);
  assert.deepEqual(shareMotion(15), finish);
  const comparison = shareMotion(4);
  assert.equal(comparison.anchor, 1);
  assert.ok(comparison.sweep > 0 && comparison.sweep < 1);
  assert.equal(comparison.result, 0);
  const proof = shareMotion(9);
  assert.equal(proof.result, 1);
  assert.ok(proof.proof > 0 && proof.proof < 1);
});
