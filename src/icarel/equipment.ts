import { preparedSpells, type Spell } from './level-one.ts';
import { backgrounds, classes, meleeWeapons, rogueWeapons, modifier, type Background, type CharacterClass } from '../rules.ts';
import { weaponMasteries, type Mastery } from '../weapon-mastery.ts';
import { masteryCount } from '../class-choices.ts';
import { knownCantrips, type Cantrip } from './cantrips.ts';

export interface Weapon {
  mastery?: Mastery;
  light?: boolean;
  quantity?: number;
  extra?: 'Nick' | 'Off-hand' | 'Cleave';
  maneuver?: 'Grapple' | 'Shove 5 ft' | 'Knock Prone';
  twoHanded?: boolean;
  spell?: Cantrip;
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
  spells?: Spell[];
  slots?: number;
  conSave?: number;
  athletics?: number;
  saves?: Record<string, number>;
  mageArmor?: number;
  stealth?: number;
  stealthTrained?: boolean;
  medicine?: number;
  medicineTrained?: boolean;
  stealthPenalty?: boolean;
  darkvision?: number;
  twoWeaponFighting?: boolean;
  maneuverDC?: number;
  shield?: boolean;
  unarmed?: Weapon;
  cantrips?: Weapon[];
  shillelagh?: Weapon;
  dexSave?: number;
  fighterLevel?: number;
  speed: number;
  initiativeBonus: number;
  armorClass: number;
  hitPoints: number;
  weapons: Weapon[];
}

export interface Sheet {
  skills?: string[];
  expertise?: string[];
  class: CharacterClass;
  background: Background;
  species: string;
  choices: Record<string, string>;
  scores: { Strength: number; Dexterity: number; Wisdom: number; Constitution: number; Intelligence?: number; Charisma?: number };
  proficiencyBonus: number;
  hitPoints: number;
  speed: number;
}

