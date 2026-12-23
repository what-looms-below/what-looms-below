import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, compile, directions, example, validate } from '../src/editor/level.ts';
import { walk } from '../src/icarel/map.ts';

test('market round trip retains a walkable ramp, invisible barrier and solid stall', () => {
  const level = validate(JSON.parse(JSON.stringify(example())));
  assert.deepEqual(level, example());
  const world = compile(level);
  const left = { x: -1, y: 0 };
  assert.equal(world.elevation(walk({ x: 9, y: 6 }, left, 5, world.allowed)), 2);
  assert.ok(walk({ x: 9, y: 4 }, left, 5, world.allowed).x >= 4.5);
  assert.ok(walk({ x: 15, y: 6 }, left, 5, world.allowed).x >= 14.5);
  assert.equal(world.tile(14, 6)?.surface, 'sand');
  assert.ok(walk({ x: 15, y: 2 }, left, 5, world.allowed).x > 13);
  assert.ok(walk({ x: 0, y: 0 }, left, 5, world.allowed).x >= -.5);
});

test('each ramp direction joins both landings', () => {
  for (const uphill of directions) {
    const level = blank(5, 5, 'Slope');
    const vertical = uphill === 'up' || uphill === 'down';
    const sign = uphill === 'left' || uphill === 'up' ? -1 : 1;
    const velocity = { x: vertical ? 0 : sign, y: vertical ? sign : 0 };
    const start = { x: 2 - 2 * velocity.x, y: 2 - 2 * velocity.y };
    level.areas.push({ x: 1, y: 1, width: 3, height: 3, surface: 'stairs', low: 0, high: 3, uphill },
      { x: 4 - start.x, y: 4 - start.y, width: 1, height: 1, surface: 'grass', z: 3 });
    const world = compile(validate(level));
    const top = walk(start, velocity, 4, world.allowed);
    assert.equal(world.elevation(top), 3);
    const bottom = walk(top, { x: -velocity.x, y: -velocity.y }, 4, world.allowed);
    assert.equal(world.elevation(bottom), 0);
  }
});

test('rejects invalid files and spawns inside walls or prop footprints', () => {
  const level = example();
  for (const invalid of [null, {}, { ...level, width: 501 }, { ...level, version: 2 },
    { ...level, spawn: { x: 14, y: 6 } }, { ...level, spawn: { x: 11, y: 2 } },
    { ...level, objects: [{ kind: 'constructor', x: 0, y: 0 }] },
    { ...level, walls: [{ x: 0, y: 0, width: 1, height: 13 }] },
    { ...level, areas: [{ ...level.areas[2], high: 4 }] }]) {
    assert.throws(() => validate(invalid));
  }
});
