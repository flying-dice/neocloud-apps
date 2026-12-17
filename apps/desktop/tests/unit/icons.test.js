// The registry icon names as Framework7 Icons glyphs (src/icons.js), checked without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { appGlyph, glyphs } from '../../src/icons.js';

test('every registry icon draws a Framework7 Icons glyph', async () => {
  for (const glyph of glyphs()) {
    await access(new URL(`../../node_modules/framework7-icons/svg/${glyph}.svg`, import.meta.url));
  }
});

test('older registry names take their nearest glyph and unknown names the app glyph', () => {
  assert.equal(appGlyph('square_pencil'), 'square_pencil');
  assert.equal(appGlyph('book_closed'), 'book');
  assert.equal(appGlyph('terminal'), 'greaterthan_square');
  assert.equal(appGlyph('unknown'), 'app');
  assert.equal(appGlyph('constructor'), 'app');
});
