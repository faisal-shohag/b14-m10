import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripMongoOperators } from './sanitize.js';

test('strips $-keys and dotted keys at any depth, keeps the rest', () => {
  const out = stripMongoOperators({
    email: { $ne: null },
    name: 'ok',
    'a.b': 1,
    nested: { list: [{ $where: 'x', keep: 1 }], n: 5 },
  });
  assert.deepEqual(out, { email: {}, name: 'ok', nested: { list: [{ keep: 1 }], n: 5 } });
});

test('passes primitives and null through', () => {
  assert.equal(stripMongoOperators('x'), 'x');
  assert.equal(stripMongoOperators(null), null);
  assert.equal(stripMongoOperators(3), 3);
});
