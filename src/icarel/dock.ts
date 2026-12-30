import { project, rise, type Point } from './map.ts';
import { beam, post } from './timber.ts';

type Context = CanvasRenderingContext2D;

function piling(ctx: Context, p: Point, shore: boolean) {
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  // The landward pair sits against the raised beach.
  if (shore) {
    ctx.beginPath();
    ctx.rect(-9, -24, 18, 30);
    ctx.clip();
  }
  // Shallow reflection, a wet band and two broken rings at the waterline.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < 3 ? '#13345d88' : '#16678e88';
    ctx.fillRect(-6 + i % 3, rise + i * 2, 12 - i, 2);
  }
  ctx.fillStyle = '#65edee';
  ctx.fillRect(-11, rise, 22, 2);
  post(ctx, { x: 0, y: rise }, rise + 17, 7);
  ctx.fillStyle = '#1540419e';
  ctx.fillRect(-7, rise - 7, 14, 7);
  for (const y of [-10, -7, -4]) {
    ctx.fillStyle = '#4c2424';
    ctx.fillRect(-8, y, 16, 3);
    ctx.fillStyle = '#e9a953';
    ctx.fillRect(-8, y, 15, 2);
    ctx.fillStyle = '#ffdf91';
    ctx.fillRect(-6, y, 6, 1);
  }
  ctx.fillStyle = '#e4ffff';
  ctx.fillRect(-10, rise + 2, 6, 1);
  ctx.fillRect(-4, rise + 3, 10, 1);
  ctx.fillRect(7, rise + 1, 5, 1);
  ctx.restore();
}

export function dock(ctx: Context, angle: number, grid: boolean) {
  const at = (x: number, y: number) => project({ x, y }, 0, angle);
  const corners = [at(8.5,-.5), at(8.5,-5.5), at(10.5,-5.5), at(10.5,-.5)];
  const near = angle < 2 ? 10.46 : 8.54;
  const far = 19 - near;
  const rows = [-.78, -2.25, -3.76, -5.28];
  function railing(x: number) {
    ctx.save();
    for (let i = 1; i < rows.length; i++) {
      const a = at(x, rows[i - 1]), b = at(x, rows[i]);
      for (const [offset, color] of [[1, '#482337'], [0, '#d98b48'], [-1, '#ffdc8a']] as const) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 8 + offset);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 5 + offset, b.x, b.y - 8 + offset);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.restore();
    for (const y of rows) piling(ctx, at(x, y), y === rows[0]);
  }
  railing(far);
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    if (b.x >= a.x) continue;
    const lower = (p: Point) => ({ x: p.x, y: p.y + 4 });
    beam(ctx, lower(a), lower(b), 10);
  }
  ctx.save();
  ctx.transform(1, .5, -1, .5, 0, 0);
  ctx.rotate(angle * Math.PI / 2);
  ctx.translate(8.5 * rise, -5.5 * rise);
  ctx.fillStyle = '#39243b';
  ctx.fillRect(0, 0, 56, 140);
  for (let i = 0; i < 20; i++) {
    const y = i * 7, inset = i % 3 === 0 ? 1 : 0;
    ctx.fillStyle = ['#b86e46','#a75539','#da8255','#c27048','#aa593f'][i % 5];
    ctx.fillRect(inset, y, 56 - inset * 2, 6);
    ctx.fillStyle = '#f3bb70';
    ctx.fillRect(inset, y, 56 - inset * 2, 1);
    ctx.fillStyle = '#85352888';
    ctx.fillRect(6 + i * 7 % 23, y + 3, 8 + i % 11, 1);
    ctx.fillRect(35 + i % 6, y + 4, 7, 1);
    for (const x of [4,50]) {
      ctx.fillStyle = '#582733';
      ctx.fillRect(x, y + 2, 2, 2);
      ctx.fillStyle = '#ffdd91';
      ctx.fillRect(x, y + 2, 1, 1);
    }
  }
  if (grid) {
    ctx.strokeStyle = '#fff9dcaa';
    for (let x = 0; x < 56; x += 28) for (let y = 0; y < 140; y += 28) ctx.strokeRect(x, y, 28, 28);
  }
  ctx.restore();
  railing(near);
}
