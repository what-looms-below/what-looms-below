export const abilities = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'] as const;
export type Ability = typeof abilities[number];
export const skills = ['Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception', 'History', 'Insight', 'Intimidation', 'Investigation', 'Medicine', 'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion', 'Sleight of Hand', 'Stealth', 'Survival'];
export const languages = ['Common Sign Language', 'Draconic', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'];
export const rareLanguages = ['Abyssal', 'Celestial', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'];
export const tools = ['Alchemist’s Supplies', 'Brewer’s Supplies', 'Calligrapher’s Supplies', 'Carpenter’s Tools', 'Cartographer’s Tools', 'Cobbler’s Tools', 'Cook’s Utensils', 'Glassblower’s Tools', 'Jeweler’s Tools', 'Leatherworker’s Tools', 'Mason’s Tools', 'Painter’s Supplies', 'Potter’s Tools', 'Smith’s Tools', 'Tinker’s Tools', 'Weaver’s Tools', 'Woodcarver’s Tools', 'Disguise Kit', 'Forgery Kit', 'Herbalism Kit', 'Navigator’s Tools', 'Poisoner’s Kit', 'Thieves’ Tools', 'Dice Set', 'Dragonchess Set', 'Playing Cards', 'Three-Dragon Ante Set', 'Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan Flute', 'Shawm', 'Viol'];
export const backgrounds = {
  Acolyte: { abilities: ['Intelligence', 'Wisdom', 'Charisma'], feat: 'Magic Initiate (Cleric)', skills: ['Insight', 'Religion'], tool: 'Calligrapher’s Supplies', equipment: 'Calligrapher’s Supplies, Book (prayers), Holy Symbol, 10 sheets of Parchment, Robe, 8 GP' },
  Criminal: { abilities: ['Dexterity', 'Constitution', 'Intelligence'], feat: 'Alert', skills: ['Sleight of Hand', 'Stealth'], tool: 'Thieves’ Tools', equipment: '2 Daggers, Thieves’ Tools, Crowbar, 2 Pouches, Traveler’s Clothes, 16 GP' },
  Sage: { abilities: ['Constitution', 'Intelligence', 'Wisdom'], feat: 'Magic Initiate (Wizard)', skills: ['Arcana', 'History'], tool: 'Calligrapher’s Supplies', equipment: 'Quarterstaff, Calligrapher’s Supplies, Book (history), 8 sheets of Parchment, Robe, 8 GP' },
  Soldier: { abilities: ['Strength', 'Dexterity', 'Constitution'], feat: 'Savage Attacker', skills: ['Athletics', 'Intimidation'], tool: 'Gaming Set', equipment: 'Spear, Shortbow, 20 Arrows, Gaming Set, Healer’s Kit, Quiver, Traveler’s Clothes, 14 GP' },
} as const;
export type Background = keyof typeof backgrounds;
export const originFeatDescriptions: Record<string, string> = {
  Alert: 'Add your proficiency bonus to Initiative rolls. Immediately after rolling Initiative, you can swap your Initiative with a willing ally if neither of you is incapacitated.',
  'Magic Initiate': 'Learn two cantrips and prepare one level 1 spell from the indicated spell list. Choose Intelligence, Wisdom, or Charisma as their spellcasting ability. You can cast the level 1 spell once without a spell slot per long rest, and can also cast it using spell slots.',
  'Savage Attacker': 'Once per turn when you hit with a weapon, roll the weapon’s damage dice twice and use either roll.',
  Skilled: 'Gain proficiency in any combination of three skills or tools of your choice.',
};
export function originFeatDescription(feat: string): string {
  return originFeatDescriptions[feat.startsWith('Magic Initiate') ? 'Magic Initiate' : feat] ?? '';
}
export const species = ['Dragonborn', 'Dwarf', 'Elf', 'Gnome', 'Goliath', 'Halfling', 'Human', 'Orc', 'Tiefling'] as const;
export type Species = typeof species[number];
export const speciesTraits: Record<Species, string> = {
  Dragonborn: 'Darkvision 60 ft.; Draconic Ancestry determines damage resistance and Breath Weapon (1d10, DC 8 + Constitution modifier + proficiency bonus; 2 uses per long rest).',
  Dwarf: 'Darkvision 120 ft.; resistance to poison damage and advantage against the poisoned condition; Dwarven Toughness; Stonecunning (60 ft. tremorsense on stone, 2 uses per long rest).',
  Elf: 'Darkvision 60 ft.; Fey Ancestry (advantage against charmed); Keen Senses; Trance. Lineage grants a cantrip; Drow has darkvision 120 ft., Wood Elf speed 35 ft.',
  Gnome: 'Darkvision 60 ft.; Gnomish Cunning (advantage on Intelligence, Wisdom, and Charisma saves); lineage grants magic.',
  Goliath: 'Powerful Build; Giant Ancestry grants a special benefit usable twice per long rest.',
  Halfling: 'Brave; Halfling Nimbleness; Luck (reroll a 1 on a D20 Test); Naturally Stealthy.',
  Human: 'Resourceful (Heroic Inspiration after a long rest); Skillful; Versatile (extra Origin feat).',
  Orc: 'Darkvision 120 ft.; Adrenaline Rush (bonus-action Dash and 2 temporary HP, twice per short or long rest); Relentless Endurance (once per long rest).',
  Tiefling: 'Darkvision 60 ft.; Otherworldly Presence (Thaumaturgy); Fiendish Legacy grants a damage resistance and cantrip.',
};
export const lineageTraits: Record<string, string> = {
  Drow: 'Darkvision 120 ft.; Dancing Lights cantrip.',
  'High Elf': 'Prestidigitation or another Wizard cantrip, changeable after a long rest.',
  'Wood Elf': 'Speed 35 ft.; Druidcraft cantrip.',
  'Forest Gnome': 'Minor Illusion; Speak with Animals always prepared and castable without a slot twice per long rest.',
  'Rock Gnome': 'Mending and Prestidigitation; create up to three Tiny clockwork devices using Prestidigitation.',
  'Cloud’s Jaunt': 'Bonus action: teleport up to 30 ft. to an unoccupied space you can see.',
  'Fire’s Burn': 'When you hit and damage a target, deal an extra 1d10 fire damage.',
  'Frost’s Chill': 'When you hit and damage a target, deal 1d6 cold damage and reduce its speed by 10 ft. until your next turn.',
  'Hill’s Tumble': 'When you hit and damage a Large or smaller target, give it the prone condition.',
  'Stone’s Endurance': 'Reaction when damaged: reduce damage by 1d12 plus your Constitution modifier.',
  'Storm’s Thunder': 'Reaction when damaged by a creature within 60 ft.: deal 1d8 thunder damage to it.',
  Abyssal: 'Poison resistance; Poison Spray cantrip.',
  Chthonic: 'Necrotic resistance; Chill Touch cantrip.',
  Infernal: 'Fire resistance; Fire Bolt cantrip.',
};
export const classes = {
  Bard: { hitDie: 8, saves: 'Dexterity, Charisma', skills, count: 3, proficiencies: 'Simple weapons; light armor; three musical instruments', features: 'Bardic Inspiration (d6); Spellcasting (two level-1 slots).', equipment: ['Leather Armor, 2 Daggers, a musical instrument, Entertainer’s Pack, 19 GP', '90 GP'] },
  Cleric: { hitDie: 8, saves: 'Wisdom, Charisma', skills: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'], count: 2, proficiencies: 'Simple weapons; light and medium armor; shields', features: 'Spellcasting (two level-1 slots); Divine Order.', equipment: ['Chain Shirt, Shield, Mace, Holy Symbol, Priest’s Pack, 7 GP', '110 GP'] },
  Monk: { hitDie: 8, saves: 'Strength, Dexterity', skills: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'], count: 2, proficiencies: 'Simple weapons and martial weapons with the Light property; one artisan’s tool or musical instrument', features: 'Martial Arts (d6); Unarmored Defense (10 + Dexterity modifier + Wisdom modifier).', equipment: ['Spear, 5 Daggers, chosen tool or musical instrument, Explorer’s Pack, 11 GP', '50 GP'] },
  Paladin: { hitDie: 10, saves: 'Wisdom, Charisma', skills: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'], count: 2, proficiencies: 'Simple and martial weapons; light, medium and heavy armor; shields', features: 'Lay On Hands (5 HP); Spellcasting (two level-1 slots); Weapon Mastery (two weapon types).', equipment: ['Chain Mail, Shield, Longsword, 6 Javelins, Holy Symbol, Priest’s Pack, 9 GP', '150 GP'] },
  Ranger: { hitDie: 10, saves: 'Strength, Dexterity', skills: ['Animal Handling', 'Athletics', 'Insight', 'Investigation', 'Nature', 'Perception', 'Stealth', 'Survival'], count: 3, proficiencies: 'Simple and martial weapons; light and medium armor; shields', features: 'Spellcasting (two level-1 slots); Favored Enemy (Hunter’s Mark always prepared, two free casts per long rest); Weapon Mastery (two weapon types).', equipment: ['Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Druidic Focus, Explorer’s Pack, 7 GP', '150 GP'] },
  Sorcerer: { hitDie: 6, saves: 'Constitution, Charisma', skills: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'], count: 2, proficiencies: 'Simple weapons; no armor training', features: 'Spellcasting (two level-1 slots); Innate Sorcery (twice per long rest).', equipment: ['Spear, 2 Daggers, Arcane Focus (crystal), Dungeoneer’s Pack, 28 GP', '50 GP'] },
  Warlock: { hitDie: 8, saves: 'Wisdom, Charisma', skills: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion'], count: 2, proficiencies: 'Simple weapons; light armor', features: 'Eldritch Invocation; Pact Magic (one level-1 slot, regained on a short or long rest).', equipment: ['Leather Armor, Sickle, 2 Daggers, Arcane Focus (orb), Book (occult lore), Scholar’s Pack, 15 GP', '100 GP'] },
  Wizard: { hitDie: 6, saves: 'Intelligence, Wisdom', skills: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Nature', 'Religion'], count: 2, proficiencies: 'Simple weapons; no armor training', features: 'Spellcasting (two level-1 slots); Ritual Adept; Arcane Recovery (one level-1 slot per long rest).', equipment: ['2 Daggers, Arcane Focus (Quarterstaff), Robe, Spellbook, Scholar’s Pack, 5 GP', '55 GP'] },

  Barbarian: { hitDie: 12, saves: 'Strength, Constitution', skills: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'], count: 2, proficiencies: 'Simple and martial weapons; light and medium armor; shields', features: 'Rage (two uses; +2 damage); Unarmored Defense (10 + Dexterity modifier + Constitution modifier); Weapon Mastery (two melee weapon types).', equipment: ['Greataxe, 4 Handaxes, Explorer’s Pack, 15 GP', '75 GP'] },
  Fighter: { hitDie: 10, saves: 'Strength, Constitution', skills: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Persuasion', 'Perception', 'Survival'], count: 2, proficiencies: 'Simple and martial weapons; light, medium and heavy armor; shields', features: 'Fighting Style; Second Wind (1d10 + 1 HP, twice per long rest, one use regained on a short rest); Weapon Mastery (three weapon types).', equipment: ['Chain Mail, Greatsword, Flail, 8 Javelins, Dungeoneer’s Pack, 4 GP', 'Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Dungeoneer’s Pack, 11 GP', '155 GP'] },
  Rogue: { hitDie: 8, saves: 'Dexterity, Intelligence', skills: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Persuasion', 'Sleight of Hand', 'Stealth'], count: 4, proficiencies: 'Simple weapons and martial weapons with Finesse or Light; light armor; Thieves’ Tools', features: 'Expertise (two proficient skills); Sneak Attack (1d6 once per turn); Thieves’ Cant and one additional language; Weapon Mastery (two weapon types).', equipment: ['Leather Armor, 2 Daggers, Shortsword, Shortbow, 20 Arrows, Quiver, Thieves’ Tools, Burglar’s Pack, 8 GP', '100 GP'] },
  Druid: { hitDie: 8, saves: 'Intelligence, Wisdom', skills: ['Animal Handling', 'Arcana', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival'], count: 2, proficiencies: 'Simple weapons; light armor; shields; Herbalism Kit', features: 'Spellcasting (two level-1 slots); Druidic and always-prepared Speak with Animals; Primal Order.', equipment: ['Leather Armor, Shield, Sickle, Druidic Focus (Quarterstaff), Explorer’s Pack, Herbalism Kit, 9 GP', '50 GP'] },
} as const;
export type CharacterClass = keyof typeof classes;
export const weapons = ['Club', 'Dagger', 'Greatclub', 'Handaxe', 'Javelin', 'Light Hammer', 'Mace', 'Quarterstaff', 'Sickle', 'Spear', 'Dart', 'Light Crossbow', 'Shortbow', 'Sling', 'Battleaxe', 'Flail', 'Glaive', 'Greataxe', 'Greatsword', 'Halberd', 'Lance', 'Longsword', 'Maul', 'Morningstar', 'Pike', 'Rapier', 'Scimitar', 'Shortsword', 'Trident', 'War Pick', 'Warhammer', 'Whip', 'Blowgun', 'Hand Crossbow', 'Heavy Crossbow', 'Longbow', 'Musket', 'Pistol'];
export const meleeWeapons = weapons.slice(0, 10).concat(weapons.slice(14, 32));
export const rogueWeapons = ['Club', 'Dagger', 'Greatclub', 'Handaxe', 'Javelin', 'Light Hammer', 'Mace', 'Quarterstaff', 'Sickle', 'Spear', 'Dart', 'Light Crossbow', 'Shortbow', 'Sling', 'Rapier', 'Scimitar', 'Shortsword', 'Whip', 'Hand Crossbow'];
export const spells = {
  Druid: { cantrips: ['Druidcraft', 'Elementalism', 'Guidance', 'Mending', 'Message', 'Poison Spray', 'Produce Flame', 'Resistance', 'Shillelagh', 'Spare the Dying', 'Starry Wisp'], level1: ['Animal Friendship', 'Charm Person', 'Create or Destroy Water', 'Cure Wounds', 'Detect Magic', 'Detect Poison and Disease', 'Entangle', 'Faerie Fire', 'Fog Cloud', 'Goodberry', 'Healing Word', 'Ice Knife', 'Jump', 'Longstrider', 'Protection from Evil and Good', 'Purify Food and Drink', 'Speak with Animals', 'Thunderwave'] },
  Cleric: { cantrips: ['Guidance', 'Light', 'Mending', 'Resistance', 'Sacred Flame', 'Spare the Dying', 'Thaumaturgy'], level1: ['Bane', 'Bless', 'Command', 'Create or Destroy Water', 'Cure Wounds', 'Detect Evil and Good', 'Detect Magic', 'Detect Poison and Disease', 'Guiding Bolt', 'Healing Word', 'Inflict Wounds', 'Protection from Evil and Good', 'Purify Food and Drink', 'Sanctuary', 'Shield of Faith'] },
  Wizard: { cantrips: ['Acid Splash', 'Chill Touch', 'Dancing Lights', 'Elementalism', 'Fire Bolt', 'Light', 'Mage Hand', 'Mending', 'Message', 'Minor Illusion', 'Poison Spray', 'Prestidigitation', 'Ray of Frost', 'Shocking Grasp', 'True Strike'], level1: ['Alarm', 'Burning Hands', 'Charm Person', 'Chromatic Orb', 'Color Spray', 'Comprehend Languages', 'Detect Magic', 'Disguise Self', 'Expeditious Retreat', 'False Life', 'Feather Fall', 'Find Familiar', 'Floating Disk', 'Fog Cloud', 'Grease', 'Hideous Laughter', 'Ice Knife', 'Identify', 'Illusory Script', 'Jump', 'Longstrider', 'Mage Armor', 'Magic Missile', 'Protection from Evil and Good', 'Ray of Sickness', 'Shield', 'Silent Image', 'Sleep', 'Thunderwave', 'Unseen Servant'] },
} as const;
export type SpellList = keyof typeof spells;
export const musicalInstruments = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan Flute', 'Shawm', 'Viol'];
export const artisanTools = tools.slice(0, 17);

export const pointCosts: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const pointBuyBudget = 27;
export interface AbilityRoll { dice: number[]; droppedIndex: number; total: number }
export function abilityRoll(dice: readonly number[]): AbilityRoll | null {
  if (dice.length !== 4 || dice.some(die => !Number.isInteger(die) || die < 1 || die > 6)) return null;
  const droppedIndex = dice.indexOf(Math.min(...dice));
  return { dice: [...dice], droppedIndex, total: dice.reduce((sum, die) => sum + die, 0) - dice[droppedIndex] };
}
export function rollAbility(random: () => number = Math.random): AbilityRoll {
  const dice = Array.from({ length: 4 }, () => Math.floor(random() * 6) + 1);
  const result = abilityRoll(dice);
  if (!result) throw new Error('Random source must return a value between 0 and 1.');
  return result;
}
export interface SkillSource { skill: string; source: string }
export interface SkillOverlap { skill: string; sources: string[] }
export function skillOverlaps(entries: readonly SkillSource[]): SkillOverlap[] {
  const grouped = new Map<string, string[]>();
  for (const { skill, source } of entries) {
    if (!skill) continue;
    const sources = grouped.get(skill) ?? [];
    sources.push(source);
    grouped.set(skill, sources);
  }
  return [...grouped].filter(([, sources]) => sources.length > 1).map(([skill, sources]) => ({ skill, sources }));
}
export function pointBuySpent(values: number[]): number | null {
  if (values.length !== 6 || values.some(value => !Number.isInteger(value) || !Object.hasOwn(pointCosts, value))) return null;
  return values.reduce((sum, value) => sum + pointCosts[value], 0);
}
export function modifier(score: number): number { return Math.floor((score - 10) / 2); }
export function hitPoints(characterClass: CharacterClass, constitution: number, ancestry: Species): number { return classes[characterClass].hitDie + modifier(constitution) + (ancestry === 'Dwarf' ? 1 : 0); }
export function speed(ancestry: Species, lineage: string): number { return ancestry === 'Goliath' || (ancestry === 'Elf' && lineage === 'Wood Elf') ? 35 : 30; }
export function validScores(values: number[], method: string): boolean {
  if (values.length !== 6 || values.some(value => !Number.isInteger(value))) return false;
  if (method === 'Standard array') return [...values].sort((a, b) => a - b).join(',') === '8,10,12,13,14,15';
  if (method === 'Point buy') { const spent = pointBuySpent(values); return spent !== null && spent <= pointBuyBudget; }
  return values.every(value => value >= 3 && value <= 18);
}
