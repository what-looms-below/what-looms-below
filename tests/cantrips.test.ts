import test from 'node:test';
import assert from 'node:assert/strict';
import { classes, type CharacterClass } from '../src/rules.ts';
import { combatStats, type Sheet } from '../src/icarel/equipment.ts';
import { startBattle, type Battle } from '../src/icarel/battle.ts';

function sheet(job: CharacterClass, ...names: string[]): Sheet {
  const key = job === 'Druid' ? 'druidCantrip' : 'classCantrip';
  return { class: job, species: 'Human', background: 'Criminal', proficiencyBonus: 2,
    hitPoints: 8, speed: 30,
    scores: { Strength: 10, Constitution: 12, Dexterity: 14, Wisdom: 14, Intelligence: 16, Charisma: 18 },
    choices: { classEquipment: classes[job].equipment[0],
      ...Object.fromEntries(names.map((name, i) => [key + i, name])) } };
}
const origin = { x: 0, y: 0 };
const at = (x: number) => ({ x, y: 0 });
const roll = (sides: number) => sides === 20 ? 10 : 1;
function slot(battle: Battle, name: string) {
  const index = battle.attackOptions(battle.hero).findIndex(item => item.spell?.name === name);
  assert.ok(index >= 0, name);
  return index;
}

test('only known offensive spells from valid sources appear, using the best known ability', () => {
  const hero = sheet('Wizard', 'Fire Bolt', 'Light', 'Eldritch Blast');
  hero.background = 'Acolyte';
  Object.assign(hero.choices, { backgroundMagicAbility: 'Wisdom', backgroundMagicCantrip0: 'Sacred Flame',
    humanFeat: 'Magic Initiate', humanMagicList: 'Wizard', humanMagicAbility: 'Charisma',
    humanMagicCantrip0: 'Fire Bolt', humanMagicCantrip1: 'Mage Hand' });
  assert.deepEqual(combatStats(hero).cantrips?.map(item => [item.name, item.attackBonus]),
    [['Fire Bolt', 6], ['Sacred Flame', 4]]);
  const warlock = sheet('Warlock', 'Eldritch Blast');
  warlock.species = 'Tiefling';
  Object.assign(warlock.choices, { lineage: 'Infernal', speciesMagicAbility: 'Intelligence',
    invocation: 'Pact of the Tome', tomeCantrip0: 'Sacred Flame' });
  assert.deepEqual(combatStats(warlock).cantrips?.map(item => item.name), ['Eldritch Blast', 'Sacred Flame', 'Fire Bolt']);
  assert.deepEqual(combatStats(sheet('Fighter', 'Fire Bolt')).cantrips, []);
});

test('Fire Bolt respects range and action economy and never becomes a reaction', () => {
  const b = startBattle(origin, combatStats(sheet('Wizard', 'Fire Bolt')), [at(24), at(25)], () => true, roll);
  const i = slot(b, 'Fire Bolt');
  assert.deepEqual(b.targets(i), [b.crabs[0]]);
  assert.equal(b.attack(b.crabs[1], i), undefined);
  assert.equal(b.attack(b.crabs[0], i)?.total, 15);
  assert.equal(b.action, 'magic');
  assert.equal(b.dash(), false);
  assert.deepEqual(b.targets(), []);
  assert.ok(b.meleeWeapons(b.hero).every(item => !item.spell));
});

test('Acid Splash uses one damage roll, separate saves, and includes the caster', () => {
  let damageRolls = 0;
  const saves = [15, 10, 9, 10, 13];
  const b = startBattle(origin, combatStats(sheet('Wizard', 'Acid Splash')), [at(1), at(2)], () => true,
    sides => sides === 20 ? saves.shift()! : ++damageRolls);
  const result = b.attack(b.crabs[0], slot(b, 'Acid Splash'))!;
  assert.equal(result.spell?.dc, 13);
  assert.equal(result.splash?.length, 2);
  assert.deepEqual(b.order.map(actor => actor.hp), [7, 4, 5]);
  assert.equal(damageRolls, 1);
});

