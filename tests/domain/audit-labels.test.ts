import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditTargetFa, auditVerbFa, changedKeys } from '../../src/audit/labels.ts';

test('an audit action reads as a Persian verb, and an unknown word is never guessed', () => {
  assert.equal(auditVerbFa('PRODUCT_SETTING_UPDATED'), 'تغییر تنظیم');
  assert.equal(auditVerbFa('CENTRE_MERGED'), 'ادغام');
  assert.equal(auditVerbFa('SOMETHING_FROBNICATED'), null);
  assert.equal(auditTargetFa('KENNEL'), 'کنل');
  assert.equal(auditTargetFa('NEW_TYPE'), null);
});

test('only the keys that changed are shown', () => {
  assert.deepEqual(changedKeys({ status: 'DRAFT', nameFa: 'x' }, { status: 'APPROVED', nameFa: 'x' }), ['status']);
  assert.deepEqual(changedKeys(null, { value: 5 }), ['value']);
  assert.deepEqual(changedKeys({ a: null }, {}), []);
  assert.deepEqual(changedKeys('old', 'new'), ['value']);
  assert.deepEqual(changedKeys(null, null), []);
});
