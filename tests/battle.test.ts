import test from 'node:test';
import assert from 'node:assert/strict';
import { coconutCrab, startBattle, startPartyBattle } from '../src/icarel/battle.ts';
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
  for (let x = 1; x <= 7; x++) {
    assert.ok(battle.move({ x, y: x - 1 }));
    if (battle.reactor) battle.resolveReaction();
  }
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
  assert.ok(battle.pursue());
  assert.equal(battle.action, 'dash');
  assert.equal(battle.attack(battle.hero), undefined);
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
        assert.ok(++steps <= 6);
        assert.equal(battle.action, steps > 3 ? 'dash' : undefined);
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
  assert.equal(battle.dash(), false);
  assert.equal(attackEntry('Intrepid Hero', crab.name, miss).join(''),
    'Intrepid Hero attacked Crab 1 with a greatsword and rolled a 9. It missed!');
  assert.equal(battle.attack(crab), undefined);
  assert.equal(crab.hp, 5);
  assert.ok(battle.move({ x: 0, y: 1 }));
  battle.endTurn();
  battle.endTurn();
  assert.deepEqual(battle.targets(), [crab]);
});

test('meeting AC removes a defeated crab immediately, even before the hero in initiative', () => {
  const values = [1, 20, 5, 1, 1, 100, 20, 1, 1, 1, 1];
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
  assert.equal(attackEntry('Crab 1', 'Mira', glancing).join(''),
    'Crab 1 attacked Mira with a claw and rolled a 14. It hit but dealt no damage.');
  assert.equal(battle.hero.hp, 5);
  battle.endTurn();
  battle.endTurn();
  const fatal = battle.attack(battle.hero)!;
  assert.equal(fatal.damage, 6);
  assert.equal(attackEntry('Crab 1', 'Mira', fatal).join(''),
    'Crab 1 attacked Mira with a claw and rolled a 20. Critical hit! The attack dealt 6 damage. Mira falls unconscious.');
  // Keep the side of each name, including the knockout mention, even with identical display names.
  const attacker = { name: 'Crab 1' };
  const victim = { name: 'Crab 1' };
  const parts = attackEntry(attacker, victim, fatal);
  assert.equal(parts[0], attacker);
  assert.equal(parts[2], victim);
  assert.equal(parts.at(-2), victim);
  assert.equal(battle.hero.hp, 0);
  assert.ok(battle.order.includes(battle.hero));
  assert.ok(battle.dying(battle.hero));
  assert.equal(battle.finished, false);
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
  assert.equal(battle.action, undefined);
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
  assert.equal(attackEntry('Mira', crab.name, hit).join(''),
    'Mira attacked Crab 1 with a dagger and rolled a 14. It hit for 3 damage.');
  battle.endTurn();
  const counter = battle.attack(battle.hero)!;
  assert.equal(attackEntry(crab.name, 'Mira', counter).join(''),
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

test('crabs pursue the closest hero and combat continues after a knockout', () => {
  const party = [
    { name: 'Far', position: origin, stats },
    { name: 'Near', position: { x: 7, y: 7 }, stats: { ...stats, hitPoints: 1 } },
  ];
  const battle = startPartyBattle(party, [{ x: 9, y: 9 }], board, sides => sides);
  const [far, near] = battle.heroes;
  battle.endTurn();
  battle.endTurn();
  assert.ok(battle.pursue());
  assert.deepEqual(battle.targets(), [near]);
  assert.ok(battle.attack(near)?.knockedOut);
  assert.equal(battle.finished, false);
  assert.equal(battle.active, battle.crabs[0]);
  battle.endTurn();
  assert.equal(battle.active, far);
  assert.equal(battle.round, 2);
  assert.equal(battle.attack(near), undefined);
});

test('each hero uses their own movement and weapons and cannot target allies', () => {
  const party = [
    { name: 'Melee', position: origin, stats },
    { name: 'Archer', position: { x: 1, y: 0 }, stats: { ...stats, speed: 25,
      weapons: [{ ...stats.weapons[0], name: 'Bow', bow: true, range: 80, longRange: 320 }] } },
  ];
  const battle = startPartyBattle(party, [{ x: 9, y: 9 }], board, sides => sides);
  assert.deepEqual(battle.targets(), []);
  assert.equal(battle.move(party[1].position), false);
  battle.endTurn();
  assert.equal(battle.remaining, 25);
  assert.equal(battle.attack(battle.heroes[0]), undefined);
  assert.equal(battle.attack(battle.crabs[0])?.weapon, 'Bow');
  assert.equal(battle.finished, true);
});

test('Dash adds full Speed to unspent movement, refreshes routes and consumes the action', () => {
  const battle = startBattle(origin, stats, [{ x: 0, y: 1 }], board, () => 1);
  assert.ok(battle.move({ x: 1, y: 0 }));
  const far = { x: 9, y: 0 };
  assert.deepEqual(battle.pathTo(far), []);
  assert.deepEqual(battle.targets(), battle.crabs);
  assert.ok(battle.dash());
  assert.equal(battle.remaining, 65);
  assert.equal(battle.pathTo(far).length, 8);
  assert.equal(battle.dash(), false);
  assert.equal(battle.attack(battle.crabs[0]), undefined);
  assert.equal(battle.remaining, 65);
  battle.endTurn();
  assert.equal(battle.action, undefined);
  assert.equal(battle.remaining, 15);
  battle.endTurn();
  assert.equal(battle.remaining, 35);
  assert.deepEqual(battle.targets(), battle.crabs);
});

test('Dash after spending all movement grants exactly one more move at full speed', () => {
  const battle = startBattle(origin, { ...stats, speed: 20 }, [{ x: 9, y: 9 }], board, () => 1);
  for (let x = 1; x <= 8; x++) {
    if (x === 5) {
      assert.equal(battle.remaining, 0);
      assert.ok(battle.dash());
    }
    assert.ok(battle.move({ x, y: 0 }));
  }
  assert.equal(battle.move({ x: 9, y: 0 }), false);
  assert.equal(battle.dash(), false);
});

test('crabs spend at most two moves and save their attack for a reachable second hero', () => {
  const battle = startPartyBattle([
    { name: 'Far', position: { x: 9, y: 9 }, stats },
    { name: 'Near', position: { x: 4, y: 0 }, stats },
  ], [origin], board, () => 1);
  battle.endTurn();
  battle.endTurn();
  while (battle.pursue()) { /* follow the shortest route */ }
  assert.equal(battle.remaining, 0);
  assert.equal(battle.action, undefined);
  assert.ok(battle.attack(battle.heroes[1]));

  const distant = startBattle(origin, stats, [{ x: 9, y: 0 }], board, () => 1);
  distant.endTurn();
  while (distant.pursue()) { /* still out of reach after Dash */ }
  assert.equal(distant.action, 'dash');
  assert.equal(distant.withdraw(), false);
  assert.equal(distant.remaining, 0);
  assert.deepEqual(distant.active.position, { x: 3, y: 0 });
});

test('Second Wind is independent of Dash and Attack, limited per turn and per Fighter', () => {
  const fighter = { ...stats, fighterLevel: 1 };
  const party = [fighter, fighter, stats].map((sheet, x) => ({
    position: { x, y: 0 }, stats: sheet, name: 'Hero ' + x,
  }));
  const battle = startPartyBattle(party, [{ x: 0, y: 1 }], board, sides => sides === 10 ? 3 : 1);
  const [first, second, other] = battle.heroes;
  assert.equal(battle.secondWind(), undefined);
  assert.equal(first.secondWindUses, 2);
  first.hp = 1;
  assert.ok(battle.dash());
  assert.deepEqual(battle.secondWind(), { die: 3, level: 1, healed: 4 });
  assert.equal(battle.bonusAction, 'secondWind');
  assert.equal(battle.remaining, 70);
  assert.equal(battle.secondWind(), undefined);
  battle.endTurn();
  second.hp--;
  assert.equal(battle.secondWind()?.healed, 1);
  assert.equal(second.hp, second.maxHp);
  assert.ok(battle.attack(battle.crabs[0]));
  battle.endTurn();
  other.hp--;
  assert.equal(battle.secondWind(), undefined);
  battle.endTurn();
  assert.equal(battle.secondWind(), undefined);
  battle.endTurn();
  assert.ok(battle.attack(battle.crabs[0]));
  assert.equal(battle.secondWind()?.healed, 3);
  assert.equal(first.secondWindUses, 0);
  assert.equal(second.secondWindUses, 1);
  for (let turn = 0; turn < 4; turn++) battle.endTurn();
  first.hp--;
  assert.equal(battle.secondWind(), undefined);
});

test('Withdraw protects against an attack total of 11 and ends on the next claw attack', () => {
  const battle = startBattle(origin, stats, [{ x: 1, y: 0 }], board, () => 6);
  const [crab] = battle.crabs;
  battle.endTurn();
  assert.equal(battle.withdraw(), false);
  assert.equal(battle.attack(battle.hero)?.hit, false);
  assert.ok(battle.withdraw());
  assert.equal(battle.withdraw(), false);
  battle.endTurn();
  assert.equal(crab.withdrawn, true);
  assert.equal(crab.armorClass, 12);
  assert.equal(battle.attack(crab)?.hit, false);
  assert.equal(crab.armorClass, 12);
  battle.endTurn();
  assert.equal(battle.pursue(), false);
  assert.equal(crab.armorClass, 12);
  assert.ok(battle.attack(battle.hero));
  assert.equal(crab.withdrawn, false);
  assert.equal(crab.armorClass, 10);
  assert.ok(battle.withdraw());
  assert.equal(crab.armorClass, 12);
});

test('a moving crab leaves its shell and can Withdraw again after dashing next to a hero', () => {
  const battle = startBattle(origin, stats, [{ x: 2, y: 0 }], board, () => 1);
  battle.endTurn();
  assert.ok(battle.pursue());
  assert.equal(battle.withdraw(), false);
  assert.ok(battle.attack(battle.hero));
  assert.ok(battle.withdraw());
  battle.endTurn();
  for (let y = 1; y <= 6; y++) {
    assert.ok(battle.move({ x: 0, y }));
    if (battle.reactor) battle.resolveReaction();
  }
  battle.endTurn();
  assert.equal(battle.active.armorClass, 12);
  assert.ok(battle.pursue());
  assert.equal(battle.active.armorClass, 10);
  while (battle.pursue()) { /* Dash into melee range */ }
  assert.equal(battle.action, 'dash');
  assert.equal(battle.attack(battle.hero), undefined);
  assert.ok(battle.withdraw());
  assert.equal(battle.bonusAction, 'withdraw');
  battle.endTurn();
  assert.equal(battle.crabs[0].withdrawn, true);
  assert.equal(battle.crabs[0].armorClass, 12);
});

test('when a claw knocks out the only adjacent hero, only a crab that moved can Withdraw', () => {
  for (const moved of [false, true]) {
    const party = [
      { name: 'Near', position: origin, stats: { ...stats, hitPoints: 1 } },
      { name: 'Far', position: { x: 9, y: 9 }, stats },
    ];
    const battle = startPartyBattle(party, [{ x: moved ? 2 : 1, y: 0 }], board, sides => sides);
    battle.endTurn();
    battle.endTurn();
    assert.equal(battle.pursue(), moved);
    assert.ok(battle.attack(battle.heroes[0])?.knockedOut);
    assert.equal(battle.withdraw(), moved);
  }
});

test('leaving reach pauses before the step, spends only the reaction and resets on the reactor’s turn', () => {
  const battle = startBattle(origin, stats, [{ x: 0, y: 1 }], board, () => 1);
  const [crab] = battle.crabs;
  assert.ok(battle.move({ x: 1, y: 0 }));
  assert.equal(battle.reactor, undefined);
  assert.ok(battle.dash());
  assert.ok(battle.move({ x: 2, y: 0 }));
  assert.equal(battle.reactor, crab);
  assert.deepEqual(battle.hero.position, { x: 1, y: 0 });
  assert.equal(battle.remaining, 65);
  battle.endTurn();
  assert.equal(battle.active, battle.hero);
  assert.equal(battle.resolveReaction(0)?.hit, false);
  assert.equal(crab.reactionReady, false);
  assert.equal(battle.remaining, 60);
  assert.equal(battle.action, 'dash');
  assert.ok(battle.move({ x: 1, y: 0 }));
  assert.ok(battle.move({ x: 2, y: 0 }));
  assert.equal(battle.reactor, undefined);
  battle.endTurn();
  assert.equal(crab.reactionReady, true);
});

test('each survivor rolls independently and only the crab rolling 65 flees for one turn', () => {
  const rolls = [65, 66];
  const battle = startBattle(origin, stats, [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 3 }],
    board, sides => sides === 100 ? rolls.shift()! : sides);
  assert.ok(battle.attack(battle.crabs[0])?.knockedOut);
  assert.equal(rolls.length, 0);
  battle.endTurn();
  assert.ok(battle.fleeing);
  assert.equal(battle.action, 'dash');
  assert.equal(battle.remaining, 30);
  assert.ok(battle.pursue());
  assert.equal(battle.reactor, battle.hero);
  battle.resolveReaction();
  assert.equal(battle.hero.reactionReady, true);
  while (battle.pursue()) { /* run away */ }
  assert.equal(battle.active.position.x, 7);
  assert.equal(battle.remaining, 0);
  battle.endTurn();
  assert.equal(battle.fleeing, false);
  assert.equal(battle.action, undefined);
  battle.endTurn();
  battle.endTurn();
  assert.equal(battle.fleeing, false);
});

test('multiple reactions resolve in order and a lethal claw cancels the move and starts the next turn', () => {
  const battle = startPartyBattle([
    { name: 'A', position: { x: 1, y: 1 }, stats: { ...stats, hitPoints: 1 } },
    { name: 'B', position: { x: 7, y: 7 }, stats },
  ], [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }], board, sides => sides);
  const [a, b] = battle.heroes;
  assert.ok(battle.move({ x: 2, y: 1 }));
  assert.equal(battle.reactor, battle.crabs[0]);
  battle.resolveReaction();
  assert.equal(battle.reactor, battle.crabs[1]);
  assert.ok(battle.resolveReaction(0)?.knockedOut);
  assert.deepEqual(a.position, { x: 1, y: 1 });
  assert.equal(battle.reactor, undefined);
  assert.equal(battle.active, b);
  assert.equal(battle.round, 1);
  assert.equal(battle.remaining, stats.speed);
  assert.deepEqual(battle.crabs.map(crab => crab.reactionReady), [true, false, true]);
});

test('a melee reaction can kill a fleeing crab and cause another survivor to flee', () => {
  const bow = { ...stats.weapons[0], name: 'Bow', bow: true };
  const rolls = [1, 100, 1];
  const battle = startBattle(origin, { ...stats, weapons: [bow, ...stats.weapons] },
    [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 4 }], board,
    sides => sides === 100 ? rolls.shift()! : sides);
  const [first, runner, last] = battle.crabs;
  battle.attack(first, 1);
  battle.endTurn();
  assert.ok(battle.pursue());
  assert.deepEqual(battle.meleeWeapons(battle.hero), stats.weapons);
  assert.equal(battle.resolveReaction(0)?.weapon, 'Greatsword');
  assert.equal(runner.hp, 0);
  assert.deepEqual(runner.position, { x: 1, y: 0 });
  assert.equal(battle.active, last);
  assert.equal(battle.fleeing, true);
  assert.equal(battle.hero.reactionReady, false);
  battle.endTurn();
  assert.equal(battle.round, 2);
  assert.equal(battle.hero.reactionReady, true);
});

