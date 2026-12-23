import test from 'node:test';
import assert from 'node:assert/strict';
import { behindPier, elevation, movement, project, props, start, turn, views, walk } from '../src/icarel/map.ts';

test('the pier covers the boat from the starting view and after one left turn', () => {
  const boat = props.find(prop => prop.kind === 'boat')!;
  assert.deepEqual(views.filter((_, angle) => behindPier(boat, angle)), ['Southwest', 'Northwest']);
});

test('movement is screen relative at every camera angle', () => {
  for (let angle = 0; angle < 4; angle++) {
    for (const [horizontal, vertical] of [[1,0],[0,1],[-1,0],[0,-1],[1,-1]]) {
      const travel = movement(horizontal, vertical, angle);
      const screen = project(travel, 0, angle);
      assert.ok(Math.abs(horizontal * screen.y * 2 - vertical * screen.x) < 1e-8);
      assert.ok(horizontal * screen.x + vertical * screen.y > 0);
      assert.ok(Math.abs(Math.hypot(travel.x, travel.y) - 1) < 1e-8);
    }
    assert.deepEqual(turn(turn(start, angle), -angle), start);
  }
  assert.deepEqual(turn(start, 4), start);
});

test('both stairs connect the square to their landings in both directions', () => {
  for (const [y, distance, height] of [[7,6,2],[4.4,2.6,1]]) {
    const landing = walk({ x: 10, y }, movement(-1, -1, 0), distance);
    assert.equal(elevation(landing), height);
    const back = walk(landing, { x: 1, y: 0 }, distance);
    assert.ok(Math.abs(back.x - 10) < 1e-7);
    assert.equal(elevation(back), 0);
  }
});

test('walking cannot skip the well, the hall, cliffs or the coast', () => {
  const west = { x: -1, y: 0 };
  assert.ok(walk({ x: 12, y: 10.5 }, west, 9).x > 9.5);
  assert.ok(walk({ x: 10, y: 7 }, west, 9).x > 3.5);
  assert.ok(walk({ x: 10, y: 2 }, west, 8).x > 7.49);
  const pier = walk({ x: 9.5, y: 1 }, { x: 0, y: -1 }, 12);
  assert.ok(pier.y >= -5.5 && pier.y < -5.4);
  assert.ok(walk(pier, west, 4).x >= 8.5);
});
