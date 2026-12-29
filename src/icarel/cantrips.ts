import { classCantripCount, classSpellcasting, tomeCantrips } from '../class-choices.ts';
import { modifier, spells, type CharacterClass } from '../rules.ts';
import type { Sheet, Weapon } from './equipment.ts';

type Save = 'Dexterity' | 'Wisdom';
interface Profile {
  range: number;
  sides: number;
  damage: string;
  save?: Save;
}

const profiles: Record<string, Profile> = {
  'Acid Splash': { range: 60, sides: 6, damage: 'acid', save: 'Dexterity' },
  'Chill Touch': { range: 5, sides: 10, damage: 'necrotic' },
  'Eldritch Blast': { range: 120, sides: 10, damage: 'force' },
  'Fire Bolt': { range: 120, sides: 10, damage: 'fire' },
  'Poison Spray': { range: 30, sides: 12, damage: 'poison' },
  'Produce Flame': { range: 60, sides: 8, damage: 'fire' },
  'Ray of Frost': { range: 60, sides: 8, damage: 'cold' },
  'Sacred Flame': { range: 60, sides: 8, damage: 'radiant', save: 'Dexterity' },
  'Shocking Grasp': { range: 5, sides: 8, damage: 'lightning' },
  'Sorcerous Burst': { range: 120, sides: 8, damage: 'fire' },
  'Starry Wisp': { range: 60, sides: 8, damage: 'radiant' },
  'Vicious Mockery': { range: 60, sides: 6, damage: 'psychic', save: 'Wisdom' },
};

export const burstTypes = ['acid', 'cold', 'fire', 'lightning', 'poison', 'psychic', 'thunder'];

export interface Cantrip {
  name: string;
  modifier: number;
  damage: string;
  save?: Save;
  dc: number;
}

export function classAttacks(job: CharacterClass) {
  const list = job === 'Druid' ? spells.Druid.cantrips : classSpellcasting[job]?.cantrips ?? [];
  return list.filter(name => Object.hasOwn(profiles, name) || name === 'True Strike' || name === 'Shillelagh');
}

// Keep the best casting ability if the same spell is known from several sources.
export function knownCantrips(sheet: Sheet, weapons: Weapon[]) {
  const { choices, scores, species, background, proficiencyBonus, class: job } = sheet;
  const known = new Map<string, number>();
  function learn(name: string, ability: string) {
    if (ability !== 'Intelligence' && ability !== 'Wisdom' && ability !== 'Charisma') return;
    const score = scores[ability];
    if (score !== undefined && name) known.set(name, Math.max(known.get(name) ?? -Infinity, modifier(score)));
  }
  function group(key: string, count: number, list: readonly string[], ability: string) {
    for (let i = 0; i < count; i++) {
      const name = choices[key + i];
      if (list.includes(name)) learn(name, ability);
    }
  }
  const casting = classSpellcasting[job];
  if (casting) group('classCantrip', classCantripCount(job, choices.divineOrder), casting.cantrips, casting.ability);
  if (job === 'Druid') group('druidCantrip', choices.order === 'Magician' ? 3 : 2, spells.Druid.cantrips, 'Wisdom');
  if (job === 'Warlock' && choices.invocation === 'Pact of the Tome') group('tomeCantrip', 3, tomeCantrips, 'Charisma');
  if (background === 'Acolyte' || background === 'Sage') {
    group('backgroundMagicCantrip', 2, spells[background === 'Sage' ? 'Wizard' : 'Cleric'].cantrips, choices.backgroundMagicAbility);
  }
  const list = choices.humanMagicList;
  if (species === 'Human' && choices.humanFeat === 'Magic Initiate' &&
      (list === 'Wizard' || list === 'Cleric' || list === 'Druid')) {
    group('humanMagicCantrip', 2, spells[list].cantrips, choices.humanMagicAbility);
  }
  if (species === 'Elf' && choices.lineage === 'High Elf' && spells.Wizard.cantrips.some(name => name === choices.highElfCantrip)) {
    learn(choices.highElfCantrip, choices.speciesMagicAbility);
  }
  if (species === 'Tiefling') {
    const legacy: Record<string, string> = { Abyssal: 'Poison Spray', Chthonic: 'Chill Touch', Infernal: 'Fire Bolt' };
    learn(legacy[choices.lineage], choices.speciesMagicAbility);
  }

  const cantrips: Weapon[] = [];
  for (const [name, mod] of known) {
    const attackBonus = proficiencyBonus + mod;
    const dc = 8 + attackBonus;
    if (name === 'True Strike') {
      for (const weapon of weapons) {
        if (weapon.name === 'Unarmed strike') continue;
        cantrips.push({ ...weapon, attackBonus, damageBonus: mod,
          spell: { name, modifier: mod, damage: 'radiant', dc } });
      }
    } else if (Object.hasOwn(profiles, name)) {
      const { range, sides, damage, save } = profiles[name];
      cantrips.push({ name, attackBonus, damageBonus: 0, dice: 1, sides, range, longRange: range,
        spell: { name, modifier: mod, damage, save, dc } });
    }
  }
  const mod = known.get('Shillelagh');
  const staff = weapons.find(item => item.name === 'Quarterstaff' || item.name === 'Club');
  const shillelagh = staff && mod !== undefined ? { ...staff, sides: 8, attackBonus: proficiencyBonus + mod,
    damageBonus: mod, name: 'Shillelagh' } : undefined;
  return { cantrips, shillelagh };
}
