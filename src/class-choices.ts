import { spells, type Ability, type CharacterClass } from './rules.ts';

interface SpellcastingChoices {
  ability: Ability;
  cantrips: readonly string[];
  level1: readonly string[];
  cantripCount: number;
  preparedCount: number;
}

// The level-one lists are the spells included in SRD 5.2.1.
export const classSpellcasting: Partial<Record<CharacterClass, SpellcastingChoices>> = {
  Bard: { ability: 'Charisma', cantripCount: 2, preparedCount: 4,
    cantrips: ['Dancing Lights', 'Light', 'Mage Hand', 'Mending', 'Message', 'Minor Illusion', 'Prestidigitation', 'Starry Wisp', 'True Strike', 'Vicious Mockery'],
    level1: ['Animal Friendship', 'Bane', 'Charm Person', 'Color Spray', 'Command', 'Comprehend Languages', 'Cure Wounds', 'Detect Magic', 'Disguise Self', 'Dissonant Whispers', 'Faerie Fire', 'Feather Fall', 'Healing Word', 'Heroism', 'Hideous Laughter', 'Identify', 'Illusory Script', 'Longstrider', 'Silent Image', 'Sleep', 'Speak with Animals', 'Thunderwave', 'Unseen Servant'] },
  Cleric: { ability: 'Wisdom', cantripCount: 3, preparedCount: 4, ...spells.Cleric },
  Paladin: { ability: 'Charisma', cantripCount: 0, preparedCount: 2, cantrips: [],
    level1: ['Bless', 'Command', 'Cure Wounds', 'Detect Evil and Good', 'Detect Magic', 'Detect Poison and Disease', 'Divine Favor', 'Divine Smite', 'Heroism', 'Protection from Evil and Good', 'Purify Food and Drink', 'Searing Smite', 'Shield of Faith'] },
  Ranger: { ability: 'Wisdom', cantripCount: 0, preparedCount: 2, cantrips: [],
    level1: ['Alarm', 'Animal Friendship', 'Cure Wounds', 'Detect Magic', 'Detect Poison and Disease', 'Ensnaring Strike', 'Entangle', 'Fog Cloud', 'Goodberry', 'Jump', 'Longstrider', 'Speak with Animals'] },
  Sorcerer: { ability: 'Charisma', cantripCount: 4, preparedCount: 2,
    cantrips: ['Acid Splash', 'Chill Touch', 'Dancing Lights', 'Elementalism', 'Fire Bolt', 'Light', 'Mage Hand', 'Mending', 'Message', 'Minor Illusion', 'Poison Spray', 'Prestidigitation', 'Ray of Frost', 'Shocking Grasp', 'Sorcerous Burst', 'True Strike'],
    level1: ['Burning Hands', 'Charm Person', 'Chromatic Orb', 'Color Spray', 'Comprehend Languages', 'Detect Magic', 'Disguise Self', 'Expeditious Retreat', 'False Life', 'Feather Fall', 'Fog Cloud', 'Grease', 'Ice Knife', 'Jump', 'Mage Armor', 'Magic Missile', 'Ray of Sickness', 'Shield', 'Silent Image', 'Sleep', 'Thunderwave'] },
  Warlock: { ability: 'Charisma', cantripCount: 2, preparedCount: 2,
    cantrips: ['Chill Touch', 'Eldritch Blast', 'Mage Hand', 'Minor Illusion', 'Poison Spray', 'Prestidigitation', 'True Strike'],
    level1: ['Bane', 'Charm Person', 'Comprehend Languages', 'Detect Magic', 'Expeditious Retreat', 'Hellish Rebuke', 'Hex', 'Hideous Laughter', 'Illusory Script', 'Protection from Evil and Good', 'Speak with Animals', 'Unseen Servant'] },
  Wizard: { ability: 'Intelligence', cantripCount: 3, preparedCount: 4, ...spells.Wizard },
};

export const invocationDescriptions: Record<string, string> = {
  'Armor of Shadows': 'Cast Mage Armor on yourself without expending a spell slot.',
  'Eldritch Mind': 'You have advantage on Constitution saving throws to maintain concentration.',
  'Pact of the Blade': 'Conjure or bond with a melee pact weapon; you can use Charisma for its attack and damage rolls.',
  'Pact of the Chain': 'Learn Find Familiar and cast it without a spell slot, with additional familiar forms.',
  'Pact of the Tome': 'Conjure a Book of Shadows containing three cantrips and two level-1 rituals that you do not already have prepared.',
};
export const invocations = ['Armor of Shadows', 'Eldritch Mind', 'Pact of the Blade', 'Pact of the Chain', 'Pact of the Tome'];
export const tomeCantrips = [...new Set([...Object.values(classSpellcasting).flatMap(list => list.cantrips), ...spells.Druid.cantrips])].sort();
export const tomeRituals = ['Alarm', 'Comprehend Languages', 'Detect Magic', 'Detect Poison and Disease', 'Find Familiar', 'Identify', 'Illusory Script', 'Purify Food and Drink', 'Speak with Animals', 'Unseen Servant'];
export function classCantripCount(characterClass: CharacterClass, divineOrder: string): number {
  return (classSpellcasting[characterClass]?.cantripCount ?? 0) + (characterClass === 'Cleric' && divineOrder === 'Thaumaturge' ? 1 : 0);
}
export function masteryCount(characterClass: CharacterClass): number {
  if (characterClass === 'Fighter') return 3;
  return ['Barbarian', 'Paladin', 'Ranger', 'Rogue'].includes(characterClass) ? 2 : 0;
}

/** Wizard preparation is limited to spells recorded in the spellbook. */
export function spellsInSpellbook(prepared: readonly string[], spellbook: readonly string[]): boolean {
  return prepared.every(spell => spellbook.includes(spell));
}

/** A Book of Shadows cannot grant a spell already prepared from another source. */
export function tomeSpellsAvailable(chosen: readonly string[], alreadyPrepared: readonly string[]): boolean {
  return chosen.every(spell => !alreadyPrepared.includes(spell));
}

export function hasLevelOneChoices(job: CharacterClass): boolean {
  return !!classSpellcasting[job] || masteryCount(job) > 0 || job === 'Druid';
}
