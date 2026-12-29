import { bodyBands, accessoryOffset, directions, frameSize, stride, nextStep, headDip, headDetails, foregroundDetails, type Direction } from './walk.ts';
import { overworldLayers, type SpriteLayer, type SpriteAppearance } from './sprite.ts';
import { shadeColor, type PixelRect } from './pixel-art.ts';

// Source colors from the pinned LPC skin, orc/lizard, hair and cloth palettes.
// Preserve unmapped outlines, teeth and hardware.
const tones = new Map<number, number>([
  [0xfaece7, .36], [0xf9d5ba, 0], [0xe4a47c, -.18], [0xcc8665, -.32], [0x99423c, -.52],
  [0xa7ddb9, .4], [0x53bf71, .22], [0x39aa4e, 0], [0x228236, -.2], [0x19541d, -.4], [0x09320b, -.62],
  [0xff8a00, .35], [0xe55600, .18], [0xbf4000, 0], [0xa42600, -.18], [0xa02600, -.18], [0x6a1108, -.4],
  [0x8c6f20, 0], [0x9f7e24, .24], [0x917321, .12], [0x775f1e, -.26], [0x9e7d25, .2],
  [0xffffff, .42], [0xe5e6c7, .16], [0xc4b59f, 0], [0x958080, -.25], [0x4d4a5d, -.55],
]);

const frames = { walk: stride + 1, idle: 2, slash: 6, shoot: 13 };
type Pose = keyof typeof frames;
const stepMilliseconds = 115;

async function loadSheet(root: string, path: string, pose: Pose) {
  const image = new Image();
  image.src = root + 'lpc-generator/spritesheets/' + path + '/' + pose + '.png';
  await image.decode();
  if (image.width !== frameSize * frames[pose] || image.height !== directions.length * frameSize) {
    throw new Error('Unexpected LPC animation sheet: ' + path);
  }
  return image;
}

function tintSheet(image: HTMLImageElement, tint: string, path: string, eyes?: string) {
  const sheet = document.createElement('canvas');
  sheet.width = image.width;
  sheet.height = image.height;
  const context = sheet.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(image, 0, 0);
  const data = context.getImageData(0, 0, image.width, image.height);
  const pixels = data.data;
  const palette = new Map<number, number>();
  for (const [source, amount] of tones) {
    if (source === 0xffffff && path.startsWith('head/')) continue;
    palette.set(source, parseInt(shadeColor(tint, amount).slice(1), 16));
  }
  if (eyes) {
    // These are the iris swatches in the human, orc and lizard head sheets.
    for (const source of [0x57cee4, 0x5686ae, 0x172734, 0x6a4913, 0xab751e, 0xffe036]) {
      palette.set(source, parseInt(eyes.slice(1), 16));
    }
    palette.set(0x2a3c49, parseInt(shadeColor(eyes, -.35).slice(1), 16));
  }
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const source = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    const color = palette.get(source);
    if (color === undefined) continue;
    pixels[i] = color >> 16;
    pixels[i + 1] = (color >> 8) & 255;
    pixels[i + 2] = color & 255;
  }
  context.putImageData(data, 0, 0);
  return sheet;
}

function headShift(pose: Pose, direction: Direction, frame: number) {
  if (pose === 'walk') return headDip(direction, frame);
  if (pose === 'idle') return -frame;
  return pose === 'slash' && (frame === 1 || frame === 2) ? frame : 0;
}

function drawDetails(context: CanvasRenderingContext2D, pixels: PixelRect[], direction: Direction, offset: number, pose: Pose) {
  for (let frame = 0; frame < frames[pose]; frame++) {
    const y = offset + headShift(pose, direction, frame);
    for (const pixel of pixels) {
      context.fillStyle = pixel.color;
      context.fillRect(frame * frameSize + pixel.x, y + pixel.y, pixel.width, pixel.height);
    }
  }
}

// Bring the lizard snout and eyes in front of the fringe. The original
// head sheet already contains the correct pose for each step.
function revealMuzzle(row: CanvasRenderingContext2D, head: CanvasImageSource, direction: Direction, headY: number, pose: Pose) {
  if (direction === 'up') return;
  const sourceY = directions.indexOf(direction) * frameSize;
  const left = direction === 'left';
  const x = direction === 'down' ? 23 : left ? 18 : 30;
  const width = direction === 'down' ? 18 : 16;
  for (let frame = 0; frame < frames[pose]; frame++) {
    const start = frame * frameSize + x;
    const top = (direction === 'down' ? 25 : 22) + headShift(pose, direction, frame);
    row.drawImage(head, start, sourceY + top, width, 10, start, headY + top, width, 10);
  }
}

export class OverworldRenderer {
  constructor(private readonly root = './') {}
  private readonly sheets = new Map<string, Promise<HTMLImageElement>>();
  // Only keep the last dye selection per layer while the color picker is moving.
  private readonly tinted = new Map<string, { key: string; sheet: HTMLCanvasElement }>();
  private revision = 0;
  private timer?: number;
  private direction: Direction = 'down';
  private paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private frame = this.paused ? 0 : 1;

  private async layer({ path, tint }: SpriteLayer, appearance: SpriteAppearance, pose: Pose) {
    const id = path + '/' + pose;
    let source = this.sheets.get(id);
    if (!source) {
      source = loadSheet(this.root, path, pose).catch(error => {
        this.sheets.delete(id);
        throw error;
      });
      this.sheets.set(id, source);
    }
    const image = await source;
    if (!tint) return image;
    const eyes = path.startsWith('head/heads/') ? appearance.eyeColor : undefined;
    const key = tint + (eyes || '');
    const cached = this.tinted.get(id);
    if (cached?.key === key) return cached.sheet;
    const sheet = tintSheet(image, tint, path, eyes);
    this.tinted.set(id, { key, sheet });
    return sheet;
  }

