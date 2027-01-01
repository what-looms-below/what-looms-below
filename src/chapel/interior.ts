import { doorFrame, shelfContents, lightSlit, moonOffering } from './details';
import { bookcases, residentView, shelfDepth } from './geometry';
import { monument, preach } from './figures';
import { halfWidth, project, turn, type Point } from '../icarel/map';
import { scenes, type Scene, type Interaction } from './rooms';

type Context = CanvasRenderingContext2D;
const span = 640;

function anchor(point: Point, angle: number) {
  const scale = span / (100 * halfWidth);
  const { x, y } = project({ x: point.x - 50, y: point.y - 50 }, 0, angle);
  return { x: 800 + x * scale, y: 545 + y * scale };
}

// Cache the shell. Near walls are cut down to one course so the player remains visible.
function shell(stone: HTMLImageElement, masonry: HTMLImageElement, height: number, angle = 0) {
  const layer = document.createElement('canvas');
  layer.width = 1600;
  layer.height = 1100;
  const ctx = layer.getContext('2d')!;
  ctx.translate(0, 170);
  const light = ctx.createRadialGradient(800, 490, 180, 800, 490, 810);
  light.addColorStop(0, '#264361');
  light.addColorStop(1, '#0c1527');
  ctx.fillStyle = light;
  ctx.fillRect(0, -170, 1600, 1100);
  ctx.save();
  ctx.transform(1, .5, -1, .5, 800, 225);
  ctx.save();
  ctx.translate(span / 2, span / 2);
  ctx.rotate(angle * Math.PI / 2);
  ctx.drawImage(stone, -span / 2, -span / 2, span, span);
  ctx.restore();
  ctx.fillStyle = height === 350 ? '#dae5ee40' : '#b7cde2a6';
  ctx.fillRect(0, 0, span, span);
  for (const flip of [false, true]) {
    const shade = ctx.createLinearGradient(0, 0, 130, 0);
    shade.addColorStop(0, '#152047bb');
    shade.addColorStop(1, '#15204700');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, span, span);
    if (!flip) ctx.transform(0, 1, 1, 0, 0, 0);
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.transform(side, .5, 0, 1, 800, 225);
    ctx.drawImage(masonry, 0, 0, masonry.width, masonry.height * height / 350, 0, -height, span, height);
    ctx.fillStyle = side < 0 ? '#13254b66' : '#20396722';
    ctx.fillRect(0, -height, span, height);
    ctx.fillStyle = '#96badc';
    ctx.fillRect(0, -height - 3, span, 4);
    ctx.restore();
    ctx.save();
    ctx.transform(side, -.5, 0, 1, 800, 865);
    ctx.drawImage(masonry, 0, 0, masonry.width, masonry.height / 7, 0, -14, span, 47);
    ctx.fillStyle = '#13254b88';
    ctx.fillRect(0, -14, span, 47);
    ctx.fillStyle = '#96badc';
    ctx.fillRect(0, -18, span, 6);
    ctx.restore();
  }
  return layer;
}

// Source rectangles measured on a 600px proof of the transparent atlas.
const cells = [
  [35, 29, 143, 166], [241, 11, 117, 184], [443, 18, 110, 169],
  [34, 218, 147, 177], [233, 215, 144, 180], [433, 211, 135, 184],
  [38, 417, 141, 171], [234, 419, 144, 169], [435, 422, 139, 165],
];

// Assemble both scribe views once so still, animated, highlighted and portrait
// draws all share the same source. The elf proof has a neutral grey matte.
function residentSheet(base: HTMLImageElement, elf: HTMLImageElement) {
  const atlas = document.createElement('canvas');
  atlas.width = base.width;
  atlas.height = base.height;
  const ctx = atlas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(base, 0, 0);
  const unit = atlas.width / 600;
  const proof = elf.width / 800;
  for (const index of [3, 6]) {
    const [x, y, w, h] = cells[index].map(value => Math.round(value * unit));
    ctx.clearRect(x, y, w, h);
    ctx.drawImage(elf, (index === 3 ? 55 : 455) * proof, 10 * proof, 300 * proof, 380 * proof, x, y, w, h);
    const frame = ctx.getImageData(x, y, w, h);
    const pixels = frame.data;
    // Only clear matte connected to the outside. Eyes and ink are neutral too.
    const pending = [0];
    const seen = new Uint8Array(w * h);
    while (pending.length) {
      const p = pending.pop()!;
      if (seen[p]) continue;
      seen[p] = 1;
      const i = p * 4;
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) >= 14) continue;
      pixels[i + 3] = 0;
      if (p % w) pending.push(p - 1);
      if (p % w < w - 1) pending.push(p + 1);
      if (p >= w) pending.push(p - w);
      if (p < w * (h - 1)) pending.push(p + w);
    }
    ctx.putImageData(frame, x, y);
  }
  return atlas;
}

