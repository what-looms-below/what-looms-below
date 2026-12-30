import { stairPitch } from './entrances.ts';
import { windowView } from './windows.ts';
import { wallArt, stone } from './walls.ts';
import type { Atlases } from './atlas.ts';
import { wallSlots, type Decorations, type Interior } from './decor.ts';
import { beam, post } from './timber.ts';
import { halfWidth, project, type Point } from './map.ts';
import { stairwell } from '../editor/level.ts';

type Context = CanvasRenderingContext2D;
const unit = halfWidth;
const span = 10 * unit;

function box(ctx: Context, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// All floor decoration is in plan coordinates, in pixels from the rear corner.
export function dirt(ctx: Context) {
  // Stable earth mottling, scuffs and small stone clusters in plan space.
  let seed = 7243;
  function sample(limit: number) {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * limit);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, span, span);
  ctx.clip();
  box(ctx, '#795665', 0, 0, span, span);
  for (let i = 0; i < 460; i++) {
    const x = sample(span), y = sample(span);
    const color = ['#d58c5524','#673e5029','#e5936024','#63374822'][sample(4)];
    for (let j = 0; j < 5; j++) {
      box(ctx, color, x + sample(9) - 6, y + j * 2, 4 + sample(16), 2);
    }
  }
  for (let i = 0; i < 550; i++) {
    const x = sample(span), y = sample(span);
    box(ctx, i % 2 ? '#52283a69' : '#f2b36f66', x, y, 1 + sample(3), 1);
    if (i % 23 === 0) {
      box(ctx, '#57333c', x, y, 4, 3);
      box(ctx, '#b88262', x, y, 3, 2);
      box(ctx, '#eab076', x, y, 2, 1);
      box(ctx, '#673d3c', x + 5, y - 2, 2, 2);
    }
  }
  ctx.restore();
}

function flooring(ctx: Context) {
  const tones = ['#99503d', '#b86e46', '#a86043', '#984a3a', '#b16342'];
  const row = 10;
  box(ctx, '#542638', 0, 0, span, span);
  for (let y = 0; y < span; y += row) {
    for (let x = 0; x < span;) {
      const length = Math.min(span - x, x ? 70 : 14 + (y * 7 / 5) % 70);
      const seed = x * 7 + y * 13 + y / row;
      box(ctx, tones[seed % tones.length], x + 1, y + 1, length - 1, row - 1);
      box(ctx, '#df945f', x + 1, y + 1, length - 2, 1);
      for (let i = 0; i < 4; i++) {
        const offset = (seed + i * 19) % (length - 6);
        box(ctx, i % 2 ? '#461d3e44' : '#ffcb8f38', x + 2 + offset,
          y + 3 + (seed + i * 7) % (row - 4), (length - offset) / 2, 1);
      }
      x += length;
    }
  }
}

function rug(ctx: Context) {
  const ivory = '#f6d6a0', coral = '#db5346', blue = '#185176';
  ctx.save();
  ctx.translate(140, 140);
  for (const side of [-1, 1]) {
    for (let y = -79; y < 80; y += 6) box(ctx, ivory, side * 81 - 4, y, 8, 3);
  }
  box(ctx, '#063a55', -80, -80, 160, 160);
  box(ctx, blue, -78, -78, 156, 156);
  for (const side of [-1, 1]) {
    for (const x of [44, 71]) {
      box(ctx, coral, side * x - 3, -78, 6, 156);
      for (let y = -77; y < 78; y += 9) box(ctx, ivory, side * x - 1, y, 2, 3);
    }
    for (let y = -78; y < 78; y += 3) {
      const wave = Math.round(Math.sin(y * Math.PI / 19) * 2) * 3;
      box(ctx, ivory, side * (58 + wave) - 3, y, 6, 3);
    }
  }
  for (const y of [-56, 0, 56]) {
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(Math.PI / 4);
    const radius = y ? 9 : 23;
    for (const [i, color] of [ivory, coral, blue, ivory].entries()) {
      const r = radius * (1 - i * .26);
      box(ctx, color, -r, -r, r * 2, r * 2);
    }
    ctx.restore();
  }
  for (let y = -78; y < 80; y += 3) box(ctx, '#ffe59216', -79, y, 158, 1);
  ctx.restore();
}

