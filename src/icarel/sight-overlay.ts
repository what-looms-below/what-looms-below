import type { Battle } from './battle';
import { halfHeight, halfWidth, project, turn, type Point } from './map';
import type { World } from '../editor/level';

type Surface = CanvasRenderingContext2D;

function diamond(ctx: Surface, p: Point, inset = 0) {
  const w = halfWidth - inset * 2, h = halfHeight - inset;
  ctx.beginPath();
  ctx.moveTo(p.x - w, p.y);
  ctx.lineTo(p.x, p.y - h);
  ctx.lineTo(p.x + w, p.y);
  ctx.lineTo(p.x, p.y + h);
  ctx.closePath();
}

// Visit just the visible rows of the isometric grid, including when panned.
export function shadeFloor(ctx: Surface, world: World, battle: Battle, angle: number, preview: boolean) {
  const { e: dx, f: dy } = ctx.getTransform();
  ctx.save();
  for (let row = Math.floor(-dy / halfHeight) - 1; row <= (ctx.canvas.height - dy) / halfHeight + 2; row++) {
    const first = Math.floor(-dx / halfWidth) - 1;
    for (let col = first + Math.abs((first - row) % 2); col <= (ctx.canvas.width - dx) / halfWidth + 1; col += 2) {
      const tile = turn({ x: (row + col) / 2, y: (row - col) / 2 }, -angle);
      if (tile.x < 0 || tile.y < 0 || tile.x >= world.width || tile.y >= world.height) continue;
      const z = world.elevation(tile);
      if (z < 0) continue;
      const light = battle.lightAt(tile);
      if (!preview && light === 'bright') continue;
      const p = project(tile, z, angle);
      diamond(ctx, p);
      if (light !== 'bright') {
        ctx.fillStyle = light === 'dark' ? '#090c32bc' : '#37336b75';
        ctx.fill();
      }
      if (!preview || world.blocked(tile)) continue;
      const view = battle.concealment(tile);
      ctx.fillStyle = view.safe ? (light === 'dark' ? '#5950bc55' : '#00c4955c') :
        light === 'dim' ? '#a486cf44' : '#bd452a50';
      ctx.fill();
      if (light === 'dim') {
        ctx.strokeStyle = '#d8b8ffab';
        ctx.beginPath();
        ctx.moveTo(p.x - 6, p.y + 3);
        ctx.lineTo(p.x + 6, p.y - 3);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function sightMarker(ctx: Surface, p: Point, view: ReturnType<Battle['concealment']>) {
  ctx.save();
  diamond(ctx, p, 1);
  const color = !view.safe ? '#ff9781' : view.light === 'dark' ? '#bcbaff' : '#76ffcf';
  ctx.strokeStyle = color;
  ctx.lineWidth = view.safe ? 2 : 1;
  ctx.stroke();
  ctx.fillStyle = color;
  if (view.safe && view.light === 'dark') {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, -.5 * Math.PI, .5 * Math.PI, true);
    ctx.quadraticCurveTo(p.x + 6, p.y + 5, p.x + 6, p.y);
    ctx.arc(p.x + 4, p.y - 2, 4.5, .15 * Math.PI, 1.35 * Math.PI);
    ctx.fill();
  } else if (view.safe) {
    ctx.beginPath();
    ctx.moveTo(p.x - 5, p.y - 5);
    ctx.lineTo(p.x + 5, p.y - 5);
    ctx.lineTo(p.x + 4, p.y + 2);
    ctx.lineTo(p.x, p.y + 6);
    ctx.lineTo(p.x - 4, p.y + 2);
    ctx.fill();
  }
  ctx.restore();
}

export function sightRays(ctx: Surface, battle: Battle, tile: Point, projectTile: (p: Point) => Point) {
  const focus = projectTile(tile);
  const view = battle.concealment(tile);
  ctx.save();
  for (const { enemy, reason } of view.lines) {
    const origin = projectTile(enemy.position);
    const visible = reason === 'seen';
    const color = visible ? '#ff886d' : '#78ffcf';
    ctx.setLineDash(visible ? [] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y - 3);
    ctx.lineTo(focus.x, focus.y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1c101dcb';
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.setLineDash([]);
    // Draw an eye above each observer. A slash means sight is blocked.
    ctx.beginPath();
    ctx.ellipse(origin.x, origin.y - 31, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#201320';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    if (visible) {
      ctx.arc(origin.x, origin.y - 31, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.moveTo(origin.x - 6, origin.y - 25);
      ctx.lineTo(origin.x + 6, origin.y - 37);
      ctx.stroke();
    }
  }
  diamond(ctx, focus);
  ctx.lineWidth = 2;
  ctx.strokeStyle = view.safe ? '#80ffca' : '#ffab92';
  ctx.stroke();
  ctx.restore();
}
