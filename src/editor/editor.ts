import { mounts, ornaments, wallSlots, type Ornament } from '../icarel/decor.ts';
import rooms from '../icarel/chiefs-house.json' with { type: 'json' };
import { appendScenes, readProject, single, type Project } from './project.ts';
import { editNpc } from './npc.ts';
import { halfWidth, views, turn, type Point } from '../icarel/map.ts';
import { blank, contains, example, type Brush, type Direction, type Level, type Rect } from './level.ts';
import { palette } from './palette.ts';
import { resizeLevel } from './resize.ts';
import { resizeHandle } from './resize-handle.ts';
import { board } from './board.ts';
import { navigation } from './navigation.ts';
import { projectTile, visibleBounds } from './camera.ts';
import { viewSize } from './viewport.ts';

const input = (id: string) => document.querySelector<HTMLInputElement>('#' + id)!;
const select = (id: string) => document.querySelector<HTMLSelectElement>('#' + id)!;
const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!;
const status = document.querySelector<HTMLElement>('[role=status]')!;
const canvas = document.querySelector<HTMLCanvasElement>('.board canvas')!;
const dimensions = document.querySelector<HTMLDialogElement>('#dimensions')!;
const create = document.querySelector<HTMLDialogElement>('#create')!;
const preview = document.querySelector<HTMLDialogElement>('#preview')!;
const hints = {
  area: 'Drag a rectangle to paint terrain. Height 0 is ground level. Connect different heights with ramps.',
  ramp: 'Drag between two landings. Match their heights and point uphill. Allow one tile per height step.',
  wall: 'Drag to block a rectangle. Stripes are visible only in the editor.',
  object: 'Click a tile to place scenery. Objects block movement around their base.',
  npc: 'Click a clear tile to add a character or a gold ! to edit their dialogue.',
  spawn: 'Click a clear tile to move the player’s starting point.',
  link: 'Add a scene with + Scene, then choose a destination and click a clear tile. Click an existing link to replace it.',
  erase: 'Click to remove a link, NPC or object, then a whole wall or the most recent area under it.',
};
let tool: keyof typeof hints = 'area';
let project = single(example());
let level = project.scenes[0];
const nav = navigation(canvas, () => { hovering = false; render(); });
let cursor: Point = { x: 0, y: 0 };
let anchor: Point | undefined;
const undo: Project[] = [], redo: Project[] = [];
const { paint, pick } = board(canvas, render);
const choices = palette(render);
const positionHandle = resizeHandle(canvas, (size, dragged) => {
  if (dragged && size.width >= level.width && size.height >= level.height) {
    commit(resizeLevel(level, size.width, size.height).level);
    pan({ x: level.width, y: level.height });
  } else openResize(size.width, size.height);
});
let hovering = false;
let isometric = false;
let angle = 0;

function changeView(threeDimensions: boolean, delta = 0) {
  isometric = threeDimensions;
  angle = (angle + delta + 4) % 4;
  button('flat').setAttribute('aria-pressed', String(!isometric));
  button('iso').setAttribute('aria-pressed', String(isometric));
  document.querySelector<HTMLElement>('.rotation')!.hidden = !isometric;
  document.querySelector<HTMLElement>('#flat-key')!.hidden = isometric;
  document.querySelector<HTMLElement>('#iso-key')!.hidden = !isometric;
  document.querySelector('#view')!.textContent = views[angle];
  const arrows: Record<string, string> = { '1,0': '↘', '-1,0': '↖', '0,1': '↙', '0,-1': '↗' };
  const axes = [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 }];
  for (const [i, option] of Array.from(select('uphill').options).entries()) {
    const { x, y } = turn(axes[i], angle);
    const arrow = isometric ? arrows[[x, y].join(',')] : ['←', '→', '↑', '↓'][i];
    option.text = arrow + ' ' + option.value.charAt(0).toUpperCase() + option.value.slice(1) + (isometric ? ' on plan' : '');
  }
  render();
}

button('flat').onclick = () => changeView(false);
button('iso').onclick = () => changeView(true);
button('left').onclick = () => changeView(true, -1);
button('right').onclick = () => changeView(true, 1);
window.addEventListener('keydown', event => {
  if (!isometric || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
      document.querySelector('dialog[open]') || (event.target instanceof Element && event.target.matches('input, select'))) return;
  const key = event.key.toLowerCase();
  if (key === 'a' || key === 'e') changeView(true, key === 'a' ? -1 : 1);
});

function selection(): Rect {
  const start = anchor ?? cursor;
  return { x: Math.min(start.x, cursor.x), y: Math.min(start.y, cursor.y),
    width: Math.abs(start.x - cursor.x) + 1, height: Math.abs(start.y - cursor.y) + 1 };
}

