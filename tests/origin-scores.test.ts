import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backgroundGuide, gamingSets } from '../src/background-guide.ts';
import { hasLevelOneChoices } from '../src/class-choices.ts';
import { initialCharacterChoices } from '../src/defaults.ts';
import { backgrounds, classes, languages, spells, type CharacterClass } from '../src/rules.ts';
import { backgroundIncrease, scoreGuide } from '../src/score-guide.ts';
import { wizardMarkup } from '../src/wizard-view.ts';

const view = {
  data: initialCharacterChoices(), step: 4, ancestry: 'Human' as const, characterClass: 'Monk' as const,
  steps: ['General', 'Species', 'Class', 'Origin', 'Abilities', 'Level 1 choices'],
  background: 'Soldier' as const, order: 'Warden', humanFeat: 'Skilled', method: 'Standard array', magicList: 'Cleric' as const,
};

test('only classes with remaining decisions need a sixth page', () => {
  for (const job of Object.keys(classes) as CharacterClass[]) {
    const html = wizardMarkup({ ...view, characterClass: job });
    assert.equal(hasLevelOneChoices(job), job !== 'Monk');
    assert.equal(html.includes('data-step="5"'), job !== 'Monk');
    assert.equal(html.includes('data-goto="5"'), job !== 'Monk');
    assert.equal(html.includes('type="submit">Create character'), job === 'Monk');
  }
});

test('each language, gaming set and background spell has guidance', () => {
  for (const [field, values] of [
    ['language0', languages], ['gamingSet', gamingSets],
    ['backgroundMagicAbility', ['Intelligence', 'Wisdom', 'Charisma']],
    ['backgroundMagicCantrip1', [...spells.Cleric.cantrips, ...spells.Wizard.cantrips]],
    ['backgroundMagicSpell', [...spells.Cleric.level1, ...spells.Wizard.level1]],
  ] as const) {
    for (const value of values) {
      const [story, effect] = backgroundGuide(field, value);
      assert.ok(story && effect);
      assert.notEqual(story, backgroundGuide(field, '')[0], value);
    }
  }
});

test('each background offers its kit or 50 GP, independent of class gear', () => {
  for (const background of Object.keys(backgrounds) as (keyof typeof backgrounds)[]) {
    const data = initialCharacterChoices();
    data.set('backgroundEquipment', 'B: 50 GP');
    const page = wizardMarkup({ ...view, data, step: 3, background }).split('data-step="3"')[1].split('data-step="4"')[0];
    assert.ok(page.includes('A: ' + backgrounds[background].equipment));
    assert.match(page, /name="backgroundEquipment" value="B: 50 GP" required checked/);
    assert.equal(page.includes('name="gamingSet"'), background === 'Soldier');
    assert.equal(page.includes('name="backgroundMagicSpell"'), ['Acolyte', 'Sage'].includes(background));
  }
});

test('14 Intelligence gives +2 normally and +4 with proficiency', () => {
  const draft = initialCharacterChoices();
  draft.set('score3', '14');
  const html = scoreGuide(draft, 'Intelligence');
  assert.match(html, /14 · Modifier \+2/);
  for (const skill of ['History', 'Arcana']) assert.ok(html.includes(skill + ' <strong>+4'));
  for (const skill of ['Investigation', 'Nature', 'Religion']) assert.ok(html.includes(skill + ' <strong>+2'));
  draft.set('score3', '');
  assert.doesNotMatch(scoreGuide(draft, 'Intelligence'), /Modifier/);
});

test('preview includes both bonus modes, saves and starting HP', () => {
  const draft = initialCharacterChoices();
  draft.set('score0', '14');
  draft.set('score2', '13');
  assert.equal(backgroundIncrease('Strength', 'Soldier', draft), 2);
  assert.match(scoreGuide(draft, 'Strength'), /16 · Modifier \+3/);
  assert.match(scoreGuide(draft, 'Strength'), /Saving throw <strong>\+5/);
  draft.set('bonusMode', '+1 to all three');
  assert.equal(backgroundIncrease('Intelligence', 'Soldier', draft), 0);
  assert.match(scoreGuide(draft, 'Constitution'), /Starting HP <strong>12/);
});
