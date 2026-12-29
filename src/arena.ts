import { spellChoices } from './icarel/level-one.ts';
import { gateObstacles, type StoneGate } from './icarel/stone-gate.ts';
import { classes, type CharacterClass } from './rules.ts';
import { startPartyBattle, type Participant } from './icarel/battle.ts';
import { combatStats } from './icarel/equipment.ts';
import { arenaLight } from './icarel/visibility.ts';
import { coverLabel, coverObjects, type CoverObject } from './icarel/cover.ts';
import { classAttacks } from './icarel/cantrips.ts';
import { classCantripCount, masteryCount } from './class-choices.ts';
import { movement, project, views, halfHeight, halfWidth, type Point } from './icarel/map';
import { blank } from './editor/level';
import { single } from './editor/project';
import { locationAt } from './icarel/locations';
import { battlePanel } from './icarel/battle-panel';
import { battleBar, battleOverlay } from './icarel/battle-ui';
import { createScene, heroArt, type EnemyHome, type SceneLayout } from './icarel/scene';
import { OverworldRenderer } from './overworld';
import { outfits, type SpriteAppearance } from './sprite';
import { portraitPixels, portraitSize, portraitTheme } from './portrait';
import { arenaFloor } from './arena-floor';
import { clampPoint, inside, isRocky, rocks, size, unproject } from './arena-map';
import './icarel/play.css';
import './arena.css';

const point = (index: number) => ({ x: index % size, y: Math.floor(index / size) });
const indexOf = ({ x, y }: Point) => y * size + x;
const byId = (id: string) => document.getElementById(id)!;
const piece = document.querySelector<HTMLSelectElement>('#piece')!;
const start = document.querySelector<HTMLButtonElement>('#start')!;
const placements = new Map<number, { job: CharacterClass; choices: Record<string, string> } | 'crab' | 'harpy'>();
const picks = byId('cantrip-picks');
const obstacles = new Map<number, CoverObject>();
const fighterKits = [
  { label: 'Standard · Graze, Sap, Slow', kit: classes.Fighter.equipment[0], style: 'Defense' },
  { label: 'Twin blades · Vex, Nick, Slow', kit: classes.Fighter.equipment[1], style: 'Two-Weapon Fighting' },
  { label: 'Paired axes · Vex', kit: 'Chain Mail, 2 Handaxes', style: 'Two-Weapon Fighting' },
  { label: 'Heavy · Cleave, Push, Topple', kit: 'Chain Mail, Greataxe, Warhammer, Battleaxe', style: 'Defense' },
];
function setupChoices() {
  picks.replaceChildren();
  if (!Object.hasOwn(classes, piece.value)) return;
  const job = piece.value as CharacterClass;
  if (job === 'Fighter') {
    const loadout = document.createElement('select');
    loadout.name = 'fighterKit';
    loadout.setAttribute('aria-label', 'Fighter weapons and masteries');
    fighterKits.forEach(({ label }, index) => loadout.add(new Option(label, String(index))));
    picks.append(loadout);
  }
  const prepared = spellChoices(job);
  const names = classAttacks(job);
  const count = job === 'Druid' ? 2 : classCantripCount(job, '');
  const selects: HTMLSelectElement[] = [];
  function updateOptions() {
    for (const select of selects) {
      for (const option of select.options) {
        option.disabled = !!option.value && selects.some(other => other !== select && other.value === option.value);
      }
    }
  }
  for (let i = 0; i < Math.min(count, names.length); i++) {
    const select = document.createElement('select');
    select.name = (job === 'Druid' ? 'druidCantrip' : 'classCantrip') + i;
    select.setAttribute('aria-label', 'Cantrip ' + (i + 1));
    select.add(new Option('No cantrip', ''));
    for (const name of names) select.add(new Option(name, name));
    select.value = names[i];
    select.onchange = updateOptions;
    selects.push(select);
    picks.append(select);
  }
  for (let i = 0; i < Math.min(prepared.count, prepared.names.length); i++) {
    const select = document.createElement('select');
    select.name = prepared.prefix + i;
    select.setAttribute('aria-label', 'Level 1 spell ' + (i + 1));
    select.add(new Option('No level 1 spell', ''));
    for (const name of prepared.names) select.add(new Option('L1 · ' + name, name));
    select.value = prepared.names[i];
    select.onchange = updateOptions;
    selects.push(select);
    picks.append(select);
  }
  updateOptions();
}
piece.onchange = setupChoices;

