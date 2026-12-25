import { stoneStep } from './stone-steps.ts';
import { dock } from './dock.ts';
import { halfHeight, halfWidth, project, rise, turn, tile as villageTile, type Point } from './map.ts';

import type { Cell, World } from '../editor/level.ts';

type Context = CanvasRenderingContext2D;
export const origin = 960;
const sand = ['#ffda92', '#ffda94', '#ffd58b', '#ffda93'];
const grass = ['#92c642', '#9acd48', '#aad450', '#94c33c'];

// Sample a stable pattern in world space so the sand and grass don't shimmer while walking.
function noise(x: number, y: number) {
  const value = Math.sin(x * 91.3 + y * 157.7) * 43758.54;
  return value - Math.floor(value);
}

function polygon(ctx: Context, color: string, ...points: Point[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.stroke();
}

function earthBank(ctx: Context, a: Point, b: Point, drop: number, green: boolean, seed: number) {
  const sunny = a.y < b.y;
  const soil = sunny ? ['#673a3a','#975039','#b86a42','#d78b52'] : ['#432d43','#683940','#884737','#a85a40'];
  ctx.save();
  ctx.transform(1, (a.y - b.y) / (a.x - b.x), 0, 1, b.x, b.y);
  const width = Math.round(a.x - b.x);
  ctx.beginPath();
  ctx.rect(0, 0, width, drop);
  ctx.clip();
  ctx.fillStyle = soil[2];
  ctx.fillRect(0, 0, width, drop);
  for (let x = 0; x < width; x++) {
    const n = noise(seed, x);
    const lip = green ? 2 + Math.floor(n * 5 + 2 * Math.sin(x * .5)) : 1;
    ctx.fillStyle = soil[1];
    ctx.fillRect(x, drop - 4 - n * 4, 1, 9);
    ctx.fillStyle = soil[0];
    ctx.fillRect(x, 0, 1, lip + 2 + n * 2);
    ctx.fillRect(x, drop - 2, 1, 2);
    if (green) {
      ctx.fillStyle = n < .45 ? '#497030' : '#638825';
      ctx.fillRect(x, 0, 1, lip);
      ctx.fillStyle = '#91b92b';
      ctx.fillRect(x, 0, 1, Math.max(1, lip - 2));
    }
    for (let y = lip + 3; y < drop - 2; y += 3) {
      ctx.fillStyle = noise(seed + x, y) > .5 ? soil[3] : soil[1];
      ctx.fillRect(x, y, 1 + n * 2, 1);
    }
  }
  // Faceted stones of varying size embedded in the soil.
  for (let i = 0; i < drop / 4; i++) {
    const w = 3 + Math.floor(noise(i + seed, 7) * Math.min(6, width - 3));
    const x = Math.floor(noise(i, seed) * (width - w + 1));
    const y = Math.floor(7 + noise(seed + i, 42) * (drop - 9));
    ctx.fillStyle = soil[0];
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = sunny ? '#a97562' : '#774f51';
    ctx.fillRect(x + 1, y - 1, w - 1, 4);
    ctx.fillStyle = sunny ? '#e2ab76' : '#b77a61';
    ctx.fillRect(x + 2, y - 1, w - 2, 1);
  }
  ctx.restore();
}

function paintOcean() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = origin * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(origin, origin);
  const water = ctx.createLinearGradient(0, -450, 0, 500);
  water.addColorStop(0, '#0865ad');
  water.addColorStop(.48, '#069bce');
  water.addColorStop(1, '#0867b6');
  ctx.fillStyle = water;
  ctx.fillRect(-origin, -origin, origin * 2, origin * 2);
  for (let i = 0; i < 26000; i++) {
    const x = Math.floor(noise(i, 1) * 1600) - 800;
    const y = Math.floor(noise(i, 2) * 1100) - 550;
    ctx.fillStyle = ['#65ecff99', '#04379038', '#28dfff66', '#e4ffffcc', '#057cbb88'][i % 5];
    ctx.fillRect(x, y, 2 + i % 11, 1 + i % 2);
    ctx.fillRect(x + i % 11, y - 1, 3, 1);
  }
  return ctx;
}

export function drawOcean(ctx: Context, ocean: HTMLCanvasElement, top: number, time: number) {
  // Drift the short pixel highlights in bands. Keep crests together by
  // using a long wavelength relative to the height of each band.
  const band = 8;
  const first = Math.max(-origin, Math.floor(top / band) * band);
  const end = Math.min(origin, top + ctx.canvas.height);
  for (let y = first; y < end; y += band) {
    const drift = time ? Math.round(3 * Math.sin(y / 19 + time * 1.4) + 2 * Math.sin(y / 9 - time)) : 0;
    ctx.drawImage(ocean, 0, origin + y, ocean.width, band, drift - origin, y, ocean.width, band);
  }
}

interface Breaker extends Point { phase: number; height: number }

