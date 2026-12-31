import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialCharacterChoices } from '../src/defaults.ts';
import { commitChoice, opening } from '../src/opening.ts';
import { guide } from '../src/origin-guide.ts';
import { species, classes, backgrounds, type CharacterClass, type Background } from '../src/rules.ts';

test('the oracle asks only for a name before the three grids', () => {
  const prompt = opening('name', 'Human', 'Fighter', 'Soldier');
  assert.match(prompt, /What is your name/);
  assert.doesNotMatch(prompt, /data-option|<select|alignment/);
  for (const [stage, names] of [
    ['species', species], ['class', Object.keys(classes)], ['background', Object.keys(backgrounds)],
  ] as const) {
    const grid = opening(stage, 'Human', 'Fighter', 'Soldier');
    assert.equal(grid.includes('id="gallery-motion"'), stage === 'background');
    const cards = grid.split('data-option="').slice(1);
    assert.deepEqual(cards.map(card => card.split('"')[0]).sort(), [...names].sort());
    for (const card of cards) assert.equal(card.match(/<canvas width="64" height="72">/g)?.length, 3);
  }
});

test('each option has island lore and distinct narrative and mechanical descriptions', () => {
  for (const entry of [
    ...species.map(guide.species),
    ...(Object.keys(classes) as CharacterClass[]).map(guide.class),
    ...(Object.keys(backgrounds) as Background[]).map(guide.background),
  ]) {
    assert.match(entry.lore, /Tewse/);
    assert.ok(entry.traits.length);
    for (const [title, flavor, effect] of entry.traits) {
      assert.ok(title && flavor && effect);
      assert.notEqual(flavor, effect);
    }
  }
  const dwarf = guide.species('Dwarf');
  assert.equal(dwarf.traits.length, 4);
  assert.match(dwarf.traits[0][2], /24 squares/);
});

test('confirming the same choice preserves details and changing one clears only dependent choices', () => {
  const draft = initialCharacterChoices();
  commitChoice(draft, 'class', 'Fighter');
  assert.equal(draft.get('classSkill0'), 'Perception');
  draft.set('primaryColor', '#123456');
  commitChoice(draft, 'class', 'Wizard');
  assert.equal(draft.get('primaryColor'), '#123456');
  assert.equal(draft.get('classSkill0'), null);
  assert.equal(draft.get('class'), 'Wizard');
  assert.equal(draft.get('humanSkill'), 'Arcana');
  commitChoice(draft, 'species', 'Dwarf');
  assert.equal(draft.get('humanSkill'), null);
  assert.equal(draft.get('gamingSet'), 'Dice Set');
  commitChoice(draft, 'background', 'Sage');
  assert.equal(draft.get('gamingSet'), null);
  assert.equal(draft.get('bonus2'), null);
});
