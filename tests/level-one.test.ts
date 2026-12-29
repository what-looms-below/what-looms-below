import test from 'node:test';
import assert from 'node:assert/strict';
import { classes, type CharacterClass } from '../src/rules.ts';
import { combatStats, type Sheet } from '../src/icarel/equipment.ts';
import { concentrationDC, spellChoices } from '../src/icarel/level-one.ts';
import { startBattle, startPartyBattle } from '../src/icarel/battle.ts';

function sheet(job: CharacterClass, ...names: string[]): Sheet {
  return { class: job, species: 'Human', background: 'Criminal', proficiencyBonus: 2,
    hitPoints: 10, speed: 30,
    scores: { Strength: 12, Constitution: 12, Dexterity: 14, Wisdom: 16, Intelligence: 16, Charisma: 18 },
    choices: { classEquipment: classes[job].equipment[0],
      ...Object.fromEntries(names.map((name, i) => [spellChoices(job).prefix + i, name])) } };
}
const at = (x: number) => ({ x, y: 0 });
function fight(character: Sheet, rolls: number[] = [], enemy = 1) {
  return startBattle(at(0), combatStats(character), [at(enemy)], () => true,
    sides => rolls.shift() ?? (sides === 20 ? 10 : 1));
}

test('only legal prepared combat spells, with separate free casts and slot budgets', () => {
  const wizard = sheet('Wizard', 'Magic Missile', 'Identify', 'Healing Word', 'Magic Missile');
  wizard.background = 'Acolyte';
  Object.assign(wizard.choices, { backgroundMagicSpell: 'Healing Word', backgroundMagicAbility: 'Wisdom' });
  assert.deepEqual(combatStats(wizard).spells?.map(s => [s.name, s.free]), [['Magic Missile', 0], ['Healing Word', 1]]);
  assert.equal(fight(sheet('Warlock', 'Hex')).hero.slots, 1);
  assert.equal(fight(sheet('Fighter')).hero.slots, 0);
  assert.equal(fight(sheet('Ranger')).hero.spells[0].free, 2);
  assert.equal(fight(sheet('Sorcerer')).hero.stats.conSave, 3);
});

test('one slot per turn, separate bonus actions, replacement and cancellation of concentration', () => {
  const b = fight(sheet('Cleric', 'Shield of Faith', 'Bless'));
  const [shield, bless] = b.hero.spells;
  const ac = b.hero.armorClass;
  assert.ok(b.cast(shield, [b.hero]));
  assert.equal(b.hero.armorClass, ac + 2);
  assert.equal(b.action, undefined);
  assert.equal(b.bonusAction, 'magic');
  assert.equal(b.cast(bless, [b.hero]), undefined);
  assert.ok(b.dash());
  b.endTurn(); b.endTurn();
  assert.ok(b.cast(bless, [b.hero]));
  assert.equal(b.hero.armorClass, ac);
  assert.equal(b.hero.slots, 0);
  assert.equal(b.effects.focus(b.hero)?.spell, bless);
  assert.ok(b.effects.stop(b.hero));
  assert.equal(b.effects.active(b.hero, 'Bless'), undefined);
  b.endTurn(); b.endTurn();
  assert.equal(b.cast(shield, [b.hero]), undefined);
});

test('concentration DC rounds down, with a floor and cap, and actual damage checks Constitution', () => {
  assert.deepEqual([1, 21, 25, 100].map(concentrationDC), [10, 10, 12, 30]);
  for (const save of [8, 9]) {
    const b = fight(sheet('Cleric', 'Shield of Faith'), [16, 5, 20, 4, 4, save]);
    b.cast(b.hero.spells[0], [b.hero]);
    b.endTurn();
    assert.equal(b.attack(b.hero)?.damage, 6);
    assert.equal(!!b.effects.focus(b.hero), save === 9);
    assert.match(b.effects.messages.flat().join(''), /DC 10 Concentration/);
  }
});

test('temporary HP absorb damage but do not prevent concentration checks', () => {
  const b = fight(sheet('Wizard', 'False Life', 'Expeditious Retreat'), [16, 5, 4, 4, 18, 4, 1]);
  b.cast(b.hero.spells[0], [b.hero]);
  b.endTurn(); b.endTurn();
  b.cast(b.hero.spells[1], [b.hero]);
  assert.equal(b.remaining, 60);
  b.endTurn();
  b.attack(b.hero);
  assert.equal(b.hero.hp, 10);
  assert.equal(b.hero.tempHp, 10);
  assert.equal(b.effects.focus(b.hero), undefined);
});

