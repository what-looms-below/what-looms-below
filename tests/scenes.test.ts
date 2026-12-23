import test from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../src/editor/level.ts';
import { appendScenes, readProject, single } from '../src/editor/project.ts';
import { resizeLevel } from '../src/editor/resize.ts';
import { visibleLevel } from '../src/editor/viewport.ts';
import { conversation, chief } from '../src/icarel/dialogue.ts';
import { bins, locationAt } from '../src/icarel/locations.ts';
import { walk } from '../src/icarel/map.ts';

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
    assert.equal(town.destination(link), 'Coconut Storage');
    const room = locationAt(link.to);
    assert.ok(room.indoor);
    assert.ok(room.canMove(room.spawn, room.spawn));
    for (const bin of bins) assert.ok(room.world!.blocked(bin));
    const middle = walk(room.spawn, { x: -1, y: 0 }, 3, room.canMove);
    assert.ok(Math.abs(middle.x - 5) < 1e-8);
    assert.equal(room.exit(middle, true), undefined);
    const back = room.exit(room.spawn, true)!;
    assert.equal(room.destination(back), 'Icarel');
    assert.equal(script.line(locationAt(back.to).npcs[0]).replies[0].disabled, true);
  }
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
