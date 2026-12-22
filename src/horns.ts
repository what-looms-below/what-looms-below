import { pixelArt, shadeColor } from './pixel-art.ts';
import { defaultHorns, type SpriteAppearance } from './sprite.ts';

// Local coordinates start at the temple. Mirror each horn about its own root
// so the two sides stay seated on the skull as their silhouettes change.
function horn(art: ReturnType<typeof pixelArt>, style: string, x: number, y: number, side: number, scale: number) {
  const ink = '#281c26', base = '#a36742', bone = '#ebc38a', shine = '#fff1cb';
  const points = (coords: number[]) => coords.map((value, i) =>
    i % 2 ? y + Math.round(value * scale) : x + side * Math.round(value * scale));
  function shell(...coords: number[]) {
    const outline = points(coords);
    art.fill(base, ...outline);
    art.line(ink, ...outline, outline[0], outline[1]);
  }
  if (style === 'Curled') {
    shell(-3,0, -2,-6, 3,-10, 10,-9, 14,-4, 14,3, 10,7, 5,7, 3,3, 6,1, 6,4, 9,3, 9,-2, 6,-4, 2,2);
    art.fill(bone, ...points([0,-1, 0,-6, 4,-9, 10,-8, 13,-3, 12,3, 10,5, 11,-2, 7,-6, 4,-5]));
    art.line(shine, ...points([1,-6, 5,-8, 9,-7]));
    art.line(ink, ...points([6,-9, 6,-5]));
  } else if (style === 'Upright') {
    shell(-3,0, -2,-6, 3,-12, 4,-18, 8,-11, 7,-5, 3,2);
    art.fill(bone, ...points([-2,-1, 0,-6, 4,-11, 4,-15, 6,-10, 5,-6, 1,0]));
    art.line(shine, ...points([0,-5, 4,-11, 4,-14]));
    art.line(base, ...points([1,-8, 6,-6]));
  } else {
    shell(-3,-1, 0,-6, 8,-8, 15,-13, 12,-6, 7,-1, 2,2);
    art.fill(bone, ...points([-2,-1, 1,-5, 9,-7, 13,-11, 10,-6, 2,0]));
    art.line(shine, ...points([0,-3, 3,-5, 9,-7]));
    art.line(base, ...points([5,-6, 7,-2]));
  }
  art.line(ink, ...points([-1,-4, 3,-1]));
}

export function hornPixels(appearance: SpriteAppearance, view: 'portrait' | 'up' | 'down' | 'left' | 'right') {
  const art = pixelArt();
  const fallback = defaultHorns(appearance.species);
  if (!fallback) return art.pixels;
  const style = appearance.hornShape || fallback;
  const y = appearance.species === 'Dragonborn' ? 22 : 19;
  // In three-quarter view the brow is centered over the nose at x=27.
  // Foreshorten the far horn and tuck both roots into the hair or brow.
  if (view === 'portrait') {
    const bare = ['Bald', 'Mohawk'].includes(appearance.hairStyle);
    const surface = bare ? appearance.skinColor : appearance.hairColor;
    const shadow = shadeColor(surface, -.44);
    art.fill(shadow, 14,17, 18,14, 21,17, 17,20);
    art.fill(shadow, 37,18, 41,15, 46,18, 44,22, 38,21);
    horn(art, style, 18, 17, -1, .78);
    horn(art, style, 41, 18, 1, .97);
    art.line(surface, 15,19, 18,18, 20,16);
    art.line(surface, 38,18, 41,20, 44,21);
  } else if (view === 'left' || view === 'right') {
    horn(art, style, view === 'left' ? 35 : 28, y, view === 'left' ? 1 : -1, .68);
  } else {
    horn(art, style, 25, y, -1, .66);
    horn(art, style, 38, y, 1, .66);
  }
  return art.pixels;
}
