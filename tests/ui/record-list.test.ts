import test from 'node:test';
import assert from 'node:assert/strict';
import { familyOfRow, recordView } from '../../src/ui/record-list-model.ts';

test('the next actor decides whose move a row is; a row nobody owns is never «نیازمند اقدام شما»', () => {
  assert.equal(familyOfRow('AWAITING_PAYMENT', 'USER'), 'action');
  assert.equal(familyOfRow('AWAITING_PAYMENT', 'COUNTERPARTY'), 'waiting');
  assert.equal(familyOfRow('EXPIRED', null), 'closed');
  assert.equal(familyOfRow('EXPIRED'), 'action');
  assert.equal(familyOfRow('ISSUED', null), 'done');
  assert.equal(familyOfRow('DRAFT', 'USER'), 'draft');
});

test('one page of records: own moves first, counts per family, an untrusted URL falls back', () => {
  const rows = ['ISSUED', 'SUBMITTED', 'NEEDS_CORRECTION', 'ISSUED', 'ISSUED'].map((status, id) => ({ id, status }));
  const family = (row: { status: string }) => familyOfRow(row.status);
  const all = recordView(rows, family, {}, 2);
  assert.deepEqual(all.page.items.map((row) => row.id), [2, 0]);
  assert.deepEqual(all.families, [{ key: 'action', count: 1 }, { key: 'waiting', count: 1 }, { key: 'done', count: 3 }]);
  assert.equal(all.page.totalPages, 3);
  const done = recordView(rows, family, { family: 'done', page: '99' }, 2);
  assert.deepEqual([done.current, done.page.page, done.page.total], ['done', 2, 3]);
  // A family with no rows, or a made-up one, shows everything rather than an empty list.
  for (const bogus of ['closed', '__proto__', 'x']) assert.equal(recordView(rows, family, { family: bogus, page: '-1' }, 2).current, null);
  assert.equal(recordView(rows, family, { page: 'abc' }, 2).page.page, 1);
});
