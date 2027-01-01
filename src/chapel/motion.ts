import type { Room } from './rooms';

type Context = CanvasRenderingContext2D;
const cycle = (n: number) => n - Math.floor(n);

// Streamlines follow the changing width and direction of the painted channel.
function cascade(ctx: Context, t: number, x: number, y: number, width: number, drop: number, drift = 0) {
  for (let i = 0; i < width * 1.6; i++) {
    const u = cycle(i * .618);
    const v = cycle(t * (1.1 + u * .55) + i * .29);
    const fraction = v * v;
    ctx.fillStyle = i % 3 ? '#edffffba' : '#55d7ffbf';
    ctx.fillRect(Math.round(x + width * u + fraction * drift), Math.round(y + fraction * drop),
      .8, Math.min(1 + fraction * drop * .16, drop * (1 - fraction)));
    if (y + drop > 360) continue;
    ctx.fillStyle = '#e5ffffc9';
    ctx.fillRect(Math.round(x + width * u + drift), Math.round(y + drop - 4 * Math.sin(v * Math.PI)), 2, 1);
  }
}

// Bend each frond from its attachment to the crown. The leaf tips lag the stem.
function palm(ctx: Context, t: number, x: number, y: number, length: number) {
  for (const side of [-1, 1]) {
    for (const arc of [0, 1]) {
      for (let i = 0; i < length; i++) {
        const u = i / length;
        const bend = Math.sin(t * 1.7 + x - u * 1.8) + .4 * Math.sin(t * 3 + u);
        const px = x + side * i * (1 - arc * .25);
        const py = y - Math.sin(Math.PI * u) * length * .28 + arc * i * .55 + bend * u * 4;
        const size = 1 + Math.sin(u * Math.PI) * length * .18;
        ctx.fillStyle = '#114431';
        ctx.fillRect(Math.round(px), Math.round(py), 1.4, size + 1);
        ctx.fillStyle = i % 4 === 0 ? '#42792f' : arc ? '#6ca62b' : '#a6cd32';
        ctx.fillRect(Math.round(px), Math.round(py), 1.4, size * (i % 3 ? .88 : .56));
        ctx.fillStyle = '#e0ed62';
        ctx.fillRect(Math.round(px), Math.round(py), 1.4, 1);
      }
    }
  }
}

function bay(ctx: Context, t: number) {
  // Spring lip to the pool above the main drop.
  cascade(ctx, t, 573, 212, 9, 19, -1);
  cascade(ctx, t * .7, 579, 245, 17, 129, 10);
  cascade(ctx, t, 217, 171, 7, 18);
  // Protect the distant, painted acolyte even on a crest's highest frame.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 640, 360);
  ctx.rect(391, 169, 25, 62);
  ctx.clip('evenodd');
  // Broken sun track and shoreward crests, clear of the islands.
  for (let i = 0; i < 160; i++) {
    const v = cycle(i * .317);
    const x = 548 + Math.sin(i * 42) * (11 + 6 * v);
    const flash = Math.max(0, Math.sin(t * 3.1 + i * 7.3));
    ctx.fillStyle = 'rgba(255,255,215,' + flash + ')';
    ctx.fillRect(Math.round(x), Math.round(54 + v * 66), 1 + flash * 5, 1);
    if (flash > .97) ctx.fillRect(Math.round(x + 2), Math.round(53 + v * 66), 1, 3);
  }
  for (const [x, y, slope, length] of [[255, 103, -.16, 59], [248, 118, .32, 38],
    [304, 135, .23, 45], [372, 162, .32, 58], [438, 170, .24, 45]]) {
    for (let i = 0; i < length; i += 2) {
      const phase = cycle(t * .29 + x + Math.floor(i / 20) * .09);
      ctx.fillStyle = 'rgba(246,255,255,' + Math.sin(phase * Math.PI) * .9 + ')';
      ctx.fillRect(x + i, Math.round(y + slope * i + phase * 7 + Math.sin(i * .35 + t)), 2, 1.4);
    }
  }
  ctx.restore();
  // Wisps in the blue strip above the horizon.
  for (const [start, height] of [[255, 12], [340, 22], [485, 15]]) {
    const origin = (start + t * 1.8) % 700 - 60;
    for (let i = 0; i < 55; i++) {
      if (origin + i < 106 || origin + i > 577) continue;
      const h = Math.sin(i / 55 * Math.PI) * (4 + 2 * Math.sin(i * .31));
      ctx.fillStyle = '#bce2ffe0';
      ctx.fillRect(Math.round(origin + i), height - Math.floor(h), 1, Math.floor(h));
      ctx.fillStyle = '#ffffffed';
      ctx.fillRect(Math.round(origin + i), height - Math.floor(h), 1, 1);
    }
  }
}

export function landscapeMotion(ctx: Context, room: Room, time: number) {
  ctx.save();
  ctx.scale(ctx.canvas.width / 640, ctx.canvas.height / 360);
  if (room === 'stream') {
    for (const [x, y, length] of [[251, 25, 40], [507, 19, 34], [610, 51, 41],
      [31, 259, 35], [571, 294, 35], [32, 49, 37]]) palm(ctx, time, x, y, length);
    cascade(ctx, time, 397, 55, 16, 18, -4);
    cascade(ctx, time, 362, 137, 17, 15, 3);
    cascade(ctx, time, 384, 248, 14, 18, 3);
    for (const [x, y, dx, dy] of [[400, 76, -34, 58], [365, 210, 26, 34], [404, 269, 10, 28]]) {
      for (let i = 0; i < 32; i++) {
        const u = cycle(i * .27 + time * .54);
        ctx.fillStyle = 'rgba(210,255,255,' + .76 * Math.sin(u * Math.PI) + ')';
        ctx.fillRect(Math.round(x + dx * u + Math.sin(i * 9) * 11), Math.round(y + dy * u), 4, 1);
      }
    }
  } else bay(ctx, time);
  ctx.restore();
}
