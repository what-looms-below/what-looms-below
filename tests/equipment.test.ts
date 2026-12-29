import test from 'node:test';
import assert from 'node:assert/strict';
import { backgrounds, classes, type CharacterClass } from '../src/rules.ts';
import { combatStats, weaponLabel } from '../src/icarel/equipment.ts';
import { resolveAttack } from '../src/icarel/attack.ts';

function kit(job: CharacterClass, option = 0, style = 'Defense', backgroundEquipment = 'B: 50 GP') {
  return combatStats({
    class: job, species: 'Human', background: 'Criminal', proficiencyBonus: 2, hitPoints: 11, speed: 30,
    scores: { Strength: 14, Dexterity: 17, Constitution: 12, Wisdom: 14 },
    choices: { classEquipment: classes[job].equipment[option], fightingStyle: style, backgroundEquipment },
  });
}

test('starting kits use armor, shields, unarmored defense and equipped weapons', () => {
  const cases: [CharacterClass, number, string][] = [
    ['Fighter', 17, 'Greatsword +4 · 2d6+2'], ['Paladin', 18, 'Longsword +4 · 1d8+2'],
    ['Ranger', 15, 'Scimitar +5 · 1d6+3'], ['Rogue', 14, 'Dagger +5 · 1d4+3'],
    ['Bard', 14, 'Dagger +5 · 1d4+3'], ['Cleric', 17, 'Mace +4 · 1d6+2'],
    ['Druid', 16, 'Sickle +4 · 1d4+2'], ['Wizard', 13, 'Dagger +5 · 1d4+3'],
    ['Sorcerer', 13, 'Spear +4 · 1d8+2'], ['Warlock', 14, 'Sickle +4 · 1d4+2'],
    ['Barbarian', 14, 'Greataxe +4 · 1d12+2'], ['Monk', 15, 'Spear +5 · 1d8+3'],
  ];
  for (const [job, ac, label] of cases) {
    const stats = kit(job);
    assert.equal(stats.armorClass, ac, job);
    assert.equal(weaponLabel(stats.weapons[0]), label, job);
    assert.equal(stats.initiativeBonus, 5);
  }
  assert.equal(weaponLabel(kit('Fighter', 1, 'Archery').weapons[2]), 'Longbow +7 · 1d8+3');
  assert.equal(kit('Fighter', 2).weapons[0].name, 'Unarmed strike');
  assert.equal(kit('Fighter', 2, 'Defense', backgrounds.Criminal.equipment).weapons[0].name, 'Dagger');
});

test('natural rolls override AC, disadvantage takes the lower roll and crits double dice only', () => {
  const weapon = kit('Fighter').weapons[0];
  const rolls = [20, 1, 20, 2, 2, 3, 3];
  assert.equal(resolveAttack(weapon, 1, true, () => rolls.shift()!).hit, false);
  assert.equal(resolveAttack(weapon, 40, false, () => rolls.shift()!).damage, 12);
  assert.equal(rolls.length, 0);
});

test('great weapon fighting raises low dice and savage attacker keeps the better set', () => {
  const weapon = kit('Fighter', 0, 'Great Weapon Fighting').weapons[0];
  const rolls = [15, 2, 1, 6, 1];
  assert.equal(resolveAttack({ ...weapon, savage: true }, 10, false, () => rolls.shift()!).damage, 11);
});

test('only Fighter kits grant Second Wind', () => {
  for (const job of Object.keys(classes) as CharacterClass[]) {
    assert.equal(kit(job).fighterLevel, job === 'Fighter' ? 1 : undefined);
  }
});
