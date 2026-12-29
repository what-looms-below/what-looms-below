import test from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, startPartyBattle } from '../src/icarel/battle.ts';
import { combatStats, type HeroStats } from '../src/icarel/equipment.ts';
import { arenaLight, cellarLight } from '../src/icarel/visibility.ts';
import type { Point } from '../src/icarel/map.ts';

const at = (x: number, y = 0) => ({ x, y });
const floor = (_: Point, p: Point) => p.x >= 0 && p.y >= 0 && p.x < 12 && p.y < 12;
const stats: HeroStats = { stealth: 5, speed: 30, hitPoints: 10, initiativeBonus: 4, armorClass: 13,
  weapons: [{ name: 'Shortbow', range: 80, longRange: 320, bow: true, attackBonus: 4, damageBonus: 2, sides: 6, dice: 1 }] };
const shadow = (p: Point) => p.x === 0 ? 'dark' : 'bright';
const roll = (sides: number) => sides === 20 ? 10 : 1;

test('dim light and half cover leave a hero exposed without spending an action', () => {
  const b = startBattle(at(0), stats, [at(3)], floor, roll, undefined, [{ ...at(1), kind: 'crate' }], () => 'dim');
  assert.equal(b.concealment(at(0)).seen, 1);
  assert.equal(b.hide(), undefined);
  assert.equal(b.action, undefined);
  assert.ok(b.dash());
});

test('each observer needs a blocked sightline and the preview matches Hide', () => {
  const b = startBattle(at(0), stats, [at(4), at(0, 4)], floor, roll, undefined,
    [{ ...at(1), kind: 'barrel' }, { ...at(0, 2), kind: 'pillar' }]);
  assert.deepEqual(b.concealment(at(0)).lines.map(line => line.reason), ['cover', 'cover']);
  assert.equal(b.concealment(at(0, 1)).seen, 1);
  assert.equal(b.hide()?.success, true);
  assert.equal(b.hero.hiddenDC, 15);
  assert.equal(b.remaining, 30);
  assert.ok(b.move(at(0, 1)));
  assert.equal(b.hero.hiddenDC, undefined);
});

test('Stealth uses armor disadvantage, training, expertise and DC 15', () => {
  const rogue = combatStats({ class: 'Rogue', background: 'Criminal', species: 'Elf', skills: ['Stealth'],
    expertise: ['Stealth'], choices: { classEquipment: 'Leather Armor' }, speed: 30, hitPoints: 9,
    proficiencyBonus: 2, scores: { Strength: 10, Dexterity: 16, Constitution: 12, Wisdom: 12 } });
  assert.equal(rogue.stealth, 7);
  const rolls = [10, 10, 20, 9];
  const b = startBattle(at(0), { ...stats, stealthPenalty: true }, [at(3)], floor, () => rolls.shift()!, undefined, [], shadow);
  assert.equal(b.hide()?.total, 14);
  assert.equal(b.hero.hiddenDC, undefined);
  assert.equal(b.action, 'hide');
  assert.equal(b.dodge(), false);
  assert.equal(b.hide(), undefined);
});

test('hidden heroes cannot be tracked, and breaking concealment reveals them', () => {
  const b = startBattle(at(0), stats, [at(4)], floor, roll, undefined, [], shadow);
  b.hide();
  b.endTurn();
  assert.equal(b.pursue(), false);
  assert.deepEqual(b.searchForHeroes()?.found, []);
  assert.equal(b.action, 'search');
  b.endTurn();
  assert.ok(b.hero.hiddenDC);
  const result = b.attack(b.crabs[0])!;
  assert.ok(result.advantage);
  assert.deepEqual(result.checks, [10, 10]);
  assert.equal(b.hero.hiddenDC, undefined);
});

test('a Perception check matching the recorded Stealth total finds a hero', () => {
  const rolls = [10, 10, 11, 17];
  const b = startBattle(at(0), stats, [at(1)], floor, () => rolls.shift()!, undefined, [], shadow);
  b.hide();
  b.endTurn();
  assert.deepEqual(b.targets(), []);
  assert.deepEqual(b.searchForHeroes()?.found, [b.hero]);
  assert.equal(b.hero.hiddenDC, undefined);
  assert.equal(b.attack(b.hero), undefined);
});

test('an unseen mover does not provoke and becomes visible on entering light', () => {
  const b = startBattle(at(0), stats, [at(0, 1)], floor, roll, undefined, [], shadow);
  b.hide();
  assert.equal(b.move(at(0, 1)), false);
  assert.ok(b.move(at(1, 0)));
  assert.equal(b.hero.hiddenDC, undefined);
  assert.ok(b.move(at(2, 0)));
  assert.equal(b.reactor, b.crabs[0]);
  const dark = startBattle(at(0, 1), stats, [at(0)], floor, roll, undefined, [], shadow);
  dark.hide();
  dark.move(at(0, 2));
  assert.equal(dark.reactor, undefined);
  assert.equal(dark.hero.hiddenDC, 15);
});

test('crabs pursue a known hero instead of an adjacent hidden hero', () => {
  const b = startPartyBattle([{ position: at(0), stats, name: 'A' }, { position: at(6), stats, name: 'B' }],
    [at(1)], floor, roll, undefined, [], shadow);
  b.hide();
  b.endTurn();
  b.endTurn();
  assert.deepEqual(b.targets(), []);
  assert.ok(b.pursue());
  assert.equal(b.active.position.x, 2);
});

test('arena and cellar have distinct darkness, dim and bright regions', () => {
  assert.deepEqual([9, 7, 5].map(x => arenaLight(at(x, 6))), ['dark', 'dim', 'bright']);
  assert.deepEqual([9, 6, 4].map(x => cellarLight(10, 10)(at(x, 9))), ['dark', 'dim', 'bright']);
});