interface Gear {
  light?: boolean;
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
  Flail: { sides: 8 }, Mace: { sides: 6 }, Sickle: { sides: 4, light: true },
  Warhammer: { sides: 8, versatile: 10 }, Battleaxe: { sides: 8, versatile: 10 },
  Club: { sides: 4, light: true }, 'Light Hammer': { sides: 4, light: true, range: 20, longRange: 60 },
  Longsword: { sides: 8, versatile: 10 }, Quarterstaff: { sides: 6, versatile: 8 },
  Shortsword: { sides: 6, finesse: true, light: true }, Scimitar: { sides: 6, finesse: true, light: true },
  Dagger: { sides: 4, finesse: true, light: true, range: 20, longRange: 60 },
  Handaxe: { sides: 6, light: true, range: 20, longRange: 60 },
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
  const known = new Set(Array.from({ length: masteryCount(sheet.class) }, (_, i) => choices['mastery' + i])
    .filter(name => (sheet.class !== 'Barbarian' || meleeWeapons.includes(name)) &&
      (sheet.class !== 'Rogue' || rogueWeapons.includes(name))));
  const quantities = new Map<string, number>();
  for (const name of Object.keys(gear)) {
    for (const match of inventory.matchAll(new RegExp('\\b(?:(\\d+) )?' + name + '(?:s|es)?\\b', 'g'))) {
      quantities.set(name, (quantities.get(name) ?? 0) + Number(match[1] ?? 1));
    }
  }
  const names = [...quantities.keys()]
    .sort((a, b) => inventory.indexOf(a) - inventory.indexOf(b));
  const weapons: Weapon[] = names.map(name => {
    const item = gear[name];
    const ability = item.bow ? dex : item.finesse || monk ? Math.max(str, dex) : str;
    const twoHands = !!item.versatile && !shield;
    const sides = twoHands ? item.versatile! : item.sides;
    return {
      quantity: quantities.get(name), light: item.light, mastery: known.has(name) ? weaponMasteries[name] : undefined,
      name, twoHanded: !!item.bow || (!!item.heavy && !item.versatile),
      dice: name === 'Greatsword' ? 2 : 1, sides: monk ? Math.max(6, sides) : sides,
      attackBonus: ability + proficiencyBonus + (item.bow && style === 'Archery' ? 2 : 0),
      damageBonus: ability, range: item.range, longRange: item.longRange, bow: item.bow,
      savage: feat('Savage Attacker'),
      heavyPenalty: item.heavy && (item.bow ? scores.Dexterity : scores.Strength) < 13,
      greatWeapon: style === 'Great Weapon Fighting' && !item.bow && (item.heavy || twoHands),
    };
  });
  const ability = monk ? Math.max(str, dex) : str;
  const unarmed = { name: 'Unarmed strike', attackBonus: ability + proficiencyBonus,
    dice: monk ? 1 : 0, sides: 6, damageBonus: monk ? ability : 1 + ability };
  if (!weapons.some(weapon => !weapon.bow)) weapons.push(unarmed);
  // The character creator currently produces level-one, single-class heroes.
  const dexSave = dex + (classes[sheet.class].saves.includes('Dexterity') ? proficiencyBonus : 0);
  const skills = sheet.skills ?? [...backgrounds[sheet.background].skills];
  const trained = skills.includes('Stealth');
  const medicineTrained = skills.includes('Medicine');
  const medicine = modifier(scores.Wisdom) + proficiencyBonus * (sheet.expertise?.includes('Medicine') ? 2 : medicineTrained ? 1 : 0);
  const stealth = dex + proficiencyBonus * (sheet.expertise?.includes('Stealth') ? 2 : trained ? 1 : 0);
  const darkvision = ['Dwarf', 'Orc'].includes(sheet.species) || choices.lineage === 'Drow' ? 120 :
    ['Dragonborn', 'Elf', 'Gnome', 'Tiefling'].includes(sheet.species) ? 60 : 0;
  const saves = Object.fromEntries(Object.entries(scores).map(([ability, score]) =>
    [ability, modifier(score) + (classes[sheet.class].saves.includes(ability) ? proficiencyBonus : 0)]));
  const mageArmor = /Chain Mail|Chain Shirt|Leather Armor/.test(kit) ? undefined : 13 + dex + (shield ? 2 : 0);
  const athletics = modifier(scores.Strength) + proficiencyBonus * (sheet.expertise?.includes('Athletics') ? 2 : skills.includes('Athletics') ? 1 : 0);
  return { speed, hitPoints, armorClass, weapons, dexSave, saves, athletics, conSave: saves.Constitution, mageArmor, ...preparedSpells(sheet), ...knownCantrips(sheet, weapons),
    stealth, stealthTrained: trained, medicine, medicineTrained, darkvision, stealthPenalty: kit.includes('Chain Mail'),
    twoWeaponFighting: style === 'Two-Weapon Fighting',
    maneuverDC: 8 + ability + proficiencyBonus, shield, unarmed,
    fighterLevel: sheet.class === 'Fighter' ? 1 : undefined,
    initiativeBonus: dex + (feat('Alert') ? proficiencyBonus : 0) };
}

export const signed = (n: number) => n >= 0 ? '+' + n : String(n);
export function weaponLabel(w: Weapon) {
  if (w.maneuver) return w.maneuver + ' · DC ' + w.attackBonus;
  if (w.spell && w.spell.name !== 'True Strike') {
    const check = w.spell.save ? w.spell.save.slice(0, 3) + ' DC ' + w.spell.dc : signed(w.attackBonus);
    return w.name + ' ' + check + ' · 1d' + w.sides + ' · ' + w.range + ' ft';
  }
  const damage = w.dice ? w.dice + 'd' + w.sides + signed(w.damageBonus) : String(Math.max(0, w.damageBonus));
  return (w.spell ? 'True Strike · ' : '') + w.name + ' ' + signed(w.attackBonus) + ' · ' + damage +
    (w.mastery ? ' · ' + w.mastery : '');
}
