import test from 'node:test';
import assert from 'node:assert/strict';
import { startBattle } from '../src/icarel/battle.ts';
import { coverBetween, type CoverObject } from '../src/icarel/cover.ts';
import type { HeroStats } from '../src/icarel/equipment.ts';

const from = { x: 0, y: 0 };
const to = { x: 4, y: 0 };
const crate: CoverObject = { kind: 'crate', x: 1, y: 0 };
const barrel: CoverObject = { kind: 'barrel', x: 2, y: 0 };
const pillar: CoverObject = { kind: 'pillar', x: 3, y: 0 };
const stats: HeroStats = { initiativeBonus: 2, hitPoints: 10, speed: 30, armorClass: 11,
  weapons: [{ name: 'Shortbow', bow: true, range: 80, longRange: 320, attackBonus: 2, damageBonus: 0, sides: 6, dice: 1 }] };

function encounter(objects: CoverObject[], die = 10) {
  return startBattle(from, stats, [to], () => true, sides => sides === 20 ? die : 1, undefined, objects);
}

test('strongest intervening cover wins symmetrically and corner touches are clear', () => {
  assert.equal(coverBetween(from, to, [crate, barrel], [{ position: pillar }]), 5);
  assert.equal(coverBetween(to, from, [pillar, barrel, crate], []), 'total');
  assert.equal(coverBetween(from, to, [], [{ position: crate }]), 2);
  assert.equal(coverBetween(from, { x: 3, y: 3 }, [crate], []), 0);
  assert.equal(coverBetween(from, { x: 3, y: 3 }, [{ ...pillar, x: 1, y: 1 }], []), 'total');
  assert.equal(coverBetween(from, to, [{ ...pillar, x: 5 }], []), 0);
});

test('half and three-quarters cover affect AC without modifying base stats', () => {
  for (const [object, bonus] of [[crate, 2], [barrel, 5]] as const) {
    for (const margin of [-1, 0]) {
      const battle = encounter([object], 8 + bonus + margin);
      const crab = battle.crabs[0];
      const result = battle.attack(crab)!;
      assert.equal(result.cover, bonus);
      assert.equal(result.hit, margin === 0);
      assert.equal(crab.armorClass, 10);
    }
  }
});

test('total cover prevents direct targeting until the attacker moves around it', () => {
  const b = encounter([pillar], 20);
  assert.deepEqual(b.targets(), []);
  assert.equal(b.attack(b.crabs[0]), undefined);
  assert.equal(b.action, undefined);
  assert.deepEqual(b.pathTo(pillar), []);
  for (let y = 1; y <= 4; y++) assert.ok(b.move({ x: 0, y }));
  assert.deepEqual(b.targets(), b.crabs);
});

test('solid cover blocks walking and corner cutting for both sides', () => {
  const b = encounter([crate, pillar]);
  assert.equal(b.move(crate), false);
  assert.equal(b.move({ x: 1, y: 1 }), false);
  b.endTurn();
  assert.ok(b.pursue());
  assert.notEqual(b.active.position.y, 0);
});
