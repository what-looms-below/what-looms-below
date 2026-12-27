import { modifier } from '../rules.ts';
import type { Point } from './map.ts';
import { resolveAttack, rollDie, type Roll } from './attack.ts';
import type { HeroStats, Weapon } from './equipment.ts';

export const coconutCrab = {
  name: 'Coconut Crab', size: 'Small', type: 'Beast',
  speed: 15, hitPoints: 5, armorClass: 10,
  proficiencyBonus: 2,
  scores: { Strength: 6, Dexterity: 10, Constitution: 12, Intelligence: 1, Wisdom: 9, Charisma: 3 },
} as const;

const strength = modifier(coconutCrab.scores.Strength);
export const claw: Weapon = {
  name: 'Claw', attackBonus: strength + coconutCrab.proficiencyBonus,
  damageBonus: strength, dice: 1, sides: 4,
};
export interface Participant {
  hp: number;
  readonly maxHp: number;
  armorClass: number;
  position: Point;
  speed: number;
  initiative: number;
  name: string;
  home?: Point;
}

const feetPerSquare = 5;
const offsets = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [-1, 1], [1, -1], [-1, -1],
];
const distance = (a: Point, b: Point) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function startBattle(spawn: Point, stats: HeroStats, homes: Point[],
  allowed: (from: Point, to: Point) => boolean, roll: Roll = rollDie) {
  const hero: Participant = {
    position: spawn, speed: stats.speed, initiative: roll(20) + stats.initiativeBonus, name: 'You',
    hp: stats.hitPoints, maxHp: stats.hitPoints, armorClass: stats.armorClass,
  };
  // Identical monsters share one initiative check, but take separate turns.
  const initiative = roll(20) + modifier(coconutCrab.scores.Dexterity);
  const crabs: Participant[] = homes.map((home, index) => ({
    home, position: home, speed: coconutCrab.speed, initiative, name: 'Crab ' + (index + 1),
    hp: coconutCrab.hitPoints, maxHp: coconutCrab.hitPoints, armorClass: coconutCrab.armorClass,
  }));
  // Stable sorting gives the hero priority on ties, then follows map order.
  const order = [hero, ...crabs].sort((a, b) => b.initiative - a.initiative);
  let index = 0;
  let round = 1;
  let remaining = order[0].speed;
  let attacked = false;
  const finished = () => hero.hp === 0 || !crabs.length;

  function targets(weaponIndex = 0) {
    if (attacked || finished()) return [];
    const actor = order[index];
    if (actor !== hero) return distance(actor.position, hero.position) === 1 ? [hero] : [];
    const weapon = stats.weapons[weaponIndex];
    if (!weapon) return [];
    return crabs.filter(crab => distance(hero.position, crab.position) * feetPerSquare <=
      (weapon.longRange ?? feetPerSquare));
  }

  function attack(target: Participant, weaponIndex = 0) {
    if (!targets(weaponIndex).includes(target)) return;
    const actor = order[index];
    const equipped = actor === hero ? stats.weapons[weaponIndex] : claw;
    const feet = distance(actor.position, target.position) * feetPerSquare;
    const ranged = !!equipped.bow || feet > feetPerSquare;
    const threatened = crabs.some(crab => distance(crab.position, hero.position) === 1);
    const disadvantage = !!equipped.heavyPenalty || feet > (equipped.range ?? feetPerSquare) ||
      (ranged && threatened);
    // A thrown spear uses its one-handed die.
    const weapon = ranged && equipped.name === 'Spear' ?
      { ...equipped, sides: 6, greatWeapon: false } : equipped;
    const result = resolveAttack(weapon, target.armorClass, disadvantage, roll);
    attacked = true;
    reachable = undefined;
    target.hp = Math.max(0, target.hp - result.damage);
    if (!target.hp) {
      const removed = order.indexOf(target);
      order.splice(removed, 1);
      if (removed < index) index--;
      if (target !== hero) crabs.splice(crabs.indexOf(target), 1);
    }
    return { ...result, weapon: weapon.name, knockedOut: target.hp === 0 };
  }

  function canStep(from: Point, to: Point) {
    const open = (point: Point) => allowed(from, point) &&
      !order.some(actor => actor !== order[index] && distance(actor.position, point) === 0);
    if (!Number.isInteger(to.x) || !Number.isInteger(to.y) || distance(from, to) !== 1 || !open(to)) return false;
    // Both sides of a diagonal must be clear to avoid clipping corners.
    return from.x === to.x || from.y === to.y ||
      (open({ x: from.x, y: to.y }) && open({ x: to.x, y: from.y }));
  }

  function neighbors(from: Point) {
    return offsets.map(([x, y]) => ({ x: from.x + x, y: from.y + y })).filter(to => canStep(from, to));
  }

  // Each square costs the same, so the first visit gives a shortest legal route.
  function* routes(start: Point, limit: number) {
    const queue = [{ point: start, path: [] as Point[] }];
    const key = (p: Point) => p.x + ',' + p.y;
    const seen = new Set([key(start)]);
    for (const route of queue) {
      if (route.path.length >= limit) continue;
      for (const point of neighbors(route.point)) {
        if (seen.has(key(point))) continue;
        seen.add(key(point));
        const next = { point, path: [...route.path, point] };
        queue.push(next);
        yield next;
      }
    }
  }

  // The renderer requests these every frame. Only steps, attacks and turns change reachability.
  let reachable: ReturnType<typeof movementRoutes> | undefined;
  function movementRoutes() {
    return [...routes(hero.position, Math.floor(remaining / feetPerSquare))];
  }
  function available() {
    if (finished() || order[index] !== hero || remaining < feetPerSquare) return [];
    return reachable ??= movementRoutes();
  }

  function step(to: Point) {
    const actor = order[index];
    if (finished() || remaining < feetPerSquare || !canStep(actor.position, to)) return false;
    reachable = undefined;
    actor.position = to;
    remaining -= feetPerSquare;
    return true;
  }

  function pursue() {
    const start = order[index].position;
    const target = hero.position;
    if (finished() || order[index] === hero || remaining < feetPerSquare || distance(start, target) <= 1) return false;
    // Search beyond this turn's budget so crabs can detour around obstacles.
    let closest = distance(start, target);
    let first: Point | undefined;
    for (const route of routes(start, Infinity)) {
      const gap = distance(route.point, target);
      if (gap >= closest) continue;
      closest = gap;
      first = route.path[0];
      if (gap === 1) break;
    }
    return !!first && step(first);
  }

  return {
    hero, crabs, order, pursue, targets, attack,
    get finished() { return finished(); },
    get attacked() { return attacked; },
    get active() { return order[index]; },
    get round() { return round; },
    get remaining() { return remaining; },
    moves: () => available().map(route => route.point),
    pathTo: (to: Point) => available().find(route => distance(route.point, to) === 0)?.path ?? [],
    move: (to: Point) => order[index] === hero && step(to),
    endTurn() {
      if (finished()) return;
      reachable = undefined;
      attacked = false;
      index = (index + 1) % order.length;
      if (!index) round++;
      remaining = order[index].speed;
    },
  };
}

export type Battle = ReturnType<typeof startBattle>;