export function drawFoam(ctx: Context, breakers: Breaker[], time: number) {
  ctx.fillStyle = '#fffce1';
  for (const crest of breakers) {
    const lift = time ? Math.round(2 * Math.sin(time * 1.65 + crest.phase)) : 0;
    ctx.fillRect(crest.x, crest.y + lift, 2, crest.height);
  }
}

type RecordFace = (tile: Point, corners: Point[], top: boolean) => void;

export function ground(ctx: Context, angle: number, grid: boolean, x: number, y: number, breakers: Breaker[], tile: (x: number, y: number) => Cell | undefined = villageTile, record?: RecordFace) {
  const cell = tile(x, y);
  const shore = y >= -1 && x <= 16;
  const surface = cell?.surface ?? (y < 0 || x > 15 ? (shore ? 'beach' : 'surf') : 'grass');
  const z = cell?.z ?? (surface === 'grass' ? 0 : -1);
  const at = (u: number, v: number, height: number) => project({ x: x + u, y: y + v }, height, angle);
  const villageSteps = surface === 'stairs' && tile === villageTile;
  const count = surface === 'stairs' ? 4 : surface === 'pier' ? 5 : 1;
  for (let i = 0; i < count; i++) {
    const vertical = cell?.vertical;
    const reverse = vertical ? angle === 1 || angle === 2 : angle >= 2;
    const step = reverse ? count - 1 - i : i;
    const left = step / count - .5;
    const right = left + 1 / count;
    const rate = cell?.rate ?? (x === 8 ? -1 : -2 / 3);
    // Finish each village tread with a full exposed riser at its downhill edge.
    const h = villageSteps ? z + left * rate : surface === 'stairs' ? z + (left + right) * rate / 2 : z;
    const points = vertical ? [at(-.5, left, h), at(.5, left, h), at(.5, right, h), at(-.5, right, h)]
      : [at(left, -.5, h), at(right, -.5, h), at(right, .5, h), at(left, .5, h)];
    const p = at((left + right) / 2, 0, h);
    const green = surface === 'grass';
    for (let edge = 0; edge < 4; edge++) {
      const a = points[edge], b = points[(edge + 1) % 4];
      if (b.x >= a.x) continue;
      const side = edge === 1 || edge === 3;
      const offset = edge < 2 ? 1 : -1;
      const neighbor = tile(x + (side ? offset : 0), y - (side ? 0 : offset));
      const internal = (vertical ? !side : side) && (edge === (vertical ? 2 : 1) ? step < count - 1 : step > 0);
      const base = internal ? h - (surface === 'stairs' ? .25 : .08)
        : neighbor?.surface === 'stairs' ? 0 : neighbor?.z ?? -1;
      const drop = Math.round((h - base) * rise);
      if (drop <= 0) continue;
      const light = a.y < b.y;
      if (villageSteps) {
        // Only the two exposed flanks need a bank. The stones themselves
        // supply the risers, including the seams between adjacent tiles.
        if (!side && neighbor?.surface !== 'stairs') {
          // Adjacent strips share their edges. A dark stroke here would
          // divide continuous earth into vertical columns.
          earthBank(ctx, a, b, drop, false, (x * 4 + step) * 71 + y * 31 + edge);
          polygon(ctx, light ? '#996c51' : '#714841', a, b,
            { x: b.x, y: b.y + 3 }, { x: a.x, y: a.y + 4 });
        }
        continue;
      }
      const wall = surface === 'pier' ? '#73372d' : surface === 'stairs' ? '#ae8471' : light ? '#947c85' : '#655975';
      const face = [a, b, { x: b.x, y: b.y + drop }, { x: a.x, y: a.y + drop }];
      polygon(ctx, wall, ...face);
      record?.({ x, y }, face, false);
      if (surface === 'pier') continue;
      if (surface !== 'stairs') {
        earthBank(ctx, a, b, drop, green, x * 71 + y * 31 + edge);
        continue;
      }
      for (let k = 0; k < drop - 4; k += 6) {
        for (let j = 0; j < a.x - b.x; j++) {
          const t = j / (a.x - b.x);
          const stripe = Math.floor((j + k) / 8);
          ctx.fillStyle = (light ? ['#cfaca0','#e1b99c','#b28d86'] : ['#82728b','#968092','#726880'])[Math.floor(noise(x + stripe, y + k) * 3)];
          if (j === 0 || (j + k) % 8 === 0) ctx.fillStyle = wall;
          ctx.fillRect(a.x - j, Math.round(a.y + (b.y - a.y) * t) + k, 1, Math.min(5, drop - k));
        }
      }
    }
    if (villageSteps) {
      polygon(ctx, '#654237', ...points);
      stoneStep(ctx, points, x * count + step, y,
        tile(x, y - 1)?.surface !== 'stairs', tile(x, y + 1)?.surface !== 'stairs',
        Math.abs(rate) * rise / count);
      continue;
    }
    const variant = Math.floor(noise(x, y) * 4);
    const fill = green ? grass[variant] : surface === 'pier' ? ['#c77945','#e89d57','#d58746'][step % 3]
      : surface === 'stairs' ? '#ffe0b6' : surface === 'surf' ? '#42d8dc' : sand[variant];
    polygon(ctx, fill, ...points);
    record?.({ x, y }, points, true);
    if (count > 1) {
      ctx.strokeStyle = surface === 'pier' ? '#8a492b' : '#a98372';
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      const endPoint = points[vertical ? 1 : 3];
      ctx.lineTo(endPoint.x, endPoint.y);
      ctx.stroke();
      if (surface === 'pier') {
        const end = at(left, .5, h);
        ctx.fillStyle = '#713a28';
        ctx.fillRect(Math.round(end.x), Math.round(end.y), 2, 1);
      }
      continue;
    }
    for (let j = 0; j < (green ? 95 : 43); j++) {
      const u = noise(x + j, y) - .5, v = noise(x, y - j) - .5;
      const px = Math.round(p.x + (u - v) * halfWidth), py = Math.round(p.y + (u + v) * halfHeight);
      ctx.fillStyle = green ? ['#659f35','#c2e753','#e0ed71','#78aa30'][j % 4]
        : surface === 'surf' ? '#dbffff' : ['#efb76f','#fff1b7','#f7c37a'][j % 3];
      ctx.fillRect(px, py, 1 + j % 3, green ? 1 + j % 2 : 1);
    }
    if (surface === 'surf') {
      for (let j = 0; j < 42; j++) {
        const u = j / 42 - .5;
        const wave = .21 + .09 * Math.sin(j / 7) + .08 * noise(j, x + y);
        const foam = x === 17 ? at(-wave, u, z) : at(u, wave, z);
        breakers.push({ x: Math.round(foam.x), y: Math.round(foam.y),
          phase: (x + y + u) * 1.8, height: j % 4 + 1 });
      }
    }
    if (grid && cell) {
      ctx.beginPath();
      for (const corner of points) ctx.lineTo(corner.x, corner.y);
      ctx.closePath();
      ctx.strokeStyle = '#fff9dcaa';
      ctx.stroke();
    }
  }
}

