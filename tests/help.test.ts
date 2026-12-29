import test from 'node:test';
import assert from 'node:assert/strict';
import { startPartyBattle } from '../src/icarel/battle.ts';
import type { HeroStats } from '../src/icarel/equipment.ts';

const stats: HeroStats = {
  speed: 30, hitPoints: 10, initiativeBonus: 3, armorClass: 14, stealth: 5, stealthTrained: true,
  weapons: [
    { name: 'Shortsword', attackBonus: 4, damageBonus: 2, dice: 1, sides: 6 },
    { name: 'Shortbow', attackBonus: 4, damageBonus: 2, dice: 1, sides: 6, bow: true, range: 80, longRange: 320 },
  ],
  cantrips: [{ name: 'Sacred Flame', spell: { name: 'Sacred Flame', modifier: 2, dc: 12, damage: 'radiant', save: 'Dexterity' },
    range: 60, longRange: 60, attackBonus: 4, damageBonus: 0, dice: 1, sides: 8 }],
};
function party(count = 2, overrides: Partial<HeroStats> = {}) {
  const members = Array.from({ length: count }, (_, x) => ({ name: 'Hero ' + x, stats: { ...stats, ...overrides }, position: { x, y: 0 } }));
  return startPartyBattle(members, [{ x: 1, y: 1 }, { x: 4, y: 4 }], () => true,
    sides => sides === 20 ? 10 : 1, undefined, [], p => p.y === 2 ? 'dark' : 'bright');
}

test('Help needs an ally and a nearby target, and spends only the main action', () => {
  assert.deepEqual(party(1).helpTargets(), []);
  const b = party();
  assert.equal(b.help(b.hero), false);
  assert.equal(b.help(b.crabs[1]), false);
  assert.equal(b.help(b.crabs[0]), true);
  assert.equal(b.action, 'help');
  assert.equal(b.remaining, 30);
  assert.equal(b.bonusAction, undefined);
  assert.equal(b.dash(), false);
  assert.equal(b.help(b.heroes[1]), false);
  assert.deepEqual(b.targets(), []);
});

test('Help benefits an ally, never the helper, and only against the distracted enemy', () => {
  const b = party();
  const [target, other] = b.crabs;
  b.help(target);
  assert.equal(b.attackMode(b.hero, target, stats.weapons[0]).advantage, false);
  b.endTurn();
  assert.equal(b.attackMode(b.active, other, stats.weapons[0]).assisted, false);
  const result = b.attack(target)!;
  assert.ok(result.assisted && result.advantage);
  assert.deepEqual(result.checks, [10, 10]);
  assert.deepEqual(b.helpers(target), []);
});

test('Help cancels disadvantage on the next roll and is consumed even on a miss', () => {
  const b = party(2, { weapons: [stats.weapons[0], { ...stats.weapons[1], attackBonus: -1 }] });
  const target = b.crabs[0];
  b.help(target);
  b.endTurn();
  const result = b.attack(target, 1)!;
  assert.equal(result.hit, false);
  assert.ok(result.assisted);
  assert.deepEqual(result.checks, [10]);
  assert.deepEqual(b.helpers(target), []);
});

test('saves do not use Help and unused Help expires at the start of the helper turn', () => {
  const b = party();
  const target = b.crabs[0];
  b.help(target);
  b.endTurn();
  b.attack(target, 2);
  assert.deepEqual(b.helpers(target), [b.hero]);
  for (let i = 0; i < 3; i++) b.endTurn();
  assert.equal(b.active, b.hero);
  assert.deepEqual(b.helpers(target), []);
});

test('multiple helpers grant one advantage, consumed by a single attack', () => {
  const b = party(3);
  const target = b.crabs[0];
  b.help(target);
  b.endTurn();
  b.help(target);
  b.endTurn();
  assert.equal(b.attack(target)?.checks.length, 2);
  assert.deepEqual(b.helpers(target), []);
});

test('Stealth Help requires training, lasts through movement and cancels armor disadvantage', () => {
  const untrained = party(2, { stealthTrained: false });
  assert.equal(untrained.help(untrained.heroes[1]), false);
  for (const stealthPenalty of [true, false]) {
    const b = party(2, { stealthPenalty });
    assert.ok(b.help(b.heroes[1]));
    b.endTurn();
    assert.equal(b.hide(), undefined);
    assert.ok(b.move({ x: 2, y: 0 }));
    assert.ok(b.move({ x: 2, y: 1 }));
    assert.ok(b.move({ x: 2, y: 2 }));
    const result = b.hide()!;
    assert.ok(result.assisted && result.success);
    assert.equal(result.checks.length, stealthPenalty ? 1 : 2);
    assert.deepEqual(b.helpers(b.active), []);
  }
});
