import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatJalaliInput, isoToJalali, jalaliToIso, parseDateInput } from '../../src/domain/jalali.ts';

test('Jalali and Gregorian convert both ways on known dates', () => {
  assert.equal(jalaliToIso(1405, 1, 1), '2026-03-21');
  assert.equal(jalaliToIso(1403, 12, 30), '2025-03-20'); // 1403 is a leap year
  assert.equal(jalaliToIso(1404, 12, 30), null); // 1404 is not
  assert.deepEqual(isoToJalali('2026-09-23'), { jy: 1405, jm: 7, jd: 1 });
  assert.deepEqual(isoToJalali('2000-01-01'), { jy: 1378, jm: 10, jd: 11 });
});

test('a date field accepts Jalali in either digit set, or an ISO date, and refuses an impossible one', () => {
  assert.equal(parseDateInput('۱۴۰۵/۷/۱'), '2026-09-23');
  assert.equal(parseDateInput('1405-07-01'), '2026-09-23');
  assert.equal(parseDateInput('2024-05-01'), '2024-05-01');
  assert.equal(parseDateInput('2023-02-30'), null);
  assert.equal(parseDateInput('1405/13/01'), null);
  assert.equal(parseDateInput('فردا'), null);
  assert.equal(formatJalaliInput('2026-09-23'), '۱۴۰۵/۰۷/۰۱');
});
