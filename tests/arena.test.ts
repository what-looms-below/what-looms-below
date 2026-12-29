import test from 'node:test';
import assert from 'node:assert/strict';
import { clampPoint, inside, size, unproject } from '../src/arena-map.ts';
import { project } from '../src/icarel/map.ts';

test('each arena tile can be picked from all four camera angles', () => {
  for (let angle = 0; angle < 4; angle++) {
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const center = project({ x, y }, 0, angle);
        const tile = unproject(center.x + 5, center.y - 3, angle);
        assert.equal(Math.round(tile.x) + 0, x);
        assert.equal(Math.round(tile.y) + 0, y);
      }
    }
  }
});

test('panning clamps the camera but placement rejects tiles outside the arena', () => {
  assert.equal(size, 64);
  assert.deepEqual(clampPoint({ x: -12, y: 80 }), { x: 0, y: 63 });
  assert.ok(inside({ x: 63, y: 0 }));
  assert.ok(!inside({ x: 64, y: 0 }));
  assert.ok(!inside({ x: 0, y: -1 }));
});
