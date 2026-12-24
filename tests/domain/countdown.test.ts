import test from 'node:test';
import assert from 'node:assert/strict';
import { countdownText } from '../../src/domain/countdown.ts';

// Tehran is UTC+03:30; 2026-10-10T08:30Z is 12:00 on 18 Mehr 1405 in Tehran.
const now = new Date('2026-10-10T08:30:00Z');

test('a day countdown counts Tehran calendar days, warns from three, and never says «۰ روز مانده»', () => {
  assert.equal(countdownText(new Date('2026-10-28T20:29:00Z'), now).value, '۱۸ روز مانده');
  assert.equal(countdownText(new Date('2026-10-28T20:29:00Z'), now).tone, 'run');
  assert.equal(countdownText(new Date('2026-10-12T20:29:00Z'), now).tone, 'soon');
  const today = countdownText(new Date('2026-10-10T20:29:00Z'), now);
  assert.equal(today.value, 'امروز');
  assert.equal(today.tone, 'soon');
  // 19:30Z is 23:00 in Tehran, still the 5th there.
  assert.equal(countdownText(new Date('2026-10-05T19:30:00Z'), now).value, '۵ روز گذشته');
  assert.equal(countdownText(new Date('2026-10-10T06:00:00Z'), now).value, 'امروز گذشت');
  assert.equal(countdownText(new Date('2026-10-10T06:00:00Z'), now).tone, 'over');
});