export function interior(stone: HTMLImageElement, base: HTMLImageElement,
  masonry: HTMLImageElement, sanctuary: HTMLImageElement, paving: HTMLImageElement, elf: HTMLImageElement) {
  const atlas = residentSheet(base, elf);
  const bedroom = shell(stone, masonry, 246);
  const chapel = [0, 1, 2, 3].map(angle => ({
    room: shell(paving, masonry, 350, angle), moon: monument(sanctuary, angle),
  }));
  const unit = atlas.width / 600;
  function portrait(x: number, y: number, size: number) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#98c5d6';
    ctx.fillRect(0, 0, 96, 96);
    ctx.drawImage(atlas, x * unit, y * unit, size * unit, size * unit, 0, 0, 96, 96);
    return canvas;
  }
  const portraits = {
    scribe: portrait(65, 217, 72), copyist: portrait(252, 216, 84), priest: portrait(448, 210, 96),
  };

  // Composite the glow once per sprite so fading an occluding door also fades its outline.
  const highlights = new Map<number, HTMLCanvasElement>();
  function highlighted(index: number) {
    const cached = highlights.get(index);
    if (cached) return cached;
    const [x, y, w, h] = cells[index];
    const sprite = document.createElement('canvas');
    sprite.width = Math.ceil(w * unit);
    sprite.height = Math.ceil(h * unit);
    const ctx = sprite.getContext('2d')!;
    const stamp = () => ctx.drawImage(atlas, x * unit, y * unit, w * unit, h * unit,
      0, 0, sprite.width, sprite.height);
    ctx.shadowColor = index === 2 ? '#7affdd' : '#ffeb76';
    ctx.shadowBlur = 10;
    for (const [dx, dy] of [[-5,0],[5,0],[0,-5],[0,5]]) {
      ctx.shadowOffsetX = dx;
      ctx.shadowOffsetY = dy;
      stamp();
    }
    ctx.shadowColor = 'transparent';
    ctx.filter = 'brightness(1.18)';
    stamp();
    highlights.set(index, sprite);
    return sprite;
  }

  function draw(ctx: Context, scene: Scene, angle: number, position: Point, target: Interaction | undefined,
    player: (at: Point) => void, time: number) {
    const hall = scene === scenes.library;
    const zoom = hall ? .86 : .96;
    const top = 900 - 900 * zoom;
    ctx.fillStyle = '#0c1527';
    ctx.fillRect(0, 0, 1600, 900);
    ctx.save();
    ctx.translate(800 * (1 - zoom), top);
    ctx.scale(zoom, zoom);
    ctx.drawImage(hall ? chapel[angle].room : bedroom, 0, -170);
    const feet = anchor(position, angle);
    const layers = [{ depth: feet.y, paint: () => player(feet) }];
    let prompt = feet;

    function prop(point: Point, index: number, width: number, mirror: boolean, pivot: number,
      lit = false) {
      const at = anchor(point, angle);
      const [x, y, w, h] = cells[index];
      const height = width * h / w;
      const bottom = height * pivot;
      if (lit) prompt = { x: at.x, y: at.y + bottom - height - 8 };
      ctx.save();
      ctx.fillStyle = '#10163252';
      ctx.beginPath();
      ctx.ellipse(at.x, at.y, width * .44, width * .15, mirror ? .44 : -.44, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      layers.push({ depth: at.y, paint() {
        ctx.save();
        ctx.translate(at.x, at.y);
        if (mirror) ctx.scale(-1, 1);
        const overlaps = at.y > feet.y && at.y - feet.y < height - bottom + 30 &&
          Math.abs(at.x - feet.x) < width * .46 + 18;
        if (overlaps) ctx.globalAlpha = .32;
        if (time && (index === 5 || index === 8)) {
          preach(ctx, atlas, index === 8, time, width, bottom, lit);
        } else if (time && [3, 4, 6, 7].includes(index)) {
          writing(ctx, atlas, index, width, bottom, time, lit);
        } else if (lit) ctx.drawImage(highlighted(index), -width / 2, bottom - height, width, height);
        else ctx.drawImage(atlas, x * unit, y * unit, w * unit, h * unit,
          -width / 2, bottom - height, width, height);
        ctx.restore();
      } });
    }

    decorate(ctx, sanctuary, chapel[angle].moon, hall, angle, feet, layers, scene.points, target);
    if (!hall) {
      for (const x of [18, 82]) {
        for (const y of [24, 76]) prop({ x, y }, 0, 240, angle % 2 === 0, .22);
      }
    }
    for (const point of scene.points) {
      if ('look' in point) {
        const index = point.look === 'priest' ? 5 : point.look === 'scribe' ? 3 : 4;
        const { rear, mirror } = residentView(angle, point.look === 'priest');
        prop(point, index + (rear ? 3 : 0), 168, mirror, rear ? .17 : .19, point === target);
      }
    }
    for (const layer of layers.sort((a, b) => a.depth - b.depth)) layer.paint();
    ctx.restore();
    return { x: 800 + (prompt.x - 800) * zoom, y: top + prompt.y * zoom };
  }
  return { portraits, draw };
}

