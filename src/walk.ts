import type { Species } from './rules.ts';
import { pixelArt, shadeColor } from './pixel-art.ts';
import { hornPixels } from './horns.ts';
import type { SpriteAppearance } from './sprite.ts';

// LPC sheets use a standing frame followed by a full eight-frame stride.
export const directions = ['up', 'left', 'down', 'right'] as const;
export type Direction = typeof directions[number];
export const frameSize = 64;
export const stride = 8;

// Reserve room for the tallest body wearing a crown, even on the first row
// of the sheet where the crown already touches the top edge.
export const previewHeight = frameSize + 8;
const shoulder = 35;
const sole = 59;

const bodySizes: Partial<Record<Species, { width: number; heightChange: number }>> = {
  Gnome: { width: 56, heightChange: -10 },
  Halfling: { width: 58, heightChange: -9 },
  Dwarf: { width: 76, heightChange: -7 },
  Goliath: { width: 70, heightChange: 8 },
  Elf: { width: 54, heightChange: 0 },
};

/** Scale the dressed body as one unit so clothing follows each walking pose.
 * Keep the head unscaled and anchor the soles to a shared ground line. */
export function bodyBands(species: Species) {
  const { width, heightChange } = bodySizes[species] ?? { width: frameSize, heightChange: 0 };
  const top = previewHeight - frameSize - heightChange;
  return [
    { sourceY: 0, rows: shoulder, x: 0, y: top, width: frameSize, height: shoulder },
    { sourceY: shoulder, rows: sole - shoulder, x: (frameSize - width) / 2, y: top + shoulder,
      width, height: sole - shoulder + heightChange },
    { sourceY: sole, rows: frameSize - sole, x: (frameSize - width) / 2, y: previewHeight - (frameSize - sole),
      width, height: frameSize - sole },
  ];
}

export function nextStep(frame: number) {
  return frame % stride + 1;
}

// The head dips on different beats in profile and front/back views.
export function headDip(direction: Direction, frame: number) {
  const profile = direction === 'left' || direction === 'right';
  return frame % 4 === (profile ? 1 : 3) ? 1 : 0;
}

export function headDetails(appearance: SpriteAppearance, direction: Direction) {
  const { species, skinColor } = appearance;
  const { dot, line, pixels } = pixelArt();
  const shade = shadeColor(skinColor, -.42);
  if (species === 'Dragonborn') {
    const light = shadeColor(skinColor, .34);
    const profile = direction === 'left' || direction === 'right';
    const start = direction === 'left' ? 34 : direction === 'right' ? 23 : 26;
    const end = profile ? start + 6 : 38;
    for (let row = 0; row < 2; row++) {
      const y = (profile ? 23 : 21) + row * 2;
      for (let x = start + 2 * row; x < end; x += 4) {
        line(shade, x,y, x+1,y+1, x+2,y);
        dot(light, x+1,y);
      }
    }
    if (direction === 'down') {
      dot(shade, 29,32, 2);
      dot(shade, 33,32, 2);
      line('#2b2024', 26,31, 29,34, 34,34, 37,31);
      dot('#fff2d6', 28,33, 1,2);
      dot('#fff2d6', 35,33, 1,2);
    } else if (direction === 'up') {
      for (const x of [26,30,34]) line(shade, x,27, x+2,29, x+4,27);
    }
  } else if (direction === 'down' && species !== 'Orc') {
    dot(shade, 30,33, 4);
  }
  if (species === 'Goliath' && (direction === 'down' || direction === 'left')) {
    dot('#446579', 38,24, 2,8);
    dot('#446579', 36,24, 3,2);
  }
  return pixels;
}

export function foregroundDetails(appearance: SpriteAppearance, direction: Direction) {
  const { pixels, dot } = pixelArt();
  if (appearance.beardStyle === 'Braided' && direction !== 'up') {
    const x = direction === 'left' ? 23 : direction === 'right' ? 35 : 29;
    for (let row = 0; row < 4; row++) {
      const start = x + row % 2;
      dot(shadeColor(appearance.beardColor, -.45), start, 38 + row * 2, 5, 3);
      dot(appearance.beardColor, start + 1, 38 + row * 2, 3, 2);
    }
    dot('#edba62', x+1, 45, 4,2);
  }
  return pixels.concat(hornPixels(appearance, direction));
}

// The lizard brow is higher in profile. Fit head accessories to the actual
// eyes instead of the human eye line used by the stock LPC accessories.
export function accessoryOffset(path: string, direction: Direction) {
  const profile = direction === 'left' || direction === 'right';
  if (path.startsWith('facial/glasses/')) return profile ? -5 : -2;
  if (path.startsWith('hat/magic/')) return profile ? -5 : -3;
  if (path.startsWith('hat/headband/')) return -3;
  return 0;
}
