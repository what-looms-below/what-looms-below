import test from 'node:test';
import assert from 'node:assert/strict';
import { coconutCrab, startBattle } from '../src/icarel/battle.ts';
import { footPosition } from '../src/icarel/battle-motion.ts';
import { attackEntry } from '../src/icarel/battle-log.ts';
import { locationAt } from '../src/icarel/locations.ts';
import type { Point } from '../src/icarel/map.ts';

const stats = { speed: 35, initiativeBonus: 2, armorClass: 14, hitPoints: 8,
  weapons: [{ name: 'Greatsword', attackBonus: 5, damageBonus: 3, dice: 2, sides: 6 }] };
const origin = { x: 0, y: 0 };
const board = (_: Point, p: Point) => p.x >= 0 && p.y >= 0 && p.x < 10 && p.y < 10;

test('walking interpolates between centers and attacking returns to the occupied square', () => {
  const to = { x: 1, y: 1 };
  const battle = startBattle(origin, stats, [to], board, () => 1);
  for (const actor of battle.order) {
    const from = actor.position;
    const target = actor === battle.hero ? to : origin;
    const motion = { actor, from, to: target, progress: .5 };
    assert.deepEqual(footPosition({ ...motion, kind: 'walk' }), { x: .5, y: .5 });
    assert.deepEqual(footPosition({ ...motion, kind: 'shoot' }), from);
    assert.notDeepEqual(footPosition({ ...motion, kind: 'slash' }), from);
    const rest = footPosition({ ...motion, kind: 'slash', progress: 1 });
    assert.ok(Math.hypot(rest.x - from.x, rest.y - from.y) < Number.EPSILON);
    assert.equal(actor.position, from);
  }
});

test('one check per side, separate turns and a fixed order across rounds', () => {
  const rolls = [3, 10];
  const battle = startBattle(origin, stats, [{ x: 6, y: 0 }, { x: 7, y: 0 }], board, () => rolls.shift()!);
  assert.deepEqual(battle.order.map(actor => actor.initiative), [10, 10, 5]);
  assert.equal(battle.move({ x: 0, y: 1 }), false);
  assert.equal(battle.remaining, 15);
  for (const crab of battle.crabs) {
    assert.equal(battle.active, crab);
    assert.ok(battle.pursue());
    battle.endTurn();
  }
  assert.equal(battle.active, battle.hero);
  assert.equal(battle.pursue(), false);
  assert.equal(battle.round, 1);
  battle.endTurn();
  assert.equal(battle.round, 2);
  assert.equal(battle.active, battle.crabs[0]);
  assert.equal(battle.remaining, 15);
});

test('ties favor the hero, seven squares cost 35 feet and illegal moves cost nothing', () => {
  const rolls = [8, 10];
  const battle = startBattle(origin, stats, [{ x: 0, y: 1 }], board, () => rolls.shift()!);
  assert.equal(battle.active, battle.hero);
  for (const to of [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 0 }, { x: 1, y: .5 }, { x: -1, y: 0 }]) {
    assert.equal(battle.move(to), false);
  }
  for (let x = 1; x <= 7; x++) assert.ok(battle.move({ x, y: x - 1 }));
  assert.equal(battle.remaining, 0);
  assert.deepEqual(battle.moves(), []);
  assert.equal(battle.move({ x: 8, y: 6 }), false);
  battle.endTurn();
  battle.endTurn();
  assert.equal(battle.remaining, 35);
});

test('crabs detour around walls, stop beside the hero and never cross another crab', () => {
  const wall = (from: Point, to: Point) => board(from, to) && !(to.x === 1 && to.y < 2);
  const battle = startBattle({ x: 2, y: 0 }, stats, [origin, { x: 0, y: 1 }], wall, () => 1);
  battle.endTurn();
  assert.equal(battle.pursue(), false);
  battle.endTurn();
  for (let i = 0; i < 3; i++) assert.ok(battle.pursue());
  assert.deepEqual(battle.active.position, { x: 2, y: 2 });
  assert.equal(battle.pursue(), false);
  battle.endTurn();
  battle.endTurn();
  battle.endTurn();
  assert.ok(battle.pursue());
  assert.equal(battle.pursue(), false);
  assert.deepEqual(battle.active.position, { x: 2, y: 1 });
});

