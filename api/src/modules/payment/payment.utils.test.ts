import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountsMatch, newPnr } from './payment.utils.js';

test('amountsMatch: exact, string, and tampered', () => {
  assert.ok(amountsMatch(500, '500.00'));
  assert.ok(amountsMatch(499.99, '499.99'));
  assert.ok(!amountsMatch(500, '50.00'));
  assert.ok(!amountsMatch(500, 'abc'));
});

test('newPnr: 6 unambiguous characters', () => {
  for (let i = 0; i < 50; i++) assert.match(newPnr(), /^[A-HJ-NP-Z2-9]{6}$/);
});
