import test from 'node:test';
import assert from 'node:assert/strict';
import { updateChoices } from '../src/choice-groups.ts';

function choice(name: string, value: string) {
  return { name, value, options: ['', 'First', 'Second', 'Third'].map(value => ({ value, disabled: false })) };
}

test('repeated choices reserve values in both directions and release them on edit', () => {
  const first = choice('classSkill0', 'First');
  const second = choice('classSkill1', 'Second');
  const third = choice('classSkill2', '');
  const group = [first, second, third];
  updateChoices(group);
  assert.deepEqual(group.map(select => select.options.filter(option => option.disabled).map(option => option.value)),
    [['Second'], ['First'], ['First', 'Second']]);
  first.value = 'Third';
  second.value = '';
  updateChoices(group);
  assert.deepEqual(third.options.map(option => option.disabled), [false, false, false, true]);
});

test('shared proficiencies, languages and ability bonuses exclude earlier choices', () => {
  for (const [a, b] of [['humanSkill', 'skilled0'], ['skilled1', 'classSkill0'], ['language0', 'rogueLanguage'], ['bonus2', 'bonus1']]) {
    const next = choice(b, '');
    updateChoices([choice(a, 'First'), next]);
    assert.ok(next.options[1].disabled);
  }
});

test('related but independent choices can reuse the same value', () => {
  for (const [a, b] of [['spellbook0', 'classSpell0'], ['classTool0', 'bardInstrument'], ['classSkill0', 'expertise0'], ['swap0', 'swap1']]) {
    const next = choice(b, '');
    updateChoices([choice(a, 'First'), next]);
    assert.ok(!next.options[1].disabled);
  }
});

function trainingChoice(name: string,value = '') {
  return { name,value,options:['','Arcana','History','Stealth','Perception','Thieves’ Tools','Herbalism Kit']
    .map(value => ({ value,disabled:false })) };
}

test('fixed background and class proficiencies disable options and clear conflicting defaults', () => {
  const skill = trainingChoice('humanSkill','Arcana');
  const tool = trainingChoice('skilled0','Herbalism Kit');
  const job = trainingChoice('classSkill0','History');
  const group = [skill,tool,job];
  updateChoices(group,{background:'Sage',characterClass:'Druid'});
  for (const select of group) {
    assert.equal(select.value,'');
    assert.deepEqual(select.options.filter(o => o.disabled).map(o => o.value),['Arcana','History','Herbalism Kit']);
  }
  updateChoices(group,{background:'Criminal',characterClass:'Rogue'});
  assert.equal(skill.options[1].disabled,false);
  assert.ok(tool.options[5].disabled);
});

test('editing species takes priority over a draft class choice and leaves expertise independent', () => {
  const elf = trainingChoice('elfSkill');
  const job = trainingChoice('classSkill0','Perception');
  const expertise = trainingChoice('expertise0','Perception');
  const sync = () => updateChoices([job,elf,expertise],{background:'Soldier',characterClass:'Rogue'});
  sync();
  assert.ok(!elf.options[4].disabled);
  elf.value = 'Perception';
  sync();
  assert.equal(job.value,'');
  assert.ok(job.options[4].disabled);
  assert.equal(expertise.value,'Perception');
  assert.ok(!expertise.options[4].disabled);
});
