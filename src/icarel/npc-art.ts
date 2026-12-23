import type { OverworldRenderer } from '../overworld';
import { bodyBands, frameSize, previewHeight } from '../walk';
import { looks, type Npc } from './dialogue';

export async function npcArt(renderer: OverworldRenderer, look: Npc['look']) {
  const appearance = looks[look];
  const strip = await renderer.walkStrip(appearance, 'down');
  const body = document.createElement('canvas');
  body.width = frameSize;
  body.height = previewHeight;
  const ctx = body.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (const band of bodyBands(appearance.species)) {
    ctx.drawImage(strip, 0, band.sourceY, frameSize, band.rows, band.x, band.y, band.width, band.height);
  }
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
  return { body, outlined };
}
