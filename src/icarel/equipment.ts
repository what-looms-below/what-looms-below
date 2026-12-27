import { backgrounds, modifier, type Background, type CharacterClass } from '../rules.ts';

export interface Weapon {
  name: string;
  attackBonus: number;
  damageBonus: number;
  dice: number;
  sides: number;
  range?: number;
  longRange?: number;
  bow?: boolean;
  heavyPenalty?: boolean;
  savage?: boolean;
  greatWeapon?: boolean;
}

export interface HeroStats {
  speed: number;
  initiativeBonus: number;
  armorClass: number;
  hitPoints: number;
  weapons: Weapon[];
}

interface Sheet {
  class: CharacterClass;
  background: Background;
  species: string;
  choices: Record<string, string>;
  scores: { Strength: number; Dexterity: number; Wisdom: number; Constitution: number };
  proficiencyBonus: number;
  hitPoints: number;
  speed: number;
}

interface Gear {
  sides: number;
  finesse?: boolean;
  versatile?: number;
  range?: number;
  longRange?: number;
  bow?: boolean;
  heavy?: boolean;
}

const gear: Record<string, Gear> = {
  Greatsword: { sides: 6, heavy: true }, Greataxe: { sides: 12, heavy: true },
  Flail: { sides: 8 }, Mace: { sides: 6 }, Sickle: { sides: 4 },
  Longsword: { sides: 8, versatile: 10 }, Quarterstaff: { sides: 6, versatile: 8 },
  Shortsword: { sides: 6, finesse: true }, Scimitar: { sides: 6, finesse: true },
  Dagger: { sides: 4, finesse: true, range: 20, longRange: 60 },
  Handaxe: { sides: 6, range: 20, longRange: 60 },
  Javelin: { sides: 6, range: 30, longRange: 120 },
  Spear: { sides: 6, versatile: 8, range: 20, longRange: 60 },
  Shortbow: { sides: 6, bow: true, range: 80, longRange: 320 },
  Longbow: { sides: 8, bow: true, heavy: true, range: 150, longRange: 600 },
};

export function combatStats(sheet: Sheet): HeroStats {
  const { scores, choices, proficiencyBonus, speed, hitPoints } = sheet;
  const str = modifier(scores.Strength), dex = modifier(scores.Dexterity);
  const monk = sheet.class === 'Monk';
  const style = sheet.class === 'Fighter' ? choices.fightingStyle : '';
  const feat = (name: string) => backgrounds[sheet.background].feat === name ||
    (sheet.species === 'Human' && choices.humanFeat === name);
  const kit = choices.classEquipment ?? '';
  const shield = kit.includes('Shield');
  let armorClass = 10 + dex;
  if (kit.includes('Chain Mail')) armorClass = 16;
  else if (kit.includes('Chain Shirt')) armorClass = 13 + Math.min(2, dex);
  else if (kit.includes('Studded Leather Armor')) armorClass = 12 + dex;
  else if (kit.includes('Leather Armor')) armorClass = 11 + dex;
  else if (monk) armorClass += modifier(scores.Wisdom);
  else if (sheet.class === 'Barbarian') armorClass += modifier(scores.Constitution);
  if (shield) armorClass += 2;
  if (style === 'Defense' && /Chain Mail|Studded Leather Armor/.test(kit)) armorClass++;

  // Saved kits contain the creator's full labels, including quantities and focus names.
  const inventory = kit + ', ' + (choices.backgroundEquipment ?? '');
  const names = Object.keys(gear).filter(name => inventory.includes(name))
    .sort((a, b) => inventory.indexOf(a) - inventory.indexOf(b));
  const weapons: Weapon[] = names.map(name => {
    const item = gear[name];
    const ability = item.bow ? dex : item.finesse || monk ? Math.max(str, dex) : str;
    const twoHands = !!item.versatile && !shield;
    const sides = twoHands ? item.versatile! : item.sides;
    return {
      name, dice: name === 'Greatsword' ? 2 : 1, sides: monk ? Math.max(6, sides) : sides,
      attackBonus: ability + proficiencyBonus + (item.bow && style === 'Archery' ? 2 : 0),
      damageBonus: ability, range: item.range, longRange: item.longRange, bow: item.bow,
      savage: feat('Savage Attacker'),
      heavyPenalty: item.heavy && (item.bow ? scores.Dexterity : scores.Strength) < 13,
      greatWeapon: style === 'Great Weapon Fighting' && !item.bow && (item.heavy || twoHands),
    };
  });
  if (!weapons.length) {
    const ability = monk ? Math.max(str, dex) : str;
    weapons.push({ name: 'Unarmed strike', attackBonus: ability + proficiencyBonus,
      dice: monk ? 1 : 0, sides: 6, damageBonus: monk ? ability : 1 + ability });
  }
  return { speed, hitPoints, armorClass, weapons, initiativeBonus: dex + (feat('Alert') ? proficiencyBonus : 0) };
}

export const signed = (n: number) => n >= 0 ? '+' + n : String(n);
export function weaponLabel(w: Weapon) {
  const damage = w.dice ? w.dice + 'd' + w.sides + signed(w.damageBonus) : String(Math.max(0, w.damageBonus));
  return w.name + ' ' + signed(w.attackBonus) + ' · ' + damage;
}
