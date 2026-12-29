import { classSpellcasting } from '../class-choices.ts';
import { modifier, spells, type CharacterClass } from '../rules.ts';
import type { Sheet } from './equipment.ts';

type Aim = 'self' | 'ally' | 'enemy';
export interface Spell {
  name: string;
  range: number;
  aim: Aim;
  icon: number;
  bonus: boolean;
  concentration: boolean;
  rounds: number;
  targets: number;
  description: string;
  modifier: number;
  attack: number;
  dc: number;
  free: number;
}

function profile(aim: Aim, range: number, icon: number, description: string,
  flags: { bonus?: boolean; concentration?: number; rounds?: number; targets?: number } = {}) {
  return { aim, range, icon, description, bonus: !!flags.bonus, concentration: !!flags.concentration,
    rounds: flags.concentration ?? flags.rounds ?? 0, targets: flags.targets ?? 1 };
}

const minute = 10, hour = 600;
export function trigger(name: string) {
  if (name === 'Shield' || name === 'Hellish Rebuke') return 'Reaction';
  if (['Divine Smite', 'Searing Smite', 'Ensnaring Strike'].includes(name)) return 'On hit';
}

const profiles = new Map([
  ['Shield', profile('self', 0, 2, 'React to a blockable hit with +5 AC until your next turn', { rounds: 1 })],
  ['Hellish Rebuke', profile('self', 0, 7, 'React to damage with 2d10 fire, Dexterity halves')],
  ['Divine Smite', profile('self', 0, 12, 'Next melee hit this turn deals +2d8 radiant', { bonus: true })],
  ['Searing Smite', profile('self', 0, 7, 'Next melee hit this turn ignites the target for 1d6 fire', { bonus: true, rounds: minute })],
  ['Ensnaring Strike', profile('self', 0, 8, 'Next weapon hit this turn restrains on a failed Strength save', { bonus: true, concentration: minute })],
  ['Sanctuary', profile('ally', 30, 2, 'Attackers must pass a Wisdom save to target this ally', { bonus: true, rounds: minute })],
  ['Cure Wounds', profile('ally', 5, 0, 'Restore 2d8 + modifier HP')],
  ['Healing Word', profile('ally', 60, 0, 'Restore 2d4 + modifier HP', { bonus: true })],
  ['Bless', profile('ally', 30, 1, '+1d4 to attacks and saves', { concentration: minute, targets: 3 })],
  ['Bane', profile('enemy', 30, 3, 'Charisma save or −1d4 to attacks and saves', { concentration: minute, targets: 3 })],
  ['Shield of Faith', profile('ally', 60, 2, '+2 AC', { bonus: true, concentration: 100 })],
  ['Heroism', profile('ally', 5, 1, 'Gain temporary HP each turn', { concentration: minute })],
  ['Divine Favor', profile('self', 0, 12, '+1d4 radiant on weapon hits', { bonus: true, rounds: minute })],
  ['False Life', profile('self', 0, 3, 'Gain 2d4 + 4 temporary HP')],
  ['Goodberry', profile('self', 0, 0, 'Create 10 berries. Eat one as a bonus action to restore 1 HP')],
  ['Jump', profile('ally', 5, 14, 'Once per turn, spend 10 ft to jump up to 30 ft', { bonus: true, rounds: minute })],
  ['Longstrider', profile('ally', 5, 14, '+10 ft Speed', { rounds: hour })],
  ['Mage Armor', profile('ally', 5, 2, 'Unarmored AC becomes 13 + Dexterity', { rounds: 8 * hour })],
  ['Expeditious Retreat', profile('self', 0, 14, 'Dash now and as a bonus action on later turns', { bonus: true, concentration: 100 })],
  ['Hex', profile('enemy', 90, 3, '+1d6 necrotic on hits and disadvantage on Dexterity checks', { bonus: true, concentration: hour })],
  ['Hunter’s Mark', profile('enemy', 90, 11, '+1d6 force on hits', { bonus: true, concentration: hour })],
  ['Guiding Bolt', profile('enemy', 120, 12, '4d6 radiant and advantage on next attack', { rounds: 1 })],
  ['Inflict Wounds', profile('enemy', 5, 3, '2d10 necrotic, Constitution halves')],
  ['Magic Missile', profile('enemy', 120, 4, 'Three darts, 1d4 + 1 force each', { targets: 3 })],
  ['Ray of Sickness', profile('enemy', 60, 13, '2d8 poison and Poisoned', { rounds: 1 })],
  ['Chromatic Orb', profile('enemy', 90, 5, '3d8 elemental damage, leaps on matching dice')],
  ['Ice Knife', profile('enemy', 60, 6, '1d10 piercing then 2d6 cold within 5 ft, including allies')],
  ['Burning Hands', profile('enemy', 15, 7, '15 ft cone, 3d6 fire, Dexterity halves. Includes allies')],
  ['Thunderwave', profile('enemy', 15, 10, '15 ft cube, 2d8 thunder and push 10 ft. Constitution halves. Includes allies')],
  ['Color Spray', profile('enemy', 15, 1, '15 ft cone, Constitution save or blinded. Includes allies', { rounds: 1 })],
  ['Faerie Fire', profile('enemy', 60, 5, '20 ft cube, Dexterity save or outlined. Includes allies', { concentration: minute })],
  ['Entangle', profile('enemy', 90, 8, '20 ft square of difficult terrain, Strength save or restrained. Includes allies', { concentration: minute })],
  ['Fog Cloud', profile('enemy', 120, 14, '20 ft radius of heavy obscurement', { concentration: hour })],
  ['Grease', profile('enemy', 60, 13, '10 ft square of slippery difficult terrain', { rounds: minute })],
  ['Sleep', profile('enemy', 60, 9, '5 ft radius, Wisdom save or incapacitated, then asleep. Includes allies', { concentration: minute })],
  ['Hideous Laughter', profile('enemy', 30, 15, 'Wisdom save or prone and incapacitated', { concentration: minute })],
  ['Command', profile('enemy', 60, 15, 'Halt · Wisdom save or lose next turn', { rounds: 1 })],
  ['Dissonant Whispers', profile('enemy', 60, 15, '3d6 psychic, Wisdom halves. Flee on failure')],
  ['Animal Friendship', profile('enemy', 30, 0, 'Wisdom save or charmed by you', { rounds: 24 * hour })],
]);

