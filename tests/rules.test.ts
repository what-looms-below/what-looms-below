import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abilityRoll, backgrounds, classes, hitPoints, modifier, pointBuySpent, rollAbility, skillOverlaps, species, speed, validScores } from '../src/rules.ts';

test('all SRD species, named backgrounds and requested classes are available', () => {
  assert.equal(species.length, 9);
  assert.deepEqual(Object.keys(backgrounds), ['Acolyte', 'Criminal', 'Sage', 'Soldier']);
  assert.deepEqual(Object.keys(classes), ['Bard', 'Cleric', 'Monk', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard', 'Barbarian', 'Fighter', 'Rogue', 'Druid']);
});
test('score generation enforces standard array and point-buy costs', () => {
  assert.equal(validScores([15, 14, 13, 12, 10, 8], 'Standard array'), true);
  assert.equal(validScores([15, 15, 13, 12, 10, 8], 'Standard array'), false);
  assert.equal(validScores([15, 15, 15, 8, 8, 8], 'Point buy'), true);
  assert.equal(validScores([15, 15, 15, 9, 8, 8], 'Point buy'), false);
  assert.equal(validScores([18, 3, 10, 11, 12, 13], 'Rolled scores'), true);
  assert.equal(validScores([19, 3, 10, 11, 12, 13], 'Rolled scores'), false);
});
test('point-buy totals distinguish available points, overspending and invalid scores', () => {
  assert.equal(pointBuySpent([8, 8, 8, 8, 8, 8]), 0);
  assert.equal(pointBuySpent([15, 15, 15, 8, 8, 8]), 27);
  assert.equal(pointBuySpent([15, 15, 15, 9, 8, 8]), 28);
  assert.equal(pointBuySpent([15, 15, 15, 16, 8, 8]), null);
  assert.equal(pointBuySpent([15, 15, 15, NaN, 8, 8]), null);
});
test('ability rolls drop exactly one lowest die, including ties', () => {
  assert.deepEqual(abilityRoll([6, 2, 2, 5]), { dice: [6, 2, 2, 5], droppedIndex: 1, total: 13 });
  assert.deepEqual(rollAbility(() => 0), { dice: [1, 1, 1, 1], droppedIndex: 0, total: 3 });
  assert.equal(abilityRoll([6, 7, 1, 1]), null);
});
test('skill overlaps identify every conflicting skill and its sources', () => {
  assert.deepEqual(skillOverlaps([
    { skill: 'Athletics', source: 'Soldier background' },
    { skill: 'Athletics', source: 'Fighter class' },
    { skill: 'Perception', source: 'Fighter class' },
  ]), [{ skill: 'Athletics', sources: ['Soldier background', 'Fighter class'] }]);
});
test('level one hit points include Constitution and Dwarven Toughness', () => {
  assert.equal(modifier(9), -1);
  assert.equal(hitPoints('Fighter', 14, 'Dwarf'), 13);
  assert.equal(hitPoints('Druid', 8, 'Elf'), 7);
});
test('species and lineage determine speed', () => {
  assert.equal(speed('Goliath', 'Cloud’s Jaunt'), 35);
  assert.equal(speed('Elf', 'Wood Elf'), 35);
  assert.equal(speed('Elf', 'Drow'), 30);
});
