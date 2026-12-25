import { cellarHeight } from './entrances.ts';
import { fixture } from './fixtures.ts';
import type { Atlases } from './atlas.ts';
import { ornaments, wallSlots, type Interior, type Decorations, type Ornament } from './decor.ts';

type Context = CanvasRenderingContext2D;

// Stagger joints while keeping each course level around the room.
export function stone(ctx: Context, width: number, height: number, seed: number) {
  ctx.fillStyle = '#35223f';
  ctx.fillRect(0, -height, width, height);
  const rows = 5;
  const h = height / rows;
  for (let row = 0; row < rows; row++) {
    const y = -height + row * h;
    for (let x = 0; x < width;) {
      const n = Math.floor(x * 13 + row * 17 + seed * 31);
      const length = width / Math.max(2, Math.round(width / 35));
      const w = Math.min(width - x, !x && row % 2 ? length / 2 : length);
      ctx.fillStyle = ['#714582','#754c8d','#804f90','#69447e','#774a87'][n % 5];
      ctx.fillRect(x, y, w - 1, h - 1);
      // Short chisel marks stay inside the bevels, including on half blocks.
      for (let i = 0; i < w / 3; i++) {
        const mark = n + i * 31;
        ctx.fillStyle = mark % 3 ? '#31193722' : '#f6badc29';
        ctx.fillRect(x + 2 + mark % Math.floor(w - 6), y + 2 + (mark * 7) % Math.floor(h - 5), 1 + mark % 3, 1);
      }
      ctx.fillStyle = '#e0b3ee77';
      ctx.fillRect(x + 1, y, w - 3, 1);
      ctx.fillStyle = '#301c4677';
      ctx.fillRect(x, y + h - 2, w, 1);
      ctx.fillRect(x + w - 2, y + 1, 1, h - 2);
      x += w;
    }
  }
}

function wood(ctx: Context, wall: number, width: number) {
  ctx.fillStyle = '#622537';
  ctx.fillRect(0, -94, width, 94);
  for (let x = 0; x < width; x += 10) {
    ctx.fillStyle = ['#b5502d','#9e412b','#ae4726','#c25d32'][(x / 10 + wall) % 4];
    ctx.fillRect(x, -94, 9, 94);
    ctx.fillStyle = '#ef8e47';
    ctx.fillRect(x, -88, 1, 82);
    ctx.fillStyle = '#65203366';
    ctx.fillRect(x + 5, -81 + x % 37, 1, 27);
    ctx.fillRect(x + 3, -34 + x % 13, 1, 13);
  }

}

function hang(ctx: Context, atlas: HTMLImageElement, side: number, kind: Ornament | 'door',
    center: number, available: number) {
  const index = kind === 'door' ? 8 : Object.keys(ornaments).indexOf(kind);
  const cell = atlas.width / 3;
  const width = Math.min(available, [61, 39, 114, 39, 105, 104, 40, 36, 44][index]);
  const height = [60, 65, 60, 48, 59, 59, 55, 55, 64][index];
  const depth = kind === 'net' || kind === 'pennant' || kind === 'sail' ? 2 : 4;
  // Actual ink bounds within the nine transparent atlas cells.
  const [u, v, w, h] = [[.19,.15,.66,.68],[.30,.12,.40,.72],[.06,.22,.87,.58],
    [.26,.17,.55,.64],[.07,.17,.86,.61],[.06,.17,.88,.61],
    [.23,.10,.55,.76],[.23,.10,.55,.76],[.18,.06,.64,.80]][index];
  const top = kind === 'door' ? -height : -48 - height / 2;
  ctx.save();

  function layer(d: number, dy: number) {
    ctx.drawImage(atlas, (index % 3 + u) * cell, (Math.floor(index / 3) + v) * cell,
      w * cell, h * cell, center - width / 2 - side * d, top + d + dy, width, height);
  }
  // In wall space the inward normal projects diagonally towards the viewer.
  ctx.filter = 'brightness(0)';
  ctx.globalAlpha = .45;
  layer(0, 6);
  ctx.globalAlpha = 1;
  ctx.filter = 'brightness(45%)';
  for (let d = 0; d < depth; d++) layer(d, 0);
  ctx.filter = 'none';
  layer(depth, 0);
  ctx.restore();
}

export function wallArt(ctx: Context, images: Atlases, room: Interior, wall: number, side: number,
    span: number, decorations?: Decorations) {
  if (room === 'cellar') stone(ctx, span, cellarHeight, wall);
  else wood(ctx, wall, span);
  const atlas = images['wall-decor'];
  if (!atlas.width) return;
  if (room === 'house' && wall === 2) hang(ctx, atlas, side, 'door', 182, 44);
  for (const { center, width, slot } of wallSlots(room, wall)) {
    const kind = decorations?.[slot];
    if (kind === 'tools' || kind === 'saws' || kind === 'shells' || kind === 'lantern') {
      fixture(ctx, images.workshop, side, kind, center, width);
    } else if (kind) hang(ctx, atlas, side, kind, center, width);
  }
}