function threshold(ctx: Context) {
  ctx.save();
  ctx.translate(0, 182);
  ctx.scale(1, .72);
  ctx.translate(0, -182);
  box(ctx, '#432636', 255, 154, 25, 56);
  box(ctx, '#007e81', 256, 155, 20, 54);
  box(ctx, '#ffb24c', 258, 157, 16, 50);
  for (let y = 158; y < 206; y += 4) box(ctx, '#ffe08a', 259, y, 14, 2);
  box(ctx, '#ffc35d', 277, 153, 5, 58);
  ctx.restore();
}

function walls(ctx: Context, angle: number, room: Interior, images: Atlases, decorations?: Decorations) {
  const cellar = room === 'cellar';
  // Wall order around the perimeter: oars, net, entrance, plain rear.
  for (const side of [-1, 1]) {
    const wall = ((side === -1 ? 0 : 1) - angle + 4) % 4;
    ctx.save();
    ctx.transform(1, side * .5, 0, 1, side < 0 ? -span : 0, side < 0 ? 0 : -span / 2);
    wallArt(ctx, images, room, wall, side, span, decorations);
    ctx.restore();
    ctx.save();
    ctx.transform(side, -.5, 0, 1, 0, span / 2);
    box(ctx, cellar ? '#55343c' : '#713338', 0, 0, span, 10);
    for (let x = 0; x < span; x += unit) box(ctx, cellar ? '#704436' : '#a54731', x, 0, unit - 2, 7);
    ctx.restore();
  }
}

function framing(ctx: Context, angle: number) {
  const corner = { x: 0, y: -span / 2 };
  for (const side of [-1, 1]) {
    const wall = ((side < 0 ? 0 : 1) - angle + 4) % 4;
    const foot = (distance: number) => ({ x: side * distance, y: corner.y + distance / 2 });
    const cap = (distance: number) => ({ x: side * distance, y: foot(distance).y - 90 });
    beam(ctx, cap(0), cap(span), 14);
    beam(ctx, foot(0), foot(span), 6);
    // The source strips have a support 40% of the way along each wall.
    const middle = wall < 2 ? (side < 0 ? .6 : .4) : .5;
    post(ctx, foot(span * middle), 96, 10);
    post(ctx, foot(span), 96, 13);
  }
  post(ctx, corner, 97, 14);
}

