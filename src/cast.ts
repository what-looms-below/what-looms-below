import { dyes, faces } from './roster.ts';
import { costumeRows, dyeChannel } from './costume.ts';
import { ramp } from './regalia.ts';
import { outfitColors, type SpriteAppearance } from './sprite.ts';

const sheets = new Map<string,Promise<HTMLImageElement>>();

function loadSheet(url: string) {
  let sheet = sheets.get(url);
  if (!sheet) {
    const image = new Image();
    image.src = url;
    sheet = image.decode().then(() => image).catch(error => {
      sheets.delete(url);
      throw error;
    });
    sheets.set(url,sheet);
  }
  return sheet;
}


export function castSheet(root: string) {
  return loadSheet(root + 'cast.png');
}

// Warm pixels encode skin, cool pixels encode hair and horns. Preserve the
// dark outline and white of the eyes. Sign selects the dye, magnitude its shade.
export function faceTone(r: number, g: number, b: number) {
  if (Math.max(r,g,b) < 44 || Math.max(r,g,b)-Math.min(r,g,b) < 12) return 0;
  if (r > b) return Math.max(1,Math.round((r*3+g*6+b)/10));
  return -Math.max(1,Math.round((r+g*4+b*5)/10));
}

// Classify a painted row once. During a drag, only the shade lookup changes.
// Retain one row per atlas so memory use is independent of the number of edits.
const sources = new WeakMap<HTMLImageElement, {
  row: number;
  pixels: ImageData;
  original: Uint8ClampedArray;
  mask: Int16Array;
  canvas: HTMLCanvasElement;
}>();

function dyeSource(sheet: HTMLImageElement, row: number) {
  const cached = sources.get(sheet);
  if (cached?.row === row) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;
  const top = row*240;
  ctx.drawImage(sheet,0,top,960,240,0,0,960,240);
  const pixels = ctx.getImageData(0,0,960,240);
  const p = pixels.data;
  const mask = new Int16Array(p.length/4);
  for (let i=0;i<p.length;i+=4) {
    if (p[i+3]) mask[i/4] = faceTone(p[i],p[i+1],p[i+2]);
  }
  const source = { row, pixels, mask, canvas, original: p.slice() };
  sources.set(sheet,source);
  return source;
}

const tinted = new WeakMap<HTMLImageElement, {key:string; canvas:HTMLCanvasElement}>();

export async function heroSheet(root: string, look: SpriteAppearance, alternate = false) {
  const sheet = await loadSheet(root + (alternate ? 'moods/' : 'heroes/') + look.species + '.png');
  const defaults = dyes(look.species,look.face);
  const skin = look.skinColor || defaults.skinDye;
  const hair = look.hairDye || defaults.hairDye;
  const row = faces.indexOf(look.face);
  const key = row + skin + '/' + hair;
  const cached = tinted.get(sheet);
  if (cached?.key === key) return cached.canvas;
  const source = dyeSource(sheet,row);
  const { pixels, mask, canvas } = source;
  const p = pixels.data;
  p.set(source.original);
  const palette = (color: string) => Array.from({length:256}, (_,light) =>
    parseInt(ramp(color,Math.max(-.95, (light-136)/140)).slice(1),16));
  const complexion = palette(skin);
  const locks = palette(hair);
  for (let pixel=0;pixel<mask.length;pixel++) {
    const tone = mask[pixel];
    if (!tone) continue;
    const shades = tone < 0 ? locks : complexion;
    const rgb = shades[Math.abs(tone)];
    const i = pixel*4;
    p[i] = rgb>>16;
    p[i+1] = rgb>>8 & 255;
    p[i+2] = rgb & 255;
  }
  canvas.getContext('2d')!.putImageData(pixels,0,0);
  tinted.set(sheet,{key,canvas});
  return canvas;
}

// The whole silhouette turns as a unit, including ears, hair, horns and beard.
const column = { rest: 0, down: 1, left: 2, up: 3, Happy: 0, Embarrassed: 1, Angry: 2 };
export function paintHead(ctx: CanvasRenderingContext2D, sheet: CanvasImageSource,
  view: keyof typeof column, x: number, y: number, span: number) {
  ctx.drawImage(sheet,column[view]*240,0,240,240,x,y,span,span);
}

const size = 160;

export function shoulders(sheet: HTMLImageElement, look: SpriteAppearance) {
  const index = costumeRows[look.characterClass];
  const part = document.createElement('canvas');
  part.width = part.height = size;
  const ctx = part.getContext('2d')!;
  ctx.drawImage(sheet,index%8*size,Math.floor(index/8)*size,size,size,0,0,size,size);
  const pixels = ctx.getImageData(0,0,size,size);
  const p = pixels.data;
  const colors = outfitColors(look);
  const shades = new Map<number,number>();
  for (let i=0;i<p.length;i+=4) {
    const r=p[i], g=p[i+1], b=p[i+2];
    if (!p[i+3] || Math.max(r,g,b)<43) continue;
    const channel = dyeChannel(r,g,b);
    if (!channel) continue;
    const color = colors[channel];
    const light = ((channel === 'primary' ? b : g+20)-124)/150;
    const value = Math.round(Math.max(-.95,Math.min(.94,light))*32);
    const key = channel === 'primary' ? value : value + 512;
    let rgb = shades.get(key);
    if (rgb === undefined) {
      rgb = parseInt(ramp(color,value/32).slice(1),16);
      shades.set(key,rgb);
    }
    p[i] = rgb>>16;
    p[i+1] = rgb>>8 & 255;
    p[i+2] = rgb & 255;
  }
  ctx.putImageData(pixels,0,0);
  return part;
}

