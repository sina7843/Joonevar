import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampFocus, focusFrom, objectPosition } from '../../src/media/focus.ts';

const form = (x?: string, y?: string): FormData => {
  const data = new FormData();
  if (x !== undefined) data.set('imageFocusX', x);
  if (y !== undefined) data.set('imageFocusY', y);
  return data;
};

test('a focal point is read only when both percentages are whole numbers from 0 to 100', () => {
  assert.deepEqual(focusFrom(form('58', '30'), 'image'), { x: 58, y: 30 });
  assert.deepEqual(focusFrom(form('0', '100'), 'image'), { x: 0, y: 100 });
  for (const bad of [form(), form('58'), form('101', '30'), form('-1', '30'), form('5.5', '30'), form('x', '30'), form('', '')]) {
    assert.equal(focusFrom(bad, 'image'), null);
  }
});

test('the handle stays on the picture', () => {
  assert.equal(clampFocus(-4), 0);
  assert.equal(clampFocus(104), 100);
  assert.equal(clampFocus(49.6), 50);
  assert.equal(objectPosition({ x: 58, y: 30 }), '58% 30%');
});