function stairs(ctx: Context, angle: number, cellar: boolean) {
  const left = stairwell.x, right = left + stairwell.width, end = stairwell.height;
  const at = (x: number, y: number, z: number) => project({ x: x - 5, y: y - 5 }, z, angle);
  function face(color: string, ...points: Point[]) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.fill();
    ctx.stroke();
  }
  function railing() {
    const rail = (y: number, height: number) => at(left, y, (cellar ? (end - y) * stairPitch : 0) + height);
    for (let i = 1; i < 6; i++) post(ctx, rail(i * end / 6, 0), 29, 3);
    beam(ctx, rail(0, .24), rail(end, .24), 4);
    beam(ctx, rail(0, 1), rail(end, 1), 8);
    for (const y of [0, end]) post(ctx, rail(y, 0), 33, 7);
  }
  if (cellar && angle < 2) railing();
  const steps = 10;
  const depth = end / steps;
  const rise = depth * stairPitch;
  function masonry() {
    const side = angle === 0 || angle === 1 ? right : left;
    function support(base: Point, tip: Point, sloped: boolean) {
      const dx = tip.x - base.x;
      ctx.save();
      ctx.transform(Math.sign(dx), (tip.y - base.y) / Math.abs(dx), 0, 1, base.x, base.y);
      if (sloped) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let i = 0; i < steps; i++) {
          const y = -(steps - i) * rise * unit;
          ctx.lineTo(i * depth * unit, y);
          ctx.lineTo((i + 1) * depth * unit, y);
        }
        ctx.lineTo(Math.abs(dx), 0);
        ctx.clip();
      }
      stone(ctx, Math.abs(dx), end * stairPitch * unit, sloped ? 1 : 0);
      if (base.x < tip.x) box(ctx, '#24113040', 0, -end * stairPitch * unit, Math.abs(dx), end * stairPitch * unit);
      ctx.restore();
    }
    support(at(side, 0, 0), at(side, end, 0), true);
    if (angle === 1 || angle === 2) support(at(left, 0, 0), at(right, 0, 0), false);
  }
  const rear = angle === 1 || angle === 2;
  if (cellar && !rear) masonry();
  if (!cellar) {
    // Clip the below-floor geometry at the lip. The near floor occludes the
    // lower steps, while the far jambs reveal the depth of the shaft.
    ctx.save();
    const opening = [at(left, 0, 0), at(right, 0, 0), at(right, end, 0), at(left, end, 0)];
    face('#170e23', ...opening);
    ctx.clip();
    for (let i = 0; i < opening.length; i++) {
      const a = opening[i], b = opening[(i + 1) % opening.length];
      if (a.x > b.x) continue;
      for (let row = 0; row < 5; row++) {
        const lower = (p: Point, dy: number) => ({ x: p.x, y: p.y + row * 8 + dy });
        face(['#763033','#562334','#411d31','#30152a','#211025'][row],
          lower(a, 0), lower(b, 0), lower(b, 6), lower(a, 6));
      }
    }
  }
  for (let i = 0; i < steps; i++) {
    const step = angle === 1 || angle === 2 ? steps - i - 1 : i;
    const a = step * end / steps, b = (step + 1) * end / steps;
    const drop = depth * .52;
    const z = cellar ? (end - a) * stairPitch : -(steps - step) * drop;
    const color = cellar ? '#e5944e' : ['#160e26','#1d1329','#28152a','#35192b','#492134',
      '#622938','#843935','#a74e34','#cc7038','#f2a94f'][step];
    if (!cellar && (angle === 1 || angle === 2)) {
      face('#42192a', at(left, b, z), at(right, b, z), at(right, b, z + drop), at(left, b, z + drop));
    }
    if (cellar && (angle === 0 || angle === 3)) {
      face('#54395e', at(left, b, z), at(right, b, z), at(right, b, z - rise), at(left, b, z - rise));
      face('#703228', at(left, b, z), at(right, b, z), at(right, b, z - .1), at(left, b, z - .1));
    }
    face(color, at(left, a, z), at(right, a, z), at(right, b, z), at(left, b, z));
    if (cellar) {
      const side = angle === 0 || angle === 1 ? right : left;
      face('#843e2b', at(side, a, z), at(side, b, z), at(side, b, z - .1), at(side, a, z - .1));
      for (const x of [left + .14, right - .14]) {
        const pin = at(x, a + depth / 2, z);
        box(ctx, '#502431', Math.round(pin.x), Math.round(pin.y), 2, 2);
      }
    }
    const edge = cellar ? b : a;
    const inset = cellar ? -.04 : .04;
    face(cellar || step > 7 ? '#ffc564' : step > 4 ? '#b45634' : '#602636',
      at(left, edge, z), at(right, edge, z), at(right, edge + inset, z), at(left, edge + inset, z));
  }
  if (!cellar) {
    ctx.restore();
    // Raised edging separates the cutout from the surrounding planks.
    for (const x of [left, right]) beam(ctx, at(x, 0, 0), at(x, end, 0), 6);
    beam(ctx, at(left, end, 0), at(right, end, 0), 5);
  }
  if (cellar && rear) masonry();
  if (!cellar || angle >= 2) railing();
}

