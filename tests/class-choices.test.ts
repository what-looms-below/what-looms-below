import { equipmentGuide, skillGuide } from '../src/class-guide.ts';
import { classCantripCount, classSpellcasting, invocations, masteryCount, spellsInSpellbook, tomeSpellsAvailable } from '../src/class-choices.ts';
import { classes, hitPoints } from '../src/rules.ts';
import { wizardMarkup } from '../src/wizard-view.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const view = { data: new FormData(), step: 5, steps: ['General', 'Species', 'Class', 'Origin', 'Abilities', 'Level 1 choices'], ancestry: 'Dwarf' as const, background: 'Soldier' as const, order: 'Warden', humanFeat: 'Skilled', method: 'Standard array', magicList: 'Cleric' as const };

test('all twelve classes have starting hit points, equipment, and an outfit in the builder', () => {
  assert.equal(Object.keys(classes).length, 12);
  for (const characterClass of Object.keys(classes) as (keyof typeof classes)[]) {
    const html = wizardMarkup({ ...view, characterClass });
    assert.match(html, /name="classEquipment"/);
    assert.match(html, /name="classSkill0"/);
    assert.equal(hitPoints(characterClass, 12, 'Human'), classes[characterClass].hitDie + 1);
  }
});

test('new classes render only their eligible weapon mastery and spell choices', () => {
  for (const characterClass of ['Bard', 'Cleric', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'] as const) {
    const page = wizardMarkup({ ...view, characterClass }).split('data-step="5"')[1].split('id="errors"')[0];
    const casting = classSpellcasting[characterClass];
    assert.equal((page.match(/name="mastery\d"/g) ?? []).length, masteryCount(characterClass), characterClass);
    assert.equal((page.match(/name="classCantrip\d"/g) ?? []).length, casting?.cantripCount ?? 0, characterClass);
    assert.equal((page.match(/name="classSpell\d"/g) ?? []).length, casting?.preparedCount ?? 0, characterClass);
  }
});

test('Cleric order and Warlock invocation control dependent choices', () => {
  const data = new FormData();
  data.set('divineOrder', 'Thaumaturge');
  const cleric = wizardMarkup({ ...view, data, characterClass: 'Cleric' });
  assert.equal(classCantripCount('Cleric', 'Thaumaturge'), 4);
  assert.match(cleric, /name="classCantrip3"/);
  assert.deepEqual(invocations, ['Armor of Shadows', 'Eldritch Mind', 'Pact of the Blade', 'Pact of the Chain', 'Pact of the Tome']);
  data.set('invocation', 'Pact of the Tome');
  const warlock = wizardMarkup({ ...view, data, characterClass: 'Warlock' });
  assert.equal((warlock.match(/name="tomeCantrip\d"/g) ?? []).length, 3);
  assert.equal((warlock.match(/name="tomeRitual\d"/g) ?? []).length, 2);
  data.set('invocation', 'Eldritch Mind');
  assert.doesNotMatch(wizardMarkup({ ...view, data, characterClass: 'Warlock' }), /name="tomeCantrip0"/);
});

test('Wizard chooses six spells for their book and four to prepare', () => {
  const html = wizardMarkup({ ...view, characterClass: 'Wizard' });
  assert.equal((html.match(/name="spellbook\d"/g) ?? []).length, 6);
  assert.equal((html.match(/name="classSpell\d"/g) ?? []).length, 4);
});

test('Bard instrument equipment choice appears only with equipment option A', () => {
  const data = new FormData();
  data.set('classEquipment', 'B: 90 GP');
  assert.doesNotMatch(wizardMarkup({ ...view, data, characterClass: 'Bard' }), /name="bardInstrument"/);
  data.set('classEquipment', 'A: Leather Armor');
  assert.match(wizardMarkup({ ...view, data, characterClass: 'Bard' }), /name="bardInstrument"/);
});


test('spellbook and Book of Shadows reject ineligible spell choices', () => {
  assert.equal(spellsInSpellbook(['Shield', 'Sleep'], ['Shield', 'Sleep', 'Magic Missile']), true);
  assert.equal(spellsInSpellbook(['Shield', 'Sleep'], ['Shield', 'Magic Missile']), false);
  assert.equal(tomeSpellsAvailable(['Guidance', 'Light'], ['Eldritch Blast']), true);
  assert.equal(tomeSpellsAvailable(['Guidance', 'Light'], ['Guidance', 'Eldritch Blast']), false);
});

test('each class skill explains its use and proficiency bonus with an example', () => {
  for (const job of Object.values(classes)) {
    for (const name of job.skills) {
      const [story, rule] = skillGuide(name);
      assert.notEqual(story, skillGuide('')[0]);
      assert.ok(rule.includes('(' + name + ')'));
      assert.match(rule, /\+2/);
    }
  }
});

test('equipment comparisons retain exact saved values and distinguish Fighter loadouts', () => {
  for (const characterClass of Object.keys(classes) as (keyof typeof classes)[]) {
    const job = classes[characterClass];
    const data = new FormData();
    for (const [index, contents] of job.equipment.entries()) {
      const value = String.fromCharCode(65 + index) + ': ' + contents;
      data.set('classEquipment', value);
      const html = wizardMarkup({ ...view, step: 2, data, characterClass });
      assert.ok(html.includes('name="classEquipment" value="' + value + '" required checked'));
      assert.equal(html.match(/required checked/g)?.length, 1);
      const [title, flavor, effect] = equipmentGuide(characterClass, index);
      assert.ok(html.includes(flavor) && html.includes(effect));
      assert.equal(title === 'Gold only', index === job.equipment.length - 1);
    }
  }
  assert.match(equipmentGuide('Fighter', 0)[2], /greatsword/);
  assert.match(equipmentGuide('Fighter', 1)[2], /longbow/);
});
