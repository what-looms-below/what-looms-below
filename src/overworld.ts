import { overworldLayers, type SpriteAppearance } from './sprite.ts';
import { shadeColor } from './pixel-art.ts';

// Source colors from the pinned LPC skin, orc/lizard, hair and cloth palettes.
// Preserve unmapped outlines, eyes, teeth and hardware.
const tones = new Map<number, number>([
  [0xfaece7, .36], [0xf9d5ba, 0], [0xe4a47c, -.18], [0xcc8665, -.32], [0x99423c, -.52],
  [0xa7ddb9, .4], [0x53bf71, .22], [0x39aa4e, 0], [0x228236, -.2], [0x19541d, -.4], [0x09320b, -.62],
  [0xff8a00, .35], [0xe55600, .18], [0xbf4000, 0], [0xa42600, -.18], [0xa02600, -.18], [0x6a1108, -.4],
  [0x8c6f20, 0], [0x9f7e24, .24], [0x917321, .12], [0x775f1e, -.26], [0x9e7d25, .2],
  [0xffffff, .42], [0xe5e6c7, .16], [0xc4b59f, 0], [0x958080, -.25], [0x4d4a5d, -.55],
]);

const frameSize = 64;
async function loadFrame(path: string) {
  const image = new Image();
  image.src = './lpc-generator/spritesheets/' + path + '/idle.png';
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = frameSize;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  // LPC idle rows face north, west, south and east.
  context.drawImage(image, 0, -2 * frameSize);
  return context.getImageData(0, 0, frameSize, frameSize);
}

function tintFrame(frame: ImageData, tint: string, path: string) {
  const pixels = frame.data.slice();
  const palette = new Map<number, number>();
  for (const [source, amount] of tones) {
    if (source === 0xffffff && path.startsWith('head/')) continue;
    palette.set(source, parseInt(shadeColor(tint, amount).slice(1), 16));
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
  return new ImageData(pixels, frameSize);
}

export class OverworldRenderer {
  private readonly frames = new Map<string, Promise<ImageData>>();
  private revision = 0;

  private frame(path: string) {
    let frame = this.frames.get(path);
    if (!frame) {
      frame = loadFrame(path).catch(error => {
        this.frames.delete(path);
        throw error;
      });
      this.frames.set(path, frame);
    }
    return frame;
  }

  async draw(canvas: HTMLCanvasElement, appearance: SpriteAppearance) {
    const revision = ++this.revision;
    const context = canvas.getContext('2d');
    if (!context) return;
    const layers = overworldLayers(appearance);
    const frames = await Promise.all(layers.map(layer => this.frame(layer.path))).catch(error => {
      if (revision !== this.revision) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      throw error;
    });
    // A previous selection may finish loading after the user has changed it.
    if (!frames || revision !== this.revision || !canvas.isConnected) return;

    const tile = document.createElement('canvas');
    tile.width = tile.height = frameSize;
    const source = tile.getContext('2d');
    if (!source) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    layers.forEach(({ path, tint, offsetY }, index) => {
      const frame = frames[index];
      source.putImageData(tint ? tintFrame(frame, tint, path) : frame, 0, 0);
      context.drawImage(tile, 0, offsetY);
      if (path.startsWith('torso/waist/obi/')) {
        // Fasten the cloak below the chin, behind the hair and beard.
        const claspY = appearance.gender === 'Male' ? 36 : 38;
        context.fillStyle = '#edba62';
        context.fillRect(30, claspY, 4, 3);
        context.fillStyle = '#27594e';
        context.fillRect(31, claspY + 1, 2, 1);
      }
      if (path.startsWith('head/heads/human/')) {
        context.fillStyle = shadeColor(appearance.skinColor, -.52);
        context.fillRect(30, 33 + offsetY, 4, 1);
      }
    });

    // Details that aren't present in the stock sheets.
    const y = appearance.gender === 'Male' ? 0 : 2;
    if (appearance.species === 'Goliath') {
      context.fillStyle = '#446579';
      context.fillRect(38, 24 + y, 2, 8);
      context.fillRect(36, 24 + y, 3, 2);
    }
    if (appearance.beardStyle === 'Braided') {
      for (let row = 0; row < 4; row++) {
        const x = 29 + row % 2;
        context.fillStyle = shadeColor(appearance.beardColor, -.45);
        context.fillRect(x, 38 + y + row * 2, 5, 3);
        context.fillStyle = appearance.beardColor;
        context.fillRect(x + 1, 38 + y + row * 2, 3, 2);
      }
      context.fillStyle = '#edba62';
      context.fillRect(30, 45 + y, 4, 2);
    }
    return true;
  }
}