test('healing a dying ally clears saves, restores Speed and leaves them prone', () => {
  const stats = combatStats(sheet('Cleric', 'Healing Word'));
  const rolls = [10, 9, 18, 19, 4, 2, 2];
  const b = startPartyBattle([{ name: 'Medic', stats, position: at(0) },
    { name: 'Ally', stats: { ...stats, hitPoints: 2 }, position: at(1) }], [at(2)], () => true, () => rolls.shift()!);
  const ally = b.heroes[1];
  b.attack(ally);
  b.endTurn();
  assert.ok(b.dying(ally));
  assert.ok(b.cast(b.hero.spells[0], [ally]));
  assert.equal(ally.hp, 2);
  assert.equal(ally.speed, 30);
  assert.ok(ally.prone);
  assert.equal(b.dying(ally), false);
});

test('total cover or invalid targets spend nothing, missiles may be split', () => {
  const b = startBattle(at(0), combatStats(sheet('Wizard', 'Magic Missile')), [at(2), at(4), at(-3)],
    () => true, sides => sides === 20 ? 10 : 1, undefined, [{ ...at(3), kind: 'pillar' }]);
  const [a, blocked, c] = b.crabs;
  const spell = b.hero.spells[0];
  assert.equal(b.cast(spell, [a, blocked]), undefined);
  assert.equal(b.hero.slots, 2);
  assert.equal(b.action, undefined);
  assert.ok(b.cast(spell, [a, a, c]));
  assert.deepEqual([a.hp, blocked.hp, c.hp], [1, 5, 3]);
});

test('Entangle restrains, changes terrain and ends when focus is dropped', () => {
  const b = fight(sheet('Druid', 'Entangle'), [], 4);
  const crab = b.crabs[0];
  b.cast(b.hero.spells[0], [crab]);
  assert.equal(crab.speed, 0);
  assert.ok(b.difficult(at(3)));
  b.effects.stop(b.hero);
  assert.equal(crab.speed, 15);
  assert.equal(b.difficult(at(3)), false);
});

test('Shield consumes a reaction only on a blockable hit and expires at the next turn', () => {
  const b = fight(sheet('Wizard', 'Shield'), [16, 5, 13, 4]);
  const ac = b.hero.armorClass;
  assert.ok(b.cast(b.hero.spells[0], [b.hero]));
  assert.equal(b.hero.slots, 2);
  b.endTurn();
  assert.equal(b.attack(b.hero)?.hit, false);
  assert.equal(b.hero.slots, 1);
  assert.equal(b.hero.armorClass, ac + 5);
  assert.equal(b.hero.hp, 10);
  assert.equal(b.hero.reactionReady, false);
  b.endTurn();
  assert.equal(b.hero.armorClass, ac);
});

test('Divine Smite waits for a melee hit, spending the bonus action on hit only', () => {
  for (const die of [1, 18]) {
    const b = fight(sheet('Paladin', 'Divine Smite'), [16, 5, die]);
    b.cast(b.hero.spells[0], [b.hero]);
    const hit = b.attack(b.crabs[0])!;
    assert.equal(hit.hit, die === 18);
    assert.equal(b.hero.slots, hit.hit ? 1 : 2);
    assert.equal(b.bonusAction, hit.hit ? 'magic' : undefined);
  }
});

test('Bless ends at the start of the caster’s turn after ten rounds', () => {
  const b = fight(sheet('Cleric', 'Bless'));
  b.cast(b.hero.spells[0], [b.hero]);
  for (let i = 0; i < 19; i++) b.endTurn();
  assert.ok(b.effects.focus(b.hero));
  b.endTurn();
  assert.equal(b.effects.focus(b.hero), undefined);
});

test('Jump spends 10 feet once per turn and cannot pass through a stone pillar', () => {
  const b = startBattle(at(0), combatStats(sheet('Wizard', 'Jump')), [at(8)], () => true,
    () => 10, undefined, [{ ...at(-2), kind: 'pillar' }]);
  assert.ok(b.cast(b.hero.spells[0], [b.hero]));
  assert.ok(b.toggleJump());
  assert.deepEqual(b.pathTo(at(-5)), []);
  assert.deepEqual(b.pathTo(at(6)), [at(6)]);
  assert.ok(b.move(at(6)));
  assert.equal(b.remaining, 20);
  assert.equal(b.toggleJump(), false);
});

