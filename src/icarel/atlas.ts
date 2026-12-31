import { furniture, isFurniture, type Kind } from './map.ts';

const scenery = { palm: 0, banana: 1, bush: 2, stall: 3, well: 4, boat: 6, crates: 7, tree: 8 };

const sheets = ['houses', 'scenery', 'furniture', 'coconut-crab', 'crab-motion', 'interior-walls', 'wall-decor', 'workshop'] as const;
export type Atlases = Record<typeof sheets[number], HTMLImageElement>;

export function loadAtlases(root: string, refresh?: () => void) {
  const images = {} as Atlases;
  for (const name of sheets) {
    const image = new Image();
    if (refresh) image.onload = refresh;
    image.src = root + name + '.png';
    images[name] = image;
  }
  return images;
}

export function frameFor(kind: Kind, angle = 0) {
  const reverse = angle === 1 || angle === 2;
  if (kind === 'house' || kind === 'hall') {
    return { sheet: 'houses' as const, columns: 2, index: (kind === 'hall' ? 0 : 2) + Number(angle >= 2), flip: reverse };
  }
  if (kind === 'crab') return { sheet: 'coconut-crab' as const, columns: 3, index: 1, flip: false };
  if (isFurniture(kind)) {
    let index = furniture[kind].cell;
    if (kind === 'workbench' || kind === 'dresser') {
      const back = kind === 'dresser' ? !reverse : reverse;
      return { sheet: 'workshop' as const, columns: 3, index: index + Number(back), flip: angle % 2 === 1 };
    }
    if (kind === 'chest' && reverse) index = 4;
    // Plan-view icon only. The isometric hull is projected from world coordinates.
    if (kind === 'wreck') return { sheet: 'furniture' as const, columns: 3, index, flip: false };
    if ((kind === 'chair' || kind === 'chairBack') && reverse) index = 3 - index;
    return { sheet: 'furniture' as const, columns: 3, index, flip: angle % 2 === 1 };
  }
  return { sheet: 'scenery' as const, columns: 3,
    index: kind === 'stall' && reverse ? 5 : scenery[kind], flip: kind === 'stall' ? angle >= 2 : angle % 2 === 1 };
}
