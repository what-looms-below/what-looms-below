import type { CharacterClass, Species } from './rules.ts';

export interface SpriteAppearance {
  species: Species;
  characterClass: CharacterClass;
  gender: string;
  skinColor: string;
  eyeColor: string;
  hornShape?: string;
  hairColor: string;
  beardColor: string;
  hairStyle: string;
  beardStyle: string;
  headwear: string;
  eyewear: string;
  primaryColor?: string;
  secondaryColor?: string;
}

export const hornShapes = ['Swept back', 'Upright', 'Curled'] as const;

export function defaultHorns(species: Species) {
  if (species === 'Dragonborn') return 'Swept back';
  if (species === 'Tiefling') return 'Curled';
  return undefined;
}

export const hairStyles: Record<string, string> = {
  Bald: '', Short: 'plain', Long: 'xlong', Mohawk: 'shorthawk',
  'Buzz cut': 'buzzcut', Bob: 'bob', Bun: 'bangs_bun', Pigtails: 'pigtails',
  Curls: 'curly_short', Afro: 'afro', Locs: 'dreadlocks_long',
};

export const beardStyles: Record<string, string> = {
  None: '', Stubble: 'beard/5oclock_shadow', Trimmed: 'beard/trimmed',
  Short: 'beard/basic', Medium: 'beard/medium', Long: 'beard/winter', Braided: 'beard/winter',
  Chevron: 'mustache/chevron', Horseshoe: 'mustache/horseshoe', French: 'mustache/french',
};

export const headwearStyles: Record<string, string> = {
  None: '', Headband: 'headband/tied', Tiara: 'formal/tiara', Crown: 'formal/crown',
  Hood: 'cloth/hood', 'Wizard hat': 'magic/wizard/base',
};

export const outfits = {
  Fighter: { primaryColor: '#526984', secondaryColor: '#afc5c6', description: 'Plate armor and pauldrons' },
  Rogue: { primaryColor: '#41364c', secondaryColor: '#a53847', description: 'Leather armor and scarf' },
  Druid: { primaryColor: '#508151', secondaryColor: '#345340', description: 'Tunic and cloak' },
} satisfies Record<CharacterClass, { primaryColor: string; secondaryColor: string; description: string }>;

export function outfitColors(appearance: SpriteAppearance) {
  const defaults = outfits[appearance.characterClass];
  return {
    primary: appearance.primaryColor || defaults.primaryColor,
    secondary: appearance.secondaryColor || defaults.secondaryColor,
  };
}

export interface SpriteLayer {
  path: string;
  tint?: string;
  offsetY: number;
}

/** LPC walking layers, ordered from the back of the cloak to the beard. */
export function overworldLayers(appearance: SpriteAppearance): SpriteLayer[] {
  const { characterClass, species, gender, skinColor, hairStyle, hairColor, beardStyle, beardColor } = appearance;
  // Use the unisex LPC base and its matching clothing for Neutral.
  const body = gender === 'Male' ? 'male' : gender === 'Female' ? 'female' : 'teen';
  const fit = body === 'male' ? 'male' : 'thin';
  const head = body === 'female' ? 'female' : 'male';
  const layers: SpriteLayer[] = [];
  function add(path: string, tint?: string, offsetY = 0) {
    layers.push({ path, tint, offsetY });
  }

  const { primary, secondary } = outfitColors(appearance);
  const druid = characterClass === 'Druid';
  const headY = body === 'male' ? 0 : 2;
  if (species === 'Dragonborn') add('body/tail/lizard/adult/bg', skinColor);
  if (druid) add('cape/solid/bg', secondary);
  if (hairStyle === 'Long') add('hair/xlong/adult/bg', hairColor, headY);
  add('body/bodies/' + body, skinColor);
  add('legs/pants/' + fit, '#55495b');
  add('feet/boots/basic/' + fit, '#805337');
  add('torso/clothes/longsleeve/longsleeve/' + body, primary);
  if (characterClass === 'Fighter') {
    add('torso/armour/plate/' + body);
    add('shoulders/pauldrons/' + fit, secondary);
  } else if (characterClass === 'Rogue') {
    add('torso/armour/leather/' + body);
    add('neck/scarf', secondary, headY);
  } else {
    add('cape/solid/fg', secondary);
    add('torso/waist/obi/' + fit);
  }

  if (species === 'Dragonborn') add('body/tail/lizard/adult/fg', skinColor);
  const headType = species === 'Dragonborn' ? 'lizard' : species === 'Orc' ? 'orc' : 'human';
  const headShape = species === 'Dwarf' ? 'male_plump' : head;
  add('head/heads/' + headType + '/' + headShape, skinColor, headY);
  if (species === 'Dragonborn') add('head/fins/fin/adult', skinColor, headY);
  if (species === 'Elf') add('head/ears/long/adult', skinColor, headY);
  if (species === 'Gnome') add('head/ears/elven/adult', skinColor, headY);
  if (species === 'Halfling') add('head/ears/big/adult', skinColor, headY);
  const hair = hairStyles[hairStyle];
  if (hair) add('hair/' + hair + '/adult' + (hairStyle === 'Long' ? '/fg' : ''), hairColor, headY);

  const hat = headwearStyles[appearance.headwear];
  if (hat) {
    const tint = appearance.headwear === 'Headband' ? secondary : primary;
    add('hat/' + hat + '/adult', hat.startsWith('formal/') ? undefined : tint, headY);
    if (appearance.headwear === 'Wizard hat') {
      add('hat/magic/wizard/belt/adult', undefined, headY);
      add('hat/magic/wizard/buckle/adult', undefined, headY);
    }
  }

  const beard = beardStyles[beardStyle];
  if (beard) add('beards/' + beard + (beard === 'beard/winter' ? '/' + head : ''), beardColor, headY);
  if (appearance.eyewear === 'Round glasses') add('facial/glasses/round/adult', undefined, headY);
  return layers;
}
