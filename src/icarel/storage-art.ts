import { project, type Point } from './map.ts';

type Context = CanvasRenderingContext2D;

function box(ctx: Context, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function lantern(ctx: Context, x: number, y: number) {
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 74);
  halo.addColorStop(0, '#ffb536b0');
  halo.addColorStop(1, '#ff972200');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 74, y - 74, 148, 148);
  box(ctx, '#361c29', x - 1, y - 30, 2, 22);
  box(ctx, '#391e2c', x - 7, y - 10, 14, 21);
  box(ctx, '#bf6535', x - 5, y - 12, 10, 25);
  box(ctx, '#ffa631', x - 6, y - 7, 12, 14);
  box(ctx, '#fff5a8', x - 4, y - 6, 8, 11);
  box(ctx, '#fffddd', x - 2, y - 4, 4, 9);
  box(ctx, '#6d342d', x - 7, y + 7, 14, 2);
}

// The square room has two cutaway walls. Rotate the contents with the map,
// keeping the back walls on the far edges so the hero is always visible.
export function drawFloor(ctx: Context, angle: number, grid: boolean) {
  const center = project({ x: 4.5, y: 4.5 }, 0, angle);
  ctx.save();
  ctx.translate(center.x, center.y);
  const wood = ['#b86842', '#c17949', '#cb8150', '#b86c45', '#d18a51'];
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.transform(side, .5, 0, 1, 0, -140);
    box(ctx, '#351e2c', 0, -74, 280, 78);
    for (let i = 0; i < 28; i++) {
      const x = i * 10;
      box(ctx, ['#753c38', '#8e4937', '#804239'][i % 3], x, -67, 9, 63);
      box(ctx, '#a35b3d', x, -67, 1, 63);
      box(ctx, '#5d3030', x + 5, -63 + i * 13 % 25, 1, 23);
    }
    for (const y of [-70, -18, -6]) {
      box(ctx, '#44212a', 0, y, 280, 7);
      box(ctx, '#a55737', 0, y, 280, 3);
      box(ctx, '#e59653', 0, y, 280, 1);
    }
    for (let x = 0; x <= 280; x += 70) {
      box(ctx, '#391f2a', x - 6, -78, 12, 79);
      box(ctx, '#7b4032', x - 4, -78, 8, 77);
      box(ctx, '#cb7240', x - 4, -78, 2, 74);
      for (const y of [-73, -13]) box(ctx, '#242132', x - 6, y, 12, 5);
    }
    ctx.restore();
    ctx.save();
    ctx.transform(side, -.5, 0, 1, 0, 140);
    box(ctx, '#36202a', 0, -1, 280, 18);
    box(ctx, '#824233', 0, 0, 280, 11);
    for (let x = 0; x < 280; x += 28) box(ctx, '#532730', x, 0, 2, 11);
    ctx.restore();
  }
  ctx.save();
  ctx.transform(1, .5, -1, .5, 0, -140);
  box(ctx, '#67332d', 0, 0, 280, 280);
  for (let row = 0; row < 20; row++) {
    for (let x = 0; x < 280;) {
      const length = Math.min(280 - x, x ? 70 : 14 + (row * 28) % 70);
      const y = row * 14;
      box(ctx, wood[(row * 7 + x / 14) % wood.length], x + 1, y, length - 1, 13);
      box(ctx, '#ffbc68', x + 1, y, length - 1, 1);
      box(ctx, '#713930', x + 3, y + 6, 2, 2);
      if (length > 20) box(ctx, '#8a44377a', x + 10, y + 3 + row % 7, length - 16, 1);
      x += length;
    }
  }
  for (let i = 0; i < 6; i++) {
    box(ctx, '#38142118', i * 4, i * 4, 280 - i * 4, 4);
    box(ctx, '#38142118', i * 4, i * 4, 4, 280 - i * 4);
  }
  if (grid) {
    ctx.strokeStyle = '#fff4bdab';
    for (let x = 0; x < 280; x += 28) {
      for (let y = 0; y < 280; y += 28) ctx.strokeRect(x, y, 28, 28);
    }
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    for (const x of [70, 210]) lantern(ctx, side * x, -183 + x / 2);
  }
  ctx.restore();
}

function coconut(ctx: Context, x: number, y: number, sliced: boolean) {
  const colors = ['#351d28', '#73402a', '#a76232', sliced ? '#fff1be' : '#c18140'];
  for (const [i, color] of colors.entries()) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y - i, 8 - i, 8 - i * 1.5, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  if (sliced) box(ctx, '#d7b988', x - 3, y - 4, 6, 3);
  else {
    for (const [dx, dy] of [[-2,-5],[1,-5],[0,-2]]) box(ctx, '#442127', x + dx, y + dy, 2, 2);
  }
}

export function drawBin(ctx: Context, point: Point, fade: boolean) {
  ctx.save();
  ctx.translate(point.x, point.y);
  if (fade) ctx.globalAlpha = .45;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.transform(side, -.5, 0, 1, 0, 12);
    box(ctx, '#321e28', 0, -22, 24, 23);
    for (let x = 1; x < 24; x += 6) {
      box(ctx, side < 0 ? '#de8b42' : '#a65133', x, -20, 5, 19);
    }
    box(ctx, '#58302b', 0, -6, 24, 4);
    ctx.restore();
  }
  for (const [x, y] of [[0,-30],[-11,-25],[12,-25],[-17,-19],[0,-19],[16,-18],[-6,-14],[7,-14]]) {
    coconut(ctx, x, y, x === 7);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.transform(side, -.5, 0, 1, 0, -5);
    box(ctx, '#48202a', 0, -5, 25, 7);
    box(ctx, side < 0 ? '#eb9b49' : '#aa5532', 0, -4, 25, 4);
    box(ctx, '#ffd578', 0, -5, 25, 1);
    ctx.restore();
  }
  ctx.restore();
}

const colonies = [[2,3], [4,2.5], [6.8,2], [8,3.7], [5,4], [3,5], [6.3,5.8], [2,8], [5.4,8.4], [8.6,7]];
const shell = [
  ' ##  #   #  ## ',
  '#r# #w# #w# #r#',
  '#ro##k###k##or#',
  ' ##oroooooro## ',
  '  #rohhhoorr#  ',
  '  #rrrooorrr#  ',
  ' #r#rrrrrrr#r# ',
  '#r# #ddddd# #r#',
  ' #   #####   # ',
];
const palette: Record<string, string> = {
  '#': '#44182d', r: '#e43928', o: '#ff832d', h: '#ffca64', d: '#aa232b', w: '#fff2ca', k: '#241522',
};

export function swarm(ctx: Context, angle: number, time: number) {
  return colonies.map(([x, y], i) => {
    const phase = i * 4 + time * (1.2 + i % 3 * .26);
    const step = Math.sin(phase);
    const p = project({ x: x + step * .48, y: y - step * .33 }, 0, angle);
    return { ...p, draw() {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.fillStyle = '#42183166';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const stride = Math.round(Math.sin(phase * 9));
      for (const side of [-1, 1]) {
        for (let leg = 0; leg < 3; leg++) {
          const left = side * (6 + leg * 3);
          box(ctx, '#44182d', left - 2, -6, 4, 7 + stride * side);
          box(ctx, '#f14c2b', left - 1, -6, 2, 5 + stride * side);
        }
      }
      shell.forEach((row, v) => {
        for (let u = 0; u < row.length; u++) {
          if (row[u] !== ' ') box(ctx, palette[row[u]], u * 2 - 15, v * 2 - 20, 2, 2);
        }
      });
      ctx.restore();
    } };
  });
}
