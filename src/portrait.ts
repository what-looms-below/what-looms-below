import { castSheet, heroSheet, paintHead, shoulders } from './cast.ts';
import { ramp } from './regalia.ts';
import { lineages } from './heritage.ts';
import { pixelArt, shadeColor } from './pixel-art.ts';
import type { Species } from './rules.ts';
import type { SpriteAppearance } from './sprite.ts';

export const portraitSize = 80;
type Scene = 'grove' | 'peaks' | 'sea' | 'cavern' | 'spires';
type Theme = readonly [scene: Scene, sky: string, light: string, metal: string];

const speciesThemes: Record<Species, Theme> = {
  Dragonborn: ['peaks', '#842c26', '#ffc466', '#e3b65b'],
  Dwarf: ['cavern', '#53322c', '#ffc456', '#de934a'],
  Elf: ['grove', '#21605b', '#a8efd1', '#d2db9e'],
  Gnome: ['spires', '#785858', '#ffdb91', '#eca269'],
  Goliath: ['peaks', '#355477', '#cbf6fb', '#a9bdcf'],
  Halfling: ['grove', '#717239', '#ffe299', '#e8b351'],
  Human: ['sea', '#375276', '#ffc079', '#edc57d'],
  Orc: ['peaks', '#673f47', '#ff9053', '#afa577'],
  Tiefling: ['spires', '#572d69', '#ff8594', '#ce83bc'],
};

const lineageThemes: Record<string, Theme> = {
  Drow: ['cavern', '#38256e', '#e485ff', '#b69bfe'],
  'High Elf': ['spires', '#427ac1', '#fff2aa', '#ffcb57'],
  'Wood Elf': ['grove', '#19533f', '#badf67', '#a6cd75'],
  'Forest Gnome': ['grove', '#125953', '#81e0c3', '#ddb879'],
  'Rock Gnome': ['cavern', '#475561', '#ffbe6e', '#d38c57'],
  'Cloud’s Jaunt': ['peaks', '#709ac4', '#fff5ce', '#eee3b1'],
  'Fire’s Burn': ['peaks', '#812b37', '#ff9137', '#ff7d46'],
  'Frost’s Chill': ['peaks', '#2976aa', '#ceffff', '#9beefd'],
  'Hill’s Tumble': ['grove', '#6d703a', '#f7d980', '#cda55d'],
  'Stone’s Endurance': ['cavern', '#495161', '#bad1d7', '#bcbba5'],
  'Storm’s Thunder': ['sea', '#3b3c70', '#a590ff', '#849fe2'],
  Abyssal: ['cavern', '#344932', '#c5fb63', '#92d476'],
  Chthonic: ['spires', '#353354', '#a48ddc', '#b8afdc'],
  Infernal: ['peaks', '#711e37', '#ff6848', '#eea34f'],
};
const dragonMetals: Record<string, string> = {
  Black: '#899499', Blue: '#5495ed', Brass: '#e8ad57', Bronze: '#be8959', Copper: '#ee845a',
  Gold: '#ffd740', Green: '#77cd71', Red: '#da4534', Silver: '#d3e2f5', White: '#fffaf0',
};
const elements: Record<string, Theme> = {
  Acid: ['cavern', '#38402f', '#cdea52', '#caba65'],
  Poison: ['grove', '#193d2d', '#88fc91', '#91d382'],
  Fire: speciesThemes.Dragonborn,
  Cold: ['peaks', '#386491', '#c3fcff', '#8bd5fe'],
  Lightning: ['sea', '#3c3b79', '#ffe779', '#d9bc62'],
};

const generic: Record<string, Theme> = {
  'Amber coast': ['sea', '#934052', '#ffcb71', '#efba69'],
  'Moonlit pines': ['grove', '#183e62', '#79ced2', '#b2e2e8'],
  'Crystal hollow': ['cavern', '#30355e', '#62ebeb', '#8c9bef'],
  'Rose citadel': ['spires', '#753e71', '#ffae9f', '#f6bc9d'],
  'Snowy pass': ['peaks', '#43588f', '#ffe0e7', '#d3c3ed'],
};
export const portraitOptions = Object.keys(generic);

export function portraitTheme(species: Species, lineage: string, override: string): Theme {
  if (Object.hasOwn(generic, override)) return generic[override];
  if (!lineages[species]?.includes(lineage)) return speciesThemes[species];
  if (species !== 'Dragonborn') return lineageThemes[lineage];
  const [color, element] = lineage.slice(0, -1).split(' (');
  const [scene, sky, light] = elements[element];
  return [scene, sky, light, dragonMetals[color]];
}