test('Coconut Storage keeps every actor on a distinct walkable square', () => {
  const room = locationAt(2);
  const homes = room.world!.objects.filter(o => o.kind === 'crab');
  const battle = startBattle(room.spawn, stats, homes, room.canMove, () => 1);
  assert.equal(coconutCrab.hitPoints, 5);
  assert.equal(coconutCrab.armorClass, 10);
  assert.equal(battle.crabs.length, 5);
  for (let round = 1; round <= 5; round++) {
    battle.endTurn();
    for (const crab of battle.crabs) {
      let steps = 0;
      while (battle.pursue()) {
        assert.ok(++steps <= 3);
        assert.ok(!room.world!.blocked(crab.position));
        assert.equal(new Set(battle.order.map(a => a.position.x + ',' + a.position.y)).size, 6);
      }
      battle.endTurn();
    }
  }
});

test('a miss spends the attack but leaves movement available and resets next turn', () => {
  const values = [20, 1, 4];
  const battle = startBattle(origin, stats, [{ x: 1, y: 0 }], board, () => values.shift()!);
  const crab = battle.crabs[0];
  const miss = battle.attack(crab)!;
  assert.equal(miss.hit, false);
  assert.equal(attackEntry('Intrepid Hero', crab.name, miss),
    'Intrepid Hero attacked Crab 1 with a greatsword and rolled a 9. It missed!');
  assert.equal(battle.attack(crab), undefined);
  assert.equal(crab.hp, 5);
  assert.ok(battle.move({ x: 0, y: 1 }));
  battle.endTurn();
  battle.endTurn();
  assert.deepEqual(battle.targets(), [crab]);
});

test('meeting AC removes a defeated crab immediately, even before the hero in initiative', () => {
  const values = [1, 20, 5, 1, 1, 20, 1, 1, 1, 1];
  const battle = startBattle(origin, stats, [{ x: 1, y: 0 }, { x: 0, y: 1 }], board, () => values.shift()!);
  const [first, second] = battle.crabs;
  battle.endTurn();
  battle.endTurn();
  assert.equal(battle.attack(first)?.damage, 5);
  assert.equal(battle.active, battle.hero);
  assert.equal(battle.order.includes(first), false);
  assert.ok(battle.move(first.position));
  battle.endTurn();
  assert.equal(battle.active, second);
  battle.endTurn();
  assert.equal(battle.attack(second)?.damage, 7);
  assert.equal(battle.finished, true);
  assert.equal(battle.crabs.length, 0);
  assert.equal(second.hp, 0);
});

test('a crab can attack after moving its full speed, deal zero damage, and KO on a critical', () => {
  const values = [1, 20, 14, 1, 20, 4, 4];
  const battle = startBattle(origin, { ...stats, hitPoints: 5 }, [{ x: 4, y: 0 }], board, () => values.shift()!);
  assert.equal(battle.attack(battle.hero), undefined);
  while (battle.pursue()) { /* advance to the hero */ }
  assert.equal(battle.remaining, 0);
  const glancing = battle.attack(battle.hero)!;
  assert.equal(glancing.damage, 0);
  assert.equal(attackEntry('Crab 1', 'Mira', glancing),
    'Crab 1 attacked Mira with a claw and rolled a 14. It hit but dealt no damage.');
  assert.equal(battle.hero.hp, 5);
  battle.endTurn();
  battle.endTurn();
  const fatal = battle.attack(battle.hero)!;
  assert.equal(fatal.damage, 6);
  assert.equal(attackEntry('Crab 1', 'Mira', fatal),
    'Crab 1 attacked Mira with a claw and rolled a 20. Critical hit! The attack dealt 6 damage. Mira was knocked out.');
  assert.equal(battle.hero.hp, 0);
  assert.equal(battle.order.includes(battle.hero), false);
  assert.ok(battle.finished);
  assert.equal(battle.pursue(), false);
});

