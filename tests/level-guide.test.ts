import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classSpellcasting, invocations, tomeCantrips, tomeRituals } from '../src/class-choices.ts';
import { fightingStyles, levelGuide, weaponMasteries } from '../src/level-guide.ts';
import { levelChoices } from '../src/level-view.ts';
import { languages, rareLanguages, skills, spells, weapons } from '../src/rules.ts';

const view = {
  step: 5, steps: [], order: 'Warden', background: 'Soldier' as const, ancestry: 'Dwarf' as const,
  humanFeat: 'Skilled', method: 'Standard array', magicList: 'Cleric' as const,
};

test('every selectable level 1 option has specific flavor and mechanics', () => {
  const magic = [...Object.values(classSpellcasting), spells.Druid];
  const options = {
    fightingStyle: fightingStyles, mastery0: weapons, expertise1: skills,
    order: ['Warden', 'Magician'], divineOrder: ['Protector', 'Thaumaturge'],
    rogueLanguage: [...languages, ...rareLanguages], invocation: invocations,
    classCantrip0: magic.flatMap(list => list.cantrips), classSpell0: magic.flatMap(list => list.level1),
    druidCantrip0: spells.Druid.cantrips, druidSpell0: spells.Druid.level1,
    spellbook0: spells.Wizard.level1, tomeCantrip0: tomeCantrips, tomeRitual0: tomeRituals,
  };
  for (const [field, values] of Object.entries(options)) {
    const prompt = levelGuide(field, '');
    for (const value of values) {
      const [story, rule] = levelGuide(field, value);
      assert.ok(story && rule && story !== rule, value);
      assert.notEqual(story, prompt[0], value);
      assert.notEqual(rule, prompt[1], value);
    }
  }
});

test('weapon captions retain the original value and explain the correct mastery', () => {
  const data = new FormData();
  data.set('mastery0', 'Greatsword');
  data.set('fightingStyle', 'Defense');
  const html = levelChoices({ ...view, data, characterClass: 'Fighter' });
  assert.match(html, /value="Greatsword">Greatsword · Graze/);
  assert.match(html, /Graze · When you miss/);
  assert.match(html, /\+1 Armor Class/);
  assert.equal(weaponMasteries.Flail, 'Sap');
  assert.equal(weaponMasteries.Javelin, 'Slow');
  assert.equal(new Set(Object.values(weaponMasteries)).size, 8);
});

test('Tome choices show ritual and cantrip details with the Warlock casting numbers', () => {
  const data = new FormData();
  data.set('invocation', 'Pact of the Tome');
  data.set('score5', '16');
  data.set('tomeCantrip0', 'Starry Wisp');
  data.set('tomeRitual0', 'Speak with Animals');
  const html = levelChoices({ ...view, data, characterClass: 'Warlock' });
  assert.match(html, /Spell attacks \+5 · Spell save DC 13/);
  assert.match(html, /1d8 radiant/);
  assert.match(html, /understand and speak with beasts/);
  assert.match(html, /10 extra minutes/);
});

test('Rogue Expertise offers trained skills and explains the doubled bonus', () => {
  const data = new FormData();
  data.set('classSkill0', 'Acrobatics');
  data.set('expertise0', 'Acrobatics');
  const html = levelChoices({ ...view, data, characterClass: 'Rogue' });
  assert.match(html, /add \+4 to Dexterity/);
  assert.match(html, /value="Athletics"/);
  assert.doesNotMatch(html, /value="History"/);
});
