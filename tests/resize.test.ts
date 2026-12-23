import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, compile, example } from '../src/editor/level.ts';
import { resizeLevel } from '../src/editor/resize.ts';
import { resizeGrid } from '../src/editor/resize-grid.ts';

test('dragging the corner snaps to tiles and respects both size limits', () => {
  const grid = resizeGrid(16, 12, { x: 30, y: 30 });
  assert.deepEqual(grid.dimensions(64, -32), { width: 18, height: 11 });
  assert.deepEqual(grid.dimensions(-900, 30000), { width: 1, height: 500 });
});

test('a corner drag follows the rotated map axes at every camera angle', () => {
  const deltas = [[84, 14], [-28, 42], [-84, -14], [28, -42]];
  for (const [angle, [x, y]] of deltas.entries()) {
    const grid = resizeGrid(16, 12, { x: .6, y: .75 }, angle);
    assert.deepEqual(grid.dimensions(x * .6, y * .75), { width: 18, height: 11 });
    assert.deepEqual(grid.offset(2, -1), { x: x * .6, y: y * .75 });
  }
});

test('expanding preserves coordinates and adds flat sand without modifying the source', () => {
  const source = example();
  const { level, changes } = resizeLevel(source, 32, 24);
  assert.deepEqual(level, { ...source, width: 32, height: 24 });
  assert.deepEqual(changes, []);
  assert.deepEqual(compile(level).tile(31, 23), { surface: 'sand', z: 0 });
  assert.deepEqual(source, example());
});

test('cropping trims walls and areas, drops short ramps and moves spawn to a clear tile', () => {
  const source = example();
  source.walls.push({ x: 5, y: 7, width: 4, height: 3 });
  const { level, changes } = resizeLevel(source, 6, 8);
  assert.deepEqual(level.walls, [{ x: 5, y: 7, width: 1, height: 1 }]);
  assert.equal(level.areas[0].height, 8);
  assert.ok(!level.areas.some(area => area.surface === 'stairs'));
  assert.ok(!level.objects.some(object => object.kind === 'stall'));
  assert.deepEqual(level.spawn, { x: 5, y: 6 });
  assert.equal(changes.length, 3);
  assert.deepEqual(source.spawn, { x: 12, y: 8 });
});

test('a crop needs at least one clear spawn tile and valid dimensions', () => {
  const level = blank(2, 2, 'Tiny');
  level.spawn = { x: 1, y: 1 };
  level.walls.push({ x: 0, y: 0, width: 1, height: 1 });
  assert.throws(() => resizeLevel(level, 1, 1), /spawn/);
  for (const width of [0, 501, 2.5, NaN]) assert.throws(() => resizeLevel(level, width, 2));
});
