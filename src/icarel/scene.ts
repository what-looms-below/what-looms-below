import { npcArt } from './npc-art';
import type { Npc } from './dialogue';
import type { Location } from './locations';
import { drawBin, drawFloor, swarm } from './storage-art';
import { OverworldRenderer } from '../overworld';
import type { SpriteAppearance } from '../sprite';
import { bodyBands, directions, frameSize, previewHeight, type Direction } from '../walk';
import { behindPier, elevation, project, props, type Point, type Prop } from './map';
import { drawFoam, drawOcean, origin, paintTerrain } from './terrain';

async function image(name: string) {
  const sprite = new Image();
  sprite.src = './icarel/' + name + '.png';
  await sprite.decode();
  return sprite;
}

function vegetation() {
  const plants: Prop[] = [];
  for (let x = -10; x < 16; x += 1.5) {
    for (let y = .5; y < 25; y += 1.5) {
      if (x >= -.5 && y <= 15) continue;
      const seed = Math.abs(Math.round(x * 13 + y * 5));
      const kind = seed % 4 === 0 ? 'palm' : seed % 3 === 0 ? 'bush' : 'tree';
      plants.push({ kind, x, y, width: kind === 'bush' ? 77 : 106 + seed % 30, radius: 0 });
    }
  }
  return plants;
}

const scenery = { palm: 0, banana: 1, bush: 2, stall: 3, well: 4, boat: 6, crates: 7, tree: 8 };

export function sprite(prop: Prop, angle: number, houses: HTMLImageElement, objects: HTMLImageElement, heightAt = elevation) {
  const { kind, width } = prop;
  const house = kind === 'hall' || kind === 'house';
  const columns = house ? 2 : 3;
  const atlas = house ? houses : objects;
  const size = atlas.width / columns;
  const index = house ? (kind === 'hall' ? 0 : 2) + Number(angle >= 2)
    : kind === 'stall' && (angle === 1 || angle === 2) ? 5 : scenery[kind];
  const flip = house ? angle === 1 || angle === 2 : kind === 'stall' ? angle >= 2 : angle % 2 === 1;
  const height = prop.radius ? heightAt(prop) : kind === 'boat' ? -1 : 0;
  const anchor = project(prop, height, angle);
  const bottom = Math.round(anchor.y + width * (house ? .29 : kind === 'stall' ? .24 : .13));
  const tree = kind === 'palm' || kind === 'banana' || kind === 'tree';
  return { ...anchor, width, bottom, atlas, size, index, columns, flip,
    behindDock: kind === 'boat' && behindPier(prop, angle),
    windPhase: tree ? prop.x * .54 + prop.y * .37 : undefined };
}

export function drawSprite(ctx: CanvasRenderingContext2D, item: ReturnType<typeof sprite>, time: number, fade = false) {
  const { width, bottom, atlas, index, size, columns, windPhase } = item;
  ctx.save();
  ctx.translate(Math.round(item.x), bottom);
  if (windPhase !== undefined && time) {
    // Pivot at the roots. A slower gust moves across the grove.
    const gust = Math.sin(time * 1.45 + windPhase) + .32 * Math.sin(time * 2.4 + windPhase * 2);
    ctx.rotate(.021 * gust);
  }
  if (item.flip) ctx.scale(-1, 1);
  if (fade) ctx.globalAlpha = .32;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(atlas, index % columns * size, Math.floor(index / columns) * size,
    size, size, -Math.floor(width / 2), -width, width, width);
  ctx.restore();
}

