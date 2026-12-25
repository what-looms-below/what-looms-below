import { npcArt } from './npc-art';
import type { Npc } from './dialogue';
import type { Location } from './locations';
import { entrancePath, outline } from './entrances';
import { drawFloor, windows, foregroundStairs } from './storage-art';
import { frameFor, loadAtlases, type Atlases } from './atlas';
import { drawWreck } from './wreck';
import { walkCrab } from './crab-art';
import { crabPose } from './crab';
import { OverworldRenderer } from '../overworld';
import type { SpriteAppearance } from '../sprite';
import { bodyBands, directions, frameSize, previewHeight, type Direction } from '../walk';
import { behindPier, elevation, project, props, type Point, type Prop } from './map';
import { drawFoam, drawOcean, origin, paintTerrain } from './terrain';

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

export function sprite(prop: Prop, angle: number, images: Atlases, heightAt = elevation) {
  const { kind, width } = prop;
  const house = kind === 'hall' || kind === 'house';
  const { columns, index, sheet, flip } = frameFor(kind, angle);
  const atlas = images[sheet];
  const size = atlas.width / columns;
  const height = kind === 'boat' ? -1 : prop.radius || kind === 'crab' ? heightAt(prop) : 0;
  const anchor = project(prop, height, angle);
  const pivot = house ? .29 : kind === 'stall' ? .24 : kind === 'crab' ? .04 :
    kind === 'workbench' ? .29 : kind === 'dresser' ? .21 : kind === 'chest' ? .37 : kind === 'coconut' ? .29 : sheet === 'furniture' ? .21 : .13;
  const bottom = Math.round(anchor.y + width * pivot);
  const tree = kind === 'palm' || kind === 'banana' || kind === 'tree';
  return { ...anchor, prop, angle, width, bottom, atlas, size, index, columns, flip,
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
  if (item.prop.kind === 'wreck') {
    ctx.translate(0, item.y - bottom);
    drawWreck(ctx, item.angle, fade);
    ctx.restore();
    return;
  }
  if (item.flip) ctx.scale(-1, 1);
  if (item.prop.kind === 'chest') {
    // The painted base slopes are +.30 and -.64. Match both to the floor's ±.5
    // and center each atlas cell on the midpoint between its two outer feet.
    ctx.transform(1, .18, 0, 1.06, index === 3 ? -2 : 1, 0);
  }
  if (fade) ctx.globalAlpha = .32;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(atlas, index % columns * size, Math.floor(index / columns) * size,
    size, size, -Math.floor(width / 2), -width, width, width);
  ctx.restore();
}

export function drawShadow(ctx: CanvasRenderingContext2D, item: ReturnType<typeof sprite>) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.fillStyle = '#45155242';
  if (item.prop.kind === 'chest') {
    if (item.flip) ctx.scale(-1, 1);
    ctx.transform(1, .5, -1, .5, 0, 1);
    ctx.fillStyle = '#35122655';
    ctx.fillRect(-18, -9, 39, 23);
    ctx.fillStyle = '#270f20ba';
    ctx.fillRect(-17, -9, 35, 18);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, item.width * .4, item.width * .14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export async function createScene(canvas: HTMLCanvasElement, appearance: SpriteAppearance, initial: Location) {
  const ctx = canvas.getContext('2d')!;
  const renderer = new OverworldRenderer();
  const images = loadAtlases('./icarel/');
  const [strips] = await Promise.all([
    Promise.all(directions.map(direction => renderer.walkStrip(appearance, direction))),
    Promise.all(Object.values(images).map(image => image.decode())),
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
    const { canvas: terrain, breakers, ocean } = paintTerrain(angle, grid, custom, focus, place.interior ? (ctx, view, grid) =>
      drawFloor(ctx, view, grid, place.interior!, images, place.decorations) : undefined);
    const ground = terrain.getContext('2d')!;
    const items = world.map(prop => sprite(prop, angle, images, place.height)).sort((a, b) => a.depth - b.depth);
    for (const item of items) {
      if (item.behindDock || item.prop.kind === 'crab') continue;
      drawShadow(ground, item);
    }
    const cottage = !custom && items.find(item => item.prop.kind === 'house');
    let glow;
    if (cottage) {
      // Cache the silhouette for this camera angle, including the thatch and porch.
      const mask = document.createElement('canvas');
      const radius = cottage.width + 3;
      mask.width = mask.height = radius * 2;
      const edge = mask.getContext('2d')!;
      for (let x = -2; x <= 2; x++) {
        for (let y = -2; y <= 2; y++) {
          if (x*x + y*y > 5) continue;
          drawSprite(edge, { ...cottage, x: radius + x, bottom: radius + y }, 0);
        }
      }
      edge.globalCompositeOperation = 'source-in';
      edge.fillStyle = '#87ffdc';
      edge.fillRect(0, 0, mask.width, mask.height);
      glow = { mask, radius, cottage };
    }
    const water = custom ? ctx.createPattern(ocean, 'repeat') : null;
    water?.setTransform(new DOMMatrix().translate(-origin, -origin));
    return { terrain, breakers, ocean, water, glow, items: items.filter(item => item.prop.kind !== 'crab'),
      crabs: items.filter(item => item.prop.kind === 'crab'), focus, distantBoat: items.find(item => item.behindDock) };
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
    draw(player: Point, direction: Direction, frame: number, time: number, active?: Npc, link?: Point) {
      const { world: custom, height: heightAt, npcs } = place;
      const hero = project(player, heightAt(player), angle);
      const center = project(custom ? { x: (custom.width - 1) / 2, y: (custom.height - 1) / 2 } : { x: 8, y: 7 }, 0, angle);
      // Keep the square framed until the hero approaches a screen edge.
      const offset = (size: number, focus: number, point: number) =>
        Math.round(size / 2 - Math.max(point - size * .29, Math.min(point + size * .29, focus)));
      const dx = offset(canvas.width, center.x, hero.x);
      const dy = offset(canvas.height, center.y - (place.indoor ? 42 : 28), hero.y - 30);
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
      if (place.interior === 'house') windows(ctx, angle, images, time);
      const highlight = custom && link && entrancePath(place.interior, link, angle, heightAt(link));
      const foreground = place.interior === 'cellar' && angle === 1;
      for (const link of place.markedLinks) {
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
      if (highlight && !foreground) outline(ctx, highlight);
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
      const onApproach = foreground && player.x > 6 && player.y < 5;
      const actors = [{ ...hero, draw: () => { if (!onApproach) drawHero(); } }];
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
      const people = actors.slice();
      for (const item of scene.crabs) {
        const pose = crabPose(item.prop, player, time);
        const point = project(pose, heightAt(pose), angle);
        actors.push({ ...point, draw() {
          ctx.fillStyle = '#381e4366';
          ctx.beginPath();
          ctx.ellipse(point.x, point.y, 12, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          if (pose.frame === 2) walkCrab(ctx, item.atlas, point, pose.stride);
          else drawSprite(ctx, { ...item, ...point, bottom: Math.round(point.y + 1), index: pose.frame, width: pose.width }, time);
        } });
      }
      actors.sort((a, b) => a.depth - b.depth);
      let index = 0;
      for (const item of scene.items) {
        if (item.behindDock) continue;
        const { width, bottom } = item;
        if (item.x + dx < -width / 2 || item.x + dx > canvas.width + width / 2 ||
            bottom + dy < 0 || bottom + dy > canvas.height + width) continue;
        while (index < actors.length && actors[index].depth < item.depth) actors[index++].draw();
        const fade = people.some(actor => actor.depth < item.depth &&
          Math.abs(actor.x - item.x) < width * .44 && bottom > actor.y - 46 && bottom - width < actor.y);
        if (link && scene.glow?.cottage === item) {
          const { mask, radius } = scene.glow;
          ctx.save();
          if (fade) ctx.globalAlpha = .38;
          ctx.drawImage(mask, Math.round(item.x) - radius, bottom - radius);
          ctx.restore();
        }
        drawSprite(ctx, item, time, fade);
      }
      while (index < actors.length) actors[index++].draw();
      if (foreground) {
        foregroundStairs(ctx, angle, place.interior);
        if (highlight) outline(ctx, highlight);
        // Keep the hero visible on the approach behind the cutaway.
        if (onApproach) drawHero();
      }
      return prompt;
    },
  };
}