export function drawLevel(ctx: Context, world: World, angle: number, grid: boolean, record?: RecordFace, center?: Point) {
  const cells = [];
  // Invert the projection to bound the terrain buffer, including raised tiles along its edges.
  const radius = Math.ceil(origin / (2 * halfWidth) + origin / (2 * halfHeight)) + 6;
  const focus = center && turn({ x: (center.y / halfHeight + center.x / halfWidth) / 2,
    y: (center.y / halfHeight - center.x / halfWidth) / 2 }, -angle);
  const x0 = focus ? Math.max(0, Math.floor(focus.x - radius)) : 0;
  const y0 = focus ? Math.max(0, Math.floor(focus.y - radius)) : 0;
  const x1 = focus ? Math.min(world.width, focus.x + radius) : world.width;
  const y1 = focus ? Math.min(world.height, focus.y + radius) : world.height;
  for (let x = x0; x < x1; x++) {
    for (let y = y0; y < y1; y++) {
      const p = project({ x, y }, 0, angle);
      if (center && (Math.abs(p.x - center.x) > origin + halfWidth || Math.abs(p.y - center.y) > origin + 5 * rise)) continue;
      cells.push({ x, y, depth: p.depth });
    }
  }
  for (const cell of cells.sort((a, b) => a.depth - b.depth)) {
    ground(ctx, angle, grid, cell.x, cell.y, [], world.tile, record);
  }
}

export function paintTerrain(angle: number, grid: boolean, world?: World, focus?: Point,
    interior?: (ctx: Context, angle: number, grid: boolean) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = origin * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(origin, origin);
  const water = paintOcean();
  const cells = [];
  const breakers: Breaker[] = [];
  if (world) {
    // Center custom maps in the terrain buffer at every rotation.
    const center = focus ?? project({ x: (world.width - 1) / 2, y: (world.height - 1) / 2 }, 0, angle);
    ctx.translate(-center.x, -center.y);
    if (interior) interior(ctx, angle, grid);
    else drawLevel(ctx, world, angle, grid, undefined, center);
    return { canvas, breakers, ocean: water.canvas };
  }
  for (let x = -17; x <= 17; x++) {
    for (let y = -2; y <= 31; y++) cells.push({ x, y, depth: project({ x, y }, 0, angle).depth });
  }
  for (const cell of cells.sort((a, b) => a.depth - b.depth)) {
    if (villageTile(cell.x, cell.y)?.surface === 'pier') {
      // Continue the shallows under the deck and between the pilings.
      ground(water, angle, false, cell.x, cell.y, breakers, () => undefined);
      continue;
    }
    // Keep the entire surf band below the pier, beach and cliff faces.
    const surf = (cell.x === 17 || cell.y === -2) && !villageTile(cell.x, cell.y);
    ground(surf ? water : ctx, angle, grid, cell.x, cell.y, breakers);
  }
  dock(ctx, angle, grid);
  return { canvas, breakers, ocean: water.canvas };
}
