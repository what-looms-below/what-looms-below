import { rocks, size } from './arena-map';
import { type Atlases } from './icarel/atlas';
import { cellarHeight } from './icarel/entrances';
import { fixture } from './icarel/fixtures';
import { halfWidth, project } from './icarel/map';
import { dirt } from './icarel/storage-art';
import { stone } from './icarel/walls';

export function arenaFloor(ctx: CanvasRenderingContext2D, angle: number, grid: boolean, images: Atlases,
  rubble: HTMLImageElement) {
  const middle = (size - 1) / 2;
  const center = project({ x: middle, y: middle }, 0, angle);
  const span = size * halfWidth;
  ctx.save();
  ctx.translate(center.x, center.y);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.transform(1, side * .5, 0, 1, side < 0 ? -span : 0, side < 0 ? 0 : -span / 2);
    stone(ctx, span, cellarHeight, side + 1);
    for (let x = 2 * halfWidth; x < span; x += 8 * halfWidth) {
      fixture(ctx, images.workshop, side, 'lantern', x, 64);
      fixture(ctx, images.workshop, side, side > 0 ? 'tools' : 'shells', x + 4 * halfWidth, 92);
    }
    ctx.restore();
    ctx.save();
    ctx.transform(side, -.5, 0, 1, 0, span / 2);
    ctx.fillStyle = '#55343c';
    ctx.fillRect(0, 0, span, 10);
    ctx.restore();
  }
  ctx.transform(1, .5, -1, .5, 0, -span / 2);
  // Repeat the cellar texture without scaling its pixels or adding stair collisions.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 10 * halfWidth;
  dirt(tile.getContext('2d')!);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, span, span);
  ctx.fillStyle = '#34102d26';
  for (const width of [18, 10, 5]) {
    ctx.fillRect(0, 0, span, width);
    ctx.fillRect(0, 0, width, span);
  }
  if (grid) {
    ctx.beginPath();
    for (let i = 0; i <= span; i += halfWidth) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i, span);
      ctx.moveTo(0, i);
      ctx.lineTo(span, i);
    }
    ctx.strokeStyle = '#fff4bd88';
    ctx.stroke();
  }
  ctx.restore();
  for (const tile of rocks) {
    const p = project(tile, 0, angle);
    ctx.save();
    ctx.translate(p.x, p.y - 2);
    if ((tile.x + tile.y) % 2) ctx.scale(-1, 1);
    ctx.drawImage(rubble, -rubble.width / 2, -rubble.height / 2);
    ctx.restore();
  }
}
