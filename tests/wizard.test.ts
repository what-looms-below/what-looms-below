import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wizardMarkup } from '../src/wizard-view.ts';

const view = {
  data: new FormData(), step: 1,
  steps: ['General', 'Species', 'Class', 'Origin', 'Abilities', 'Level 1 choices'],
  characterClass: 'Fighter' as const, ancestry: 'Dwarf' as const, background: 'Soldier' as const,
  order: 'Warden', humanFeat: 'Skilled', method: 'Standard array', magicList: 'Cleric' as const,
};

test('wizard displays one topic at a time in the requested order', () => {
  const html = wizardMarkup(view);
  const pages = [...html.matchAll(/<section class="wizard-page" data-step="(\d)"([^>]*)>/g)];
  assert.deepEqual(pages.map(page => Number(page[1])), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(pages.filter(page => !page[2].includes('hidden')).map(page => Number(page[1])), [1]);
  assert.doesNotMatch(html, /name="gender"/);
  assert.match(html, /id="face-sprite" width="80" height="80"/);
  assert.match(html, /name="skinDye"/);
  assert.doesNotMatch(html, /name="hairStyle"/);
  assert.doesNotMatch(html, /name="beardStyle"/);
  assert.match(html, /name="primaryColor" value="#526984"/);
  assert.match(html, /name="secondaryColor" value="#afc5c6"/);
  assert.doesNotMatch(html, /name="headwear"/);
  assert.doesNotMatch(html, /name="eyewear"/);
  assert.doesNotMatch(html, /name="beardColor"/);
  assert.match(html, /id="overworld-sprite" width="64" height="72"/);
  assert.deepEqual([...html.matchAll(/<canvas id="([^"]+)"/g)].map(match => match[1]), ['overworld-sprite', 'face-sprite']);
});

test('class proficiencies are on the class page, separate from level-one choices', () => {
  const html = wizardMarkup(view);
  const classPage = html.split('data-step="2"')[1].split('data-step="3"')[0];
  const levelPage = html.split('data-step="5"')[1].split('id="errors"')[0];
  assert.match(classPage, /name="classSkill0"/);
  assert.doesNotMatch(levelPage, /name="classSkill0"/);
  assert.match(levelPage, /name="fightingStyle"/);
  assert.match(levelPage, /name="mastery0"/);
});

test('general step owns the main choices while later steps hold detailed options', () => {
  const html = wizardMarkup({ ...view, ancestry: 'Elf', characterClass: 'Druid', background: 'Acolyte' });
  const generalPage = html.split('data-step="0"')[1].split('data-step="1"')[0];
  const speciesPage = html.split('data-step="1"')[1].split('data-step="2"')[0];
  const classPage = html.split('data-step="2"')[1].split('data-step="3"')[0];
  const originPage = html.split('data-step="3"')[1].split('data-step="4"')[0];
  for (const name of ['species', 'class', 'background']) {
    assert.match(generalPage, new RegExp(`name="${name}"`));
    assert.equal([...html.matchAll(new RegExp(`name="${name}"`, 'g'))].length, 1);
  }
  assert.match(generalPage, /Elf/);
  assert.match(generalPage, /Druid/);
  assert.match(generalPage, /Acolyte/);
  assert.doesNotMatch(generalPage, /alignment|<select/);
  assert.match(speciesPage, /name="lineage"/);
  assert.match(classPage, /name="classSkill0"/);
  assert.match(originPage, /name="backgroundEquipment"/);
});

test('species and class choices render their dependent fields', () => {
  const elf = wizardMarkup({ ...view, ancestry: 'Elf', data: (() => { const data = new FormData(); data.set('lineage', 'High Elf'); return data; })() });
  assert.match(elf, /name="highElfCantrip"/);
  assert.doesNotMatch(elf, /Elf . Fighter/);
  assert.match(elf, /data-face="5"/);
  const druid = wizardMarkup({ ...view, characterClass: 'Druid', order: 'Magician' });
  assert.match(druid, /name="druidCantrip2"/);
  assert.doesNotMatch(druid, /name="mastery0"/);
});

test('background details explain abilities, feat and proficiencies for each origin', () => {
  for (const [background, ability, feat, proficiency] of [
    ['Acolyte', 'Intelligence, Wisdom, Charisma', 'Magic Initiate (Cleric)', 'Insight and Religion'],
    ['Criminal', 'Dexterity, Constitution, Intelligence', 'Alert', 'Sleight of Hand and Stealth'],
    ['Sage', 'Constitution, Intelligence, Wisdom', 'Magic Initiate (Wizard)', 'Arcana and History'],
    ['Soldier', 'Strength, Dexterity, Constitution', 'Savage Attacker', 'Athletics and Intimidation'],
  ] as const) {
    const html = wizardMarkup({ ...view, step: 3, background });
    assert.ok(html.includes(ability));
    assert.ok(html.includes(feat));
    assert.ok(html.includes(proficiency));
    assert.match(html, /Tool proficiency/);
    assert.match(html, /Origin feat/);
  }
});

test('point-buy tracker appears only when that score method is selected', () => {
  assert.match(wizardMarkup({ ...view, step: 4, method: 'Point buy' }), /id="point-buy-tracker"/);
  assert.doesNotMatch(wizardMarkup({ ...view, step: 4, method: 'Standard array' }), /id="point-buy-tracker"/);
});

test('ability step identifies the selected background and its eligible scores', () => {
  for (const [background, expected] of [
    ['Acolyte', 'Intelligence, Wisdom, Charisma'],
    ['Criminal', 'Dexterity, Constitution, Intelligence'],
    ['Sage', 'Constitution, Intelligence, Wisdom'],
    ['Soldier', 'Strength, Dexterity, Constitution'],
  ] as const) {
    const html = wizardMarkup({ ...view, step: 4, background });
    const abilitiesPage = html.split('data-step="4"')[1].split('data-step="5"')[0];
    assert.ok(abilitiesPage.includes(`${background} background:`));
    assert.ok(abilitiesPage.includes(`You can increase ${expected}.`));
  }
});

test('rolled scores show the actual kept dice and one dropped die', () => {
  const data = new FormData();
  data.set('dice0', '6,2,2,5');
  const html = wizardMarkup({ ...view, data, step: 4, method: 'Rolled scores' });
  assert.match(html, /Strength: rolled 6, 2, 2, 5; dropped 2; total 13/);
  assert.match(html, /name="score0" required readonly value="13"/);
  assert.match(html, /name="dice0" value="6,2,2,5"/);
  assert.match(html, /data-swap="0"/);
});

test('the fixed roster previews expressions and removes facial controls for all species', () => {
  const html = wizardMarkup(view);
  assert.doesNotMatch(html, /name="eyeColor"/);
  assert.doesNotMatch(html, /name="hornShape"/);
  assert.doesNotMatch(html, /walk-toggle|data-direction|next-frame|Sprite credits|Steel plate and tabard/);
  assert.match(html, /id="expression".*Happy.*Embarrassed.*Angry/);
  for (const key of ['skinDye','hairDye']) assert.ok(html.includes('name="' + key + '"'));
  for (const ancestry of ['Dragonborn', 'Tiefling'] as const) {
    assert.doesNotMatch(wizardMarkup({ ...view, ancestry }), /hornShape|fit-grip|eyesType|mouthType|earsType|browsType/);
  }
});


test('Barbarian offers two melee weapon masteries', () => {
  const html = wizardMarkup({ ...view, characterClass: 'Barbarian' });
  const levelPage = html.split('data-step="5"')[1].split('id="errors"')[0];
  assert.match(levelPage, /name="mastery0"/);
  assert.match(levelPage, /name="mastery1"/);
  assert.doesNotMatch(levelPage, /name="mastery2"/);
  assert.match(levelPage, /Greataxe/);
  assert.doesNotMatch(levelPage, /Longbow|Blowgun/);
});

test('species decisions precede the visual editor and have no size field', () => {
  for (const [humanFeat, field] of [['Skilled', 'skilled2'], ['Magic Initiate', 'humanMagicSpell']]) {
    const html = wizardMarkup({ ...view, ancestry: 'Human', humanFeat });
    assert.doesNotMatch(html, /name="size"/);
    assert.ok(html.includes('name="' + field + '"'));
    assert.ok(html.indexOf('name="' + field + '"') < html.indexOf('class="designer"'));
  }
  const data = new FormData();
  data.set('lineage', 'Wood Elf');
  const html = wizardMarkup({ ...view, ancestry: 'Elf', data });
  assert.match(html, /Automatic · Wood Elf/);
  assert.match(html, /Speed 7 squares/);
  assert.match(html, /Druidcraft/);
});

test('the five illustrated choices keep the selected identity when revisiting species', () => {
  const data = new FormData();
  data.set('face','5');
  const html = wizardMarkup({...view,data});
  assert.equal(html.match(/name="face"/g)?.length,5);
  assert.match(html,/name="face" value="5" checked/);
  assert.equal(html.match(/data-face=/g)?.length,5);
  assert.match(wizardMarkup(view),/name="face" value="2" checked/);
});

test('old gender choices open on the corresponding face without a gender field', () => {
  const data = new FormData();
  data.set('gender','Female');
  assert.match(wizardMarkup({...view,data}),/name="face" value="3" checked/);
  data.set('face','4');
  assert.match(wizardMarkup({...view,data}),/name="face" value="4" checked/);
});
