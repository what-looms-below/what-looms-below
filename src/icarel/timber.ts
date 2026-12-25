import type { Point } from './map.ts';

type Context = CanvasRenderingContext2D;

function panel(ctx: Context, color: string, ...points: number[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

// Draw the two vertical faces separately so the grain and lashings wrap the post.
export function post(ctx: Context, base: Point, height: number, radius: number) {
  ctx.save();
  ctx.translate(Math.round(base.x), Math.round(base.y));
  const r = radius;
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.transform(sign, -.5, 0, 1, 0, r / 2);
    ctx.fillStyle = '#35172b';
    ctx.fillRect(-.5, -height, r + 1, height + 1);
    ctx.fillStyle = sign > 0 ? '#92392a' : '#cc5d2f';
    ctx.fillRect(0, -height, r - 1, height - 1);
    ctx.fillStyle = sign > 0 ? '#b54a29' : '#f69849';
    ctx.fillRect(0, -height, Math.max(1, r / 4), height - 1);
    ctx.fillStyle = '#63203280';
    ctx.fillRect(Math.floor(r * .55), -height + 5, 1, height * .48);
    if (r >= 6) {
      for (const y of height > 60 ? [-height + 13, -13] : [-10]) {
        ctx.fillStyle = '#46192b';
        ctx.fillRect(-.5, y, r + 2, 8);
        for (const offset of [1, 4]) {
          ctx.fillStyle = '#b46132';
          ctx.fillRect(0, y + offset, r + 1, 2);
          ctx.fillStyle = sign > 0 ? '#ed9b47' : '#ffda78';
          ctx.fillRect(0, y + offset, r + 1, 1);
        }
      }
    }
    ctx.restore();
  }
  ctx.translate(0, -height);
  panel(ctx, '#ffbe5e', -r, 0, 0, -r / 2, r, 0, 0, r / 2);
  panel(ctx, '#e78a3b', -r * .7, 0, 0, -r * .34, r * .7, 0, 0, r * .34);
  panel(ctx, '#ffdc82', -r, 0, 0, r / 2, 0, r / 2 - 2, -r + 3, 0);
  ctx.restore();
}

export function beam(ctx: Context, start: Point, end: Point, width: number) {
  ctx.save();
  const dx = end.x - start.x, slope = (end.y - start.y) / dx;
  ctx.transform(1, slope, 0, 1, start.x, start.y);
  const lip = width / 2;
  ctx.fillStyle = '#421a2a';
  ctx.fillRect(0, -lip, dx, width + 3);
  ctx.fillStyle = '#994027';
  ctx.fillRect(0, 0, dx, lip + 1);
  ctx.fillStyle = '#f39940';
  ctx.fillRect(0, -lip + 1, dx, lip);
  ctx.fillStyle = '#ffcd69';
  ctx.fillRect(0, -1, dx, 1.5);
  ctx.fillStyle = '#c95f2d';
  for (let u = 6; u < Math.abs(dx) - 16; u += 27) {
    ctx.fillRect(Math.sign(dx) * u, -lip + 2, Math.sign(dx) * 13, 1);
  }
  ctx.restore();
}
