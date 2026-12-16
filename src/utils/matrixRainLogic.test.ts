import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATRIX_GLYPHS,
  createMatrixColumns,
  pickMatrixGlyph,
} from './matrixRainLogic.ts';

test('createMatrixColumns computes column count from viewport width and font size', () => {
  const cols = createMatrixColumns(1440, 15);
  assert.equal(cols.length, 96);
  for (const offset of cols) {
    assert.ok(offset <= 0 && offset > -24);
  }
});

test('createMatrixColumns enforces at least one column for narrow screens', () => {
  const cols = createMatrixColumns(8, 20);
  assert.equal(cols.length, 1);
});

test('pickMatrixGlyph always returns a valid glyph character for any seed', () => {
  for (const seed of [-42, -1, 0, 7, 128, 9999]) {
    const ch = pickMatrixGlyph(seed);
    assert.equal(ch.length, 1);
    assert.ok(MATRIX_GLYPHS.includes(ch));
  }
});
