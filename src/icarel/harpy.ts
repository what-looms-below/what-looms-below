import type { Weapon } from './equipment.ts';

// System Reference Document 5.2.1, Harpy (CC BY 4.0; see README).
export const harpy = {
  name: 'Harpy', size: 'Medium', type: 'Monstrosity',
  speed: 20, flySpeed: 40, hitPoints: 38, armorClass: 11,
  proficiencyBonus: 2,
  scores: { Strength: 12, Dexterity: 13, Constitution: 12, Intelligence: 7, Wisdom: 10, Charisma: 13 },
  luringSong: { save: 'Wisdom', dc: 11, range: 300 },
} as const;

export const harpyClaw: Weapon = {
  name: 'Claw', attackBonus: 3, damageBonus: 1, dice: 2, sides: 4,
};
