import type { CharacterClass, Species } from './rules';

export interface SpriteAppearance {
  species: Species;
  characterClass: CharacterClass;
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  hairStyle: string;
  beardStyle: string;
}

export interface PixelRect { x: number; y: number; width: number; height: number; color: string }
const OUTLINE = '#20232a';
const METAL = '#a8bdba';
const GOLD = '#d7bd77';

/** Mix a user-selected color with black or white for the sprite's fixed shading palette. */
export function shadeColor(color: string, amount: number): string {
  const valid = /^#[0-9a-f]{6}$/i.test(color) ? color : '#808080';
  const target = amount < 0 ? 0 : 255;
  const weight = Math.abs(amount);
  const channels = [1, 3, 5].map(index => {
    const channel = parseInt(valid.slice(index, index + 2), 16);
    return Math.round(channel + (target - channel) * weight).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

/** Compose the same 32×48 pixel sprite for the designer and future game rendering. */
export function spritePixels(appearance: SpriteAppearance): PixelRect[] {
  const { species, characterClass, skinColor: skin, hairColor: hair, outfitColor: outfit, hairStyle, beardStyle } = appearance;
  const pixels: PixelRect[] = [];
  const rect = (x: number, y: number, width: number, height: number, color: string): void => { pixels.push({ x, y, width, height, color }); };
  const shadow = shadeColor(skin, -0.3);
  const light = shadeColor(skin, 0.2);
  const fabricShadow = shadeColor(outfit, -0.4);
  const fabricLight = shadeColor(outfit, 0.25);
  const hairLight = shadeColor(hair, 0.2);
  const small = species === 'Gnome' || species === 'Halfling';
  const broad = species === 'Dwarf' || species === 'Goliath' || species === 'Orc';

  // A cape, hood, or cloak silhouette makes each class readable at game scale.
  if (characterClass === 'Druid') {
    rect(6, 25, 20, 17, OUTLINE); rect(7, 26, 18, 15, fabricShadow); rect(5, 37, 22, 6, OUTLINE); rect(6, 37, 20, 5, fabricShadow);
  } else if (characterClass === 'Rogue') {
    rect(7, 23, 18, 15, OUTLINE); rect(8, 24, 16, 13, fabricShadow); rect(9, 20, 14, 7, fabricShadow);
  }
  // Hair behind the head; long hair remains visible around the shoulders.
  if (hairStyle === 'Long') { rect(8, 8, 16, 18, OUTLINE); rect(9, 8, 14, 17, hair); }
  // Legs, boots, and class-specific silhouette.
  rect(10, 34, 12, 10, OUTLINE); rect(11, 34, 4, 8, fabricShadow); rect(17, 34, 4, 8, fabricShadow);
  rect(9, 42, 6, 3, OUTLINE); rect(17, 42, 6, 3, OUTLINE); rect(10, 42, 4, 2, '#6d5542'); rect(18, 42, 4, 2, '#6d5542');
  if (small) { rect(9, 42, 6, 3, '#6d5542'); rect(17, 42, 6, 3, '#6d5542'); }
  const torsoX = broad ? 7 : 8;
  const torsoWidth = broad ? 18 : 16;
  rect(torsoX, 23, torsoWidth, 14, OUTLINE); rect(torsoX + 1, 24, torsoWidth - 2, 12, outfit);
  rect(torsoX + 1, 24, 2, 11, fabricShadow); rect(torsoX + torsoWidth - 3, 25, 2, 10, fabricShadow);
  rect(5, 25, 4, 10, OUTLINE); rect(23, 25, 4, 10, OUTLINE);
  rect(6, 26, 3, 7, outfit); rect(23, 26, 3, 7, fabricShadow);
  rect(6, 33, 3, 3, skin); rect(23, 33, 3, 3, skin);
  if (characterClass === 'Fighter') {
    // Plate pauldrons and breastplate.
    rect(5, 24, 6, 4, OUTLINE); rect(21, 24, 6, 4, OUTLINE);
    rect(6, 24, 5, 3, METAL); rect(21, 24, 5, 3, METAL);
    rect(11, 25, 10, 8, METAL); rect(12, 26, 8, 6, '#758f8d'); rect(15, 26, 2, 5, '#d7dfd1');
  } else if (characterClass === 'Rogue') {
    // Scarf, cross-body strap, and a small hip dagger.
    rect(10, 23, 12, 3, '#762f39'); rect(11, 24, 6, 2, '#aa5251');
    for (let i = 0; i < 7; i++) rect(10 + i, 26 + i, 2, 2, '#c6a572');
    rect(24, 33, 2, 7, METAL); rect(23, 34, 4, 1, GOLD);
  } else {
    // Layered robe and leaf clasp.
    rect(14, 25, 4, 11, fabricLight); rect(10, 35, 12, 6, outfit); rect(15, 25, 2, 2, GOLD);
    rect(6, 25, 4, 3, '#8ba778'); rect(22, 25, 4, 3, '#8ba778');
  }
  rect(9, 33, 14, 2, '#5a4032'); rect(15, 33, 2, 2, GOLD);
  // Neck and ears.
  rect(13, 20, 6, 5, OUTLINE); rect(14, 20, 4, 4, shadow);
  const pointed = ['Elf', 'Gnome', 'Orc'].includes(species);
  if (pointed) {
    rect(4, 10, 6, 3, OUTLINE); rect(22, 10, 6, 3, OUTLINE);
    rect(5, 10, 5, 2, skin); rect(22, 10, 5, 2, skin); rect(7, 12, 3, 3, shadow); rect(22, 12, 3, 3, shadow);
  } else {
    rect(7, 11, 3, 5, OUTLINE); rect(22, 11, 3, 5, OUTLINE); rect(8, 12, 2, 3, skin); rect(22, 12, 2, 3, skin);
  }
  // Horns and dragonborn crest are drawn behind the face and hair.
  if (species === 'Tiefling' || species === 'Dragonborn') {
    rect(6, 3, 3, 7, OUTLINE); rect(7, 2, 2, 7, '#c8b89a'); rect(23, 3, 3, 7, OUTLINE); rect(23, 2, 2, 7, '#c8b89a');
    if (species === 'Dragonborn') { rect(10, 3, 12, 2, shadow); rect(12, 1, 2, 4, shadow); rect(18, 1, 2, 4, shadow); }
  }
  // Face.
  rect(9, 5, 14, 16, OUTLINE); rect(8, 8, 16, 9, OUTLINE);
  rect(10, 6, 12, 14, skin); rect(9, 9, 14, 7, skin); rect(11, 7, 3, 2, light);
  rect(10, 17, 12, 2, shadow); rect(11, 19, 10, 2, shadow);
  rect(11, 12, 2, 2, OUTLINE); rect(19, 12, 2, 2, OUTLINE); rect(12, 12, 1, 1, '#e8e4ce'); rect(19, 12, 1, 1, '#e8e4ce');
  rect(15, 14, 2, 2, shadow); rect(14, 18, 4, 1, OUTLINE);
  if (species === 'Dragonborn') { rect(11, 15, 10, 4, shadow); rect(12, 15, 8, 3, light); rect(13, 16, 1, 1, OUTLINE); rect(18, 16, 1, 1, OUTLINE); }
  if (species === 'Orc') { rect(11, 17, 2, 3, '#f1e4c4'); rect(19, 17, 2, 3, '#f1e4c4'); }
  if (species === 'Goliath') { rect(10, 9, 2, 5, '#648688'); rect(12, 9, 2, 2, '#648688'); }
  if (species === 'Halfling') { rect(11, 15, 1, 1, shadow); rect(20, 15, 1, 1, shadow); }
  if (species === 'Gnome') { rect(10, 10, 4, 1, hair); rect(18, 10, 4, 1, hair); }
  if (species === 'Dwarf') { rect(9, 14, 1, 4, shadow); rect(22, 14, 1, 4, shadow); }
  if (species === 'Human') { rect(14, 16, 1, 1, light); }
  if (species === 'Elf') { rect(10, 9, 2, 1, light); rect(20, 9, 2, 1, light); }
  // Foreground hair and beard.
  if (hairStyle === 'Short' || hairStyle === 'Long') {
    rect(9, 5, 14, 3, OUTLINE); rect(10, 4, 12, 3, hair); rect(9, 7, 14, 2, hair); rect(10, 5, 7, 1, hairLight); rect(9, 9, 2, 3, hair); rect(21, 9, 2, 3, hair);
  } else if (hairStyle === 'Mohawk') {
    rect(13, 1, 6, 6, OUTLINE); rect(14, 0, 4, 6, hair); rect(15, 1, 2, 3, hairLight);
  }
  if (beardStyle !== 'None') {
    rect(10, 17, 3, 4, hair); rect(19, 17, 3, 4, hair); rect(12, 20, 8, 2, hair); rect(13, 18, 6, 1, hairLight);
    if (beardStyle === 'Long' || beardStyle === 'Braided') { rect(12, 21, 8, 4, OUTLINE); rect(13, 21, 6, 4, hair); }
    if (beardStyle === 'Braided') { rect(14, 24, 4, 4, hair); rect(15, 25, 2, 1, GOLD); rect(14, 27, 4, 1, GOLD); }
  }
  return pixels;
}

/** A separate, larger trainer-style illustration, composed on a 64×80 pixel grid. */
export function trainerPixels(appearance: SpriteAppearance): PixelRect[] {
  const { species, characterClass, skinColor: skin, hairColor: hair, outfitColor: outfit, hairStyle, beardStyle } = appearance;
  const pixels: PixelRect[] = [];
  const rect = (x: number, y: number, width: number, height: number, color: string): void => { pixels.push({ x, y, width, height, color }); };
  // Stepped shapes keep all contours on the source pixel grid.
  const rows = (y: number, left: number[], right: number[], color: string): void => {
    left.forEach((x, i) => rect(x, y + i, right[i] - x + 1, 1, color));
  };
  const skinDark = shadeColor(skin, -0.3);
  const skinLight = shadeColor(skin, 0.22);
  const fabricDark = shadeColor(outfit, -0.42);
  const fabricLight = shadeColor(outfit, 0.25);
  const hairDark = shadeColor(hair, -0.38);
  const hairLight = shadeColor(hair, 0.24);
  const ink = '#292a32';
  const leather = '#795440';
  const trim = '#e5c789';
  const metalDark = '#637f82';
  const metalLight = '#c9dad2';

  // Back layers: a cloak, hair and a class silhouette behind the figure.
  if (characterClass === 'Druid' || characterClass === 'Rogue') {
    rows(29, [18, 15, 13, 12, 11, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4], [44, 46, 48, 48, 49, 50, 50, 51, 51, 52, 52, 53, 53, 54, 54, 55], ink);
    rect(11, 33, 38, 15, fabricDark); rect(8, 44, 44, 5, fabricDark);
  }
  if (hairStyle === 'Long') { rect(20, 10, 27, 24, ink); rect(21, 11, 25, 22, hairDark); rect(22, 14, 3, 18, hair); }
  // Feet and legs use an offset stance rather than a symmetric doll pose.
  rect(21, 56, 13, 16, ink); rect(34, 55, 12, 17, ink);
  rect(22, 57, 10, 13, fabricDark); rect(35, 56, 9, 13, fabricDark);
  rect(23, 58, 3, 10, outfit); rect(39, 57, 3, 9, outfit);
  rect(17, 69, 16, 7, ink); rect(36, 68, 15, 8, ink);
  rect(18, 70, 13, 4, leather); rect(37, 69, 12, 5, leather);
  rect(18, 74, 13, 2, '#4d3e37'); rect(37, 74, 13, 2, '#4d3e37');
  rect(22, 69, 3, 2, trim); rect(41, 69, 3, 2, trim);
  // Arms are offset, with one hand resting near the hip.
  rect(11, 34, 10, 19, ink); rect(12, 35, 8, 14, outfit); rect(12, 39, 3, 10, fabricDark);
  rect(13, 48, 7, 6, ink); rect(14, 48, 5, 5, skin); rect(14, 51, 5, 2, skinDark);
  rect(45, 33, 9, 12, ink); rect(47, 34, 6, 10, outfit); rect(51, 40, 4, 8, ink); rect(49, 45, 5, 5, skin);
  // Torso, with a bright edge and a shadow side.
  rows(27, [23, 20, 18, 17, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 19, 19, 19, 20, 20], [40, 43, 45, 46, 46, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 46, 46, 46, 45, 45, 45, 44, 44], ink);
  rect(19, 31, 26, 22, outfit); rect(18, 34, 28, 14, outfit); rect(19, 32, 4, 18, fabricLight); rect(42, 33, 4, 17, fabricDark);
  if (characterClass === 'Fighter') {
    // Layered breastplate, segmented pauldrons and a sword at the hip.
    rect(18, 30, 11, 6, ink); rect(19, 30, 9, 4, metalDark); rect(20, 30, 8, 2, metalLight);
    rect(39, 29, 10, 7, ink); rect(40, 30, 8, 4, metalDark); rect(40, 30, 7, 2, metalLight);
    rect(23, 32, 18, 17, ink); rect(24, 33, 16, 15, metalDark); rect(25, 33, 14, 3, metalLight);
    rect(25, 37, 3, 9, metalLight); rect(29, 43, 9, 2, '#a7bdb5'); rect(30, 37, 6, 1, trim);
    rect(48, 49, 3, 17, ink); rect(49, 49, 2, 15, metalLight); rect(46, 49, 7, 2, trim);
  } else if (characterClass === 'Rogue') {
    // Cowl, sash and diagonal leather harness.
    rect(19, 28, 25, 5, '#713947'); rect(21, 29, 17, 2, '#b06161');
    for (let i = 0; i < 13; i++) { rect(22 + i, 33 + i, 3, 2, ink); rect(23 + i, 33 + i, 2, 1, '#c69a66'); }
    rect(37, 47, 6, 7, leather); rect(38, 48, 4, 4, '#a77a57'); rect(39, 48, 2, 1, trim);
    rect(48, 46, 2, 12, ink); rect(49, 46, 1, 10, metalLight); rect(46, 46, 6, 2, trim);
  } else {
    // Robe, leaf motif, and a staff with a green stone.
    rect(28, 31, 9, 22, fabricLight); rect(31, 33, 4, 18, outfit); rect(19, 51, 27, 11, ink);
    rect(20, 52, 25, 9, outfit); rect(21, 53, 4, 7, fabricLight); rect(39, 53, 5, 7, fabricDark);
    rect(30, 34, 4, 3, '#9dbc79'); rect(31, 32, 2, 7, '#456e4e'); rect(28, 35, 7, 1, '#456e4e');
    rect(9, 23, 3, 46, ink); rect(10, 23, 2, 44, leather); rect(8, 20, 6, 6, ink); rect(9, 20, 4, 4, '#9ac68b'); rect(10, 20, 2, 2, '#d7e5a5');
  }
  rect(19, 50, 26, 3, ink); rect(20, 50, 24, 2, leather); rect(31, 49, 5, 4, trim); rect(32, 50, 3, 2, '#786348');
  // Neck and face in a slight three-quarter view.
  rect(27, 23, 13, 9, ink); rect(28, 23, 11, 7, skinDark); rect(29, 24, 6, 5, skin);
  if (species === 'Elf' || species === 'Gnome' || species === 'Orc') {
    rows(14, [11, 12, 13, 14, 15, 16], [25, 25, 25, 25, 25, 24], ink);
    rows(15, [13, 14, 15, 16], [24, 24, 24, 23], skinDark);
    rect(42, 15, 11, 3, ink); rect(43, 15, 8, 2, skin);
  } else { rect(19, 16, 5, 7, ink); rect(20, 17, 4, 5, skinDark); rect(43, 16, 4, 7, ink); rect(43, 17, 3, 5, skin); }
  if (species === 'Tiefling' || species === 'Dragonborn') {
    rect(18, 5, 4, 10, ink); rect(19, 3, 2, 10, trim); rect(43, 4, 4, 10, ink); rect(44, 2, 2, 10, trim);
    if (species === 'Dragonborn') { rect(23, 3, 5, 5, skinDark); rect(36, 2, 4, 6, skinDark); }
  }
  rows(7, [26, 23, 22, 21, 20, 20, 20, 20, 20, 20, 20, 20, 21, 21, 22, 22, 23, 24, 25, 26, 27, 29], [40, 43, 44, 44, 45, 45, 45, 45, 45, 45, 45, 45, 45, 44, 44, 43, 42, 41, 40, 39, 38, 36], ink);
  rect(23, 10, 20, 13, skin); rect(22, 13, 22, 7, skin); rect(24, 21, 17, 4, skin); rect(26, 24, 13, 3, skinDark);
  rect(24, 10, 8, 3, skinLight); rect(40, 13, 3, 9, skinDark);
  rect(25, 16, 5, 3, ink); rect(36, 16, 5, 3, ink); rect(26, 16, 2, 1, '#faf2dc'); rect(37, 16, 2, 1, '#faf2dc');
  rect(32, 18, 3, 3, skinDark); rect(31, 23, 7, 1, ink); rect(32, 24, 5, 1, skinLight);
  if (species === 'Dragonborn') { rect(28, 19, 13, 5, skinDark); rect(29, 19, 11, 3, skinLight); rect(30, 20, 2, 1, ink); rect(38, 20, 2, 1, ink); }
  if (species === 'Orc') { rect(27, 22, 3, 4, '#f3e7cc'); rect(38, 22, 3, 4, '#f3e7cc'); }
  if (species === 'Goliath') { rect(23, 12, 3, 8, '#719395'); rect(26, 12, 3, 2, '#719395'); rect(24, 19, 2, 2, '#719395'); }
  if (species === 'Halfling') { rect(25, 20, 2, 1, skinDark); rect(39, 20, 2, 1, skinDark); }
  if (species === 'Dwarf') { rect(21, 18, 2, 4, skinDark); rect(42, 18, 2, 4, skinDark); }
  if (species === 'Gnome') { rect(24, 13, 6, 2, hair); rect(36, 13, 6, 2, hair); }
  if (species === 'Elf') { rect(24, 12, 4, 1, skinLight); rect(39, 12, 3, 1, skinLight); }
  if (species === 'Human') rect(30, 20, 1, 1, skinLight);
  if (hairStyle === 'Short' || hairStyle === 'Long') {
    rows(5, [26, 23, 22, 21, 20, 20, 21, 21], [40, 43, 44, 45, 45, 45, 45, 44], ink);
    rect(23, 7, 20, 5, hair); rect(22, 9, 22, 4, hair); rect(23, 12, 13, 3, hair);
    rect(23, 8, 13, 1, hairLight); rect(25, 7, 8, 1, hairLight); rect(21, 12, 3, 7, hairDark); rect(42, 12, 3, 6, hairDark);
    rect(35, 12, 5, 2, hairDark); rect(38, 13, 3, 2, hairDark);
  } else if (hairStyle === 'Mohawk') {
    rect(28, 1, 11, 8, ink); rect(30, 0, 7, 8, hair); rect(31, 1, 3, 5, hairLight);
  }
  if (beardStyle !== 'None') {
    rect(23, 21, 4, 5, hair); rect(40, 21, 3, 4, hair); rect(26, 25, 13, 3, hair); rect(28, 23, 11, 2, hairDark);
    rect(29, 24, 8, 1, hairLight);
    if (beardStyle === 'Long' || beardStyle === 'Braided') { rect(27, 27, 12, 6, ink); rect(28, 27, 10, 5, hair); rect(30, 28, 2, 4, hairLight); }
    if (beardStyle === 'Braided') { rect(31, 32, 5, 6, hairDark); rect(32, 33, 3, 1, trim); rect(32, 36, 3, 1, trim); }
  }
  return pixels;
}

export type SpriteKind = 'overworld' | 'trainer';
export function drawSprite(canvas: HTMLCanvasElement, appearance: SpriteAppearance, kind: SpriteKind): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  // The overworld artwork is quantized to a compact 16×24 tile-like sprite.
  const pixels = kind === 'trainer' ? trainerPixels(appearance) : spritePixels(appearance);
  for (const pixel of pixels) {
    context.fillStyle = pixel.color;
    if (kind === 'trainer') context.fillRect(pixel.x, pixel.y, pixel.width, pixel.height);
    else {
      const x = Math.floor(pixel.x / 2);
      const y = Math.floor(pixel.y / 2);
      context.fillRect(x, y, Math.ceil((pixel.x + pixel.width) / 2) - x, Math.ceil((pixel.y + pixel.height) / 2) - y);
    }
  }
}
