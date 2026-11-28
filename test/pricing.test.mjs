import assert from 'node:assert/strict';
import test from 'node:test';
import { discountPercent } from '../app/pricing.mjs';

test('computes savings against the reference price, not the sale price', () => {
  assert.equal(discountPercent(7499, 9999), 25);
});

test('a comparator at or below the sale price is not a discount', () => {
  assert.equal(discountPercent(9999, 9999), null);
  assert.equal(discountPercent(10000, 9999), null);
});

test('zero, missing, or fractional prices cannot prove a discount', () => {
  assert.equal(discountPercent(0, 10000), null);
  assert.equal(discountPercent(7999, undefined), null);
  assert.equal(discountPercent(7999.5, 10000), null);
});

test('does not round a near-free price up to 100 percent off', () => {
  assert.equal(discountPercent(1, 9999), 99);
});
