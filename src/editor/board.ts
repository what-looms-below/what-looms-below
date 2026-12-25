import { marker } from './npc.ts';
import { isometricBoard } from './isometric.ts';
import { projectTile, unproject, useOverview, visibleBounds, type Camera } from './camera.ts';
import { intersection, local, visibleLevel } from './viewport.ts';
import { overview } from './overview.ts';
import type { Point } from '../icarel/map.ts';
import { frameFor, loadAtlases } from '../icarel/atlas.ts';
import { compile, contains, stairwell, type Brush, type Level, type Rect } from './level.ts';

export function board(canvas: HTMLCanvasElement, refresh: () => void) {
  const ctx = canvas.getContext('2d')!;
  const images = loadAtlases('../icarel/', refresh);
  const container = canvas.parentElement!;
  const unit = 64;
  new ResizeObserver(refresh).observe(container);

  const iso = isometricBoard(canvas, images);
  let last: Level | undefined;
  let world: ReturnType<typeof compile>;
  let cache: { view: Rect; source: Level; visible: Level } | undefined;
  let detailedIso = false;
  return { paint, pick };

  function pick(camera: Camera, point: Point) {
    if (detailedIso && cache) {
      const tile = iso.pick(point.x, point.y);
      if (tile) return { x: tile.x + cache.view.x, y: tile.y + cache.view.y };
      return;
    }
    const p = unproject(camera, point);
    return { x: Math.round(p.x), y: Math.round(p.y) };
  }

  function paint(level: Level, cursor: Rect, camera: Camera, brush?: Brush) {
    if (canvas.width !== camera.width) canvas.width = camera.width;
    if (canvas.height !== camera.height) canvas.height = camera.height;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const view = visibleBounds(camera, level);
    const { angle, scale } = camera;
    detailedIso = false;
    if (useOverview(camera, level)) {
      overview(ctx, level, camera, cursor, images, brush);
      return;
    }
    if (angle !== undefined) {
      detailedIso = true;
      if (cache?.source !== level || cache.view.x !== view.x || cache.view.y !== view.y ||
          cache.view.width !== view.width || cache.view.height !== view.height) {
        cache = { source: level, view, visible: visibleLevel(level, view) };
      }
      const clipped = intersection(cursor, view);
      const selection = clipped ? local(clipped, view) : { x: -1, y: -1, width: 0, height: 0 };
      iso.paint(cache.visible, selection, angle, projectTile(camera, view), scale, clipped ? brush : undefined);
      return;
    }
    if (level !== last) {
      world = compile(level);
      last = level;
    }
    const { tile } = world;
    const origin = projectTile(camera, { x: -.5, y: -.5 });
    ctx.translate(origin.x, origin.y);
    ctx.scale(scale / unit, scale / unit);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px system-ui';
    for (let y = view.y; y < view.y + view.height; y++) {
      for (let x = view.x; x < view.x + view.width; x++) {
        const preview = brush && contains(cursor, { x, y }) ? brush : undefined;
        const cell = tile(x, y)!;
        const { surface, z, rate, vertical } = preview && 'surface' in preview
          ? { ...preview, rate: undefined, vertical: undefined } : cell;
        ctx.save();
        ctx.translate(x * unit, y * unit);
        ctx.fillStyle = surface === 'grass' ? '#9ec761' : surface === 'pier' ? '#c28a55'
          : level.interior === 'house' ? '#c97945' : level.interior ? '#925e49' : rate ? '#f5bc7e' : '#f1d59b';
        ctx.fillRect(0, 0, unit, unit);
        ctx.fillStyle = 'rgba(86, 51, 24, ' + z * .085 + ')';
        ctx.fillRect(0, 0, unit, unit);
        ctx.strokeStyle = '#51341755';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, unit, unit);
        ctx.fillStyle = '#493419';
        if (level.interior && contains(stairwell, { x, y })) {
          ctx.fillStyle = '#43253a';
          ctx.fillRect(0, 0, unit, unit);
          ctx.fillStyle = '#dc8c59';
          for (let v = 4; v < unit; v += 16) ctx.fillRect(1, v, unit - 2, 9);
        }
        if (rate) ctx.fillText(vertical ? (rate > 0 ? '↓' : '↑') : (rate > 0 ? '→' : '←'), 32, 32);
        else if (z) ctx.fillText(String(z), 32, 32);
        const ghost = preview && 'kind' in preview ? preview : undefined;
        const object = ghost ?? level.objects.find(item => item.x === x && item.y === y);
        if (object) {
          if (ghost) ctx.globalAlpha = .72;
          const { sheet, columns, index } = frameFor(object.kind);
          const image = images[sheet], side = image.width / columns;
          if (side) ctx.drawImage(image, index % columns * side, Math.floor(index / columns) * side,
            side, side, 0, 0, unit, unit);
          ctx.globalAlpha = 1;
        }
        if (level.walls.some(wall => contains(wall, { x, y }))) {
          ctx.fillStyle = '#992f32bb';
          ctx.fillRect(0, 0, unit, unit);
          ctx.strokeStyle = '#ffb9a2';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 16; i < unit * 2; i += 16) {
            ctx.moveTo(Math.max(0, i - unit), Math.min(unit, i));
            ctx.lineTo(Math.min(unit, i), Math.max(0, i - unit));
          }
          ctx.stroke();
        }
        if (world.npcs.some(npc => npc.x === x && npc.y === y)) marker(ctx, { x: 32, y: 32 }, 19);
        if (level.spawn.x === x && level.spawn.y === y) {
          ctx.translate(32, 32);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#80eaff';
          ctx.strokeStyle = '#123949';
          ctx.lineWidth = 5;
          ctx.fillRect(-15, -15, 30, 30);
          ctx.strokeRect(-15, -15, 30, 30);
        }
        ctx.restore();
      }
    }
    for (const link of level.links ?? []) marker(ctx, { x: (link.x + .7) * unit, y: (link.y + .3) * unit }, 16, true);
    const box = [cursor.x * unit + 3, cursor.y * unit + 3, cursor.width * unit - 6, cursor.height * unit - 6] as const;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#112925';
    ctx.strokeRect(...box);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(...box);
    ctx.resetTransform();
  };
}
