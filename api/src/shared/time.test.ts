import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, tripTimes } from './time.js';

test('overnight trains arrive the next day', () => {
  const { departAt, arriveAt } = tripTimes('2026-12-31', '22:30', '06:15');
  assert.equal(departAt.toISOString(), '2026-12-31T16:30:00.000Z');
  assert.equal(arriveAt.toISOString(), '2027-01-01T00:15:00.000Z');
});

test('day maths', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(daysBetween('2026-01-01', '2026-01-31'), 30);
});