piece.add(new Option('Coconut Crab', 'crab'));
piece.add(new Option('Harpy', 'harpy'));
for (const job of Object.keys(classes)) piece.add(new Option('Hero · ' + job, job));
for (const [kind, item] of Object.entries(coverObjects)) {
  piece.add(new Option(item.name + ' · ' + coverLabel[item.cover], kind));
}
piece.add(new Option('Pickaxe lever + stone door', 'gate'));
piece.add(new Option('Eraser', 'erase'));
piece.value = 'Fighter';
setupChoices();

function lineup() {
  const party = [];
  const homes: EnemyHome[] = [];
  for (const [index, unit] of placements) {
    const position = point(index);
    if (typeof unit === 'string') {
      homes.push({ ...position, kind: unit, width: unit === 'harpy' ? 68 : 32, radius: 0 });
      continue;
    }
    const { job, choices } = unit;
    const loadout = job === 'Fighter' ? fighterKits[Number(choices.fighterKit ?? 0)] : undefined;
    const skills = ['Stealth', 'Sleight of Hand'];
    if (job === 'Cleric') skills.push('Medicine');
    const sheet = {
      skills,
      class: job, species: 'Human', background: 'Criminal', proficiencyBonus: 2,
      hitPoints: classes[job].hitDie + 1, speed: 30,
      scores: { Strength: 14, Dexterity: 17, Constitution: 12, Wisdom: 14, Intelligence: 16, Charisma: 16 },
      choices: { ...choices, classEquipment: loadout?.kit ?? classes[job].equipment[0], fightingStyle: loadout?.style ?? '' },
    } as const;
    const training = combatStats(sheet).weapons.slice(0, masteryCount(job))
      .map((weapon, i) => ['mastery' + i, weapon.name]);
    const stats = combatStats({ ...sheet, choices: { ...sheet.choices, ...Object.fromEntries(training) } });
    party.push({ job, position, stats, name: job + ' ' + (party.length + 1) });
  }
  return { party, homes };
}

const board = document.querySelector<HTMLCanvasElement>('#board')!;
const mini = document.querySelector<HTMLCanvasElement>('#overview')!;
const statusLine = document.querySelector<HTMLElement>('[role=status]')!;
const root = document.querySelector('main')!;
const home = { x: 4, y: 4 };
const rubble = new Image();
const coverArt = new Image();
const gateArt = new Image();
const harpyArt = new Image();
function gateAt(lever: Point): StoneGate {
  return { lever, doorway: { x: lever.x, y: lever.y + 4 } };
}
const layout: SceneLayout = { root: '../', floor: (...args) => arenaFloor(...args, rubble), focus: home,
  heroes: [], crabs: [], obstacles: [], coverArt, gateArt, harpyArt, gate: gateAt({ x: 5, y: 6 }) };
const renderer = new OverworldRenderer(layout.root);
const artwork = new Map<CharacterClass, Awaited<ReturnType<typeof heroArt>>>();
const jobs = new Map<Participant, CharacterClass>();

function appearance(job: CharacterClass): SpriteAppearance {
  return {
    species: 'Human', characterClass: job, ...outfits[job], gender: 'Neutral',
    headwear: 'None', eyewear: 'None', eyeColor: '#448681', skinColor: '#bc8064',
    hairColor: '#342b28', beardColor: '#342b28', hairStyle: 'Short', beardStyle: 'None',
  };
}

function portrait(actor: Participant) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = portraitSize;
  const ctx = canvas.getContext('2d')!;
  for (const pixel of portraitPixels(appearance(jobs.get(actor)!), portraitTheme('Human', '', ''))) {
    ctx.fillStyle = pixel.color;
    ctx.fillRect(pixel.x, pixel.y, pixel.width, pixel.height);
  }
  return canvas;
}

