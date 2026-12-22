import { backgrounds, classes } from './rules.ts';

/** A complete, editable starting character for the initial wizard only. */
export function initialCharacterChoices(): FormData {
  const choices = new FormData();
  const defaults: Record<string, string> = {
    name: 'The intrepid hero', alignment: 'Neutral Good',
    species: 'Human', size: 'Medium', humanSkill: 'Arcana', humanFeat: 'Skilled',
    skilled0: 'Deception', skilled1: 'Medicine', skilled2: 'Stealth',
    class: 'Fighter', classSkill0: 'Perception', classSkill1: 'History',
    classEquipment: `A: ${classes.Fighter.equipment[0]}`,
    background: 'Soldier', gamingSet: 'Dice Set',
    backgroundEquipment: `A: ${backgrounds.Soldier.equipment}`,
    language0: 'Dwarvish', language1: 'Elvish',
    method: 'Standard array', bonusMode: '+2 and +1', bonus2: 'Strength', bonus1: 'Dexterity',
    fightingStyle: 'Defense', mastery0: 'Greatsword', mastery1: 'Flail', mastery2: 'Javelin',
    gender: 'Neutral', hairStyle: 'Short', beardStyle: 'None', headwear: 'None', eyewear: 'None',
  };
  for (const [name, value] of Object.entries(defaults)) choices.set(name, value);
  return choices;
}
