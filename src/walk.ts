import type { Species } from './rules.ts';

export const directions = ['up', 'left', 'down', 'right', 'up-left', 'up-right', 'down-left', 'down-right'] as const;
export type Direction = typeof directions[number];
export const frameSize = 64;
export const stride = 8;
export const walkFramesPerSecond = 11;

// Allow headroom above the shared foot baseline.
export const previewHeight = frameSize + 8;
const shoulder = 35;
const sole = 59;

const bodySizes: Partial<Record<Species, { width: number; heightChange: number }>> = {
  Gnome: { width: 56, heightChange: -10 },
  Halfling: { width: 58, heightChange: -9 },
  Dwarf: { width: 76, heightChange: -7 },
  Goliath: { width: 70, heightChange: 8 },
  Elf: { width: 54, heightChange: 0 },
};

/** Scale the dressed body as one unit so clothing follows each walking pose.
 * Keep the head unscaled and anchor the soles to a shared ground line. */
export function bodyBands(species: Species) {
  const { width, heightChange } = bodySizes[species] ?? { width: frameSize, heightChange: 0 };
  const top = previewHeight - frameSize - heightChange;
  return [
    { sourceY: 0, rows: shoulder, x: 0, y: top, width: frameSize, height: shoulder },
    { sourceY: shoulder, rows: sole - shoulder, x: (frameSize - width) / 2, y: top + shoulder,
      width, height: sole - shoulder + heightChange },
    { sourceY: sole, rows: frameSize - sole, x: (frameSize - width) / 2, y: previewHeight - (frameSize - sole),
      width, height: frameSize - sole },
  ];
}

export function nextStep(frame: number) {
  return frame % stride + 1;
}


export function facingDirection({x,y}: {x:number; y:number}): Direction {
  const horizontal = x > 0 ? 'right' : 'left';
  const vertical = y > 0 ? 'down' : 'up';
  const edge = Math.tan(Math.PI/8);
  if (Math.abs(x) <= Math.abs(y)*edge) return vertical;
  if (Math.abs(y) <= Math.abs(x)*edge) return horizontal;
  return vertical + '-' + horizontal as Direction;
}

export function nextDirection(current: Direction, random = Math.random()): Direction {
  const options = directions.filter(d => d !== current);
  return options[Math.floor(random * options.length)];
}