function brush(): Brush | undefined {
  if (!hovering || !nav.editing()) return;
  if (tool === 'area' && input('z').validity.valid && Number.isFinite(input('z').valueAsNumber)) {
    return { surface: choices.surface(), z: input('z').valueAsNumber };
  }
  if (tool === 'object') return { kind: choices.kind() };
}

function render() {
  const rect = selection();
  const rotation = isometric ? angle : undefined;
  const camera = nav.update(level, rotation);
  paint(level, rect, camera, brush());
  const corner = projectTile(camera, { x: level.width - .5, y: level.height - .5 });
  button('corner').hidden = !!level.interior || corner.x < 0 || corner.y < 0 || corner.x > camera.width || corner.y > camera.height;
  positionHandle(level, corner, rotation, isometric ? camera.scale / halfWidth : camera.scale);
  const bounds = visibleBounds(camera, level);
  document.getElementById('pan')!.hidden = level.width <= viewSize && level.height <= viewSize;
  for (const axis of ['x', 'y'] as const) {
    const length = axis === 'x' ? 'width' : 'height';
    const slider = input('pan-' + axis);
    slider.max = String(level[length] - 1);
    slider.disabled = level[length] === 1;
    slider.value = String(Math.round(camera.center[axis]));
    document.getElementById('range-' + axis)!.textContent = bounds[axis] + '–' + (bounds[axis] + bounds[length] - 1);
  }
  document.querySelector('#size')!.textContent = level.width + ' × ' + level.height + ' tiles';
  document.querySelector('output')!.textContent = anchor ? rect.width + ' × ' + rect.height
    : 'X ' + cursor.x + '   Y ' + cursor.y;
  const link = level.links?.find(item => item.x === cursor.x && item.y === cursor.y);
  if (link) document.querySelector('output')!.textContent += ' ↗ ' + project.scenes[link.to].name;
  button('undo').disabled = !undo.length;
  button('redo').disabled = !redo.length;
}

function pan(point: Point) {
  hovering = false;
  cursor = { x: Math.min(level.width - 1, point.x), y: Math.min(level.height - 1, point.y) };
  nav.focus(cursor, true);
  render();
}
input('pan-x').oninput = input('pan-y').oninput = () =>
  pan({ x: input('pan-x').valueAsNumber, y: input('pan-y').valueAsNumber });
button('to-start').onclick = () => pan({ x: 0, y: 0 });
button('to-end').onclick = () => pan({ x: level.width, y: level.height });
button('to-spawn').onclick = () => pan(level.spawn);

const decorPanel = document.querySelector<HTMLDetailsElement>('#decorations')!;
const wallSide = select('wall-side');
function showDecorations() {
  const room = level.interior;
  decorPanel.hidden = !room;
  if (!room) return;
  const wall = wallSide.selectedIndex;
  const list = document.getElementById('mounts')!;
  list.replaceChildren();
  for (const [i, { slot }] of wallSlots(room, wall).entries()) {
    const row = document.createElement('label');
    const icon = document.createElement('span');
    const choice = document.createElement('select');
    choice.setAttribute('aria-label', wallSide.value + ' wall decoration ' + (i + 1));
    choice.add(new Option('Empty', ''));
    for (const [key, name] of Object.entries(ornaments)) choice.add(new Option(name, key));
    choice.value = level.decorations?.[slot] ?? '';
    if (choice.value) {
      const index = Object.keys(ornaments).indexOf(choice.value);
      icon.style.backgroundImage = 'url(../icarel/wall-decor.png)';
      icon.style.backgroundPosition = index % 3 * 50 + '% ' + Math.floor(index / 3) * 50 + '%';
    }
    choice.onchange = () => {
      const decorations = level.decorations?.slice() ?? mounts[room].flat().map(() => null);
      decorations[slot] = (choice.value || null) as Ornament | null;
      commit({ ...level, decorations });
      list.querySelectorAll('select')[i]?.focus({ preventScroll: true });
    };
    row.append(icon, choice);
    list.append(row);
  }
}
function faceWall() {
  if (!decorPanel.open || !level.interior) return;
  showDecorations();
  changeView(true, (4 - wallSide.selectedIndex) % 4 - angle);
}
wallSide.onchange = decorPanel.ontoggle = faceWall;

function show(next: Project) {
  hovering = false;
  project = next;
  level = next.scenes[next.active];
  showDecorations();
  const scenes = select('scene'), destination = select('destination');
  const previous = destination.value;
  scenes.replaceChildren();
  destination.replaceChildren();
  next.scenes.forEach((scene, index) => {
    const title = (index + 1) + ' · ' + scene.name;
    scenes.add(new Option(title, String(index)));
    if (index !== next.active) destination.add(new Option(title, String(index)));
  });
  scenes.value = String(next.active);
  destination.disabled = !destination.length;
  if (previous && Number(previous) !== next.active && next.scenes[Number(previous)]) destination.value = previous;
  input('name').value = level.name;
  button('resize').disabled = !!level.interior;
  for (const item of tools) {
    item.disabled = !!level.interior && (item.dataset.tool === 'area' || item.dataset.tool === 'ramp');
  }
  if (level.interior && (tool === 'area' || tool === 'ramp')) {
    Array.from(tools).find(item => item.dataset.tool === 'object')!.click();
  }
  anchor = undefined;
  if (cursor.x >= level.width || cursor.y >= level.height) cursor = level.spawn;
  status.textContent = '';
  render();
}

