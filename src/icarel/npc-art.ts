import { bodyBands, frameSize, previewHeight } from '../walk';
import type { Npc } from './dialogue';

// Hand-trimmed regions in villagers.png. Align the boots, not the prop,
// to the same ground line as the player in every view.
const regions = {
  Dwarf: { bust: 20, x: 108, y: 680, width: 510, height: 570, feet: 322, size: 43 },
  Human: { bust: 636, x: 690, y: 613, width: 448, height: 637, feet: 910, size: 49 },
} satisfies Record<Npc['look'], object>;

export function npcArt(sheet: HTMLImageElement, look: Npc['look']) {
  const region = regions[look];
  const portrait = document.createElement('canvas');
  portrait.width = portrait.height = 96;
  const bust = portrait.getContext('2d')!;
  bust.fillStyle = look === 'Dwarf' ? '#62c6bd' : '#db9256';
  bust.fillRect(0,0,96,96);
  bust.imageSmoothingQuality = 'high';
  bust.drawImage(sheet, region.bust,0,604,604, 0,0,96,96);

  const body = document.createElement('canvas');
  body.width = frameSize;
  body.height = previewHeight;
  const ctx = body.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  const scale = region.size / region.height;
  const left = Math.round(frameSize/2 - (region.feet - region.x) * scale);
  const ground = bodyBands(look)[2].y;
  ctx.drawImage(sheet, region.x,region.y,region.width,region.height,
    left,ground-region.size,Math.round(region.width*scale),region.size);
  const outlined = document.createElement('canvas');
  outlined.width = body.width;
  outlined.height = body.height;
  const edge = outlined.getContext('2d')!;
  for (let x = -2; x <= 2; x++) {
    for (let y = -2; y <= 2; y++) {
      if (x*x + y*y <= 5) edge.drawImage(body, x, y);
    }
  }
  edge.globalCompositeOperation = 'source-in';
  edge.fillStyle = '#fff399';
  edge.fillRect(0, 0, body.width, body.height);
  edge.globalCompositeOperation = 'source-over';
  edge.drawImage(body, 0, 0);
  return { body, outlined, portrait };
}
