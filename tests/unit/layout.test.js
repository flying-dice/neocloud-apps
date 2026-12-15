// The desktop's window geometry (src/layout.js), checked without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cascade, clampFloat, fitFloat, frameOf, isSplit, snapBox, zoneAt } from '../../src/layout.js';

const W = 1200, H = 800;

test('snapped layouts leave the gaps and the Home bar band', () => {
  assert.deepEqual(snapBox('fullscreen', W, H), { x: 10, y: 10, w: 1180, h: 754 });
  assert.deepEqual(snapBox('left', W, H), { x: 10, y: 10, w: 585, h: 754 });
  assert.deepEqual(snapBox('right', W, H), { x: 605, y: 10, w: 585, h: 754 });
  assert.deepEqual(snapBox('bottom-right', W, H), { x: 605, y: 392, w: 585, h: 372 });
  assert.equal(snapBox('float', W, H), null);
});

test('dragging to an edge or corner picks its zone', () => {
  assert.equal(zoneAt(600, 5, W, H), 'fullscreen');
  assert.equal(zoneAt(5, 400, W, H), 'left');
  assert.equal(zoneAt(1195, 400, W, H), 'right');
  assert.equal(zoneAt(5, 40, W, H), 'top-left');
  assert.equal(zoneAt(1195, 790, W, H), 'bottom-right');
  assert.equal(zoneAt(60, 795, W, H), 'bottom-left');
  assert.equal(zoneAt(600, 400, W, H), null);
  assert.equal(zoneAt(600, 795, W, H), null);
});

test('a floating window stays reachable and at least 320 by 240', () => {
  assert.deepEqual(clampFloat({ x: -2000, y: -50, w: 100, h: 100 }, W, H), { x: -200, y: 0, w: 320, h: 240 });
  assert.deepEqual(clampFloat({ x: 5000, y: 5000, w: 5000, h: 5000 }, W, H), { x: 1080, y: 760, w: 1200, h: 800 });
});

test('new windows cascade from the centre', () => {
  assert.deepEqual(cascade(0, W, H), { w: 900, h: 640, x: 110, y: 60 });
  assert.deepEqual(cascade(1, W, H), { w: 900, h: 640, x: 138, y: 84 });
});

test('a phone draws every window edge to edge', () => {
  const win = { mode: 'left', x: 40, y: 40, w: 400, h: 300 };
  assert.deepEqual(frameOf(win, 844, 390, true), { x: 0, y: 0, w: 844, h: 390 });
  assert.deepEqual(frameOf(win, W, H, false), snapBox('left', W, H));
  assert.deepEqual(frameOf({ ...win, mode: 'float' }, W, H, false), { x: 40, y: 40, w: 400, h: 300 });
});

test('only halves and quarters are splits', () => {
  assert.ok(isSplit('top-left') && isSplit('right'));
  assert.ok(!isSplit('float') && !isSplit('fullscreen'));
});

test('fit after tablet rotation keeps the whole window and its resize handle reachable', () => {
  const win = { x: 198, y: 650, w: 900, h: 640 };
  assert.deepEqual(fitFloat(win, 1032, 1210), { x: 132, y: 570, w: 900, h: 640 });
  assert.deepEqual(fitFloat(win, 834, 600), { x: 0, y: 0, w: 834, h: 600 });
});