test('rocky diagonals cost 10 feet, leaving costs 5, and an unaffordable step waits for Dash', () => {
  const b = startBattle(origin, { ...stats, speed: 20 }, [{ x: 8, y: 8 }], board, () => 1, p => p.y === 1);
  assert.ok(b.move({ x: 1, y: 1 }));
  assert.equal(b.remaining, 10);
  assert.ok(b.move({ x: 1, y: 0 }));
  assert.equal(b.remaining, 5);
  assert.ok(b.moves().every(tile => tile.y !== 1));
  assert.equal(b.move({ x: 1, y: 1 }), false);
  assert.ok(b.dash());
  assert.ok(b.move({ x: 1, y: 1 }));
  assert.equal(b.remaining, 15);
});

test('preview finds a longer cheap detour instead of crossing rubble', () => {
  const b = startBattle(origin, { ...stats, speed: 30 }, [{ x: 8, y: 8 }],
    (from, to) => board(from, to) && (from.x === to.x || from.y === to.y),
    () => 1, p => p.x >= 1 && p.x <= 3 && p.y === 0);
  const route = b.pathTo({ x: 4, y: 0 });
  assert.equal(route.length, 6);
  assert.ok(route.every(p => !b.difficult(p)));
  for (const tile of route) assert.ok(b.move(tile));
  assert.equal(b.remaining, 0);
});

