import type { Face } from './roster.ts';
import type { CharacterClass, Species } from './rules.ts';

export interface SpriteAppearance {
  species: Species;
  characterClass: CharacterClass;
  face: Face;
  skinColor: string;
  hairDye?: string;
  primaryColor?: string;
  secondaryColor?: string;
}

export const outfits = {
  Bard: { primaryColor: '#80526e', secondaryColor: '#d3a859', description: 'Embroidered coat and short cape' },
  Cleric: { primaryColor: '#d6d3bc', secondaryColor: '#b89c58', description: 'Chainmail and sun surcoat' },
  Monk: { primaryColor: '#a76b43', secondaryColor: '#543e35', description: 'Wrapped gi and knotted sash' },
  Paladin: { primaryColor: '#637493', secondaryColor: '#d8bc70', description: 'Gilded plate and sun cape' },
  Ranger: { primaryColor: '#567049', secondaryColor: '#66523b', description: 'Leaf mantle and field boots' },
  Sorcerer: { primaryColor: '#765382', secondaryColor: '#a67eae', description: 'Fitted jacket and split sash' },
  Warlock: { primaryColor: '#473b59', secondaryColor: '#9a557d', description: 'Feathered collar and ragged coat' },
  Wizard: { primaryColor: '#435c8b', secondaryColor: '#9aaed1', description: 'Star cloak and long robes' },
  Barbarian: { primaryColor: '#805c42', secondaryColor: '#a34436', description: 'Fur mantle and leather harness' },
  Fighter: { primaryColor: '#526984', secondaryColor: '#afc5c6', description: 'Steel plate and tabard' },
  Rogue: { primaryColor: '#41364c', secondaryColor: '#a53847', description: 'Trailing scarf and belted leathers' },
  Druid: { primaryColor: '#508151', secondaryColor: '#345340', description: 'Layered leaves and antler clasp' },
} satisfies Record<CharacterClass, { primaryColor: string; secondaryColor: string; description: string }>;

export function outfitColors(appearance: SpriteAppearance) {
  const defaults = outfits[appearance.characterClass];
  return {
    primary: appearance.primaryColor || defaults.primaryColor,
    secondary: appearance.secondaryColor || defaults.secondaryColor,
  };
}