function report(error: unknown) {
  status.textContent = error instanceof Error ? error.message : 'Unable to load level.';
}

function commit(scene: Level) {
  const scenes = project.scenes.slice();
  scenes[project.active] = scene;
  commitProject({ ...project, scenes });
}

function commitProject(next: Project) {
  try {
    readProject(next);
    undo.push(project);
    if (undo.length > 100) undo.shift();
    redo.length = 0;
    show(next);
  } catch (error) {
    report(error);
    render();
  }
}

function removeLast(items: Rect[]) {
  for (let index = items.length - 1; index >= 0; index--) {
    if (contains(items[index], cursor)) {
      items.splice(index, 1);
      return true;
    }
  }
  return false;
}

function apply() {
  const next = structuredClone(level);
  const rect = selection();
  anchor = undefined;
  switch (tool) {
    case 'area':
      next.areas.push({ ...rect, surface: choices.surface(), z: input('z').valueAsNumber });
      break;
    case 'ramp':
      next.areas.push({ ...rect, surface: 'stairs', low: input('low').valueAsNumber,
        high: input('high').valueAsNumber, uphill: select('uphill').value as Direction });
      break;
    case 'wall': next.walls.push(rect); break;
    case 'object': next.objects.push({ ...cursor, kind: choices.kind() }); break;
    case 'npc': return editNpc(next, cursor, commit);
    case 'link': {
      if (!select('destination').value) {
        status.textContent = 'Add another scene first with + Scene.';
        return;
      }
      next.links = next.links?.filter(link => link.x !== cursor.x || link.y !== cursor.y) ?? [];
      next.links.push({ ...cursor, to: Number(select('destination').value) });
      break;
    }
    case 'spawn': next.spawn = { ...cursor }; break;
    case 'erase': {
      const link = next.links?.findIndex(item => item.x === cursor.x && item.y === cursor.y) ?? -1;
      if (link >= 0) {
        next.links!.splice(link, 1);
        break;
      }
      const person = next.npcs?.findIndex(npc => npc.x === cursor.x && npc.y === cursor.y) ?? -1;
      if (person >= 0) {
        next.npcs!.splice(person, 1);
        break;
      }
      const index = next.objects.findIndex(item => item.x === cursor.x && item.y === cursor.y);
      if (index >= 0) next.objects.splice(index, 1);
      else if (!removeLast(next.walls) && !removeLast(next.areas)) return;
    }
  }
  commit(next);
}

input('z').oninput = render;
const tools = document.querySelectorAll<HTMLButtonElement>('[data-tool]');
for (const item of tools) {
  item.onclick = () => {
    if (!nav.editing()) button('hand').click();
    tool = item.dataset.tool as keyof typeof hints;
    anchor = undefined;
    for (const other of tools) other.setAttribute('aria-pressed', String(other === item));
    for (const id of ['area', 'ramp', 'object', 'link']) document.getElementById(id)!.hidden = tool !== id;
    document.querySelector('#hint')!.textContent = hints[tool];
    status.textContent = '';
    render();
  };
}
tools[0].click();
show(project);
select('scene').onchange = () => {
  show({ ...project, active: Number(select('scene').value) });
  pan(level.spawn);
};

