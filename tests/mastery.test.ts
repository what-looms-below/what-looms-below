import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBattle } from '../src/icarel/battle.ts';
import { combatStats } from '../src/icarel/equipment.ts';
import { attackEntry } from '../src/icarel/battle-log.ts';
import type { Point } from '../src/icarel/map.ts';

const at = (x: number, y = 0) => ({ x, y });
const floor = (_: Point, p: Point) => p.x >= 0 && p.x < 10 && p.y >= 0 && p.y < 10;
const roll = (sides: number) => sides === 20 ? 10 : 1;
function kit(gear: string, trained: string[] = [], style = '', dex = 16) {
  return combatStats({ class: 'Fighter', species: 'Human', background: 'Criminal',
    hitPoints: 11, speed: 30, proficiencyBonus: 2,
    scores: { Strength: 14, Constitution: 12, Dexterity: dex, Wisdom: 12 },
    choices: { classEquipment: gear, fightingStyle: style,
      ...Object.fromEntries(trained.map((name, i) => ['mastery' + i, name])) } });
}

test('two actual Light weapons required, shield and single copies prevent a follow-up', () => {
  for (const gear of ['Dagger', 'Shield, 2 Daggers', 'Longsword, Dagger']) {
    const b = startBattle(at(0), kit(gear), [at(1)], floor, () => 1);
    b.attack(b.crabs[0]);
    assert.deepEqual(b.targets(), []);
  }
});

test('a miss with a Light weapon allows one off-hand attack and consumes only the bonus action', () => {
  for (const [style, dex, damage] of [['', 16, 1], ['Two-Weapon Fighting', 16, 4]] as const) {
    const rolls = [10, 10, 1, 15, 1];
    const b = startBattle(at(0), kit('2 Daggers', [], style, dex), [at(1)], floor, () => rolls.shift()!);
    assert.equal(b.attack(b.crabs[0])?.hit, false);
    assert.equal(b.attackOptions(b.hero)[0].extra, 'Off-hand');
    assert.equal(b.dash(), false);
    assert.equal(b.attack(b.crabs[0])?.damage, damage);
    assert.equal(b.bonusAction, 'Off-hand');
    assert.equal(b.action, 'attack');
    assert.deepEqual(b.targets(), []);
  }
});

test('Nick works after Second Wind and Vex grants advantage to the follow-up', () => {
  const b = startBattle(at(0), kit('Shortsword, Scimitar', ['Shortsword', 'Scimitar']), [at(1)], floor, roll);
  b.hero.hp--;
  b.secondWind();
  const target = b.crabs[0];
  assert.ok(b.attack(target)?.hit);
  const extra = b.attackOptions(b.hero)[0];
  assert.equal(extra.name, 'Scimitar');
  assert.equal(extra.extra, 'Nick');
  const second = b.attack(target)!;
  assert.equal(second.advantage, true);
  assert.deepEqual(second.checks, [10, 10]);
  assert.equal(b.bonusAction, 'secondWind');
  assert.deepEqual(b.targets(), []);
});

test('an ordinary bonus attack becomes unavailable after using Second Wind', () => {
  const b = startBattle(at(0), kit('2 Handaxes'), [at(1)], floor, roll);
  b.hero.hp--;
  b.attack(b.crabs[0]);
  assert.equal(b.targets().length, 1);
  assert.ok(b.secondWind());
  assert.deepEqual(b.targets(), []);
});

test('untrained weapons have no mastery and Graze can knock out on a miss', () => {
  for (const trained of [false, true]) {
    const b = startBattle(at(0), kit('Greatsword', trained ? ['Greatsword'] : []), [at(1)], floor, () => 1);
    b.crabs[0].hp = 2;
    const result = b.attack(b.crabs[0])!;
    assert.equal(result.hit, false);
    assert.equal(result.damage, trained ? 2 : 0);
    assert.equal(b.finished, trained);
    if (trained) assert.match(attackEntry('Hero', 'Crab', result).join(''), /Graze.*knocked out/);
  }
});

test('Cleave selects a different adjacent creature, even when the first target dies', () => {
  const b = startBattle(at(1, 1), kit('Greataxe', ['Greataxe']), [at(2, 1), at(2, 2), at(0, 0)], floor, roll);
  const [first, next, other] = b.crabs;
  first.hp = 1;
  b.attack(first);
  assert.deepEqual(b.targets(), [next]);
  assert.equal(b.attack(other), undefined);
  const extra = b.attack(next)!;
  assert.equal(extra.extra, 'Cleave');
  assert.equal(extra.damage, 1);
  assert.equal(b.bonusAction, undefined);
  assert.deepEqual(b.targets(), []);
});

test('Push respects the selected distance, obstacles and forced movement', () => {
  for (const distance of [0, 5, 10]) {
    const b = startBattle(at(0), kit('Warhammer', ['Warhammer']), [at(1)], floor, roll);
    b.attack(b.crabs[0], 0, 'fire', distance);
    assert.equal(b.crabs[0].position.x, 1 + distance / 5);
    assert.equal(b.reactor, undefined);
  }
  const b = startBattle(at(0), kit('Warhammer', ['Warhammer']), [at(1), at(3)], floor, roll);
  b.attack(b.crabs[0]);
  assert.equal(b.crabs[0].position.x, 2);
});

test('Slow reduces Speed and Dash until the wielder starts the next turn', () => {
  const b = startBattle(at(0), kit('Javelin', ['Javelin']), [at(5)], floor, roll);
  b.attack(b.crabs[0]);
  b.endTurn();
  assert.equal(b.remaining, 5);
  b.dash();
  assert.equal(b.remaining, 10);
  b.endTurn();
  assert.equal(b.crabs[0].speed, 15);
});

test('Sap applies to the next attack only, including an opportunity attack', () => {
  const b = startBattle(at(1), kit('Flail', ['Flail']), [at(0)], floor, roll);
  b.attack(b.crabs[0]);
  b.move(at(2));
  assert.deepEqual(b.resolveReaction(0)?.checks, [10, 10]);
  b.move(at(1));
  b.endTurn();
  assert.deepEqual(b.attack(b.hero)?.checks, [10]);
});

test('Topple uses Constitution and a tie succeeds', () => {
  for (const die of [10, 11]) {
    const b = startBattle(at(0), kit('Battleaxe', ['Battleaxe']), [at(1)], floor, sides => sides === 20 ? die : 1);
    b.attack(b.crabs[0]);
    assert.equal(b.crabs[0].prone, die === 10);
  }
});

test('Vex expires at the end of the next turn and applies only to its target', () => {
  const b = startBattle(at(0), kit('Shortsword', ['Shortsword']), [at(1), at(0, 1)], floor, roll);
  const [first, other] = b.crabs;
  b.attack(first);
  const mode = (target: typeof first) => b.attackMode(b.hero, target, b.hero.stats.weapons[0]);
  assert.equal(mode(other).advantage, false);
  for (let i = 0; i < 3; i++) b.endTurn();
  assert.equal(mode(first).advantage, true);
  b.endTurn();
  assert.equal(mode(first).advantage, false);
});
