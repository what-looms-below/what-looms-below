import { landscapeMotion } from './motion';
import type { Point } from '../icarel/map';
import { scenes, type Interaction, type Room, type Resident } from './rooms';
import { interior } from './interior';

async function image(name: string) {
  const asset = new Image();
  asset.src = './chapel/' + name + '.png';
  await asset.decode();
  return asset;
}

type Context = CanvasRenderingContext2D;

function highlight(ctx: Context, room: Room, target: Interaction) {
  const x = target.x * 16;
  const y = target.y * 9;
  ctx.save();
  ctx.strokeStyle = 'to' in target ? '#85ffdf' : '#fff599';
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if ('look' in target) {
    // Follow the silhouette of Varkin's hair, sleeves and robe.
    ctx.translate(x, y);
    const outline = [[-11,-112], [10,-112], [18,-102], [14,-87], [22,-80],
      [29,-53], [19,-46], [23,-24], [14,-20], [14,-7], [-16,-7], [-17,-21],
      [-26,-24], [-20,-48], [-29,-53], [-23,-81], [-14,-87], [-19,-103]];
    for (const [px, py] of outline) ctx.lineTo(px, py);
    ctx.closePath();
  } else if (room === 'stream' && 'to' in target && target.to === 'library') {
    ctx.rect(x - 60, y - 139, 100, 139);
  } else {
    ctx.ellipse(x, y, 65, 16, 0, 0, 2 * Math.PI);
  }
  ctx.stroke();
  ctx.restore();
}

export async function createChapelArt() {
  const scenery = new Image();
  scenery.src = new URL('./offerings.png', import.meta.url).href;
  const house = new Image();
  house.src = new URL('./stonehouse.png', import.meta.url).href;
  const elf = new Image();
  elf.src = new URL('./elf.png', import.meta.url).href;
  const guest = new Image();
  guest.src = new URL('./varkin.png', import.meta.url).href;
  const [stone, fittings, masonry, sanctuary, paving] = await Promise.all([
    image('stone'), image('fittings'), image('masonry'), image('sanctuary'), image('paving'),
    guest.decode(), elf.decode(), house.decode(), scenery.decode(),
  ]);
  const varkin = document.createElement('canvas');
  varkin.width = varkin.height = 96;
  const portrait = varkin.getContext('2d')!;
  portrait.fillStyle = '#98c5d6';
  portrait.fillRect(0, 0, 96, 96);
  portrait.drawImage(guest, 120, 74, 640, 640, 0, 0, 96, 96);
  const rooms = interior(stone, fittings, masonry, sanctuary, paving, elf);
  const landscapes = new Map<Room, HTMLCanvasElement>();
  // Bake static scenery once per location, leaving only motion and actors for each frame.
  function landscape(room: Room, background: HTMLImageElement) {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(background, 0, 0, ctx.canvas.width, ctx.canvas.height);
    // Locations are measured on the same 640 × 360 grid as the water animation.
    ctx.save();
    ctx.scale(2.5, 2.5);
    // Downsample the high-resolution sprites before the final canvas scaling.
    ctx.imageSmoothingEnabled = true;
    const tile = scenery.width / 2;
    function sprite(col: number, row: number, x: number, y: number, w: number, h: number) {
      ctx.drawImage(scenery, col * tile, row * tile + row * 12, tile - (col ? 0 : 16), tile - row * 12, x, y, w, h);
    }
    if (room === 'stream') {
      // Fill in the exposed canopy behind the smaller building.
      ctx.filter = 'brightness(.65)';
      sprite(1, 1, 67, 9, 130, 130);
      ctx.filter = 'none';
      sprite(1, 1, 41, 65, 123, 130);
      sprite(1, 1, 120, 71, 124, 125);
      sprite(1, 1, 60, 154, 49, 42);
      sprite(1, 1, 190, 152, 39, 43);
      ctx.drawImage(house, 72, 53, 142, 141);
    } else {
      sprite(0, 0, 102, 189, 66, 66);
      sprite(1, 0, 536, 160, 94, 78);
      sprite(0, 1, 450, 225, 112, 99);
    }
    ctx.restore();
    if (room === 'cliff') {
      // Carry the painted column below the mist, past the bottom edge.
      const cliff = background;
      const u = cliff.width / 640;
      const v = cliff.height / 360;
      ctx.save();
      ctx.scale(2.5, 2.5);
      for (let y = 309; y < 360; y++) {
        ctx.globalAlpha = Math.min(1, (y - 309) / 17);
        const drift = (y - 309) * .075;
        ctx.drawImage(cliff, 580 * u, (274 + (y % 29)) * v, 22 * u, v,
          582 + drift, y, 23 + drift * .5, 1);
      }
      ctx.restore();
    }
    return canvas;
  }

  return {
    portrait(look: Resident) {
      return look === 'varkin' ? varkin : rooms.portraits[look];
    },
    async prepare(room: Room) {
      if (!scenes[room].indoor && !landscapes.has(room)) {
        landscapes.set(room, landscape(room, await image(room === 'stream' ? 'grounds' : room)));
      }
    },
    paint(ctx: Context, room: Room, angle: number, position: Point, target: Interaction | undefined, time: number,
      drawPlayer: () => void, speaking: boolean) {
      const scene = scenes[room];
      function player(at: Point) {
        ctx.save();
        ctx.translate(at.x, at.y);
        ctx.scale(scene.scale, scene.scale);
        drawPlayer();
        ctx.restore();
      }
      if (scene.indoor) return rooms.draw(ctx, scene, angle, position, target, player, time);
      ctx.drawImage(landscapes.get(room)!, 0, 0);
      if (time) landscapeMotion(ctx, room, time);
      if (room === 'cliff' && speaking) {
        // Replace the painted idle silhouette with the surrounding shoreline,
        // keeping the shadow under both poses.
        ctx.save();
        ctx.translate(1008, 569);
        ctx.clip(new Path2D('M-16 -138 H17 L19 -111 L30 -65 L22 -51 L25 -15 L20 1 H-20 L-25 -15 L-22 -51 L-31 -65 L-18 -111 Z'));
        ctx.drawImage(landscapes.get(room)!, -1072, -569, 1600, 900);
        ctx.restore();
        ctx.save();
        ctx.translate(1008, 569);
        if (position.x > 63) ctx.scale(-1, 1);
        ctx.drawImage(guest, 135, 90, 600, 1640, -31, -137, 62, 137);
        ctx.restore();
      } else if (target) highlight(ctx, room, target);
      player({ x: position.x * 16, y: position.y * 9 });
      return { x: 1008, y: 425 };
    },
  };
}
