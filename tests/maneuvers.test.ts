import test from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, startPartyBattle, type Battle } from '../src/icarel/battle.ts';
import { combatStats } from '../src/icarel/equipment.ts';
import type { Maneuver } from '../src/icarel/maneuvers.ts';
import type { Point } from '../src/icarel/map.ts';

const at = (x: number, y = 0) => ({ x, y });
const floor = (_: Point, p: Point) => p.x >= 0 && p.x < 10 && p.y >= 0 && p.y < 10;
const stats = (job: 'Fighter' | 'Monk' = 'Fighter') => combatStats({
  class: job, species: 'Human', background: 'Criminal', proficiencyBonus: 2, speed: 30, hitPoints: 10,
  scores: { Strength: 14, Dexterity: 17, Constitution: 12, Wisdom: 12 },
  choices: { classEquipment: 'Greatsword, Longbow' },
});
function slot(b: Battle, kind: Maneuver) {
  return b.attackOptions(b.active).findIndex(item => item.maneuver === kind);
}

test('shove moves a crab one square without damage or reactions and spends the action', () => {
  const b = startBattle(at(0), stats(), [at(1)], floor, () => 1);
  const target = b.crabs[0];
  const result = b.attack(target, slot(b, 'Shove 5 ft'))!;
  assert.equal(result.dc, 12);
  assert.equal(result.damage, 0);
  assert.deepEqual(target.position, at(2));
  assert.equal(b.reactor, undefined);
  assert.equal(b.remaining, 30);
  assert.equal(b.action, 'attack');
  assert.equal(b.dash(), false);
});

test('walls, cover and occupied landing squares block pushes without spending an action', () => {
  for (const b of [
    startBattle(at(1), stats(), [at(0)], floor, () => 1),
    startBattle(at(0), stats(), [at(1), at(2)], floor, () => 1),
    startBattle(at(0), stats(), [at(1)], floor, () => 1, undefined, [{ ...at(2), kind: 'pillar' }]),
  ]) {
    assert.equal(b.attack(b.crabs[0], slot(b, 'Shove 5 ft')), undefined);
    assert.equal(b.action, undefined);
    assert.equal(b.targets(slot(b, 'Knock Prone')).length, 1);
  }
});

test('a save meeting the DC resists, while a Monk can use Dexterity to raise the DC', () => {
  for (const job of ['Fighter', 'Monk'] as const) {
    const b = startBattle(at(0), stats(job), [at(1)], floor, () => 12);
    const result = b.attack(b.crabs[0], slot(b, 'Grapple'))!;
    assert.equal(result.hit, job === 'Monk');
    assert.equal(b.action, 'attack');
  }
});

test('dragging checks both paths, adds movement cost, and release is free', () => {
  const b = startBattle(at(1), stats(), [at(2)], floor, () => 1, p => p.y === 1,
    [{ ...at(2, 2), kind: 'barrel' }]);
  const crab = b.crabs[0];
  b.attack(crab, slot(b, 'Grapple'));
  assert.equal(crab.speed, 0);
  assert.deepEqual(b.meleeWeapons(b.hero).map(w => w.name), ['Unarmed strike']);
  assert.ok(b.move(at(1, 1)));
  assert.equal(b.reactor, undefined);
  assert.equal(b.remaining, 15);
  assert.deepEqual(crab.position, at(2, 1));
  assert.equal(b.move(at(1, 2)), false);
  assert.equal(b.release(), crab);
  assert.equal(crab.speed, 15);
  assert.equal(b.remaining, 15);
  assert.equal(b.action, 'attack');
  assert.equal(b.meleeWeapons(b.hero)[0].name, 'Greatsword');
});

test('escape spends the crab action on both failure and success', () => {
  for (const roll of [11, 12]) {
    const rolls = [10, 10, 1, roll];
    const b = startBattle(at(0), stats(), [at(1)], floor, () => rolls.shift()!);
    b.attack(b.crabs[0], slot(b, 'Grapple'));
    b.endTurn();
    assert.equal(b.remaining, 0);
    assert.equal(b.escapeGrapple()?.resisted, roll === 12);
    assert.equal(b.remaining, roll === 12 ? 15 : 0);
    assert.equal(b.action, 'escape');
    assert.deepEqual(b.targets(), []);
    assert.equal(b.withdraw(), false);
  }
});

test('knockdown grants an adjacent ally advantage, cancels disadvantage and costs movement to stand', () => {
  const b = startPartyBattle([{ position: at(0), stats: stats(), name: 'A' },
    { position: at(0, 1), stats: stats(), name: 'B' }], [at(1)], floor, () => 1);
  const target = b.crabs[0];
  b.attack(target, slot(b, 'Knock Prone'));
  assert.ok(target.prone);
  b.endTurn();
  const [sword, bow] = b.attackOptions(b.active);
  assert.ok(b.attackMode(b.active, target, sword).advantage);
  const shot = b.attackMode(b.active, target, bow);
  assert.ok(!shot.advantage && !shot.disadvantage);
  assert.deepEqual(b.attack(target)?.checks, [1, 1]);
  b.endTurn();
  assert.equal(target.prone, false);
  assert.equal(b.remaining, 8);
});

test('dropping prone, crawling and standing do not spend the action', () => {
  const b = startBattle(at(0), stats(), [at(5)], floor, () => 1);
  assert.ok(b.changePosture());
  assert.ok(b.move(at(1)));
  assert.equal(b.remaining, 20);
  assert.ok(b.changePosture());
  assert.equal(b.remaining, 5);
  assert.equal(b.action, undefined);
});