export function spellChoices(job: CharacterClass) {
  const casting = classSpellcasting[job];
  const list = job === 'Druid' ? spells.Druid.level1 : casting?.level1 ?? [];
  return { names: list.filter(name => profiles.has(name)), count: job === 'Druid' ? 4 : casting?.preparedCount ?? 0,
    prefix: job === 'Druid' ? 'druidSpell' : 'classSpell' };
}

export function preparedSpells(sheet: Sheet) {
  const { class: job, choices, scores, proficiencyBonus } = sheet;
  const { names, count, prefix } = spellChoices(job);
  const known: Spell[] = [];
  function learn(name: string, ability: string, free = 0) {
    const data = profiles.get(name);
    if (!data || !['Intelligence', 'Wisdom', 'Charisma'].includes(ability)) return;
    const mod = modifier(scores[ability as keyof typeof scores] ?? 10);
    const attack = proficiencyBonus + mod;
    const existing = known.find(s => s.name === name && s.modifier === mod);
    if (existing) existing.free += free;
    else known.push({ ...data, name, modifier: mod, attack, dc: 8 + attack, free });
  }
  for (let i = 0; i < count; i++) {
    const name = choices[prefix + i];
    if (names.includes(name)) learn(name, classSpellcasting[job]?.ability ?? 'Wisdom');
  }
  if (job === 'Ranger') learn('Hunter’s Mark', 'Wisdom', 2);
  function initiate(key: string, list: string) {
    if (list !== 'Druid' && list !== 'Cleric' && list !== 'Wizard') return;
    const name = choices[key + 'Spell'];
    if (spells[list].level1.some(spell => spell === name)) learn(name, choices[key + 'Ability'], 1);
  }
  if (sheet.background === 'Sage' || sheet.background === 'Acolyte') {
    initiate('backgroundMagic', sheet.background === 'Sage' ? 'Wizard' : 'Cleric');
  }
  if (sheet.species === 'Human' && choices.humanFeat === 'Magic Initiate') initiate('humanMagic', choices.humanMagicList);
  return { spells: known, slots: job === 'Warlock' ? 1 : count ? 2 : 0 };
}

export const concentrationDC = (damage: number) => Math.min(30, Math.max(10, Math.floor(damage / 2)));
