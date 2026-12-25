import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { blank } from '../src/editor/level.ts';
import { appendScenes, readProject, single } from '../src/editor/project.ts';
import { resizeLevel } from '../src/editor/resize.ts';
import { visibleLevel } from '../src/editor/viewport.ts';
import { conversation, chief } from '../src/icarel/dialogue.ts';
import { frameFor } from '../src/icarel/atlas.ts';
import { crabPose } from '../src/icarel/crab.ts';
import { locationAt } from '../src/icarel/locations.ts';
import { entrancePath } from '../src/icarel/entrances.ts';
import { hullPoint } from '../src/icarel/wreck.ts';
import { project, walk } from '../src/icarel/map.ts';

test('only acceptance unlocks the cottage, with or without asking the price', () => {
  const town = locationAt(0);
  const stairs = { x: 8, y: 4 };
  for (const ask of [true, false]) {
    const script = conversation('Finn');
    const offer = script.line(chief);
    script.answer(chief, offer.replies[1]);
    const choices = ask ? script.answer(chief, offer.replies[2])! : offer;
    assert.equal(town.exit(stairs, script.storageUnlocked()), undefined);
    script.answer(chief, choices.replies[0]);
    assert.equal(town.exit(town.spawn, script.storageUnlocked()), undefined);
    const link = town.exit(stairs, script.storageUnlocked())!;
    assert.equal(town.destination(link), "Chief's House");
    const room = locationAt(link.to);
    assert.ok(room.indoor);
    assert.ok(room.canMove(room.spawn, room.spawn));
    for (const prop of room.world!.objects) assert.ok(room.world!.blocked(prop));
    const middle = walk(room.spawn, { x: -1, y: 0 }, 3, room.canMove);
    assert.ok(Math.abs(middle.x - 5) < 1e-8);
    assert.equal(room.exit(middle, true), undefined);
    const back = room.exit(room.spawn, true)!;
    assert.equal(room.destination(back), 'Icarel');
    assert.equal(script.line(locationAt(back.to).npcs[0]).replies[0].disabled, true);
  }
});

test('walk from the doormat to the cellar and return via the stair landing', () => {
  const house = locationAt(1);
  const landing = walk(house.spawn, { x: 0, y: -1 }, 3, house.canMove);
  const down = house.exit(landing, true)!;
  assert.equal(house.destination(down), 'Coconut Storage');
  const cellar = locationAt(down.to);
  assert.equal(cellar.interior, 'cellar');
  assert.equal(cellar.exit(cellar.spawn, true)!.to, 1);
  for (const room of [house, cellar]) {
    const edge = walk(landing, { x: 0, y: -1 }, 3, room.canMove);
    assert.ok(edge.y >= 2.5 && edge.y < 2.6);
    assert.ok(room.links.every(link => !room.world!.blocked(link)));
  }
  const bins = cellar.world!.objects.filter(prop => prop.kind === 'bin');
  assert.equal(bins.length, 3);
  assert.ok(bins.every(bin => cellar.world!.blocked(bin)));
  const aisle = walk(cellar.spawn, { x: 0, y: 1 }, 3, cellar.canMove);
  assert.ok(Math.abs(aisle.y - 6) < 1e-8);
  assert.equal(cellar.exit(aisle, true), undefined);
  assert.deepEqual(house.arrival(cellar.interior, { x: 8, y: 4 }), { x: 8, y: 3 });
  assert.deepEqual(locationAt(0).arrival(house.interior, { x: 8, y: 4 }), { x: 8, y: 4 });
  const door = walk(landing, { x: 0, y: 1 }, 3, house.canMove);
  assert.equal(house.exit(door, true)!.to, 0);
});

test('coconut crabs reveal their eyes then claws, with still poses for reduced motion', () => {
  const home = { x: 5, y: 5 };
  assert.equal(crabPose(home, { x: 0, y: 5 }, 1).frame, 0);
  assert.equal(crabPose(home, { x: 2, y: 5 }, 1).frame, 1);
  const pose = crabPose(home, home, 0);
  assert.equal(pose.frame, 2);
  assert.equal(pose.x, home.x);
  assert.equal(pose.y, home.y);
  assert.notEqual(crabPose(home, home, 1).x, home.x);
  assert.equal(pose.stride, 0);
  assert.equal(crabPose(home, { x: 2, y: 5 }, 1).stride, 0);
  assert.notEqual(crabPose(home, home, 1).stride, crabPose(home, home, 1.25).stride);
});

test('stair and doorway outlines enclose visible space from every camera angle', () => {
  for (let angle = 0; angle < 4; angle++) {
    for (const [room, y] of [['house', 6], ['house', 3], ['cellar', 3]] as const) {
      const [a, b, , d] = entrancePath(room, { x: 9, y }, angle, 0);
      const area = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
      assert.ok(Math.abs(area) > 500, room + ' at angle ' + angle);
    }
  }
});

test('workshop sprites face opposite walls through all four camera turns', () => {
  const house = locationAt(1);
  assert.ok(house.decorations?.includes('shells'));
  const dresser = house.world!.objects.find(item => item.kind === 'dresser')!;
  assert.ok(house.world!.blocked(dresser));
  for (const angle of [0, 1, 2, 3]) {
    const bench = frameFor('workbench', angle);
    const cabinet = frameFor('dresser', angle);
    assert.equal(bench.sheet, 'workshop');
    assert.equal(cabinet.sheet, 'workshop');
    assert.equal(bench.index, [0, 1, 1, 0][angle]);
    assert.equal(cabinet.index, [3, 2, 2, 3][angle]);
    assert.equal(bench.flip, angle % 2 === 1);
    assert.equal(cabinet.flip, bench.flip);
  }
});

