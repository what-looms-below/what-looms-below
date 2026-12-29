import test from 'node:test';
import assert from 'node:assert/strict';
import { startPartyBattle } from '../src/icarel/battle.ts';

const gate = { lever: { x: 1, y: 1 }, doorway: { x: 3, y: 2 } };
function encounter(x = 1) {
  const stats = { speed: 30, hitPoints: 10, initiativeBonus: 2, armorClass: 14,
    weapons: [{ name: 'Bow', bow: true, range: 80, attackBonus: 4, damageBonus: 2, dice: 1, sides: 6 }] };
  return startPartyBattle([{ position: { x, y: 2 }, name: 'Hero', stats }], [{ x: 5, y: 2 }],
    () => true, () => 10, undefined, [], undefined, gate);
}

test('Utilize spends the action, updates paths and sight, and leaves the doorposts solid', () => {
  const b = encounter();
  assert.equal(b.leverStatus(), 'open');
  assert.deepEqual(b.pathTo(gate.doorway), []);
  assert.equal(b.cover(b.hero, b.crabs[0]), 'total');
  assert.ok(b.concealment(b.hero.position).safe);
  assert.ok(b.utilize());
  assert.equal(b.action, 'utilize');
  assert.equal(b.remaining, 30);
  assert.equal(b.bonusAction, undefined);
  assert.equal(b.dash(), false);
  assert.equal(b.utilize(), false);
  assert.equal(b.cover(b.hero, b.crabs[0]), 0);
  assert.equal(b.concealment(b.hero.position).safe, false);
  assert.equal(b.pathTo(gate.doorway).length, 2);
  assert.deepEqual(b.pathTo({ x: 3, y: 1 }), []);
  assert.deepEqual(b.pathTo(gate.lever), []);
  b.endTurn();
  assert.equal(b.utilize(), false);
  b.endTurn();
  assert.equal(b.leverStatus(), 'close');
  assert.ok(b.utilize());
  assert.equal(b.gateOpen, false);
  assert.deepEqual(b.pathTo(gate.doorway), []);
  assert.equal(b.cover(b.hero, b.crabs[0]), 'total');
});

test('out-of-reach lever and occupied doorway do not cost an action', () => {
  const b = encounter(-1);
  assert.equal(b.leverStatus(), 'distant');
  assert.equal(b.utilize(), false);
  assert.equal(b.action, undefined);
  assert.ok(b.move({ x: 0, y: 2 }));
  assert.ok(b.utilize());
  b.endTurn();
  assert.ok(b.pursue());
  assert.ok(b.pursue());
  assert.deepEqual(b.crabs[0].position, gate.doorway);
  b.endTurn();
  assert.equal(b.leverStatus(), 'occupied');
  assert.equal(b.utilize(), false);
  assert.ok(b.gateOpen);
  assert.equal(b.action, undefined);
});
