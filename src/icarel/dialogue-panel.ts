import type { Npc, Line } from './dialogue';
import { looks } from './dialogue';
import { portraitPixels, portraitSize, portraitTheme } from '../portrait';

type Context = CanvasRenderingContext2D;

function wrap(ctx: Context, text: string, width: number) {
  const rows: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      if (line && ctx.measureText(line + ' ' + word).width > width) {
        rows.push(line);
        line = '';
      }
      if (line) line += ' ';
      for (const letter of word) {
        if (ctx.measureText(line + letter).width > width) {
          rows.push(line);
          line = '';
        }
        line += letter;
      }
    }
    rows.push(line);
  }
  return rows;
}

// Draw the full conversation at game resolution. Return the painted hit regions
// so accessible controls and pointer input follow the same dynamic layout.
export function paintPanel(canvas: HTMLCanvasElement, npc: Npc, line: Line, selected: number) {
  const ctx = canvas.getContext('2d')!;
  const width = Math.max(275, Math.min(544, Math.floor(canvas.clientWidth)));
  const textStart = width < 400 ? 82 : 114;
  const font = 'bold 14px Georgia, serif';
  ctx.font = font;
  const speech = wrap(ctx, line.text, width - textStart - 24);
  const responses = line.replies.map(reply => wrap(ctx, reply.label, width - 84));
  let y = Math.max(textStart, 54 + speech.length * 18);
  const divider = y - 6;
  const hits = responses.map(rows => {
    const top = y;
    const height = 12 + rows.length * 18;
    y += height;
    return { top, height };
  });
  const height = y + 34;
  canvas.width = width;
  canvas.height = height;
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  };
  const gold = '#ffdb83', teal = '#69edce', ink = '#201528';
  for (const [i, color] of [ink,'#8e432a',gold,'#c27a38',ink,'#2d6863','#132733'].entries()) {
    box(color, i, i, width - i*2, height - i*2);
  }
  for (const x of [7,width-8]) for (const top of [7,height-8]) {
    for (const [r,color] of [[7,ink],[5,gold],[3,'#127b7d'],[1,teal]] as const) {
      for (let d = -r; d <= r; d++) {
        const half = r - Math.abs(d);
        box(color,x-half,top+d,2*half+1,1);
      }
    }
  }
  ctx.save();
  ctx.translate(17,17);
  const scale = (textStart - 33) / portraitSize;
  ctx.scale(scale, scale);
  const look = looks[npc.look];
  for (const pixel of portraitPixels(look, portraitTheme(look.species, '', ''))) {
    box(pixel.color, pixel.x, pixel.y, pixel.width, pixel.height);
  }
  ctx.restore();
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = gold;
  ctx.fillText(npc.name, textStart, 31, width - textStart - 50);
  ctx.fillText('×', width-30, 30);
  ctx.font = font;
  ctx.fillStyle = '#fff3d4';
  speech.forEach((text,i) => ctx.fillText(text,textStart,52+i*18));
  box('#98683e',17,divider,width-34,1);
  responses.forEach((rows,i) => {
    const { top, height } = hits[i];
    const active = selected === i;
    if (active) {
      box('#205254',16,top,width-32,height);
      box(teal,16,top,3,height);
      for (let d = -5; d <= 5; d++) box(gold,27,top+15+d,9-Math.abs(d)*1.5,1);
    }
    ctx.fillStyle = line.replies[i].disabled ? '#88959c' : active ? gold : '#fff3d4';
    rows.forEach((text,j) => ctx.fillText(text,43,top+20+j*18));
  });
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#8edace';
  ctx.textAlign = 'center';
  ctx.fillText('↑ ↓ Move    Enter Choose    Backspace Back',width/2,height-15,width-32);
  return hits;
}
