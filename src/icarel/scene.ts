import { inArea } from './spell-effects';
import type { StoneGate } from './stone-gate.ts';
import { coverObjects, type CoverObject } from './cover';
import { shadeFloor, sightMarker, sightRays } from './sight-overlay';
import { npcArt } from './npc-art';
import type { Npc } from './dialogue';
import type { Location } from './locations';
import { entrancePath, outline } from './entrances';
import { drawFloor, windows, foregroundStairs } from './storage-art';
import { frameFor, loadAtlases, type Atlases } from './atlas';
import { drawWreck } from './wreck';
import { drawCrab } from './crab-art';
import { drawHarpy } from './harpy-art';
import { crabPose } from './crab';
import type { Battle, Participant } from './battle';
import { footPosition, paintStrike, type Motion } from './battle-motion';
import { OverworldRenderer } from '../overworld';
import type { SpriteAppearance } from '../sprite';
import { tileWidth, tileHeight } from '../costume';
import { directions, frameSize, previewHeight, type Direction } from '../walk';
import { behindPier, elevation, halfHeight, halfWidth, project, props, type Point, type Prop } from './map';
import { drawFoam, drawOcean, origin, paintTerrain } from './terrain';

function vegetation() {
  const plants: Prop[] = [];
  for (let x = -10; x < 16; x += 1.5) {
    for (let y = .5; y < 25; y += 1.5) {
      if (x >= -.5 && y <= 15) continue;
      // Stagger the non-blocking forest beyond the playable boundary.
      const seed = Math.abs(Math.floor(Math.sin(x * 73 + y * 157) * 43759));
      const kind = (['palm', 'banana', 'tree', 'tree', 'bush'] as const)[seed % 5];
      plants.push({ kind, x: x + (seed % 11 - 5) * .08, y: y + (seed % 13 - 6) * .06,
        width: kind === 'bush' ? 68 : 89 + seed % 53, radius: 0 });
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
  const { kind } = item.prop;
  // The lagoon is on the negative Y side. Project the inland cast separately
  // from the contact patch so the foot of the prop stays fixed during turns.
  const canopy = kind === 'palm' || kind === 'banana' || kind === 'tree';
  if (canopy || kind === 'hall' || kind === 'house' || kind === 'stall' || kind === 'well') {
    const reach = item.width * (canopy ? .43 : .23);
    const shade = project({ x: 0, y: reach / halfWidth }, 0, item.angle);
    ctx.save();
    ctx.translate(shade.x, shade.y);
    ctx.scale(1, .5);
    ctx.fillStyle = '#25204349';
    ctx.beginPath();
    if (canopy) {
      for (let i = 0; i < 9; i++) {
        const theta = i * Math.PI * 2 / 9 + (item.windPhase ?? 0);
        const radius = item.width * (.19 + .025 * (i % 3));
        const x = Math.cos(theta) * radius, y = Math.sin(theta) * radius;
        ctx.moveTo(x, y);
        ctx.ellipse(x, y, radius, radius * (kind === 'tree' ? .74 : .32), theta, 0, Math.PI * 2);
      }
    } else if (kind === 'well') {
      ctx.arc(0, 0, item.width * .35, 0, Math.PI * 2);
    } else {
      ctx.rotate(Math.PI / 4);
      const side = item.width * .66;
      ctx.roundRect(-side / 2, -side / 2, side, side, 4);
      if (kind === 'stall') {
        for (let i = 0; i < 7; i++) {
          const x = side * ((i + .5) / 7 - .5);
          ctx.moveTo(x, side / 2);
          ctx.arc(x, side / 2, side / 14, 0, Math.PI * 2);
        }
      }
    }
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#27183462';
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

function drawRoute(ctx: CanvasRenderingContext2D, start: Point, steps: Point[]) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (const step of steps) ctx.lineTo(step.x, step.y);
  ctx.strokeStyle = '#302139';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#ffdf86';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = '#302139';
  ctx.lineWidth = 1.5;
  for (const [index, step] of steps.entries()) {
    const last = index === steps.length - 1;
    ctx.beginPath();
    ctx.arc(step.x, step.y, last ? 5 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = last ? '#fff7ce' : '#ffdf86';
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export async function heroArt(renderer: OverworldRenderer, appearance: SpriteAppearance) {
  const strips = await Promise.all(directions.map(direction => renderer.walkStrip(appearance, direction)));
  const poses = new Map<string, HTMLCanvasElement[]>();
  async function combatPoses() {
    await Promise.all((['idle', 'slash', 'shoot'] as const).map(async pose => {
      if (poses.has(pose)) return;
      const rows = await Promise.all(directions.map(d => renderer.animationStrip(appearance, d, pose)));
      poses.set(pose, rows);
    }));
  }
  function draw(ctx: CanvasRenderingContext2D, point: Point, direction: Direction, frame: number,
    time: number, idle: boolean, heroMotion?: Motion) {
    const x = Math.round(point.x), y = Math.round(point.y);
    ctx.fillStyle = '#532e4777';
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const lift = heroMotion?.kind === 'jump' ? Math.round(160 * heroMotion.progress * (1 - heroMotion.progress)) : 0;
    const pose = heroMotion?.kind ?? (idle && time ? 'idle' : 'walk');
    const rows = poses.get(pose) ?? strips;
    const strip = rows[directions.indexOf(direction)];
    const count = strip.width / tileWidth;
    let column = frame;
    if (heroMotion) {
      column = rows === strips ? 1 + Math.floor(heroMotion.progress * (count - 1)) % (count - 1) :
        Math.min(count - 1, Math.floor(heroMotion.progress * count));
    } else if (pose === 'idle') column = Math.floor(time * 1.65) % 2;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(strip,column*tileWidth,0,tileWidth,tileHeight,
      x-frameSize/2,y-lift-previewHeight+5,frameSize,previewHeight);
    ctx.restore();
  }
  return { draw, combatPoses };
}

export interface SceneLayout {
  harpyArt?: HTMLImageElement;
  gate?: StoneGate;
  gateArt: HTMLImageElement;
  coverArt: HTMLImageElement;
  obstacles: CoverObject[];
  root: string;
  focus: Point;
  floor: (ctx: CanvasRenderingContext2D, angle: number, grid: boolean, images: Atlases) => void;
  heroes: { position: Point; art: Awaited<ReturnType<typeof heroArt>>; direction: Direction }[];
  crabs: EnemyHome[];
}

export type EnemyHome = Omit<Prop, 'kind'> & { kind: 'crab' | 'harpy' };

export async function createScene(canvas: HTMLCanvasElement, source: SpriteAppearance | SceneLayout, initial: Location) {
  const layout = 'floor' in source ? source : undefined;
  const ctx = canvas.getContext('2d')!;
  const renderer = new OverworldRenderer(layout?.root);
  const images = loadAtlases((layout?.root ?? './') + 'icarel/');
  const [playerArt] = await Promise.all([
    'floor' in source ? undefined : heroArt(renderer, source),
    Promise.all(Object.values(images).map(image => image.decode())),
  ]);
  const art = new Map<Npc['look'], ReturnType<typeof npcArt>>();
  const villagers = new Image();
  let place = initial;
  async function enter(next: Location) {
    if (next.interior === 'cellar') await playerArt?.combatPoses();
    if (next.npcs.length) {
      if (!villagers.src) villagers.src = (layout?.root ?? './') + 'icarel/villagers.png';
      await villagers.decode();
      for (const { look } of next.npcs) {
        if (!art.has(look)) art.set(look, npcArt(villagers, look));
      }
    }
    place = next;
    scene = undefined;
  }
  let angle = 0;
  let grid = false;
  function landscape(focus: Point) {
    const custom = place.world;
    const world = custom?.objects ?? [...props, ...vegetation()];
    const { canvas: terrain, breakers, ocean } = paintTerrain(angle, grid, custom, focus, layout ?
      (ctx, view, grid) => layout.floor(ctx, view, grid, images) : place.interior ? (ctx, view, grid) =>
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
  let action: Motion | undefined;
  function displayed(tile: Point) {
    return action && tile === action.actor.position ? footPosition(action) : tile;
  }
  const targets: { x: number; y: number; tile: Point }[] = [];
  // Hover and click share the same diamond hit test, including after a camera turn.
  function moveTarget(cursor?: Point) {
    if (!cursor) return;
    const x = cursor.x * canvas.width, y = cursor.y * canvas.height;
    return targets.find(p => Math.abs(x - p.x) + 2 * Math.abs(y - p.y) <= 28)?.tile;
  }
  await enter(initial);
  return {
    enter,
    portrait: (look: Npc['look']) => art.get(look)!.portrait,
    // Percentage coordinates keep hit areas aligned when CSS scales the canvas.
    targetPosition(tile: Point) {
      tile = displayed(tile);
      const p = project(tile, place.height(tile), angle);
      const transform = ctx.getTransform();
      return { x: 100 * (p.x + transform.e) / canvas.width, y: 100 * (p.y + transform.f - 9) / canvas.height };
    },
    moveTarget,
    setView(rotation: number, showGrid: boolean) {
      if (angle === rotation && grid === showGrid) return;
      angle = rotation;
      grid = showGrid;
      scene = undefined;
    },
    draw(player: Point, direction: Direction, frame: number, time: number, active?: Npc, link?: Point,
      battle?: Battle, targeting = false, motion?: Motion, cursor?: Point, inspected?: Participant, previewHide = false) {
      action = motion;
      player = displayed(player);
      const { world: custom, height: heightAt, npcs } = place;
      const hero = project(player, heightAt(player), angle);
      const center = project(custom ? { x: (custom.width - 1) / 2, y: (custom.height - 1) / 2 } : { x: 8, y: 7 }, 0, angle);
      // Keep the square framed until the hero approaches a screen edge.
      const offset = (size: number, focus: number, point: number) =>
        Math.round(size / 2 - Math.max(point - size * .29, Math.min(point + size * .29, focus)));
      const fixed = battle && !battle.finished;
      const camera = layout && project(layout.focus, 0, angle);
      const dx = camera ? Math.round(canvas.width / 2 - camera.x) : offset(canvas.width, center.x, fixed ? center.x : hero.x);
      const dy = camera ? Math.round(canvas.height / 2 - camera.y) : offset(canvas.height, center.y - (place.indoor ? 42 : 28), fixed ? center.y : hero.y - 30);
      const focus = { x: Math.round(canvas.width / 2 - dx), y: Math.round(canvas.height / 2 - dy) };
      if (!scene || (custom && (Math.abs(scene.focus.x - focus.x) > origin / 3 ||
          Math.abs(scene.focus.y - focus.y) > origin / 3))) {
        scene = landscape(custom ? focus : { x: 0, y: 0 });
      }
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(1, 0, 0, 1, dx, dy);
      if (place.indoor || layout) {
        ctx.fillStyle = '#171422';
        ctx.fillRect(-dx, -dy, canvas.width, canvas.height);
      } else if (scene.water) {
        ctx.fillStyle = scene.water;
        ctx.fillRect(-dx, -dy, canvas.width, canvas.height);
      } else drawOcean(ctx, scene.ocean, -dy, time);
      drawFoam(ctx, scene.breakers, time);
      if (scene.distantBoat) drawSprite(ctx, scene.distantBoat, time);
      ctx.drawImage(scene.terrain, scene.focus.x - origin, scene.focus.y - origin);
      if (custom && battle && !battle.finished) shadeFloor(ctx, custom, battle, angle, previewHide);
      if (place.interior === 'house') windows(ctx, angle, images, time);
      const highlight = custom && link && entrancePath(place.interior, link, angle, heightAt(link));
      const foreground = place.interior === 'cellar' && angle === 1;
      for (const link of battle && !battle.finished ? [] : place.markedLinks) {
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
      targets.length = 0;
      if (battle && !battle.finished) {
        ctx.save();
        function tilePath(p: Point, inset = 0) {
          const w = halfWidth - 2 * inset, h = halfHeight - inset;
          ctx.beginPath();
          ctx.moveTo(p.x - w, p.y);
          ctx.lineTo(p.x, p.y - h);
          ctx.lineTo(p.x + w, p.y);
          ctx.lineTo(p.x, p.y + h);
          ctx.closePath();
        }
        for (const effect of battle.effects.effects) {
          const name = effect.spell.name;
          if (!['Grease', 'Entangle', 'Fog Cloud'].includes(name)) continue;
          for (let x = effect.center.x - 4; x <= effect.center.x + 4; x++) {
            for (let y = effect.center.y - 4; y <= effect.center.y + 4; y++) {
              const tile = { x, y };
              if (!inArea(name, effect.caster.position, effect.center, tile)) continue;
              const p = project(tile, 0, angle);
              tilePath(p);
              ctx.fillStyle = name === 'Entangle' ? '#3d8829aa' : name === 'Fog Cloud' ? '#d6e0e9ab' : '#261e47aa';
              ctx.fill();
              ctx.fillStyle = name === 'Entangle' ? '#bcf578' : '#ffffffaa';
              ctx.fillText(name === 'Entangle' ? '❧' : name === 'Fog Cloud' ? '≋' : '∿', p.x - 5, p.y + 3);
            }
          }
        }
        for (const tile of targeting || motion ? [] : battle.moves()) {
          const p = project(tile, heightAt(tile), angle);
          targets.push({ x: p.x + dx, y: p.y + dy, tile });
          if (previewHide) {
            sightMarker(ctx, p, battle.concealment(tile));
            continue;
          }
          tilePath(p, 1);
          const rough = battle.difficult(tile);
          ctx.fillStyle = rough ? '#ffb45224' : '#61ffe544';
          ctx.fill();
          ctx.strokeStyle = rough ? '#ffca76' : '#9bffdf';
          ctx.stroke();
        }
        ctx.lineWidth = 2;
        if (inspected !== battle.active) {
          const actor = displayed(battle.active.position);
          const p = project(actor, heightAt(actor), angle);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 20, 9, 0, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffdb83';
          ctx.stroke();
        }
        if (inspected) {
          const tile = displayed(inspected.position);
          const p = project(tile, heightAt(tile), angle);
          tilePath(p);
          ctx.fillStyle = '#43e7c48c';
          ctx.fill();
          ctx.strokeStyle = '#80ffe1';
          ctx.stroke();
        }
        ctx.restore();
      }
      function drawHero() {
        if (battle?.hero.death.dead) return;
        playerArt?.draw(ctx, hero, direction, frame, time, !!battle && !battle.finished,
          motion?.actor === battle?.hero ? motion : undefined);
      }
      let prompt: Point | undefined;
      const onApproach = foreground && player.x > 6 && player.y < 5;
      const actors = layout ? [] : [{ ...hero, draw: () => { if (!onApproach) drawHero(); } }];
      for (const member of layout?.heroes ?? []) {
        const point = project(displayed(member.position), 0, angle);
        const moving = motion?.actor.position === member.position ? motion : undefined;
        const actor = battle?.heroes.find(hero => hero.position === member.position);
        actors.push({ ...point, draw() {
          ctx.save();
          if (actor?.hp === 0) ctx.globalAlpha = 0.55;
          member.art.draw(ctx, point, member.direction, 0, time, true, moving);
          ctx.restore();
          if (actor?.hp === 0) {
            ctx.save();
            ctx.fillStyle = actor.death.stable ? '#87ebd4' : '#ff907d';
            ctx.fillRect(point.x - 7, point.y - 74, 14, 4);
            ctx.fillRect(point.x - 2, point.y - 79, 4, 14);
            ctx.restore();
          }
        } });
      }
      for (const npc of npcs) {
        const point = project(npc, heightAt(npc), angle);
        const left = Math.round(point.x), feet = Math.round(point.y);
        if (npc === active) prompt = { x: left + dx, y: feet + dy - 56 };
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
      for (const item of layout ? layout.crabs.filter(prop => prop.kind === 'crab').map(prop => sprite(prop as Prop, angle, images, heightAt)) : scene.crabs) {
        const crab = battle?.crabs.find(actor => actor.home === item.prop);
        if (battle && !crab) continue;
        const moving = crab && motion?.actor === crab ? motion : undefined;
        const beat = time ? Math.sin(time * 3 + item.prop.x * 2 + item.prop.y) : 0;
        const stride = moving ? Math.round(moving.progress * 8) : Math.round(beat);
        // The attack animation starts before the attack roll resolves.
        const tucked = crab?.withdrawn && !moving;
        const pose = crab || layout ? { ...displayed(crab?.position ?? item.prop),
          frame: tucked ? 1 : 2, width: tucked ? 26 : 32, stride } : crabPose(item.prop, player, time);
        if (crab?.grappledBy && motion?.kind === 'walk' && motion.actor === crab.grappledBy) {
          const feet = footPosition(motion);
          pose.x += feet.x - motion.to.x;
          pose.y += feet.y - motion.to.y;
        }
        const point = project(pose, heightAt(pose), angle);
        actors.push({ ...point, draw() {
          ctx.fillStyle = '#381e4366';
          ctx.beginPath();
          ctx.ellipse(point.x, point.y, 12, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          if (crab?.glowing) {
            const light = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, halfWidth * 2);
            light.addColorStop(0, '#ffef8777');
            light.addColorStop(1, '#fff1aa00');
            ctx.fillStyle = light;
            ctx.fillRect(point.x - 56, point.y - 56, 112, 112);
          }
          ctx.save();
          if (crab?.prone) {
            ctx.translate(point.x, point.y - 12);
            ctx.rotate(Math.PI);
            ctx.translate(-point.x, -point.y + 12);
          }
          if (pose.frame === 2) drawCrab(ctx, images['crab-motion'], point, time, moving,
            !crab && !layout ? pose.stride : undefined);
          else drawSprite(ctx, { ...item, ...point, bottom: Math.round(point.y + 1), index: pose.frame, width: pose.width }, time);
          ctx.restore();
        } });
      }
      for (const home of layout?.crabs.filter(prop => prop.kind === 'harpy') ?? []) {
        const actor = battle?.enemies.find(enemy => enemy.home === home);
        if (battle && !actor) continue;
        const pose = displayed(actor?.position ?? home);
        const point = project(pose, heightAt(pose), angle);
        const moving = actor && motion?.actor === actor ? motion : undefined;
        actors.push({ ...point, draw() {
          if (layout?.harpyArt) drawHarpy(ctx, layout.harpyArt, point, time, angle, moving,
            !!actor && (!!actor.prone || actor.speed === 0), !!actor?.prone);
        } });
      }
      if (layout) {
        const units = actors.slice();
        if (layout.gate) {
          const { gate, gateArt } = layout;
          const frame = gateArt.naturalWidth / 2;
          const sourceX = battle?.gateOpen ? frame : 0;
          for (const tile of [gate.doorway, gate.lever]) {
            const point = project(tile, 0, angle);
            const door = tile === gate.doorway;
            const width = door ? 110 : 62;
            const height = door ? 118 : 66;
            actors.push({ ...point, draw() {
              const fade = units.some(unit => unit.depth < point.depth &&
                Math.abs(unit.x - point.x) < (door ? width / 2 : 20) && unit.y > point.y + 12 - height);
              ctx.save();
              ctx.translate(point.x, point.y);
              if (door && angle % 2) ctx.scale(-1, 1);
              if (fade) ctx.globalAlpha = .45;
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(gateArt, sourceX, door ? 0 : frame, frame, frame,
                -width / 2, (door ? 18 : 12) - height, width, height);
              ctx.restore();
            } });
          }
        }
        for (const object of layout.obstacles) {
          const point = project(object, 0, angle);
          const frame = coverObjects[object.kind].frame;
          actors.push({ ...point, draw() {
            const height = [38, 58, 90][frame];
            const fade = units.some(unit => unit.depth < point.depth &&
              Math.abs(unit.x - point.x) < 38 && unit.y > point.y + 10 - height);
            ctx.save();
            if (fade) ctx.globalAlpha = .42;
            ctx.drawImage(layout.coverArt, frame * 56, 0, 56, 90, point.x - 28, point.y - 78, 56, 90);
            ctx.restore();
          } });
        }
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
      const destination = moveTarget(cursor);
      if (previewHide && battle && !motion) {
        sightRays(ctx, battle, destination ?? battle.active.position, tile => project(tile, heightAt(tile), angle));
      }
      if (battle && destination) {
        const path = battle.pathTo(destination);
        drawRoute(ctx, layout ? project(battle.active.position, 0, angle) : hero, path.map(tile => project(tile, heightAt(tile), angle)));
      }
      if (motion && (motion.kind === 'slash' || motion.kind === 'shoot')) {
        const start = project(motion.from, heightAt(motion.from), angle);
        const end = project(motion.to, heightAt(motion.to), angle);
        start.y -= motion.actor.home ? 10 : 21;
        end.y -= motion.actor.home ? 21 : 10;
        paintStrike(ctx, motion, start, end);
      }
      return prompt;
    },
  };
}
