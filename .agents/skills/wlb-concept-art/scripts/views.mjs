import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { project, views } = await import(pathToFileURL(resolve('src/icarel/map.ts')));
const { focus, items } = JSON.parse(await readFile(process.argv[2], 'utf8'));
const valid = p => [p?.x, p?.y, p?.z ?? 0].every(Number.isFinite);
if (!valid(focus) || !Array.isArray(items) || !items.length ||
    !items.every(p => valid(p) && typeof p.id === 'string' && p.id.trim()) ||
    new Set(items.map(p => p.id)).size !== items.length) {
  throw new Error('Provide focus and uniquely named items with numeric x, y and optional z.');
}
const frames = views.map((view, angle) => {
  const center = project(focus, focus.z ?? 0, angle);
  const anchors = items.map(item => {
    const point = project(item, item.z ?? 0, angle);
    return { id: item.id, dx: point.x - center.x, dy: point.y - center.y, depth: point.depth };
  });
  return { view, angle, anchors: anchors.sort((a, b) => a.depth - b.depth) };
});
console.log(JSON.stringify(frames, null, 2));
