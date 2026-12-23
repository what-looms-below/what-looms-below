import test from 'node:test';
import assert from 'node:assert/strict';
import { chief, conversation, looks, nearby } from '../src/icarel/dialogue.ts';
import { allowed, elevation, start } from '../src/icarel/map.ts';
import { blank, validate, compile } from '../src/editor/level.ts';
import { resizeLevel } from '../src/editor/resize.ts';
import { visibleLevel } from '../src/editor/viewport.ts';

test('Chief Gourd is on the cottage landing and in reach from the stairs', () => {
  assert.equal(looks[chief.look].beardStyle, 'Long');
  assert.equal(elevation(chief), 1);
  assert.ok(allowed(chief, chief));
  assert.equal(nearby([chief], start, elevation), undefined);
  assert.equal(nearby([chief], { x: 8, y: 4 }, elevation), chief);
});

test('payment and refusal preserve the offer, acceptance changes only this speaker', () => {
  const script = conversation('Al$&');
  const greeting = script.line(chief);
  assert.match(greeting.text, /Al\$&/);
  const price = script.answer(chief, greeting.replies[2])!;
  assert.match(price.text, /dozen/);
  assert.ok(script.answer(chief, price.replies[1]));
  assert.deepEqual(script.line(chief), greeting);
  assert.match(script.answer(chief, price.replies[0])!.text, /Thank/);
  const followup = script.line(chief);
  assert.match(followup.text, /cleared/);
  assert.equal(followup.replies[0].disabled, true);
  assert.equal(script.answer(chief, followup.replies[0]), undefined);
  assert.ok(script.answer(chief, followup.replies[1]));
  assert.deepEqual(script.line(chief), followup);
  assert.deepEqual(script.line(structuredClone(chief)), greeting);
});

test('NPCs survive JSON, block walking and follow viewport and crop bounds', () => {
  const level = blank(50, 5, 'Town');
  level.npcs = [{ ...chief, x: 40, y: 2 }];
  const loaded = validate(JSON.parse(JSON.stringify(level)));
  assert.deepEqual(loaded, level);
  assert.ok(compile(loaded).blocked({ x: 40, y: 2 }));
  assert.equal(visibleLevel(loaded, { x: 35, y: 0, width: 10, height: 5 }).npcs![0].x, 5);
  assert.deepEqual(resizeLevel(loaded, 20, 5).level.npcs, []);
  assert.throws(() => validate({ ...loaded, spawn: { x: 40, y: 2 } }));
  assert.throws(() => validate({ ...loaded, npcs: [level.npcs![0], level.npcs![0]] }));
  const reply = loaded.npcs![0].lines[0].replies[0];
  reply.next = 99;
  assert.throws(() => validate(loaded));
  reply.next = null;
  reply.revisit = -1;
  assert.throws(() => validate(loaded));
});
