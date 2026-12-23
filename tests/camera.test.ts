import test from 'node:test';
import assert from 'node:assert/strict';
import { fitCamera, navigate, projectTile, unproject, useOverview, visibleBounds } from '../src/editor/camera.ts';
import { contains } from '../src/editor/level.ts';

const angles = [undefined, 0, 1, 2, 3];
const screen = { width: 900, height: 480 };
const large = { width: 500, height: 500 };

test('fit includes all four corners of square and narrow maps in every view', () => {
  for (const map of [large, { width: 1, height: 500 }, { width: 500, height: 8 }]) {
    for (const angle of angles) {
      for (const size of [screen, { width: 310, height: 460 }]) {
        const camera = fitCamera(map, size, angle);
        for (const x of [-.5, map.width - .5]) {
          for (const y of [-.5, map.height - .5]) {
            const p = projectTile(camera, { x, y });
            assert.ok(p.x >= 24 && p.x <= size.width - 24);
            assert.ok(p.y >= 24 && p.y <= size.height - 24);
          }
        }
      }
    }
  }
});

test('zoom keeps the pointed tile fixed and pan follows the drag at every rotation', () => {
  for (const angle of angles) {
    const start = fitCamera(large, screen, angle);
    const anchor = { x: 565, y: 198 };
    const tile = unproject(start, anchor);
    const zoomed = navigate(start, anchor, anchor, 48);
    const end = { x: 425, y: 305 };
    const panned = navigate(zoomed, anchor, end, zoomed.scale);
    for (const [camera, target] of [[zoomed, anchor], [panned, end]] as const) {
      const actual = projectTile(camera, tile);
      assert.ok(Math.hypot(actual.x - target.x, actual.y - target.y) < 1e-8);
      assert.ok(contains(visibleBounds(camera, large), tile));
    }
  }
});

test('large maps switch to bounded detail rendering as the camera zooms in', () => {
  for (const angle of angles) {
    const camera = fitCamera(large, screen, angle);
    assert.ok(useOverview(camera, large));
    for (const position of [0, 125, 250, 499]) {
      const detail = { ...camera, scale: 40, center: { x: position, y: position } };
      assert.ok(!useOverview(detail, large));
      const bounds = visibleBounds(detail, large);
      assert.ok(bounds.width <= 72 && bounds.height <= 72);
      assert.ok(contains(bounds, detail.center));
    }
  }
});
