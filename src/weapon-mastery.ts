export type Mastery = 'Cleave' | 'Graze' | 'Nick' | 'Push' | 'Sap' | 'Slow' | 'Topple' | 'Vex';

// Mastery is tied to weapon type, independent of the class learning it.
export const weaponMasteries: Record<string, Mastery> = {
  Club: 'Slow', Dagger: 'Nick', Greatclub: 'Push', Handaxe: 'Vex', Javelin: 'Slow',
  'Light Hammer': 'Nick', Mace: 'Sap', Quarterstaff: 'Topple', Sickle: 'Nick', Spear: 'Sap',
  Dart: 'Vex', 'Light Crossbow': 'Slow', Shortbow: 'Vex', Sling: 'Slow',
  Battleaxe: 'Topple', Flail: 'Sap', Glaive: 'Graze', Greataxe: 'Cleave', Greatsword: 'Graze',
  Halberd: 'Cleave', Lance: 'Topple', Longsword: 'Sap', Maul: 'Topple', Morningstar: 'Sap',
  Pike: 'Push', Rapier: 'Vex', Scimitar: 'Nick', Shortsword: 'Vex', Trident: 'Topple',
  'War Pick': 'Sap', Warhammer: 'Push', Whip: 'Slow', Blowgun: 'Vex', 'Hand Crossbow': 'Vex',
  'Heavy Crossbow': 'Push', Longbow: 'Slow', Musket: 'Slow', Pistol: 'Vex',
};