test('Goodberry creates ten berries and eating one uses a bonus action', () => {
  const b = fight(sheet('Druid', 'Goodberry'));
  b.hero.hp = 5;
  assert.ok(b.cast(b.hero.spells[0], [b.hero]));
  assert.ok(b.eatBerry());
  assert.equal(b.hero.hp, 6);
  assert.equal(b.hero.berries, 9);
  assert.equal(b.eatBerry(), false);
});

test('a Hunter mark transfers after a kill without costing a second free cast', () => {
  const b = startBattle(at(0), combatStats(sheet('Ranger')), [at(1), at(-1)], () => true,
    sides => sides === 20 ? 16 : sides);
  const mark = b.hero.spells[0];
  const [first, second] = b.crabs;
  b.cast(mark, [first]);
  assert.ok(b.attack(first)?.knockedOut);
  b.endTurn(); b.endTurn();
  assert.ok(b.cast(mark, [second]));
  assert.equal(mark.free, 1);
  assert.equal(b.hero.slots, 2);
  assert.ok(b.effects.marked(b.hero, second));
});

test('knockout immediately ends concentration without another saving throw', () => {
  const b = fight(sheet('Cleric', 'Shield of Faith'), [16, 5, 20, 4, 4]);
  b.hero.hp = 3;
  b.cast(b.hero.spells[0], [b.hero]);
  b.endTurn();
  b.attack(b.hero);
  assert.ok(b.dying(b.hero));
  assert.equal(b.effects.focus(b.hero), undefined);
  assert.equal(b.hero.speed, 0);
});

test('Sleep skips enemy turns, and a damaging hit wakes the creature', () => {
  const b = fight(sheet('Wizard', 'Sleep'), [16, 5, 1, 1], 3);
  const target = b.crabs[0];
  b.cast(b.hero.spells[0], [target]);
  b.endTurn();
  assert.equal(b.active, b.hero);
  assert.ok(b.effects.asleep(target));
  b.effects.damage(target, 1, 0);
  assert.equal(b.effects.incapacitated(target), false);
  assert.equal(b.effects.focus(b.hero), undefined);
});

test('Fog Cloud blocks sight across the entire cloud, even outside both edges', () => {
  const b = startBattle(at(0), combatStats(sheet('Druid', 'Fog Cloud')), [{x: 6, y: 1}, at(13)], () => true, () => 10);
  b.cast(b.hero.spells[0], [b.crabs[0]]);
  assert.ok(!b.canSee(b.hero, b.crabs[1]));
  b.effects.stop(b.hero);
  assert.ok(b.canSee(b.hero, b.crabs[1]));
});

test('every selectable class spell has a usable target and a cast path', () => {
  const tested = new Set<string>();
  for (const job of Object.keys(classes) as CharacterClass[]) {
    for (const spellName of spellChoices(job).names) {
      const b = fight(sheet(job, spellName));
      b.hero.hp--;
      const spell = b.hero.spells[0];
      assert.equal(spell.name, spellName);
      const target = b.spellTargets(spell)[0];
      assert.ok(target, job + ' ' + spellName);
      assert.ok(b.cast(spell, [target]), spellName);
      assert.ok(b.action || b.bonusAction || b.hero.armed);
      tested.add(spellName);
    }
  }
  assert.ok(tested.size >= 38);
});

test('Hellish Rebuke killing the current attacker advances to a living participant', () => {
  const b = fight(sheet('Warlock', 'Hellish Rebuke'), [16, 5, 18, 4, 1, 10, 10]);
  b.cast(b.hero.spells[0], [b.hero]);
  b.endTurn();
  b.attack(b.hero);
  assert.equal(b.hero.slots, 0);
  assert.equal(b.hero.hp, 8);
  assert.ok(b.finished && !b.defeated);
});

test('a spell attack consumes Help and rolls with advantage', () => {
  const stats = combatStats(sheet('Cleric', 'Guiding Bolt'));
  const rolls = [16, 15, 5, 1, 16, 1, 1, 1, 1];
  const b = startPartyBattle([{ name: 'Helper', stats, position: at(1) }, { name: 'Caster', stats, position: at(-1) }],
    [at(2)], () => true, () => rolls.shift()!);
  const target = b.crabs[0];
  assert.ok(b.help(target));
  b.endTurn();
  b.cast(b.heroes[1].spells[0], [target]);
  assert.equal(target.hp, 1);
  assert.deepEqual(b.helpers(target), []);
  assert.ok(b.effects.active(target, 'Guiding Bolt'));
});