// Isolate the quill above each wrist. The writing stroke advances, pauses and
// lifts to the start of the next line, with a different rhythm for each scribe.
function writing(ctx: Context, atlas: HTMLCanvasElement, index: number, width: number,
  bottom: number, time: number, lit: boolean) {
  const unit = atlas.width / 600;
  const [x, y, w, h] = cells[index];
  const second = index === 4 || index === 7;
  const rear = index > 5;
  const wristX = second ? (rear ? 677 : 663) : 263;
  const wristY = second ? (rear ? 1023 : 621) : (rear ? 1018 : 600);
  const scale = width / (w * unit);
  ctx.save();
  ctx.translate(-width / 2, bottom - width * h / w);
  ctx.scale(scale, scale);
  ctx.translate(-x * unit, -y * unit);
  if (lit) {
    ctx.shadowColor = '#ffee89';
    ctx.shadowBlur = 9;
    ctx.filter = 'brightness(1.2)';
  }
  const feather = new Path2D();
  if (!second) {
    feather.moveTo(wristX - 2, wristY);
    feather.lineTo(wristX - 2, wristY - 26);
    feather.lineTo(wristX + 20, wristY - 62);
    feather.lineTo(wristX + 51, wristY - 62);
    feather.lineTo(wristX + 51, wristY - 42);
    feather.lineTo(wristX + 4, wristY + 1);
  } else {
    feather.moveTo(wristX - 2, wristY);
    feather.quadraticCurveTo(wristX - 2, wristY - 52, wristX + 30, wristY - 61);
    feather.quadraticCurveTo(wristX + 55, wristY - 61, wristX + 4, wristY + 1);
  }
  feather.closePath();
  const body = new Path2D(feather);
  body.rect(x * unit, y * unit, w * unit, h * unit);
  ctx.save();
  ctx.clip(body, 'evenodd');
  ctx.drawImage(atlas, 0, 0);
  ctx.restore();
  ctx.filter = 'none';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  const phase = (time * (second ? .53 : .42) + (second ? .3 : 0)) % 1;
  const stroke = Math.sin(phase * 12 * Math.PI);
  const progress = phase < .8 ? phase / .8 : (1 - phase) * 5;
  ctx.translate(wristX, wristY);
  ctx.rotate(.19 * stroke + .28 * (progress - .5));
  ctx.translate(-wristX, -wristY - (phase < .8 ? 2 * stroke : 5));
  ctx.clip(feather);
  ctx.drawImage(atlas, 0, 0);
  ctx.restore();
}

interface Layer { depth: number; paint: () => void }

