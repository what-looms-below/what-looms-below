import type { Atlases } from './atlas';

type Context = CanvasRenderingContext2D;

// The shutters and sill sit wholly inside the 112px bay between timber posts.
export function windowView(ctx: Context, images: Atlases, jungle: boolean, time: number) {
  ctx.save();
  ctx.translate(56, -46);
  function rect(color: string, x: number, y: number, width: number, height: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  rect('#3b1928', -26, -30, 52, 61);
  rect('#cd612b', -24, -28, 48, 57);
  rect('#ffb449', -24, -28, 48, 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-21, -25, 42, 50);
  ctx.clip();
  const trees = images.scenery;
  const cell = trees.width / 3;
  function plant(index: number, x: number, y: number, size: number) {
    if (!cell) return;
    ctx.save();
    ctx.translate(x, y);
    const gust = Math.sin(time * 1.6 + x) + .4 * Math.sin(time * 2.8);
    if (time) ctx.rotate(gust * .04);
    ctx.drawImage(trees, index % 3 * cell, Math.floor(index / 3) * cell, cell, cell,
      -size / 2, -size, size, size);
    ctx.restore();
  }
  if (jungle) {
    rect('#397f65', -21, -25, 42, 50);
    plant(8, 9, 17, 67);
    plant(0, -13, 30, 69);
    plant(1, 16, 44, 58);
    plant(2, -15, 41, 46);
  } else {
    const coast = images['interior-walls'];
    if (coast.width) ctx.drawImage(coast, 111, 63, 107, 92, -21, -25, 42, 50);
    for (let i = 0; i < 6; i++) {
      const phase = time * 2 + i * 4;
      ctx.globalAlpha = .35 + .34 * Math.sin(phase);
      rect('#fffed6', -5 + i * 4 + Math.round(3 * Math.cos(phase)), 9 + i % 3 * 4, 5, 1);
    }
  }
  ctx.restore();
  rect('#43132966', -21, -25, 42, 3);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(sign, 1);
    rect('#32182a77', 25, -20, 15, 53);
    rect('#152038', 23, -24, 15, 52);
    for (const x of [24, 31]) {
      rect('#07658c', x, -23, 6, 49);
      rect('#1a99b6', x, -23, 2, 48);
    }
    for (const y of [-18, 14]) {
      rect('#073753', 22, y, 16, 6);
      rect('#148aaa', 23, y, 14, 4);
      rect('#66e0de', 23, y, 14, 1);
      rect('#edd587', 24, y + 1, 2, 2);
    }
    ctx.restore();
  }
  rect('#5c2633', -27, 26, 54, 6);
  rect('#ffad49', -27, 26, 54, 2);
  ctx.restore();
}
