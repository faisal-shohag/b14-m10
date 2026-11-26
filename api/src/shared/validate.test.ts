import { test } from 'node:test';
import assert from 'node:assert/strict';
import { day, hhmm, int, oneOf, paging, str } from './validate.js';

test('str trims and enforces bounds', () => {
  assert.equal(str('  Dhaka ', 'name'), 'Dhaka');
  assert.throws(() => str('', 'name'));
  assert.throws(() => str({ $ne: 1 }, 'name'));
  assert.throws(() => str('abc', 'name', { max: 2 }));
});

test('int accepts numeric strings only within range', () => {
  assert.equal(int('3', 'qty', { min: 1, max: 4 }), 3);
  assert.throws(() => int('5', 'qty', { min: 1, max: 4 }));
  assert.throws(() => int('1.5', 'qty'));
  assert.throws(() => int(undefined, 'qty'));
});

test('enum, date, time', () => {
  assert.equal(oneOf('paid', 'status', ['paid', 'failed'] as const), 'paid');
  assert.throws(() => oneOf('x', 'status', ['paid'] as const));
  assert.equal(day('2026-12-01', 'date'), '2026-12-01');
  assert.throws(() => day('2026-13-01', 'date'));
  assert.equal(hhmm('23:59', 't'), '23:59');
  assert.throws(() => hhmm('24:00', 't'));
});

test('paging defaults and caps', () => {
  assert.deepEqual(paging({}), { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(paging({ page: '3', limit: '20' }), { page: 3, limit: 20, skip: 40 });
  assert.throws(() => paging({ limit: '500' }));
});