test('targeting filters by equipped range and only a valid attack spends the action', () => {
  const weapons = [...stats.weapons, { name: 'Dagger', dice: 1, sides: 4, attackBonus: 4,
    damageBonus: 2, range: 20, longRange: 60 }];
  const homes = [{ x: 1, y: 1 }, { x: 2, y: 0 }, { x: 12, y: 0 }, { x: 13, y: 0 }];
  const battle = startBattle(origin, { ...stats, weapons }, homes, () => true, () => 1);
  const [adjacent, near, far, beyond] = battle.crabs;
  assert.deepEqual(battle.targets(0), [adjacent]);
  assert.deepEqual(battle.targets(1), [adjacent, near, far]);
  assert.equal(battle.attack(near, 0), undefined);
  assert.equal(battle.attack(beyond, 1), undefined);
  assert.equal(battle.attacked, false);
  assert.ok(battle.attack(far, 1));
  assert.deepEqual(battle.targets(1), []);
});

test('damage changes remaining health without revealing enemy HP in the log', () => {
  const values = [20, 1, 10, 2, 14, 4];
  const dagger = { name: 'Dagger', dice: 1, sides: 4, attackBonus: 4, damageBonus: 1 };
  const battle = startBattle(origin, { ...stats, weapons: [dagger] }, [{ x: 1, y: 0 }], board, () => values.shift()!);
  const crab = battle.crabs[0];
  const hit = battle.attack(crab)!;
  assert.equal(crab.hp, 2);
  assert.equal(crab.maxHp, 5);
  assert.equal(attackEntry('Mira', crab.name, hit),
    'Mira attacked Crab 1 with a dagger and rolled a 14. It hit for 3 damage.');
  battle.endTurn();
  const counter = battle.attack(battle.hero)!;
  assert.equal(attackEntry(crab.name, 'Mira', counter),
    'Crab 1 attacked Mira with a claw and rolled a 14. It hit for 2 damage.');
  assert.equal(battle.hero.hp, 6);
  assert.equal(battle.hero.maxHp, stats.hitPoints);
});

test('movement highlights use shortest clear routes and shrink as movement is spent', () => {
  const wall = (from: Point, to: Point) => board(from, to) && !(to.x === 1 && to.y < 2);
  const battle = startBattle(origin, { ...stats, speed: 30 }, [{ x: 3, y: 1 }], wall, () => 1);
  const destination = { x: 2, y: 0 };
  const path = battle.pathTo(destination);
  assert.equal(path.length, 6);
  assert.ok(battle.moves().some(p => p.x === 2 && p.y === 0));
  assert.deepEqual(battle.pathTo({ x: 1, y: 1 }), []);
  assert.deepEqual(battle.pathTo({ x: 3, y: 1 }), []);
  assert.deepEqual(battle.pathTo({ x: 0, y: 7 }), []);
  for (const point of path) assert.ok(battle.move(point));
  assert.equal(battle.remaining, 0);
  assert.deepEqual(battle.moves(), []);
  battle.endTurn();
  assert.deepEqual(battle.moves(), []);
  battle.endTurn();
  assert.equal(battle.pathTo(origin).length, 6);
});

test('removing a crab opens previously blocked movement routes', () => {
  const battle = startBattle(origin, stats, [{ x: 1, y: 0 }, { x: 6, y: 0 }], board, () => 6);
  const destination = { x: 2, y: 0 };
  assert.equal(battle.pathTo(destination).length, 4);
  battle.attack(battle.crabs[0]);
  assert.equal(battle.pathTo(destination).length, 2);
});
