import { ground } from '../icarel/terrain.ts';
import { catalog, type ObjectKind, type Surface } from './level.ts';

export const icons = { hall: 0, house: 2, palm: 0, banana: 1, bush: 2, stall: 3, well: 4, crates: 7, tree: 8 };

function surfaceIcon(surface: Surface) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const ctx = tile.getContext('2d')!;
  ctx.translate(32, 24);
  ground(ctx, 0, false, 0, 0, [], (x, y) => ({
    surface, z: x === 0 && y === 0 ? 0 : -.5,
  }));
  return tile;
}

function objectIcon(kind: ObjectKind) {
  const icon = document.createElement('span');
  const building = kind === 'hall' || kind === 'house';
  const columns = building ? 2 : 3;
  const index = icons[kind];
  const step = 100 / (columns - 1);
  icon.style.backgroundImage = 'url(../icarel/' + (building ? 'houses' : 'scenery') + '.png)';
  icon.style.backgroundSize = columns * 100 + '%';
  icon.style.backgroundPosition = index % columns * step + '% ' + Math.floor(index / columns) * step + '%';
  return icon;
}

function choices<T extends string>(id: string, names: Record<T, string>, icon: (value: T) => HTMLElement,
  initial: T, refresh: () => void) {
  const container = document.getElementById(id)!;
  let current = initial;
  for (const value of Object.keys(names) as T[]) {
    const button = document.createElement('button');
    button.setAttribute('aria-pressed', String(current === value));
    button.append(icon(value), names[value]);
    button.onclick = () => {
      current = value;
      for (const item of container.children) item.setAttribute('aria-pressed', String(item === button));
      refresh();
    };
    container.append(button);
  }
  return () => current;
}

export function palette(refresh: () => void) {
  const surface = choices<Surface>('surface', { grass: 'Grass', sand: 'Sand', pier: 'Wooden pier' }, surfaceIcon, 'grass', refresh);
  const kind = choices<ObjectKind>('kind', catalog, objectIcon, 'stall', refresh);
  return { surface, kind };
}