test('a crab dashes with 5 feet left when its next step costs 10', () => {
  const b = startBattle(origin, stats, [{ x: 3, y: 0 }], (from, to) => board(from, to) && to.y === 0,
    () => 1, () => true);
  b.endTurn();
  assert.ok(b.pursue());
  assert.equal(b.remaining, 5);
  assert.ok(b.pursue());
  assert.equal(b.action, 'dash');
  assert.equal(b.remaining, 10);
  assert.deepEqual(b.targets(), []);
  assert.ok(b.withdraw());
});

test('fleeing through rubble pays for each step after the opportunity attack decision', () => {
  const b = startBattle(origin, stats, [{ x: 0, y: 1 }, { x: 1, y: 0 }],
    (from, to) => board(from, to) && to.y === 0, sides => sides === 100 ? 1 : sides, () => true);
  assert.ok(b.attack(b.crabs[0])?.knockedOut);
  b.endTurn();
  assert.ok(b.pursue());
  assert.equal(b.remaining, 30);
  b.resolveReaction();
  assert.equal(b.remaining, 20);
  while (b.pursue()) { /* finish fleeing */ }
  assert.equal(b.active.position.x, 4);
  assert.equal(b.remaining, 0);
});

test('adjacent opponents impose disadvantage on bows and throws even against distant targets', () => {
  const weapons = [
    { ...stats.weapons[0], name: 'Shortbow', bow: true, range: 80, longRange: 320 },
    { ...stats.weapons[0], name: 'Dagger', range: 20, longRange: 60 },
  ];
  for (const [weapon, target] of [[0, 0], [0, 2], [1, 2]]) {
    const rolls = [10, 10, 20, 2];
    const b = startBattle(origin, { ...stats, weapons },
      [{ x: 1, y: 1 }, { x: 0, y: 1 }, { x: 6, y: 0 }], board, () => rolls.shift()!);
    const crab = b.crabs[target];
    assert.ok(b.attackMode(b.hero, crab, weapons[weapon]).closeCombat);
    const result = b.attack(crab, weapon)!;
    assert.deepEqual(result.checks, [20, 2]);
    assert.equal(result.die, 2);
    assert.equal(result.hit, false);
    assert.match(attackEntry('Hero', crab.name, result).join(''), /disadvantage .*20 and 2, kept 2/);
  }
});