  bind(form: HTMLFormElement, refresh: () => void) {
    this.stop();
    const arrows = form.querySelectorAll<HTMLButtonElement>('[data-direction]');
    const toggle = form.querySelector<HTMLButtonElement>('#walk-toggle')!;
    const sync = () => {
      for (const button of arrows) button.setAttribute('aria-pressed', String(button.dataset.direction === this.direction));
      toggle.textContent = this.paused ? 'Walk' : 'Pause';
    };
    for (const button of arrows) {
      button.addEventListener('click', () => {
        this.direction = button.dataset.direction as Direction;
        sync();
        refresh();
      });
    }
    toggle.addEventListener('click', () => {
      this.paused = !this.paused;
      sync();
      refresh();
    });
    sync();
  }

  private stop() {
    this.revision++;
    window.clearInterval(this.timer);
  }

  private async prepare(canvas: HTMLCanvasElement, appearance: SpriteAppearance, direction: Direction) {
    const revision = this.revision;
    const context = canvas.getContext('2d');
    if (!context) return;
    const strip = await this.walkStrip(appearance, direction).catch(error => {
      if (revision !== this.revision) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      throw error;
    });
    if (!strip || revision !== this.revision || !canvas.isConnected) return;
    const bands = bodyBands(appearance.species);
    context.imageSmoothingEnabled = false;
    return (frame: number) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const band of bands) {
        context.drawImage(strip, frame * frameSize, band.sourceY, frameSize, band.rows,
          band.x, band.y, band.width, band.height);
      }
    };
  }

  private animate(paint: () => void) {
    paint();
    if (!this.paused) {
      this.timer = window.setInterval(() => {
        this.frame = nextStep(this.frame);
        paint();
      }, stepMilliseconds);
    }
  }

  async draw(canvas: HTMLCanvasElement, appearance: SpriteAppearance) {
    this.stop();
    const paint = await this.prepare(canvas, appearance, this.direction);
    if (!paint || !canvas.isConnected) return;
    this.animate(() => paint(this.frame));
    return true;
  }

  // Grid members share one clock and the same sheet cache as the designer.
  drawGallery(sprites: Map<HTMLCanvasElement, SpriteAppearance>, toggle: HTMLButtonElement, warning: HTMLElement) {
    this.stop();
    const painters: Array<(frame: number) => void> = [];
    const play = () => {
      window.clearInterval(this.timer);
      toggle.textContent = this.paused ? 'Walk' : 'Pause';
      this.animate(() => {
        for (const paint of painters) paint(this.paused ? 0 : this.frame);
      });
    };
    toggle.onclick = () => {
      this.paused = !this.paused;
      play();
    };
    play();
    for (const [canvas, appearance] of sprites) {
      this.prepare(canvas, appearance, 'down').then(paint => {
        if (!paint || !canvas.isConnected) return;
        // Frame zero is the standing pose, outside the eight walking frames.
        const offset = Math.floor(Math.random() * stride);
        const draw = (frame: number) => paint(frame === 0 ? 0 : nextStep(frame - 1 + offset));
        painters.push(draw);
        draw(this.paused ? 0 : this.frame);
      }).catch(() => { warning.hidden = false; });
    }
  }

  walkStrip(appearance: SpriteAppearance, direction: Direction) {
    return this.animationStrip(appearance, direction, 'walk');
  }

  async animationStrip(appearance: SpriteAppearance, direction: Direction, pose: Pose) {
    const sheetWidth = frameSize * frames[pose];
    const layers = overworldLayers(appearance);
    const images = await Promise.all(layers.map(layer => this.layer(layer, appearance, pose)));
    // Composite one row once. Each animation tick then copies a single tile.
    const strip = document.createElement('canvas');
    strip.width = sheetWidth;
    strip.height = frameSize;
    const row = strip.getContext('2d');
    if (!row) throw new Error('Canvas unavailable');
    const sourceY = directions.indexOf(direction) * frameSize;
    const headY = appearance.gender === 'Male' ? 0 : 2;
    const dragon = appearance.species === 'Dragonborn';
    const headIndex = layers.findIndex(layer => layer.path.startsWith('head/heads/'));
    layers.forEach(({ path, offsetY }, index) => {
      const offset = offsetY + (dragon ? accessoryOffset(path, direction) : 0);
      row.drawImage(images[index], 0, sourceY, sheetWidth, frameSize, 0, offset, sheetWidth, frameSize);
      if (dragon && index > headIndex && path.startsWith('hair/')) {
        revealMuzzle(row, images[headIndex], direction, headY, pose);
        drawDetails(row, headDetails(appearance, direction), direction, headY, pose);
      }
      if (path.startsWith('torso/waist/obi/') && direction === 'down') {
        drawDetails(row, [
          { x: 30, y: 36, width: 4, height: 3, color: '#edba62' },
          { x: 31, y: 37, width: 2, height: 1, color: '#27594e' },
        ], direction, headY, pose);
      }
      if (path.startsWith('head/heads/')) drawDetails(row, headDetails(appearance, direction), direction, headY, pose);
    });
    drawDetails(row, foregroundDetails(appearance, direction), direction, headY, pose);
    return strip;
  }
}
