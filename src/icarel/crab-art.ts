import type { Point } from './map.ts';

export function walkCrab(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, feet: Point, stride: number, snap = 0) {
  ctx.save();
  ctx.translate(Math.round(feet.x), Math.round(feet.y));
  const lift = Math.abs(stride) % 2;
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 3; leg++) {
      const phase = stride * Math.PI / 2 + (leg + side * .5) * Math.PI;
      const spread = Math.round(Math.sin(phase) * 2);
      const toe = side * (11 + leg * 2) + spread;
      const knee = side * (9 + leg * 2) + spread;
      ctx.beginPath();
      ctx.moveTo(side * 5, -6 - lift);
      ctx.lineTo(knee, -7 - leg);
      ctx.lineTo(toe, -leg - Math.max(0, Math.round(Math.cos(phase) * 3)));
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#351523';
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#c36430';
      ctx.stroke();
      ctx.fillStyle = '#ffae4c';
      ctx.fillRect(knee - 1, -8 - leg, 2, 1);
    }
  }
  // Keep the shell, eyes and pincers from the attack frame, omitting its static legs.
  const cell = atlas.height;
  ctx.translate(0, -lift);
  ctx.imageSmoothingEnabled = true;
  const scale = cell / 32;
  ctx.drawImage(atlas, 2 * cell, 0, cell, 21 * scale, -16, -31, 32, 21);
  // Pivot each pincer separately below the eyes as the crab strikes.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 5, -10);
    ctx.rotate(side * snap * .65);
    ctx.drawImage(atlas, (80 + (side < 0 ? -10 : 0)) * scale, 21 * scale, 10 * scale, 11 * scale,
      -5, -1, 10, 11);
    ctx.restore();
  }
  ctx.restore();
}
