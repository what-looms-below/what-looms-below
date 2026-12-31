import type { CharacterClass, Species } from './rules.ts';
import type { SpriteAppearance } from './sprite.ts';

export const faces = ['1','2','3','4','5'] as const;
export type Face = typeof faces[number];
type Palette = Record<Species, [string,string,string,string,string]>;

// Older characters stored the first three sheet rows as gender labels.
export function faceId(value: unknown): Face {
  if (value === 'Male') return '1';
  if (value === 'Female') return '3';
  return faces.find(face => face === value) ?? '2';
}

// Match exposed arms, necks and tails to each face.
const complexions: Palette = {
  Human: ['#aa5534','#e09559','#ad5d39','#874329','#e3ac77'],
  Dwarf: ['#d38350','#914b32','#df8860','#a65a36','#b77452'],
  Elf: ['#bb7448','#efba88','#be7444','#73412d','#e1b992'],
  Halfling: ['#bf7446','#8c462e','#efa679','#d39063','#95462e'],
  Gnome: ['#a35936','#e7a161','#88412c','#c97947','#e59156'],
  Goliath: ['#706980','#aaa0ad','#b697a5','#787387','#938ba9'],
  Orc: ['#b99051','#b39b50','#8b9b48','#739458','#769354'],
  Tiefling: ['#b33e38','#6893bc','#b065bd','#b85426','#9b5793'],
  Dragonborn: ['#cb7626','#308786','#bb4132','#40839d','#599762'],
};

export function hero(species: Species, characterClass: CharacterClass, choice: string): SpriteAppearance {
  const face = faceId(choice);
  const {skinDye, hairDye} = dyes(species,face);
  return { species, characterClass, face, skinColor: skinDye, hairDye };
}

const hair: Palette = {
  Human: ['#392031','#993f23','#422132','#ba743e','#462428'],
  Dwarf: ['#ae4115','#2a293c','#882633','#643232','#c88a44'],
  Elf: ['#ecd2b0','#af5126','#183544','#422135','#be5740'],
  Halfling: ['#702026','#efae61','#a33729','#362731','#633246'],
  Gnome: ['#f6d5bd','#7a234e','#bc3223','#ecb965','#773824'],
  Goliath: ['#423247','#ddc9d8','#f4dacb','#333547','#c5c6e8'],
  Orc: ['#352235','#b45227','#702039','#221830','#833335'],
  Tiefling: ['#30192b','#f2d5be','#482039','#ecd2aa','#33243e'],
  Dragonborn: ['#763930','#e7cabc','#c28647','#e4bf87','#492434'],
};

export function dyes(species: Species, face: string) {
  const row = faces.indexOf(faceId(face));
  return {skinDye: complexions[species][row], hairDye: hair[species][row]};
}