function move(x: number, y: number) {
  cursor = { x: Math.max(0, Math.min(level.width - 1, Math.floor(x))),
    y: Math.max(0, Math.min(level.height - 1, Math.floor(y))) };
}
function locate(event: PointerEvent) {
  const point = pick(nav.update(level, isometric ? angle : undefined), nav.point(event));
  if (!point || point.x < 0 || point.y < 0 || point.x >= level.width || point.y >= level.height) return false;
  cursor = point;
  return true;
}
const rectangular = () => ['area', 'wall', 'ramp'].includes(tool);
canvas.onpointerdown = event => {
  if (nav.start(event)) {
    hovering = false;
    render();
    return;
  }
  if (!event.isPrimary || event.button !== 0) return;
  if (!locate(event)) return;
  hovering = true;
  canvas.setPointerCapture(event.pointerId);
  anchor = rectangular() ? anchor ?? cursor : undefined;
  render();
};
canvas.onpointermove = event => {
  if (nav.move(event)) return;
  if (!event.isPrimary) return;
  const previous = cursor;
  const active = locate(event);
  const changed = active !== hovering;
  hovering = active;
  if (changed || previous.x !== cursor.x || previous.y !== cursor.y) render();
};
canvas.onpointerleave = () => { hovering = false; render(); };
canvas.onpointerup = event => {
  if (nav.stop(event)) return;
  if (!canvas.hasPointerCapture(event.pointerId)) return;
  if (locate(event)) apply();
  else { anchor = undefined; render(); }
};
canvas.onpointercancel = event => { nav.stop(event); hovering = false; anchor = undefined; render(); };
canvas.onkeydown = event => {
  const key = event.key;
  if (key.startsWith('Arrow')) {
    hovering = true;
    const step = turn({ x: Number(key === 'ArrowRight') - Number(key === 'ArrowLeft'),
      y: Number(key === 'ArrowDown') - Number(key === 'ArrowUp') }, isometric ? -angle : 0);
    move(cursor.x + step.x, cursor.y + step.y);
    nav.reveal(cursor);
  } else if (key === ' ' && rectangular()) anchor = cursor;
  else if (key === 'Enter') apply();
  else if (key === 'Escape') { anchor = undefined; hovering = false; }
  else return;
  event.preventDefault();
  render();
};

input('name').onchange = () => {
  const name = input('name').value.trim();
  input('name').value = level.name;
  if (name !== level.name) commit({ ...level, name });
};
button('undo').onclick = () => { redo.push(project); show(undo.pop()!); };
button('redo').onclick = () => { undo.push(project); show(redo.pop()!); };
function openCreate(append: boolean) {
  create.dataset.mode = append ? 'append' : 'new';
  create.querySelector('h2')!.textContent = append ? 'Add scene' : 'New level';
  create.querySelector('button.primary')!.textContent = append ? 'Add scene' : 'Create level';
  input('title').value = append ? 'Scene ' + (project.scenes.length + 1) : 'Untitled';
  create.showModal();
}
button('new').onclick = () => openCreate(false);
button('add-scene').onclick = () => openCreate(true);
button('cancel').onclick = () => create.close();
create.querySelector('form')!.onsubmit = event => {
  event.preventDefault();
  const created = single(blank(input('width').valueAsNumber, input('height').valueAsNumber, input('title').value.trim()));
  commitProject(create.dataset.mode === 'append' ? appendScenes(project, created) : created);
  pan(level.spawn);
  create.close();
};
function resizeDraft() {
  return resizeLevel(level, input('columns').valueAsNumber, input('rows').valueAsNumber);
}
function describeResize() {
  const effects = document.querySelector('#effects')!;
  try {
    const draft = resizeDraft();
    const shrinking = draft.level.width < level.width || draft.level.height < level.height;
    if (shrinking) draft.changes.unshift('Tiles beyond the new edges will be cropped. Undo restores them.');
    effects.textContent = draft.changes.join('\n');
    button('apply-size').disabled = draft.level.width === level.width && draft.level.height === level.height;
  } catch (error) {
    effects.textContent = error instanceof Error ? error.message : 'Invalid size.';
    button('apply-size').disabled = true;
  }
}
function openResize(width: number, height: number) {
  input('columns').value = String(width);
  input('rows').value = String(height);
  describeResize();
  dimensions.showModal();
}
button('resize').onclick = () => openResize(level.width, level.height);
dimensions.oninput = describeResize;
button('dismiss').onclick = () => dimensions.close();
dimensions.querySelector('form')!.onsubmit = event => {
  event.preventDefault();
  commit(resizeDraft().level);
  dimensions.close();
};
button('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(project.scenes.length === 1 ? level : project, null, 2)], { type: 'application/json' }));
  link.download = (level.name.replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'level') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
button('chief-house').onclick = () => commitProject(readProject(structuredClone(rooms)));
button('import').onclick = () => input('file').click();
input('file').onchange = async () => {
  const files = Array.from(input('file').files ?? []);
  if (!files.length) return;
  input('file').value = '';
  try {
    const imports = await Promise.all(files.map(async file => {
      if (file.size > 2_000_000) throw new Error('Choose JSON files smaller than 2 MB each.');
      return readProject(JSON.parse(await file.text()));
    }));
    commitProject(imports.reduce(appendScenes));
    pan(level.spawn);
  } catch (error) { report(error); }
};
button('play').onclick = () => {
  const frame = document.createElement('iframe');
  frame.title = 'Level playtest';
  frame.src = '../?playtest';
  frame.onload = () => {
    frame.contentWindow?.postMessage({ playtest: project }, location.origin);
    frame.focus();
  };
  preview.append(frame);
  preview.showModal();
};
button('close').onclick = () => preview.close();
preview.onclose = () => preview.querySelector('iframe')?.remove();