export async function createScene(canvas: HTMLCanvasElement, appearance: SpriteAppearance, initial: Location) {
  const ctx = canvas.getContext('2d')!;
  const renderer = new OverworldRenderer();
  const [houses, objects, strips] = await Promise.all([
    image('houses'), image('scenery'),
    Promise.all(directions.map(direction => renderer.walkStrip(appearance, direction))),
  ]);
  const art = new Map<Npc['look'], Awaited<ReturnType<typeof npcArt>>>();
  const bands = bodyBands(appearance.species);
  let place = initial;
  async function enter(next: Location) {
    for (const { look } of next.npcs) {
      if (!art.has(look)) art.set(look, await npcArt(renderer, look));
    }
    place = next;
    scene = undefined;
  }
  let angle = 0;
  let grid = false;
  function landscape(focus: Point) {
    const custom = place.world;
    const world = custom?.objects ?? [...props, ...vegetation()];
    const { canvas: terrain, breakers, ocean } = paintTerrain(angle, grid, custom, focus, place.indoor ? drawFloor : undefined);
    const ground = terrain.getContext('2d')!;
    const items = world.map(prop => sprite(prop, angle, houses, objects, place.height)).sort((a, b) => a.depth - b.depth);
    ground.fillStyle = '#45155242';
    for (const item of items) {
      if (item.behindDock) continue;
      ground.beginPath();
      ground.ellipse(item.x, item.y, item.width * .4, item.width * .14, 0, 0, Math.PI * 2);
      ground.fill();
    }
    const water = custom ? ctx.createPattern(ocean, 'repeat') : null;
    water?.setTransform(new DOMMatrix().translate(-origin, -origin));
    return { terrain, breakers, ocean, water, items, focus, distantBoat: items.find(item => item.behindDock) };
  }
  let scene: ReturnType<typeof landscape> | undefined;
  await enter(initial);
  return {
    enter,
    setView(rotation: number, showGrid: boolean) {
      angle = rotation;
      grid = showGrid;
      scene = undefined;
    },
    draw(player: Point, direction: Direction, frame: number, time: number, active?: Npc) {
      const { world: custom, height: heightAt, npcs } = place;
      const hero = project(player, heightAt(player), angle);
      const center = project(custom ? { x: (custom.width - 1) / 2, y: (custom.height - 1) / 2 } : { x: 8, y: 7 }, 0, angle);
      // Keep the square framed until the hero approaches a screen edge.
      const offset = (size: number, focus: number, point: number) =>
        Math.round(size / 2 - Math.max(point - size * .29, Math.min(point + size * .29, focus)));
      const dx = offset(canvas.width, center.x, hero.x);
      const dy = offset(canvas.height, center.y - 28, hero.y - 30);
      const focus = { x: Math.round(canvas.width / 2 - dx), y: Math.round(canvas.height / 2 - dy) };
      if (!scene || (custom && (Math.abs(scene.focus.x - focus.x) > origin / 3 ||
          Math.abs(scene.focus.y - focus.y) > origin / 3))) {
        scene = landscape(custom ? focus : { x: 0, y: 0 });
      }
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(1, 0, 0, 1, dx, dy);
      if (place.indoor) {
        ctx.fillStyle = '#171422';
        ctx.fillRect(-dx, -dy, canvas.width, canvas.height);
      } else if (scene.water) {
        ctx.fillStyle = scene.water;
        ctx.fillRect(-dx, -dy, canvas.width, canvas.height);
      } else drawOcean(ctx, scene.ocean, -dy, time);
      drawFoam(ctx, scene.breakers, time);
      if (scene.distantBoat) drawSprite(ctx, scene.distantBoat, time);
      ctx.drawImage(scene.terrain, scene.focus.x - origin, scene.focus.y - origin);
      for (const link of place.links) {
        if (!custom) continue;
        const p = project(link, heightAt(link), angle);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(1, .5);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#134543';
        ctx.strokeStyle = '#87ffdc';
        ctx.lineWidth = 2;
        ctx.fillRect(-16, -16, 32, 32);
        ctx.strokeRect(-16, -16, 32, 32);
        ctx.restore();
        ctx.fillStyle = '#a6ffe4';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('↗', p.x - 7, p.y + 5);
      }
      const x = Math.round(hero.x), y = Math.round(hero.y);
      function drawHero() {
        ctx.fillStyle = '#532e4777';
        ctx.beginPath();
        ctx.ellipse(x, y, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const band of bands) {
          ctx.drawImage(strips[directions.indexOf(direction)], frame * frameSize, band.sourceY, frameSize, band.rows,
            x - frameSize / 2 + band.x, y - previewHeight + 5 + band.y, band.width, band.height);
        }
      }
      let prompt: Point | undefined;
      const actors = [{ ...hero, draw: drawHero }];
      for (const npc of npcs) {
        const point = project(npc, heightAt(npc), angle);
        const left = Math.round(point.x), feet = Math.round(point.y);
        if (npc === active) prompt = { x: left + dx, y: feet + dy - 50 };
        const images = art.get(npc.look)!;
        actors.push({ ...point, draw() {
          ctx.fillStyle = '#532e4777';
          ctx.beginPath();
          ctx.ellipse(left, feet, 15, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(npc === active ? images.outlined : images.body,
            left - frameSize / 2, feet - previewHeight + 5);
        } });
      }
      if (place.indoor) actors.push(...swarm(ctx, angle, time));
      actors.sort((a, b) => a.depth - b.depth);
      let index = 0;
      for (const item of scene.items) {
        if (item.behindDock) continue;
        const { width, bottom } = item;
        if (item.x + dx < -width / 2 || item.x + dx > canvas.width + width / 2 ||
            bottom + dy < 0 || bottom + dy > canvas.height + width) continue;
        while (index < actors.length && actors[index].depth < item.depth) actors[index++].draw();
        // Crabs can hide behind bins. Only fade bins for the hero.
        const fade = place.indoor
          ? hero.depth < item.depth && Math.abs(hero.x - item.x) < 34 && item.y - 36 < hero.y
          : actors.some(actor => actor.depth < item.depth &&
          Math.abs(actor.x - item.x) < width * .44 && bottom > actor.y - 46 && bottom - width < actor.y);
        if (place.indoor) drawBin(ctx, item, fade);
        else drawSprite(ctx, item, time, fade);
      }
      while (index < actors.length) actors[index++].draw();
      return prompt;
    },
  };
}