test('Shocking Grasp prevents opportunity attacks until the crab starts its turn', () => {
  const b = startBattle(origin, combatStats(sheet('Wizard', 'Shocking Grasp')), [at(1)], () => true, roll);
  b.attack(b.crabs[0], slot(b, 'Shocking Grasp'));
  assert.ok(b.move(at(-1)));
  assert.equal(b.reactor, undefined);
  b.endTurn();
  b.endTurn();
  b.move(origin);
  b.move(at(-1));
  assert.equal(b.reactor, b.crabs[0]);
});

test('Ray of Frost reduces movement and Dash until the next caster turn', () => {
  const b = startBattle(origin, combatStats(sheet('Wizard', 'Ray of Frost')), [at(4)], () => true, roll);
  b.attack(b.crabs[0], slot(b, 'Ray of Frost'));
  b.endTurn();
  assert.equal(b.remaining, 5);
  b.dash();
  assert.equal(b.remaining, 10);
  b.endTurn();
  assert.equal(b.crabs[0].speed, 15);
});

test('Produce Flame and Shillelagh share a bonus action, enchanted staff supports reactions', () => {
  const b = startBattle(origin, combatStats(sheet('Druid', 'Produce Flame', 'Shillelagh')), [at(1)], () => true, roll);
  assert.ok(b.shillelagh());
  assert.deepEqual(b.targets(slot(b, 'Produce Flame')), []);
  assert.ok(b.meleeWeapons(b.hero).some(item => item.name === 'Shillelagh' && item.sides === 8));
  b.endTurn();
  b.endTurn();
  b.attack(b.crabs[0], slot(b, 'Produce Flame'));
  assert.equal(b.bonusAction, 'Produce Flame');
  b.endTurn();
  b.endTurn();
  b.attack(b.crabs[0], slot(b, 'Produce Flame'));
  assert.equal(b.bonusAction, undefined);
});

test('Sorcerous Burst chains maximum rolls up to the casting modifier', () => {
  const b = startBattle(origin, combatStats(sheet('Sorcerer', 'Sorcerous Burst')), [at(3)], () => true,
    sides => sides === 8 ? 8 : roll(sides));
  const result = b.attack(b.crabs[0], slot(b, 'Sorcerous Burst'), 'thunder')!;
  assert.equal(result.spell?.damage, 'thunder');
  assert.equal(result.damage, 40);
});

test('cover improves Dexterity saves, except Sacred Flame, and total cover blocks all direct casting', () => {
  for (const [job, name, bonus] of [
    ['Wizard', 'Acid Splash', 5], ['Cleric', 'Sacred Flame', 0], ['Bard', 'Vicious Mockery', 0],
  ] as const) {
    const stats = combatStats(sheet(job, name));
    const b = startBattle(origin, stats, [at(3)], () => true, roll, undefined, [{ ...at(2), kind: 'barrel' }]);
    const result = b.attack(b.crabs[0], slot(b, name))!;
    assert.equal(result.cover, bonus);
    assert.equal(result.hit, !bonus);
    const blocked = startBattle(origin, stats, [at(3)], () => true, roll, undefined, [{ ...at(2), kind: 'pillar' }]);
    assert.deepEqual(blocked.targets(slot(blocked, name)), []);
  }
});

test('adjacent enemies penalize ranged spell attacks but not melee spells or saves', () => {
  for (const name of ['Fire Bolt', 'Shocking Grasp', 'Acid Splash']) {
    const rolls = [10, 10, 18, 1];
    const b = startBattle(origin, combatStats(sheet('Wizard', name)), [at(1)], () => true,
      sides => sides === 20 ? rolls.shift()! : 1);
    const result = b.attack(b.crabs[0], slot(b, name))!;
    assert.deepEqual(result.checks, name === 'Fire Bolt' ? [18, 1] : [18]);
  }
});