function decorate(ctx: Context, sheet: HTMLImageElement, moon: HTMLCanvasElement, hall: boolean, angle: number, feet: Point,
  layers: Layer[], points: Interaction[], target?: Interaction) {
  const unit = sheet.width / 600;
  function stamp(index: number, width: number, height: number) {
    const [x, y, w, h] = fixtures[index];
    ctx.drawImage(sheet, x * unit, y * unit, w * unit, h * unit, -width / 2, -height, width, height);
  }

  // Project flat fixtures using the same two floor axes as the stone courses.
  function wall(point: Point, index: number, width: number, height: number, sill = 0) {
    const at = anchor(point, angle);
    const tangent = turn(point.x === 0 || point.x === 100 ? { x: 0, y: 1 } : { x: 1, y: 0 }, angle);
    const slope = tangent.x ? .5 : -.5;
    const front = at.y > 545;
    if (front && index < 6) return;
    if (index === 4) {
      ctx.save();
      // Keep light inside the cutaway, even beside the end of a wall.
      ctx.beginPath();
      ctx.moveTo(800 - span, 0);
      ctx.lineTo(800 + span, 0);
      ctx.lineTo(800 + span, 545);
      ctx.lineTo(800, 865);
      ctx.lineTo(800 - span, 545);
      ctx.closePath();
      ctx.clip();
      const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, 175);
      glow.addColorStop(0, '#fff3ae80');
      glow.addColorStop(1, '#fff5a700');
      ctx.fillStyle = glow;
      ctx.fillRect(at.x - 175, at.y - 175, 350, 350);
      ctx.restore();
    }
    layers.push({ depth: front ? at.y : index < 3 ? at.y : 0, paint() {
      ctx.save();
      ctx.transform(1, slope, 0, 1, at.x, at.y - sill);
      if (front && Math.abs(feet.x - at.x) < width / 2 + 22 && at.y - feet.y < height + 40) {
        ctx.globalAlpha = .32;
      }
      if (index === 4 || index === 3) {
        if (index === 4) lightSlit(ctx, Math.sign(slope), height);
        else moonOffering(ctx, Math.sign(slope));
        ctx.restore();
        return;
      }
      if (point === target) {
        ctx.shadowBlur = 19;
        ctx.shadowColor = index === 7 ? '#76ffed' : '#ffe697';
        ctx.filter = 'brightness(1.2)';
      }
      const depth = index < 3 ? shelfDepth * span / 100 : index === 5 ? 7 : 14;
      const side = Math.sign(slope) * (front ? -1 : 1);
      if (index < 3) {
        cabinet(ctx, width, height, depth, side);
      } else if (index >= 6) {
        // Project the casing out of the wall, leaving the door leaf recessed.
        const reveal = index === 6 ? 26 : 17;
        if (!front) ctx.translate(-side * reveal, reveal);
        doorFrame(ctx, width, height, Math.sign(slope), index === 6);
        stamp(index, width, height);
        if (index === 6 && ctx.globalAlpha === 1) {
          ctx.shadowBlur = 0;
          ctx.filter = 'none';
          ctx.fillStyle = '#2c1616a8';
          ctx.fillRect(-50, -207, 100, 9);
          ctx.fillRect(Math.sign(slope) > 0 ? 44 : -52, -200, 8, 193);
          ctx.fillStyle = '#844927';
          ctx.fillRect(-57, -8, 114, 9);
          ctx.fillStyle = '#e5a564';
          ctx.fillRect(-57, -8, 114, 3);
        }
        ctx.restore();
        return;
      } else if (ctx.globalAlpha === 1) {
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.filter = 'brightness(.5)';
        for (let d = 0; d < depth; d++) {
          ctx.save();
          ctx.translate(-side * d, front ? -d : d);
          stamp(index, width, height);
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.translate(-side * depth, front ? -depth : depth);
      // Bridge the transparent margins between the atlas uprights and side panel.
      if (index < 3) {
        ctx.fillStyle = '#4b241e';
        ctx.fillRect(-width / 2 + 4, 26 - height, width - 8, height - 31);
      }
      stamp(index, width, height);
      ctx.filter = "none";
      ctx.shadowBlur = 0;
      if (index < 3) shelfContents(ctx, sheet, fixtures[index][0], width, height, side);
      ctx.restore();
    } });
  }
  for (const point of points) {
    if ('look' in point) continue;
    const locked = 'locked' in point;
    wall(point, locked ? 6 : 7, locked ? 144 : 130, locked ? 246 : 184);
  }
  if (!hall) {
    for (const x of [0, 100]) {
      wall({ x, y: 29 }, 4, 30, 111, 63);
      wall({ x, y: 72 }, 4, 30, 111, 63);
    }
    // The north wall joins the chapel's west wall. Only exterior walls get windows.
    wall({ x: 21, y: 100 }, 4, 30, 111, 63);
    wall({ x: 79, y: 100 }, 4, 30, 111, 63);
    for (const y of [26, 74]) {
      const center = anchor({ x: 50, y }, angle);
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.transform(1, .5, -1, .5, 0, 0);
      ctx.rotate(angle * Math.PI / 2);
      ctx.fillStyle = '#704f40';
      ctx.fillRect(-75, -59, 150, 118);
      ctx.fillStyle = '#c99d68';
      ctx.fillRect(-72, -56, 144, 112);
      for (let x = -69; x <= 69; x += 4) {
        ctx.fillStyle = Math.abs(x) > 54 ? '#704b3a' : '#edcc91';
        ctx.fillRect(x, -56, 2, 112);
        ctx.fillRect(x, -64, 2, 6);
        ctx.fillRect(x, 58, 2, 6);
      }
      ctx.restore();
    }
    return;
  }
  for (const shelf of bookcases) {
    wall(shelf, shelf.index, shelf.size * span / 100, 321);
  }
  for (const x of [0, 100]) {
    if (x === 100) for (const y of [47, 96]) wall({ x, y }, 4, 30, 125, 68);
    wall({ x, y: 65 }, x ? 3 : 5, 64, 122, 209);
  }
  for (const y of [0, 100]) {
    if (y) {
      for (const x of [47, 53]) wall({ x, y }, 4, 30, 126, 70);
      wall({ x: 50, y }, 3, 48, 110, 225);
    } else {
      wall({ x: 50, y }, 3, 48, 110, 235);
      for (const x of [38, 62]) wall({ x, y }, 5, 42, 133, 186);
    }
  }
  const center = anchor({ x: 50, y: 50 }, angle);
  layers.push({ depth: center.y, paint() {
    ctx.save();
    ctx.translate(center.x, center.y + 24);
    if (feet.y < center.y && Math.abs(feet.x - center.x) < 90) ctx.globalAlpha = .35;
    ctx.fillStyle = '#12153973';
    ctx.beginPath();
    ctx.ellipse(0, -18, 83, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(moon, -100, -210);
    ctx.restore();
  } });
}

const fixtures = [
  [28, 12, 167, 175], [215, 12, 167, 175], [404, 12, 168, 175],
  [48, 226, 130, 134], [216, 225, 166, 135], [430, 207, 116, 182],
  [42, 402, 141, 177], [228, 402, 145, 177], [427, 407, 123, 173],
];

// The wall transform already supplies the slope along the shelves. Moving
// along the perpendicular floor axis offsets the front by one depth in Y.
function cabinet(ctx: Context, width: number, height: number, depth: number, side: number) {
  ctx.save();
  ctx.scale(side, 1);
  const edge = width / 2 - 5;
  ctx.fillStyle = '#10142d66';
  ctx.beginPath();
  ctx.moveTo(-edge, 0);
  ctx.lineTo(edge, 0);
  ctx.lineTo(edge - depth - 13, depth + 13);
  ctx.lineTo(-edge - depth - 13, depth + 13);
  ctx.fill();

  ctx.translate(edge, 0);
  ctx.transform(-1, 1, 0, 1, 0, 0);
  const wood = ctx.createLinearGradient(0, 0, depth, 0);
  wood.addColorStop(0, '#381e20');
  wood.addColorStop(1, side > 0 ? '#794222' : '#98522e');
  ctx.fillStyle = wood;
  ctx.fillRect(0, -height + 24, depth + 2, height - 27);
  for (let x = 4; x < depth; x += 11) {
    ctx.fillStyle = '#361c1d';
    ctx.fillRect(x, -height + 32, 2, height - 44);
    ctx.fillStyle = '#c87c454d';
    ctx.fillRect(x + 2, -height + 32, 2, height - 44);
  }
  for (const y of [-height + 20, -height + 54, -24]) {
    ctx.fillStyle = '#311721';
    ctx.fillRect(0, y, depth + 1, 13);
    ctx.fillStyle = '#a56234';
    ctx.fillRect(0, y + 2, depth + 1, 8);
    ctx.fillStyle = '#db985b';
    ctx.fillRect(0, y + 2, depth + 1, 2);
  }
  ctx.restore();

  // The curved crown follows the arched molding of the sprite.
  ctx.save();
  ctx.scale(side, 1);
  ctx.translate(0, -height);
  ctx.beginPath();
  ctx.moveTo(-edge, 23);
  ctx.quadraticCurveTo(0, -14, edge, 23);
  ctx.lineTo(edge, 36);
  ctx.lineTo(edge - depth, depth + 36);
  ctx.quadraticCurveTo(-depth, depth + 3, -edge - depth, depth + 36);
  ctx.lineTo(-edge - depth, depth + 23);
  ctx.closePath();
  ctx.fillStyle = '#a9673a';
  ctx.strokeStyle = '#44241c';
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  for (let d = 6; d < depth; d += 11) {
    ctx.beginPath();
    ctx.moveTo(-edge - d, d + 24);
    ctx.quadraticCurveTo(-d, d - 11, edge - d, d + 24);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#794320';
    ctx.stroke();
  }
  ctx.restore();
}