test('a dagger in melee and a bow after stepping clear roll once', () => {
  const dagger = { ...stats.weapons[0], name: 'Dagger', range: 20, longRange: 60 };
  const bow = { ...dagger, name: 'Shortbow', bow: true };
  const b = startBattle({ x: 1, y: 0 }, { ...stats, weapons: [dagger, bow] }, [origin], board, () => 1);
  assert.equal(b.attackMode(b.hero, b.crabs[0], dagger).closeCombat, false);
  assert.ok(b.move({ x: 2, y: 0 }));
  b.resolveReaction();
  assert.deepEqual(b.attack(b.crabs[0], 1)?.checks, [1]);
});

test('Dodge protects against opportunity and regular attacks until the next turn, even after moving full speed', () => {
  const b = startBattle({ x: 1, y: 0 }, { ...stats, speed: 5, fighterLevel: 1 },
    [origin, { x: 3, y: 0 }], board, () => 1);
  b.hero.hp--;
  assert.ok(b.dodge());
  assert.equal(b.action, 'dodge');
  assert.equal(b.dash(), false);
  assert.equal(b.disengage(), false);
  assert.equal(b.attack(b.crabs[0]), undefined);
  assert.ok(b.secondWind());
  assert.ok(b.move({ x: 2, y: 0 }));
  assert.equal(b.reactor, b.crabs[0]);
  assert.deepEqual(b.resolveReaction(0)?.checks, [1, 1]);
  assert.equal(b.remaining, 0);
  b.endTurn();
  b.endTurn();
  assert.ok(b.dodging(b.hero));
  assert.deepEqual(b.attack(b.hero)?.checks, [1, 1]);
  b.endTurn();
  assert.equal(b.active, b.hero);
  assert.equal(b.dodging(b.hero), false);
  assert.ok(b.move({ x: 1, y: 0 }));
  assert.deepEqual(b.resolveReaction(0)?.checks, [1]);
});

