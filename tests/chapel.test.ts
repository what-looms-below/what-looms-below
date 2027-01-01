import { test } from 'node:test';
import assert from 'node:assert/strict';
import { residentView, moonView, besideBookcase, bookcases, shelfDepth } from '../src/chapel/geometry.ts';
import { startingLevel } from '../src/starting-level.ts';
import { scenes, nearby, walkable, move, type Room } from '../src/chapel/rooms.ts';

test('only Acolytes start at the chapel', () => {
  assert.equal(startingLevel('Acolyte').href, '?chapel');
  for (const other of ['Sage', 'Soldier', 'Criminal'] as const) {
    assert.equal(startingLevel(other).href, '?icarel');
  }
});

for (const room of Object.keys(scenes) as Room[]) {
  test(room + ' has reachable interactions and return paths', () => {
    const scene = scenes[room];
    const queue = [scene.spawn];
    const visited = new Set<string>();
    const reached = new Set();
    for (const player of queue) {
      const key = player.x + ',' + player.y;
      if (visited.has(key) || !walkable(scene, player)) continue;
      visited.add(key);
      reached.add(nearby(scene, player));
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        queue.push({ x: player.x + dx, y: player.y + dy });
      }
    }
    for (const arrival of Object.values(scene.arrivals)) {
      assert.ok(visited.has(arrival.x + ',' + arrival.y));
    }
    for (const point of scene.points) {
      assert.ok(reached.has(point), JSON.stringify(point));
      if ('to' in point) {
        const destination = scenes[point.to];
        assert.ok(destination.arrivals[room]);
        assert.ok(destination.points.some(back => 'to' in back && back.to === room));
      }
    }
  });
}

test('the stream blocks crossing except on the footbridge', () => {
  const approach = { x: 45, y: 51 };
  const across = move(scenes.stream, approach, 1, 0, 1.1);
  assert.ok(across.x > 65);
  const bank = move(scenes.stream, { x: 45, y: 60 }, 1, 0, 1.1);
  assert.ok(bank.x <= 49);
});

test('the overlook stops the player at the cliff edge near Varkin', () => {
  const edge = move(scenes.cliff, { x: 63, y: 74 }, 0, -1, 1);
  assert.ok(edge.y >= 66);
  assert.equal(nearby(scenes.cliff, edge)?.x, 63);
});


test('walk from the chapel stairs to the overlook without snagging on the bank', () => {
  const garden = scenes.stream;
  const stairs = move(garden, garden.spawn, 0, 1, 1);
  const trail = move(garden, stairs, 1, 0, 2);
  const end = move(garden, trail, 0, -1, 3);
  assert.deepEqual(nearby(garden, end), garden.points.find(point => 'to' in point && point.to === 'cliff'));
});

test('each camera keeps movement relative to the screen and preserves the same doors', () => {
  const room = scenes.bedroom;
  const start = { x: 50, y: 50 };
  for (const [angle, dx, dy] of [[0, 1, -1], [1, -1, -1], [2, -1, 1], [3, 1, 1]]) {
    const after = move(room, start, 1, 0, .1, angle);
    assert.equal(Math.sign(after.x - start.x), dx);
    assert.equal(Math.sign(after.y - start.y), dy);
    const [x, y] = [[1,-1], [1,1], [-1,1], [-1,-1]][angle];
    const door = move(room, start, x, y, 2, angle);
    assert.equal(nearby(room, door), room.points[0]);
  }
});

test('the bedroom wall and the southern edge of the garden have no exit', () => {
  assert.equal(walkable(scenes.bedroom, { x: 50, y: 99 }), false);
  assert.equal(walkable(scenes.stream, { x: 44, y: 90 }), false);
  for (const scene of Object.values(scenes)) {
    assert.equal(nearby(scene, scene.spawn), undefined);
  }
});

test('the moon monument and pulpit block movement but Father Pomic’s door stays locked', () => {
  const hall = scenes.library;
  assert.equal(walkable(hall, { x: 50, y: 50 }), false);
  assert.equal(walkable(hall, { x: 50, y: 21 }), false);
  for (const x of [36, 64]) {
    const behind = move(hall, { x, y: 65 }, 1, -1, 2);
    assert.ok(behind.y <= 11);
    const door = nearby(hall, { x: 50, y: behind.y });
    assert.ok(door && 'locked' in door && !('to' in door));
    assert.equal(door.name, "Father Pomic's room");
  }
});

test('residents and crescent keep their world facing across camera turns', () => {
  const views = [0, 1, 2, 3];
  assert.deepEqual(views.map(i => residentView(i, false)), [
    { rear: false, mirror: true }, { rear: true, mirror: true },
    { rear: true, mirror: false }, { rear: false, mirror: false },
  ]);
  assert.deepEqual(views.map(i => residentView(i, true).mirror), [true, false, true, false]);
  assert.deepEqual(views.map(moonView), [
    { right: 1, down: 1 }, { right: -1, down: 1 },
    { right: -1, down: -1 }, { right: 1, down: -1 },
  ]);
});

test('shelves occupy floor space while leaving a path behind the pulpit', () => {
  for (const edge of [7, 93]) {
    assert.ok(besideBookcase(edge, 21));
    assert.ok(besideBookcase(79, edge));
  }
  for (let x = 35; x <= 65; x++) assert.ok(walkable(scenes.library, { x, y: 10 }));
});

test('bookcases cover most of each wall without overlapping along it', () => {
  for (const axis of ['x', 'y'] as const) {
    const along = axis === 'x' ? 'y' : 'x';
    for (const edge of [0, 100]) {
      const row = bookcases.filter(shelf => shelf[axis] === edge)
        .sort((a, b) => a[along] - b[along]);
      assert.ok(row.reduce((total, shelf) => total + shelf.size, 0) > 50);
      for (let i = 1; i < row.length; i++) {
        const previous = row[i - 1];
        assert.ok(previous[along] + previous.size / 2 < row[i][along] - row[i].size / 2);
      }
    }
  }
});

test('perpendicular cases leave clearance at all four corners', () => {
  for (const shelf of bookcases) {
    const center = shelf.x === 0 || shelf.x === 100 ? shelf.y : shelf.x;
    assert.ok(Math.min(center, 100 - center) - shelf.size / 2 > shelfDepth);
  }
});

test('the pulpit prompt and sermon identify Father Pomic and Vula', () => {
  const speaker = nearby(scenes.library, { x: 50, y: 32 });
  assert.ok(speaker && 'look' in speaker && speaker.look === 'priest');
  assert.equal(speaker.name, 'Father Pomic');
  assert.match(speaker.lines[0].text, /Vula, goddess of the moon/);
});

test('the shrine blocks its steps but leaves the grass in front accessible', () => {
  assert.equal(walkable(scenes.cliff, { x: 21, y: 69 }), false);
  assert.equal(walkable(scenes.cliff, { x: 21, y: 74 }), true);
});