test('the cellar workbench has a solid base and a clear approach', () => {
  const cellar = locationAt(2);
  const bench = cellar.world!.objects.find(item => item.kind === 'workbench')!;
  assert.ok(cellar.world!.blocked(bench));
  assert.ok(!cellar.world!.blocked({ x: bench.x, y: bench.y + 2 }));
});

test('the bow and damaged gunwale rotate with their world positions', () => {
  for (let angle = 0; angle < 4; angle++) {
    assert.deepEqual(hullPoint(0, 1, 1, angle), project({ x: 0, y: -1.46 }, .88, angle));
    assert.deepEqual(hullPoint(4, 1, 1, angle), project({ x: .55, y: .14 }, .61, angle));
  }
});

test('wall mounts accept replacements and empty slots but reject unknown artwork and missing slots', () => {
  const rooms = readProject(JSON.parse(readFileSync(new URL('../src/icarel/chiefs-house.json', import.meta.url), 'utf8')));
  for (const room of rooms.scenes) {
    const slots = room.decorations!;
    slots[0] = null;
    slots[1] = 'lantern';
    assert.throws(() => readProject({ ...room, links: [], decorations: slots.slice(1) }), /decorations/);
    assert.throws(() => readProject({ ...room, links: [], decorations: ['invalid', ...slots.slice(1)] }), /decorations/);
  }
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(rooms))), rooms);
});

test('playtest exits to Icarel and returns to the edited house without changing saved links', () => {
  const rooms = readProject(JSON.parse(readFileSync(new URL('../src/icarel/chiefs-house.json', import.meta.url), 'utf8')));
  const house = locationAt(0, rooms);
  const door = house.exit(house.spawn, false)!;
  assert.equal(house.destination(door), 'Icarel');
  const town = locationAt(door.to, rooms);
  const outside = town.arrival('house', house.spawn);
  assert.ok(town.canMove(outside, outside));
  assert.equal(town.exit(outside, false)!.to, 0);
  assert.equal(rooms.scenes[0].links!.length, 1);
  rooms.scenes[0].links!.push({ x: 9, y: 6, to: 1 });
  const custom = locationAt(0, rooms);
  assert.equal(custom.exit(house.spawn, false)!.to, 1);
  assert.equal(custom.links.length, 2);
});

test('editor project preserves room props and reserves the stairwell in both scenes', () => {
  const rooms = readProject(JSON.parse(readFileSync(new URL('../src/icarel/chiefs-house.json', import.meta.url), 'utf8')));
  for (const [index, room] of rooms.scenes.entries()) {
    const place = locationAt(index, rooms);
    assert.ok(place.indoor);
    assert.equal(place.links.length, index === 0 ? 2 : 1);
    assert.equal(place.links[0].to, 1 - index);
    assert.ok(place.world!.objects.every(item => Number.isFinite(item.radius) && item.width > 0));
    for (const object of room.objects) {
      for (let angle = 0; angle < 4; angle++) {
        const { sheet, columns, index } = frameFor(object.kind, angle);
        assert.ok(sheet === 'workshop' || sheet === 'furniture' || sheet === 'coconut-crab');
        assert.ok(index >= 0 && index < columns * (sheet === 'coconut-crab' ? 1 : 3));
      }
    }
    assert.throws(() => readProject({ ...room, links: [], spawn: { x: 8, y: 1 } }), /spawn/);
    assert.throws(() => readProject({ ...room, links: [], objects: [{ x: 9, y: 2, kind: 'bin' }] }), /stairwell/);
  }
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(rooms))), rooms);
});

function pair() {
  const a = blank(50, 5, 'Quay');
  const b = blank(5, 5, 'Inn');
  a.links = [{ x: 42, y: 1, to: 1 }];
  b.links = [{ x: 0, y: 1, to: 0 }];
  return readProject({ version: 2, scenes: [a, b], active: 1 });
}

test('scene links round-trip and retain destinations when projects merge', () => {
  const project = readProject(JSON.parse(JSON.stringify(pair())));
  const old = blank(2, 2, 'Legacy');
  assert.deepEqual(readProject(old), single(old));
  const merged = readProject(appendScenes(single(old), project));
  assert.equal(merged.active, 2);
  const inn = locationAt(merged.active, merged);
  const link = inn.exit(inn.spawn, false)!;
  assert.equal(inn.destination(link), 'Quay');
  const quay = merged.scenes[link.to];
  assert.equal(quay.links![0].to, merged.active);
  assert.equal(visibleLevel(quay, { x: 40, y: 0, width: 10, height: 5 }).links![0].x, 2);
  assert.deepEqual(resizeLevel(quay, 30, 5).level.links, []);
});

test('reject invalid, overlapping and blocked links', () => {
  const data = pair();
  const scene = data.scenes[1];
  for (const to of [1, 2, -1, .5]) {
    scene.links = [{ x: 0, y: 0, to }];
    assert.throws(() => readProject(data));
  }
  scene.links = [{ x: 0, y: 1, to: 0 }, { x: 0, y: 1, to: 0 }];
  assert.throws(() => readProject(data));
  scene.links.pop();
  scene.walls.push({ x: 0, y: 1, width: 1, height: 1 });
  assert.throws(() => readProject(data));
});
