import { marker } from './npc.ts';
import { projectTile, type Camera } from './camera.ts';
import { type Brush, type Level, type Rect } from './level.ts';
import { frameFor, type Atlases } from '../icarel/atlas.ts';

const colors = { grass: '#9ec761', sand: '#f1d59b', pier: '#c28a55', stairs: '#e39855' };

// Draw whole areas in plan coordinates. Cost follows the number of edits, not the map dimensions.
export function overview(ctx: CanvasRenderingContext2D, level: Level, camera: Camera,
  cursor: Rect, images: Atlases, brush?: Brush) {
  const corner = projectTile(camera, { x: -.5, y: -.5 });
  const a = projectTile(camera, { x: .5, y: -.5 });
  const b = projectTile(camera, { x: -.5, y: .5 });
  ctx.save();
  ctx.transform(a.x - corner.x, a.y - corner.y, b.x - corner.x, b.y - corner.y, corner.x, corner.y);
  function fill(rect: Rect, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  }
  fill({ ...level, x: 0, y: 0 }, level.interior === 'house' ? '#c97945' : level.interior ? '#846999' : colors.sand);
  for (const area of level.areas) {
    fill(area, colors[area.surface]);
    if (area.surface !== 'stairs' && area.z) fill(area, 'rgba(86,51,24,' + area.z * .085 + ')');
  }
  if (brush && 'surface' in brush) fill(cursor, colors[brush.surface]);
  for (const wall of level.walls) fill(wall, '#a13333cc');
  if (camera.scale >= 6) {
    ctx.beginPath();
    for (let x = 0; x <= level.width; x++) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, level.height);
    }
    for (let y = 0; y <= level.height; y++) {
      ctx.moveTo(0, y);
      ctx.lineTo(level.width, y);
    }
    ctx.lineWidth = .7 / camera.scale;
    ctx.strokeStyle = '#53391655';
    ctx.stroke();
  }
  ctx.strokeStyle = '#102323';
  ctx.lineWidth = 3 / camera.scale;
  ctx.strokeRect(cursor.x, cursor.y, cursor.width, cursor.height);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1 / camera.scale;
  ctx.strokeRect(cursor.x, cursor.y, cursor.width, cursor.height);
  ctx.restore();
  function object(item: Level['objects'][number]) {
    const p = projectTile(camera, item);
    const { sheet, columns, index } = frameFor(item.kind);
    const image = images[sheet], side = image.width / columns;
    const size = Math.max(5, camera.scale * (camera.angle === undefined ? 1 : 3));
    if (side) ctx.drawImage(image, index % columns * side, Math.floor(index / columns) * side,
      side, side, p.x - size / 2, p.y - size * .65, size, size);
  }
  for (const npc of level.npcs ?? []) marker(ctx, projectTile(camera, npc), 6);
  level.objects.forEach(object);
  if (brush && 'kind' in brush) object({ ...cursor, kind: brush.kind });
  const p = projectTile(camera, level.spawn);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#80eaff';
  ctx.strokeStyle = '#123949';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-4, -4, 8, 8);
  ctx.strokeRect(-4, -4, 8, 8);
  ctx.restore();
  for (const link of level.links ?? []) marker(ctx, projectTile(camera, link), 6, true);
}
