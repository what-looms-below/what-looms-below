import { facePixels } from './face.ts';
import { shadeColor } from './pixel-art.ts';
export { shadeColor } from './pixel-art.ts';
import type { CharacterClass, Species } from './rules';

export interface SpriteAppearance {
  species: Species;
  gender?: string;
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

export type SpriteKind = 'overworld' | 'face';
export function drawSprite(canvas: HTMLCanvasElement, appearance: SpriteAppearance, kind: SpriteKind): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  // The overworld artwork is quantized to a compact 16×24 tile-like sprite.
  const pixels = kind === 'face' ? facePixels(appearance) : spritePixels(appearance);
  for (const pixel of pixels) {
    context.fillStyle = pixel.color;
    if (kind !== 'overworld') context.fillRect(pixel.x, pixel.y, pixel.width, pixel.height);
    else {
      const x = Math.floor(pixel.x / 2);
      const y = Math.floor(pixel.y / 2);
      context.fillRect(x, y, Math.ceil((pixel.x + pixel.width) / 2) - x, Math.ceil((pixel.y + pixel.height) / 2) - y);
    }
  }
}
