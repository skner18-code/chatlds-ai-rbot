import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NEON_BG_THEME,
  NEON_BACKGROUND_THEMES,
  getNeonThemeMeta,
  isValidNeonTheme,
} from './backgroundThemes.ts';

test('NEON_BACKGROUND_THEMES includes Matrix Neon Core and 3 new themes', () => {
  assert.equal(DEFAULT_NEON_BG_THEME, 'matrix');
  assert.ok(NEON_BACKGROUND_THEMES.length >= 4);
  const ids = NEON_BACKGROUND_THEMES.map((t) => t.id);
  assert.deepEqual(ids, ['matrix', 'aurora', 'synthwave', 'galaxy-ocean']);
});

test('isValidNeonTheme validates known theme ids only', () => {
  assert.equal(isValidNeonTheme('matrix'), true);
  assert.equal(isValidNeonTheme('aurora'), true);
  assert.equal(isValidNeonTheme('synthwave'), true);
  assert.equal(isValidNeonTheme('galaxy-ocean'), true);
  assert.equal(isValidNeonTheme('unknown-theme'), false);
  assert.equal(getNeonThemeMeta('aurora').name, 'Neón Aurora');
});