// Work in plan space so the pools stay under their fixtures through camera turns.
function floorLight(ctx: Context, room: Interior, decorations?: Decorations) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, span, span);
  ctx.clip();
  const shade = ctx.createRadialGradient(span / 2, span / 2, 60, span / 2, span / 2, 195);
  shade.addColorStop(0, '#20192e00');
  shade.addColorStop(1, '#1b123597');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, span, span);
  ctx.globalCompositeOperation = 'screen';
  for (let wall = 0; wall < 4; wall++) {
    ctx.save();
    ctx.translate(span / 2, span / 2);
    ctx.rotate((wall - 1) * Math.PI / 2);
    ctx.translate(-span / 2, -span / 2);
    if (room === 'house' && wall < 2) {
      const sun = ctx.createLinearGradient(0, 0, 0, 166);
      sun.addColorStop(0, wall ? '#ffe19f9c' : '#9aebca4a');
      sun.addColorStop(1, '#ffbd7300');
      ctx.fillStyle = sun;
      for (let row = 0; row < 166; row += 2) {
        const x = 33 + Math.floor(row / 5);
        ctx.fillRect(x, row, 20, 2);
        ctx.fillRect(x + 24, row, 20, 2);
      }
    }
    for (const { slot, center } of wallSlots(room, wall)) {
      if (decorations?.[slot] !== 'lantern') continue;
      const pool = ctx.createRadialGradient(center, 16, 5, center, 16, 105);
      pool.addColorStop(0, '#ffad46bd');
      pool.addColorStop(.5, '#f97b294e');
      pool.addColorStop(1, '#e0542700');
      ctx.fillStyle = pool;
      ctx.fillRect(center - 105, 0, 210, 121);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawFloor(ctx: Context, angle: number, grid: boolean,
    interior: Interior, images: Atlases, decorations?: Decorations) {
  const center = project({ x: 4.5, y: 4.5 }, 0, angle);
  const cellar = interior === 'cellar';
  ctx.save();
  ctx.translate(center.x, center.y);
  walls(ctx, angle, interior, images, decorations);
  ctx.save();
  ctx.transform(1, .5, -1, .5, 0, 0);
  ctx.rotate(angle * Math.PI / 2);
  ctx.translate(-span / 2, -span / 2);
  if (cellar) dirt(ctx);
  else {
    flooring(ctx);
    rug(ctx);
    threshold(ctx);
  }
  floorLight(ctx, interior, decorations);
  // Narrow contact shadows follow the two visible walls around the cutaway.
  ctx.save();
  ctx.translate(span / 2, span / 2);
  ctx.rotate(-angle * Math.PI / 2);
  ctx.translate(-span / 2, -span / 2);
  for (const width of [18, 10, 5]) {
    box(ctx, '#34102d26', 0, 0, span, width);
    box(ctx, '#34102d26', 0, 0, width, span);
  }
  ctx.restore();
  if (grid) {
    ctx.strokeStyle = '#fff4bd88';
    for (let x = 0; x < span; x += unit) {
      for (let y = 0; y < span; y += unit) ctx.strokeRect(x, y, unit, unit);
    }
  }
  ctx.restore();
  if (!cellar) framing(ctx, angle);
  if (!cellar || angle !== 1) stairs(ctx, angle, cellar);
  ctx.restore();
}

// From the southeast the entire flight is between the viewer and the room.
export function foregroundStairs(ctx: Context, angle: number, room?: Interior) {
  if (room !== 'cellar' || angle !== 1) return;
  const center = project({ x: 4.5, y: 4.5 }, 0, angle);
  ctx.save();
  ctx.translate(center.x, center.y);
  stairs(ctx, angle, true);
  ctx.restore();
}

export function windows(ctx: Context, angle: number, images: Atlases, time: number) {
  const center = project({ x: 4.5, y: 4.5 }, 0, angle);
  for (const side of [-1, 1]) {
    const wall = ((side < 0 ? 0 : 1) - angle + 4) % 4;
    if (wall > 1) continue;
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.transform(1, side * .5, 0, 1, side < 0 ? -span : 0, side < 0 ? 0 : -span / 2);
    windowView(ctx, images, wall === 0, time);
    ctx.restore();
  }
}