test('Disengage protects every remaining step and preserves enemy reactions until the turn ends', () => {
  const b = startBattle(origin, stats, [{ x: 0, y: 1 }, { x: 2, y: 1 }], board, () => 1);
  assert.ok(b.move({ x: 1, y: 0 }));
  assert.ok(b.disengage());
  assert.equal(b.remaining, 30);
  assert.equal(b.dodge(), false);
  assert.equal(b.dash(), false);
  assert.deepEqual(b.targets(), []);
  for (const x of [2, 3, 4]) {
    assert.ok(b.move({ x, y: 0 }));
    assert.equal(b.reactor, undefined);
  }
  assert.equal(b.remaining, 15);
  assert.ok(b.crabs.every(crab => crab.reactionReady));
  b.endTurn();
  b.endTurn();
  b.endTurn();
  b.move({ x: 3, y: 0 });
  b.move({ x: 4, y: 0 });
  assert.equal(b.reactor, b.crabs[1]);
  assert.equal(b.disengage(), false);
  assert.equal(b.dodge(), false);
});

test('Dodge grants advantage on Dexterity saves against friendly Acid Splash', () => {
  const wizard = { ...stats, cantrips: [{ name: 'Acid Splash', sides: 6, dice: 1, attackBonus: 5,
    damageBonus: 0, range: 60, longRange: 60,
    spell: { name: 'Acid Splash', save: 'Dexterity' as const, modifier: 3, damage: 'acid', dc: 13 } }] };
  const rolls = [10, 10, 10, 15, 2, 18];
  const b = startPartyBattle([
    { name: 'Fighter', position: origin, stats },
    { name: 'Wizard', position: { x: 4, y: 0 }, stats: wizard },
  ], [{ x: 1, y: 0 }], board, () => rolls.shift()!);
  b.dodge();
  b.endTurn();
  const result = b.attack(b.crabs[0], 1)!.splash![0].result;
  assert.deepEqual(result.checks, [2, 18]);
  assert.equal(result.die, 18);
  assert.equal(result.damage, 0);
  assert.match(attackEntry('Wizard', 'Fighter', result).join(''), /with advantage/);
});
