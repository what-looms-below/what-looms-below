import type { Atlases } from '../icarel/atlas.ts';
import { drawFloor, windows, foregroundStairs } from '../icarel/storage-art.ts';
import { marker } from './npc.ts';
import { halfHeight, halfWidth, project, dimensions, rise, type Point } from '../icarel/map.ts';
import { sprite, drawShadow, drawSprite } from '../icarel/scene.ts';
import { drawLevel, ground } from '../icarel/terrain.ts';
import { compile, contains, type Brush, type Level, type Rect } from './level.ts';

interface Face {
  tile: Point;
  path: Path2D;
  top: boolean;
}

function polygon(points: Point[]) {
  const path = new Path2D();
  for (const point of points) path.lineTo(point.x, point.y);
  path.closePath();
  return path;
}

function landscape(level: Level, angle: number, images: Atlases) {
  const world = compile(level);
  const items = world.objects.map(prop => sprite(prop, angle, images, world.elevation))
    .sort((a, b) => a.depth - b.depth);
  const faces: Face[] = [];
  const buffer = document.createElement('canvas');
  const ctx = buffer.getContext('2d')!;
  // Fit the visible land and artwork, including tall buildings on the back edge.
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (let x = 0; x < world.width; x++) {
    for (let y = 0; y < world.height; y++) {
      const point = project({ x, y }, world.elevation({ x, y }), angle);
      left = Math.min(left, point.x - halfWidth);
      right = Math.max(right, point.x + halfWidth);
      top = Math.min(top, point.y - halfHeight);
      bottom = Math.max(bottom, project({ x, y }, -1, angle).y + halfHeight);
    }
  }
  for (const item of items) {
    left = Math.min(left, item.x - item.width / 2);
    right = Math.max(right, item.x + item.width / 2);
    top = Math.min(top, item.bottom - item.width);
    bottom = Math.max(bottom, item.bottom);
  }
  // Reserve space for the tallest brush without changing the hit targets on hover.
  const margin = rise;
  const span = (world.width + world.height) / 2;
  const center = project({ x: (world.width - 1) / 2, y: (world.height - 1) / 2 }, 0, angle);
  top = Math.min(top, center.y - span * halfHeight - 110);
  left = Math.min(left, center.x - span * halfWidth - 40);
  right = Math.max(right, center.x + span * halfWidth + 40);
  left = Math.floor(left) - margin;
  top = Math.floor(top) - margin;
  buffer.width = Math.ceil(right - left) + margin;
  buffer.height = Math.ceil(bottom - top) + margin;
  ctx.translate(-left, -top);
  if (level.interior) {
    drawFloor(ctx, angle, true, level.interior, images, level.decorations);
    if (level.interior === 'house') windows(ctx, angle, images, 0);
    for (let x = 0; x < level.width; x++) {
      for (let y = 0; y < level.height; y++) {
        const path = polygon([[-.5,-.5], [.5,-.5], [.5,.5], [-.5,.5]].map(([u,v]) =>
          project({ x: x + u, y: y + v }, 0, angle)));
        faces.push({ tile: { x, y }, path, top: true });
      }
    }
  } else drawLevel(ctx, world, angle, false, (tile, corners, isTop) => {
    const path = polygon(corners);
    faces.push({ tile, path, top: isTop });
    if (isTop) {
      ctx.strokeStyle = '#53391655';
      ctx.stroke(path);
    }
  });

  for (const item of items) {
    if (!item.size) continue;
    drawShadow(ctx, item);
    drawSprite(ctx, item, 0);
    ctx.fillStyle = '#fff6db';
    ctx.strokeStyle = '#392e20';
    ctx.beginPath();
    ctx.arc(item.x, item.y, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  foregroundStairs(ctx, angle, level.interior);
  for (const { tile, path, top } of faces) {
    if (!top || !level.walls.some(wall => contains(wall, tile))) continue;
    ctx.fillStyle = '#a4212abd';
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    const p = project(tile, world.elevation(tile), angle);
    ctx.strokeStyle = '#ffc4ae';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -64; i <= 64; i += 8) {
      ctx.moveTo(p.x + i - 32, p.y + 32);
      ctx.lineTo(p.x + i + 32, p.y - 32);
    }
    ctx.stroke();
    ctx.restore();
  }
  for (const npc of world.npcs) marker(ctx, project(npc, world.elevation(npc), angle), 10);
  if (world.tile(level.spawn.x, level.spawn.y)) {
    const spawn = project(level.spawn, world.elevation(level.spawn), angle);
    ctx.save();
    ctx.translate(spawn.x, spawn.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#80eaff';
    ctx.strokeStyle = '#123949';
    ctx.lineWidth = 2;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  }
  for (const link of level.links ?? []) {
    const p = project(link, world.elevation(link), angle);
    marker(ctx, { x: p.x + 10, y: p.y - 5 }, 9, true);
  }
  return { buffer, left, top, faces, level, world, angle, ready: Object.values(images).every(image => image.complete) };
}

export function isometricBoard(canvas: HTMLCanvasElement, images: Atlases) {
  const ctx = canvas.getContext('2d')!;
  let offset = { x: 0, y: 0 };
  let scale = 1;
  let scene: ReturnType<typeof landscape> | undefined;

  function paint(level: Level, cursor: Rect, angle: number, origin: Point, pixels: number, brush?: Brush) {
    if (scene?.level !== level || scene.angle !== angle || !scene.ready) {
      scene = landscape(level, angle, images);
    }
    const { buffer, left, top, faces } = scene;
    scale = pixels / halfWidth;
    offset = origin;
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.scale(scale, scale);
    ctx.drawImage(buffer, left, top);
    const { world } = scene;
    if (brush && 'surface' in brush) {
      // Only repaint the proposed rectangle. Picking always uses the unchanged terrain.
      const tiles = [];
      for (let x = cursor.x; x < cursor.x + cursor.width; x++) {
        for (let y = cursor.y; y < cursor.y + cursor.height; y++) {
          tiles.push({ x, y, depth: project({ x, y }, 0, angle).depth });
        }
      }
      ctx.globalAlpha = .82;
      for (const { x, y } of tiles.sort((a, b) => a.depth - b.depth)) {
        ground(ctx, angle, true, x, y, [], (u, v) =>
          contains(cursor, { x: u, y: v }) ? brush : world.tile(u, v));
      }
      ctx.globalAlpha = 1;
    }
    for (const face of faces) {
      if (!face.top || !contains(cursor, face.tile)) continue;
      ctx.fillStyle = '#fff6aa66';
      ctx.fill(face.path);
      ctx.strokeStyle = '#12282a';
      ctx.lineWidth = 3;
      ctx.stroke(face.path);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke(face.path);
    }
    if (brush && 'kind' in brush) {
      const prop = { kind: brush.kind, ...dimensions(brush.kind) };
      const item = sprite({ ...prop, x: cursor.x, y: cursor.y }, angle, images, world.elevation);
      ctx.globalAlpha = .75;
      if (item.size) drawSprite(ctx, item, 0);
    }
    ctx.restore();
  }

  function pick(u: number, v: number): Point | undefined {
    if (!scene) return;
    const x = (u - offset.x) / scale, y = (v - offset.y) / scale;
    // Reverse paint order selects the visible step or cliff at overlapping heights.
    for (let i = scene.faces.length - 1; i >= 0; i--) {
      const face = scene.faces[i];
      if (ctx.isPointInPath(face.path, x, y)) return face.tile;
    }
  }
  return { paint, pick };
}