async function openArena() {
  rubble.src = layout.root + 'icarel/loose-rocks.png';
  coverArt.src = layout.root + 'icarel/cover.png';
  gateArt.src = layout.root + 'icarel/mine-gate.png';
  harpyArt.src = layout.root + 'icarel/harpy-flight.png';
  await Promise.all([rubble.decode(), coverArt.decode(), gateArt.decode(), harpyArt.decode()]);
  const place = locationAt(0, single(blank(size, size, 'Arena')));
  const scene = await createScene(board, layout, place);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  board.parentElement!.insertAdjacentHTML('beforeend', battleOverlay);
  root.querySelector('footer')!.insertAdjacentHTML('afterbegin', battleBar);
  const held = new Map<string, string>();
  const combat = battlePanel(root, portrait, reduced, draw, begin, () => { held.clear(); cursor = undefined; }, layout.root);
  const edit = document.querySelector<HTMLButtonElement>('#edit')!;
  const retry = document.querySelector<HTMLButtonElement>('#retry')!;
  let angle = 0;
  let cursor: Point | undefined;
  let selection: Point | undefined;
  let previous: Participant | undefined;
  let loading = false;
  const facings = new Map<Participant, Point>();
  const setupHelp = byId('help').textContent;

  function center() {
    layout.focus = combat.battle?.active.position ?? home;
    cursor = selection = undefined;
    draw();
  }

  function overview() {
    const ctx = mini.getContext('2d')!;
    ctx.clearRect(0, 0, mini.width, mini.height);
    const scale = mini.width / size;
    const mark = (p: Point, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(p.x * scale - 1, p.y * scale - 1, 4, 4);
    };
    ctx.fillStyle = '#d6b088';
    for (const tile of rocks) ctx.fillRect(tile.x * scale, tile.y * scale, scale, scale);
    if (layout.gate) {
      mark(layout.gate.lever, '#ffd36e');
      mark(layout.gate.doorway, combat.battle?.gateOpen ? '#87ffdc' : '#ff9976');
    }
    for (const tile of obstacles.values()) mark(tile, '#bd9ce5');
    for (const hero of layout.heroes) mark(hero.position, '#87ffdc');
    for (const crab of combat.battle?.crabs ?? layout.crabs) mark('position' in crab ? crab.position : crab, '#ff9976');
    ctx.strokeStyle = '#ffdc81';
    ctx.beginPath();
    for (const [x, y] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
      const offset = unproject(x * board.width / 2, y * board.height / 2, angle);
      ctx.lineTo((layout.focus.x + offset.x + .5) * scale, (layout.focus.y + offset.y + .5) * scale);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function draw() {
    const { battle, motion } = combat;
    edit.disabled = retry.disabled = !!motion || combat.rolling;
    if (combat.rolling || !board.clientWidth || !board.clientHeight) return;
    if (battle) {
      if (previous !== battle.active) {
        previous = battle.active;
        layout.focus = previous.position;
        cursor = undefined;
      }
      if (motion) {
        facings.set(motion.actor, { x: motion.to.x - motion.from.x, y: motion.to.y - motion.from.y });
        const offset = project({ x: motion.to.x - layout.focus.x, y: motion.to.y - layout.focus.y }, 0, angle);
        if (Math.abs(offset.x) > board.width * .32 || Math.abs(offset.y) > board.height * .32) layout.focus = motion.to;
      }
      layout.heroes = battle.heroes.map(actor => {
        const facing = project(facings.get(actor) ?? { x: 1, y: 1 }, 0, angle);
        return { position: actor.position, art: artwork.get(jobs.get(actor)!)!,
          direction: Math.abs(facing.x) > Math.abs(facing.y) ? facing.x > 0 ? 'right' : 'left' : facing.y > 0 ? 'down' : 'up' };
      });
      if (battle.finished) byId('help').textContent = battle.defeated ? 'Defeat' : 'Victory!';
    }
    // Preserve square pixels in portrait and keep the viewport inside the terrain cache.
    const shortView = Math.min(board.clientWidth / 660, board.clientHeight / 400);
    const longest = Math.max(board.clientWidth, board.clientHeight);
    const scale = Math.max(shortView, longest / 1200, Math.min(1, board.clientWidth / 460));
    const width = Math.round(board.clientWidth / scale);
    const height = Math.round(board.clientHeight / scale);
    if (board.width !== width || board.height !== height) {
      board.width = width;
      board.height = height;
    }
    scene.setView(angle, true);
    scene.draw(layout.focus, 'down', 0, reduced.matches ? 0 : performance.now() / 1000,
      undefined, undefined, battle, combat.targeting(), motion, cursor, combat.highlighted, combat.previewHide);
    combat.positionActors(scene.targetPosition, scene.moveTarget(cursor));
    if (!battle && selection && inside(selection)) {
      const ctx = board.getContext('2d')!;
      const p = project(selection, 0, angle);
      ctx.save();
      ctx.transform(1, .5, -1, .5, p.x, p.y);
      ctx.fillStyle = '#ffdc8166';
      ctx.fillRect(-halfHeight, -halfHeight, halfWidth, halfWidth);
      ctx.strokeStyle = '#fff4bd';
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfHeight, -halfHeight, halfWidth, halfWidth);
      ctx.restore();
    }
    overview();
  }

  async function setup() {
    if (combat.rolling || combat.motion) return;
    held.clear();
    combat.reset();
    jobs.clear();
    facings.clear();
    previous = undefined;
    byId('actions').hidden = true;
    byId('setup').hidden = false;
    byId('help').textContent = setupHelp;
    board.setAttribute('aria-label', 'Arena setup. Arrows select a tile, Enter places, Delete erases.');
    const { party, homes } = lineup();
    layout.obstacles = [...obstacles.values()];
    byId('counts').textContent = 'Heroes ' + party.length + ' · Enemies ' + homes.length;
    loading = start.disabled = true;
    try {
      for (const { job } of party) {
        if (artwork.has(job)) continue;
        statusLine.hidden = false;
        statusLine.textContent = 'Loading ' + job + '…';
        const art = await heroArt(renderer, appearance(job));
        await art.combatPoses();
        artwork.set(job, art);
      }
      layout.heroes = party.map(hero => ({ ...hero, art: artwork.get(hero.job)!, direction: 'down' }));
      layout.crabs = homes;
      start.disabled = !party.length || !homes.length;
      statusLine.hidden = true;
    } catch (error) {
      console.error(error);
      statusLine.textContent = 'Hero artwork unavailable. Clear the setup and try again.';
    } finally {
      loading = false;
      draw();
    }
  }

  function begin() {
    if (combat.motion || combat.rolling || loading) return;
    const { party, homes } = lineup();
    if (!party.length || !homes.length) return;
    held.clear();
    combat.reset();
    jobs.clear();
    facings.clear();
    layout.crabs = homes;
    const battle = startPartyBattle(party, homes, place.canMove, undefined, isRocky, layout.obstacles, arenaLight, layout.gate);
    battle.heroes.forEach((hero, index) => jobs.set(hero, party[index].job));
    byId('actions').hidden = false;
    byId('setup').hidden = true;
    byId('help').textContent = 'ZQSD / arrows · Walk · Rocks cost 10 ft';
    board.setAttribute('aria-label', 'Arena battle. ZQSD or arrows to walk, Escape cancels targeting.');
    combat.begin(battle);
    draw();
  }

  function placeUnit(tile: Point, erase = false) {
    if (!inside(tile) || loading || combat.battle) return;
    if (!erase && piece.value === 'gate') {
      const gate = gateAt(tile);
      if (gateObstacles(gate, false).some(p => !inside(p) || placements.has(indexOf(p)) || obstacles.has(indexOf(p)))) {
        statusLine.hidden = false;
        statusLine.textContent = 'Choose a free lever tile with room for a door four tiles along +Y.';
        return;
      }
      layout.gate = gate;
      void setup();
      return;
    }
    if (layout.gate && gateObstacles(layout.gate, false).some(p => indexOf(p) === indexOf(tile))) {
      layout.gate = undefined;
    }
    obstacles.delete(indexOf(tile));
    if (erase || piece.value === 'erase') placements.delete(indexOf(tile));
    else if (Object.hasOwn(coverObjects, piece.value)) {
      placements.delete(indexOf(tile));
      obstacles.set(indexOf(tile), { ...tile, kind: piece.value as CoverObject['kind'] });
    }
    else if (piece.value === 'crab' || piece.value === 'harpy') placements.set(indexOf(tile), piece.value);
    else placements.set(indexOf(tile), {
      job: piece.value as CharacterClass,
      choices: Object.fromEntries([...picks.querySelectorAll('select')].map(select => [select.name, select.value])),
    });
    void setup();
  }

  function pointer(event: MouseEvent) {
    const rect = board.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width, y = (event.clientY - rect.top) / rect.height;
    const transform = board.getContext('2d')!.getTransform();
    const p = unproject(x * board.width - transform.e, y * board.height - transform.f, angle);
    cursor = { x, y };
    return { x: Math.round(p.x), y: Math.round(p.y) };
  }

  let drag: { x: number; y: number; focus: Point; moved: boolean } | undefined;
  board.onpointerdown = event => {
    if (event.button !== 0) return;
    board.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, focus: layout.focus, moved: false };
  };
  board.onpointermove = event => {
    if (drag) {
      const x = drag.x - event.clientX, y = drag.y - event.clientY;
      if (!drag.moved && Math.hypot(x, y) < 5) return;
      drag.moved = true;
      const delta = unproject(x * board.width / board.clientWidth, y * board.height / board.clientHeight, angle);
      layout.focus = clampPoint({ x: drag.focus.x + delta.x, y: drag.focus.y + delta.y });
      cursor = selection = undefined;
    } else selection = pointer(event);
    draw();
  };
  board.onpointerup = event => {
    if (!drag) return;
    const moved = drag.moved;
    drag = undefined;
    if (moved) return;
    selection = pointer(event);
    if (!combat.battle) placeUnit(selection);
    else {
      const target = scene.moveTarget(cursor);
      if (target) void combat.walkTo(target);
    }
  };
  board.onpointercancel = () => { drag = undefined; };
  board.onpointerleave = () => { selection = cursor = undefined; draw(); };
  board.oncontextmenu = event => { event.preventDefault(); placeUnit(pointer(event), true); };
  mini.onclick = event => {
    layout.focus = clampPoint({ x: event.offsetX / mini.clientWidth * size, y: event.offsetY / mini.clientHeight * size });
    draw();
  };

  function rotate(delta: number) {
    angle = (angle + delta + 4) % 4;
    root.querySelector('output')!.textContent = views[angle];
    draw();
  }
  const bindings: Record<string, string> = {
    arrowup: 'z', arrowdown: 's', arrowleft: 'q', arrowright: 'd', z: 'z', s: 's', q: 'q', d: 'd',
  };
  let pending = false;
  function step() {
    pending = false;
    const keys = new Set(held.values());
    held.clear();
    const x = Number(keys.has('d')) - Number(keys.has('q'));
    const y = Number(keys.has('s')) - Number(keys.has('z'));
    if (!x && !y) return;
    const delta = movement(x, y, angle);
    const from = combat.battle?.active.position ?? selection ?? layout.focus;
    const to = { x: Math.round(from.x) + Math.sign(delta.x), y: Math.round(from.y) + Math.sign(delta.y) };
    if (!inside(to)) return;
    if (combat.battle) {
      if (combat.battle.pathTo(to).length === 1) void combat.walkTo(to);
    } else {
      layout.focus = selection = to;
      draw();
    }
  }
  window.addEventListener('blur', () => held.clear());
  document.onkeydown = event => {
    if (event.target instanceof HTMLElement && event.target.closest('.battle-history')) return;
    if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') return combat.cancel();
    if (key === 'a' || key === 'e') return rotate(key === 'a' ? -1 : 1);
    if (bindings[key]) {
      event.preventDefault();
      if (combat.targeting() || !combat.playerTurn() || (combat.battle && event.repeat)) return;
      held.set(event.code, bindings[key]);
      // Collect a two-key chord before moving along a diamond edge.
      if (!pending) {
        pending = true;
        window.setTimeout(step, 55);
      }
    } else if (selection && event.target === board && (key === 'enter' || key === 'delete')) {
      placeUnit(selection, key === 'delete');
    }
  };
  byId('center').onclick = center;
  byId('left').onclick = () => rotate(-1);
  byId('right').onclick = () => rotate(1);
  edit.onclick = setup;
  start.onclick = retry.onclick = begin;
  byId('clear').onclick = () => {
    if (loading) return;
    placements.clear();
    obstacles.clear();
    layout.gate = undefined;
    void setup();
  };
  new ResizeObserver(draw).observe(board);
  window.setInterval(() => {
    if (!document.hidden && !reduced.matches && !combat.motion) draw();
  }, 1000 / 12);
  rotate(0);
  for (const item of [
    { x: 3, y: 4, kind: 'crate' }, { x: 4, y: 3, kind: 'barrel' }, { x: 7, y: 5, kind: 'pillar' },
    { x: 1, y: 9, kind: 'pillar' }, { x: 8, y: 2, kind: 'crate' }, { x: 7, y: 9, kind: 'barrel' },
  ] as const) obstacles.set(indexOf(item), item);
  placements.set(indexOf({ x: 5, y: 5 }), { job: 'Fighter', choices: {} });
  placements.set(indexOf({ x: 2, y: 4 }), 'crab');
  placements.set(indexOf({ x: 4, y: 2 }), 'crab');
  await setup();
}

void openArena().catch(error => {
  console.error(error);
  statusLine.textContent = 'Could not load the arena. Reload to try again.';
});
