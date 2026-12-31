import { outfitColors, type SpriteAppearance } from './sprite.ts';
import { bodyBands, frameSize, previewHeight, type Direction } from './walk.ts';
import { ramp } from './regalia.ts';

export const scale = 2;
export const tileWidth = frameSize * scale;
export const tileHeight = previewHeight * scale;
export const costumeRows = {
  Fighter: 0, Paladin: 1, Barbarian: 2, Monk: 3,
  Ranger: 4, Rogue: 5, Bard: 6, Druid: 7,
  Wizard: 8, Sorcerer: 9, Warlock: 10, Cleric: 11,
} satisfies Record<SpriteAppearance['characterClass'], number>;

export const frames = { walk: 9, idle: 2, slash: 6, shoot: 13 };
export type Pose = keyof typeof frames;

// The atlas has cobalt cloth and moss trim. Leave the warm leather,
// buckles, neutral armour and the darkest ink outside the dye ramps.
export function dyeChannel(r: number, g: number, b: number) {
  if (b > r + 12 && b > g + 12) return 'primary';
  if (g > b + 12 && g > r * .79 && g > 38) return 'secondary';
  return undefined;
}

export function costume(sheet: HTMLImageElement, look: SpriteAppearance, direction: Direction) {
  const index = costumeRows[look.characterClass];
  const column = direction.startsWith('down') ? 0 : direction.startsWith('up') ? 2 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(sheet,column*128,index*128+14,128,100,0,0,128,100);
  const image = ctx.getImageData(0,0,128,100);
  const p = image.data;
  const colors = outfitColors(look);
  const shades = new Map<number,number>();
  for (let i=0; i<p.length; i+=4) {
    if (!p[i+3]) continue;
    const channel = dyeChannel(p[i],p[i+1],p[i+2]);
    if (!channel) continue;
    const dye = colors[channel];
    const value = channel === 'primary' ? p[i+2] : p[i+1]+20;
    const key = channel === 'primary' ? value : value + 512;
    let rgb = shades.get(key);
    if (rgb === undefined) {
      rgb = parseInt(ramp(dye,Math.min(.85,(value-124)/150)).slice(1),16);
      shades.set(key,rgb);
    }
    p[i] = rgb >> 16;
    p[i+1] = (rgb >> 8) & 255;
    p[i+2] = rgb & 255;
  }
  ctx.putImageData(image,0,0);
  return canvas;
}

export function stance(look: SpriteAppearance, direction: Direction, pose: Pose, frame: number) {
  const band = bodyBands(look.species)[1];
  const diagonal = direction.includes('-');
  const profile = direction === 'left' || direction === 'right';
  const height = Math.min(79,Math.round(71 + (band.height-24)*1.25));
  const width = 2*Math.round((diagonal ? 36 : 41) + (band.width-64)*.49);
  const walk = pose === 'walk' ? frame : 0;
  const step = pose === 'walk' && frame ? (frame-1)*Math.PI/4 : 0;
  const stride = pose === 'walk' && frame ? Math.cos(step) : 0;
  const attack = pose === 'slash' || pose === 'shoot';
  const progress = frame/(frames[pose]-1);
  const thrust = attack ? Math.sin(progress*Math.PI) : 0;
  const bob = pose === 'idle' ? -frame : walk ? [0,2,3,0,-1,2,3,0,-1][walk] : Math.round(thrust*3);
  const resting = !walk && !attack;
  const guard = ['Fighter','Barbarian','Monk','Paladin'].includes(look.characterClass);
  const beltHand = ['Bard','Sorcerer','Rogue'].includes(look.characterClass) ? 1 : -1;
  const lean = diagonal ? -3 : profile ? walk ? -3 : -Math.round(thrust*4) : resting ? 2 : Math.round(Math.sin(step)*2);
  const ground = tileHeight-10;
  return { diagonal, walk, resting, guard, beltHand, rear: direction.startsWith('up'), profile, width, height, stride, lean, ground, top: ground-height+bob, thrust, progress };
}

type Context = CanvasRenderingContext2D;
type Stance = ReturnType<typeof stance>;

// Contact, load, passing, push-off, opposite contact and recovery.
// The supporting boot stays on the baseline until the other lands.
export function footfall(frame: number, opposite: boolean) {
  const phase = (frame - 1 + (opposite ? 4 : 0)) % 8;
  if (!frame) return { travel: 0, lift: 0, pitch: 0 };
  return {
    travel: [-1,-.5,0,.5,1,1.12,.32,-.64][phase],
    lift: [0,0,0,0,0,11,15,7][phase],
    pitch: [.13,0,0,-.08,-.32,-.85,-.46,.06][phase],
  };
}

export function tail(ctx: Context, s: Stance, skin: string) {
  const x = s.profile ? 65 : 62;
  const y = s.ground - 24;
  const tip = y + Math.round(4*s.stride);
  ctx.beginPath();
  ctx.moveTo(x,y-8);
  ctx.bezierCurveTo(x+10,y+6,98,y+12,112,tip-6);
  ctx.quadraticCurveTo(98,y+24,x-3,y+1);
  ctx.fillStyle = ramp(skin,-.28);
  ctx.strokeStyle = '#291731';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = ramp(skin,.48);
  for (let i=0;i<4;i++) ctx.fillRect(76+i*5,y+5,3,2);
}
