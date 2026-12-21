import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialCharacterChoices } from '../src/defaults.ts';
import { backgrounds, classes, skillOverlaps, validScores } from '../src/rules.ts';

test('new character defaults form a valid, non-overlapping Fighter', () => {
  const data = initialCharacterChoices();
  assert.equal(data.get('name'), 'The intrepid hero');
  assert.equal(data.get('alignment'), 'Neutral Good');
  assert.equal(data.get('class'), 'Fighter');
  assert.equal(data.get('background'), 'Soldier');
  assert.equal(data.get('classEquipment'), `A: ${classes.Fighter.equipment[0]}`);
  assert.equal(data.get('backgroundEquipment'), `A: ${backgrounds.Soldier.equipment}`);
  const skills = [...backgrounds.Soldier.skills, ...['classSkill0', 'classSkill1', 'humanSkill', 'skilled0', 'skilled1', 'skilled2'].map(key => String(data.get(key)))];
  assert.deepEqual(skillOverlaps(skills.map(skill => ({ skill, source: skill }))), []);
  assert.ok(validScores([15, 14, 13, 12, 10, 8], String(data.get('method'))));
  assert.notEqual(data.get('bonus1'), data.get('bonus2'));
  assert.equal(new Set(['mastery0', 'mastery1', 'mastery2'].map(key => data.get(key))).size, 3);
});

test('each new draft gets independent editable choices', () => {
  const first = initialCharacterChoices();
  first.set('name', 'A different hero');
  first.set('alignment', 'Chaotic Good');
  const second = initialCharacterChoices();
  assert.equal(first.get('name'), 'A different hero');
  assert.equal(second.get('name'), 'The intrepid hero');
  assert.equal(second.get('alignment'), 'Neutral Good');
});
