import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, compile, validate } from '../src/editor/level.ts';
import { intersection, local, visibleLevel } from '../src/editor/viewport.ts';
import { resizeLevel } from '../src/editor/resize.ts';
import { walk } from '../src/icarel/map.ts';

test('500 by 500 maps round trip and preserve far corner edits and collisions', () => {
  const full = resizeLevel(blank(16, 12, 'Large'), 500, 500).level;
  full.spawn = { x: 499, y: 499 };
  full.objects.push({ kind: 'stall', x: 495, y: 495 });
  full.walls.push({ x: 497, y: 0, width: 1, height: 500 });
  full.areas.push({ x: 0, y: 0, width: 500, height: 500, z: 2, surface: 'grass' });
  const level = validate(JSON.parse(JSON.stringify(full)));
  const world = compile(level);
  const view = { x: 468, y: 468, width: 32, height: 32 };
  const visible = visibleLevel(level, view);
  assert.deepEqual(visible.spawn, { x: 31, y: 31 });
  assert.equal(visible.objects[0].x, 27);
  assert.equal(compile(visible).blocked({ x: 29, y: 31 }), true);
  assert.equal(world.elevation(level.spawn), 2);
  assert.ok(walk(level.spawn, { x: -1, y: 0 }, 5, world.allowed).x >= 497.5);
  assert.equal(world.tile(500, 499), undefined);
  assert.throws(() => validate({ ...level, height: 501 }));
});

test('panning preserves slopes and clips selections without cutting the original area', () => {
  const level = blank(500, 12, 'Long ramp');
  const ramp = { x: 420, y: 0, width: 80, height: 12, surface: 'stairs', low: 0, high: 4, uphill: 'right' } as const;
  level.areas.push(ramp);
  const view = { x: 460, y: 0, width: 32, height: 12 };
  const world = compile(level);
  const visible = compile(visibleLevel(level, view));
  for (const x of [460, 474.25, 491]) {
    const p = { x, y: 6 };
    assert.equal(visible.elevation(local(p, view)), world.elevation(p));
  }
  assert.deepEqual(intersection(ramp, view), view);
  assert.equal(ramp.width, 80);
});