export function portraitPixels(_look: SpriteAppearance, theme: Theme, frameOnly = false) {
  const [scene, sky, light, metal] = theme;
  const { pixels, dot, line, fill } = pixelArt();
  const ink = '#100f20';
  const shadow = shadeColor(sky, -.6);
  const mid = shadeColor(sky, -.27);
  const rim = shadeColor(metal, -.55);
  const glint = shadeColor(metal, .55);
  for (let y = 0; y < 80; y += 3) dot(shadeColor(sky, Math.min(.38, y / 75 - .35)), 0, y, 80, Math.min(3, 80 - y));
  for (const [x,y] of [[11,16],[18,10],[65,11],[71,27]]) dot(light,x,y,2);
  for (let y = -7; y <= 7; y++) {
    const radius = Math.round(Math.sqrt(49 - y * y));
    dot(light, 60 - radius, 19 + y, 2 * radius + 1);
  }
  fill(mid, 2,42, 16,26, 30,39, 43,24, 58,37, 70,28, 78,36, 78,77, 2,77);
  for (const right of [false, true]) {
    const x = (n: number) => right ? 79 - n : n;
    if (scene === 'grove') {
      for (const [base, top] of [[17,22], [9,10]]) {
        dot(shadow, x(base), top, 2, 58);
        for (let j = 0; j < 5; j++) {
          const y = top + j * 7;
          fill(shadow, x(base),y, x(base + 5 + j),y+13, x(base - 5 - j),y+13);
          line(mid, x(base),y, x(base + 4),y+8);
        }
      }
    } else if (scene === 'spires') {
      for (const [left, top] of [[6,13], [14,27]]) {
        dot(shadow, x(right ? left + 6 : left), top+11, 7, 42);
        fill(rim, x(left+3),top, x(left+7),top+11, x(left-1),top+11);
        line(metal, x(left+3),top, x(left+7),top+11);
        for (let j = 14; j < 36; j += 7) dot(light, x(left+3), top+j, 1, 3);
      }
    } else if (scene === 'cavern') {
      for (const [base, depth] of [[8,32], [14,21], [23,13]]) {
        fill(shadow, x(base-5),2, x(base+6),2, x(base),depth);
        line(mid, x(base+6),2, x(base),depth);
        fill(light, x(base-4),64, x(base),depth+6, x(base+4),64);
        fill(sky, x(base),64, x(base),depth+6, x(base+4),64);
      }
    } else if (scene === 'peaks') {
      fill(shadow, x(1),32, x(12),17, x(31),49, x(1),64);
      fill(light, x(6),25, x(12),17, x(19),29, x(12),24, x(10),27, x(10),23);
    }
  }
  if (scene === 'sea') {
    dot(shadow, 0, 40, 80, 36);
    for (let i = 0; i < 30; i++) dot(i % 3 ? sky : light, (i * 23) % 72, 40 + i, 7);
    for (const x of [10, 17]) line(ink, x,19+x%4, x+2,21+x%4, x+4,19+x%4);
  }
  // Keep the landscape visible at the edges and separate the silhouette
  // from its busiest details without resampling the face pixels.
  fill(shadeColor(sky,.23), 11,53, 11,30, 25,18, 50,18, 68,31, 68,56, 49,71, 22,69);
  if (frameOnly) pixels.length = 0;
  for (const [i, color] of [ink, metal, rim, ink].entries()) {
    const end = 79 - i;
    line(color, i,i, end,i, end,end, i,end, i,i);
  }
  for (const x of [5, 74]) for (const y of [5, 74]) {
    fill(rim, x,y-5, x+5,y, x,y+5, x-5,y);
    line(metal, x-4,y, x,y-4, x+4,y, x,y+4, x-4,y);
    dot(glint, x-1,y-1, 3,3);
  }
  fill(rim, 31,1, 40,8, 49,1);
  line(metal, 31,1, 40,8, 49,1);
  fill(light, 37,3, 40,1, 43,3, 40,6);
  dot(glint, 39,2, 2);
  return pixels;
}

export const expressions = ['Neutral', 'Happy', 'Embarrassed', 'Angry'] as const;
const requests = new WeakMap<HTMLCanvasElement, symbol>();

const scenery = new WeakMap<HTMLCanvasElement, {key:string; background:HTMLCanvasElement; frame:HTMLCanvasElement}>();

function portraitLayer(look: SpriteAppearance, theme: Theme, frame: boolean) {
  const layer = document.createElement('canvas');
  layer.width = layer.height = portraitSize*3;
  const ctx = layer.getContext('2d')!;
  for (const p of portraitPixels(look,theme,frame)) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x*3,p.y*3,p.width*3,p.height*3);
  }
  return layer;
}

export async function renderPortrait(canvas: HTMLCanvasElement, look: SpriteAppearance, theme: Theme, root = './',
  expression: typeof expressions[number] = 'Neutral') {
  const request = Symbol();
  requests.set(canvas,request);
  const [sheet,heads] = await Promise.all([castSheet(root),heroSheet(root,look,expression !== 'Neutral')]);
  if (requests.get(canvas) !== request) return;
  const key = theme.join('/');
  let layers = scenery.get(canvas);
  if (layers?.key !== key) {
    canvas.width = canvas.height = portraitSize*3;
    layers = {key, background: portraitLayer(look,theme,false), frame: portraitLayer(look,theme,true)};
    scenery.set(canvas,layers);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(layers.background,0,0);
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = ramp(look.skinColor,-.46);
  ctx.fillRect(88,126,60,78);
  ctx.drawImage(shoulders(sheet,look),-14,144,268,114);
  paintHead(ctx,heads,expression === 'Neutral' ? 'rest' : expression,0,0,240);
  ctx.drawImage(layers.frame,0,0);
}
