import { resolveSpell } from './casting.ts';
import { spellEffects, inArea } from './spell-effects.ts';
import { trigger, type Spell } from './level-one.ts';
import { gateObstacles, type StoneGate } from './stone-gate.ts';
import { modifier } from '../rules.ts';
import type { Point } from './map.ts';
import { resolveAttack, rollDie, type Roll } from './attack.ts';
import type { HeroStats, Weapon } from './equipment.ts';
import { burstTypes, type Cantrip } from './cantrips.ts';
import { coverBetween, type CoverObject } from './cover.ts';
import { maneuvers, pushedPosition, resist, type Maneuver } from './maneuvers.ts';
import { cleaveWeapon, lightAttacks, masteryEffects } from './mastery.ts';
import { hideDC, sightLine, type Lighting, type Light } from './visibility.ts';
import { damageAtZero, deathSave, deathState, stabilize, type DeathState } from './death.ts';
import { harpy, harpyClaw } from './harpy.ts';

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
  enemyKind?: EnemyKind;
  tempHp?: number;
  hp: number;
  readonly maxHp: number;
  armorClass: number;
  position: Point;
  speed: number;
  initiative: number;
  name: string;
  home?: Point;
  withdrawn?: boolean;
  reactionReady: boolean;
  glowing?: boolean;
  prone?: boolean;
  hiddenDC?: number;
  grappledBy?: Participant;
}

export type EnemyKind = 'crab' | 'harpy';
export type EnemySpawn = Point & { kind?: string };
const monster = (actor: Participant) => actor.enemyKind === 'harpy' ? harpy : coconutCrab;
const monsterWeapon = (actor: Participant) => actor.enemyKind === 'harpy' ? harpyClaw : claw;
const monsterSpeed = (actor: Participant) => actor.enemyKind === 'harpy' ? harpy.flySpeed : coconutCrab.speed;

export type AttackResult = ReturnType<typeof resolveAttack> & {
  redirected?: Participant;
  casualty?: 'dead' | 'dying' | 'failure';
  autoFailed?: boolean;
  assisted?: boolean;
  effect?: string;
  extra?: Weapon['extra'];
  cleave?: { target: Participant; result: AttackResult };
  maneuver?: Maneuver;
  dc?: number;
  advantage?: boolean;
  cover?: number;
  weapon: string;
  knockedOut: boolean;
  spell?: Cantrip;
  splash?: { target: Participant; result: AttackResult }[];
};

export interface Hero extends Participant {
  berries: number;
  armed?: Spell;
  slots: number;
  spells: Spell[];
  death: DeathState;
  stats: HeroStats;
  secondWindUses: number;
}

const withdrawalBonus = 2;
const fleeChance = 65;
const feetPerSquare = 5;
const offsets = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [-1, 1], [1, -1], [-1, -1],
];
const distance = (a: Point, b: Point) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function startBattle(spawn: Point, stats: HeroStats, homes: Point[],
  allowed: (from: Point, to: Point) => boolean, roll: Roll = rollDie, difficult?: (tile: Point) => boolean,
  obstacles?: readonly CoverObject[], lighting?: Lighting) {
  return startPartyBattle([{ position: spawn, stats, name: 'You' }], homes, allowed, roll, difficult, obstacles, lighting);
}

interface HeroSpawn {
  position: Point;
  stats: HeroStats;
  name: string;
}

export function startPartyBattle(party: HeroSpawn[], homes: EnemySpawn[],
  allowed: (from: Point, to: Point) => boolean, roll: Roll = rollDie,
  terrainCost: (tile: Point) => boolean = () => false, terrain: readonly CoverObject[] = [],
  lighting: Lighting = () => 'bright', gate?: StoneGate) {
  let gateOpen = false;
  const barriers = () => gate ? [...terrain, ...gateObstacles(gate, gateOpen)] : terrain;
  let obstacles = barriers();
  const heroes = party.map(({ position, stats, name }): Hero => ({
    berries: 0, slots: stats.slots ?? 0, spells: (stats.spells ?? []).map(spell => ({ ...spell })),
    death: deathState(), secondWindUses: stats.fighterLevel ? 2 : 0, reactionReady: true,
    position, stats, name, speed: stats.speed, initiative: roll(20) + stats.initiativeBonus,
    hp: stats.hitPoints, maxHp: stats.hitPoints, armorClass: stats.armorClass,
  }));
  const partyLeader = heroes[0];
  const isHero = (actor: Participant): actor is Hero => 'stats' in actor;
  // Identical monsters share one initiative check, but take separate turns.
  const initiatives = new Map<EnemyKind, number>();
  const counts = new Map<EnemyKind, number>();
  const crabs: Participant[] = homes.map(home => {
    const enemyKind = home.kind === 'harpy' ? 'harpy' : 'crab';
    const stats = enemyKind === 'harpy' ? harpy : coconutCrab;
    if (!initiatives.has(enemyKind)) initiatives.set(enemyKind, roll(20) + modifier(stats.scores.Dexterity));
    const count = (counts.get(enemyKind) ?? 0) + 1;
    counts.set(enemyKind, count);
    return { enemyKind, home, position: home, speed: enemyKind === 'harpy' ? harpy.flySpeed : stats.speed,
      initiative: initiatives.get(enemyKind)!, name: (enemyKind === 'harpy' ? 'Harpy ' : 'Crab ') + count,
      hp: stats.hitPoints, maxHp: stats.hitPoints, withdrawn: false, reactionReady: true,
      get armorClass() { return stats.armorClass + (this.withdrawn ? withdrawalBonus : 0); },
    };
  });
  // Stable sorting gives the hero priority on ties, then follows map order.
  const order = [...heroes, ...crabs].sort((a, b) => b.initiative - a.initiative);
  let index = 0;
  let round = 1;
  let remaining = order[0]?.speed ?? 0;
  let action: 'attack' | 'dash' | 'magic' | 'dodge' | 'disengage' | 'escape' | 'hide' | 'search' | 'help' | 'utilize' | undefined;
  const assistance = new Map<Participant, Participant>();
  const medicineAid = new Map<Participant, Participant>();
  const dodgers = new Set<Participant>();
  let bonusAction: 'magic' | 'secondWind' | 'withdraw' | 'Produce Flame' | 'Shillelagh' | 'Off-hand' | undefined;
  const mastery = masteryEffects();
  let extras: Weapon[] = [];
  let cleaveTargets: Participant[] = [];
  const flames = new Map<Participant, number>();
  const staffs = new Map<Participant, number>();
  const mocked = new Set<Participant>();
  const shocked = new Set<Participant>();
  const chilled = new Map<Participant, { caster: Participant; until: number }>();
  const lit = new Map<Participant, { caster: Participant; until: number }>();
  const slowed = new Map<Participant, Participant>();
  let moved = false;
  const fleeNextTurn = new Set<Participant>();
  let retreat: Point[] | undefined;
  let pending: { to: Point; reactors: Participant[] } | undefined;
  const dying = (actor: Participant) => isHero(actor) && !actor.hp && !actor.death.stable && !actor.death.dead;
  const standing = () => heroes.some(hero => hero.hp > 0);
  const finished = () => (!standing() || !crabs.length) && !heroes.some(dying);
  const songs = new Map<Participant, Set<Participant>>();
  const songImmunity = new Map<Participant, Set<Participant>>();
  const luredBy = (target: Participant) => [...songs].find(([, targets]) => targets.has(target))?.[0];
  const singing = (actor: Participant) => songs.has(actor);
  const incapacitated = () => !order[index]?.hp || !!luredBy(order[index]);
  const holding = (actor: Participant) => crabs.find(crab => crab.grappledBy === actor);
  const slotSpent = new Set<Hero>();
  const effects = spellEffects(roll, refreshMagic);
  const difficult = (point: Point) => terrainCost(point) || effects.area(point, 'Entangle') || effects.area(point, 'Grease');
  function refreshMagic() {
    reachable = undefined;
    for (const singer of songs.keys()) if (effects.incapacitated(singer)) stopSong(singer);
    for (const hero of heroes) {
      const armor = effects.active(hero, 'Mage Armor') ? hero.stats.mageArmor ?? 0 : 0;
      hero.armorClass = Math.max(hero.stats.armorClass, armor) + (effects.active(hero, 'Shield of Faith') ? 2 : 0) +
        (effects.active(hero, 'Shield') ? 5 : 0);
      const before = hero.speed;
      hero.speed = !hero.hp || effects.restrained(hero) ? 0 : hero.stats.speed + (effects.active(hero, 'Longstrider') ? 10 : 0);
      if (hero === order[index]) remaining = Math.max(0, remaining + hero.speed - before);
      if (effects.incapacitated(hero)) {
        const captive = holding(hero);
        if (captive) releaseTarget(captive);
      }
    }
    for (const crab of crabs) refreshSpeed(crab);
    revealExposed();
  }
  function saveBonus(actor: Participant, ability: string) {
    if (isHero(actor)) return actor.stats.saves?.[ability] ?? (ability === 'Dexterity' ? actor.stats.dexSave :
      ability === 'Constitution' ? actor.stats.conSave : 0) ?? 0;
    return modifier(monster(actor).scores[ability as keyof typeof coconutCrab.scores]);
  }
  function stopSong(singer: Participant) {
    if (!songs.delete(singer)) return;
    effects.messages.push([singer, ' stops singing.']);
  }
  function songSave(singer: Participant, target: Participant) {
    if (!effects.save(target, 'Wisdom', harpy.luringSong.dc, saveBonus(target, 'Wisdom'))) return false;
    songs.get(singer)?.delete(target);
    songImmunity.get(singer)?.add(target);
    effects.messages.push([target, ' resists the Luring Song.']);
    return true;
  }
  function lure() {
    const singer = order[index];
    if (singer.enemyKind !== 'harpy' || pending || action || finished() || singing(singer) || effects.incapacitated(singer)) return false;
    const immune = songImmunity.get(singer) ?? new Set<Participant>();
    const targets = heroes.filter(hero => hero.hp && !immune.has(hero) && !luredBy(hero) &&
      distance(singer.position, hero.position) * feetPerSquare <= harpy.luringSong.range && cover(singer, hero) !== 'total');
    if (!targets.length) return false;
    songImmunity.set(singer, immune);
    const charmed = new Set<Participant>();
    songs.set(singer, charmed);
    action = 'magic';
    effects.messages.push([singer, ' uses Luring Song.']);
    for (const target of targets) if (!songSave(singer, target)) {
      charmed.add(target);
      target.reactionReady = false;
      effects.stop(target);
      const captive = holding(target);
      if (captive) releaseTarget(captive);
      effects.messages.push([target, ' is charmed and incapacitated.']);
    }
    if (!charmed.size) stopSong(singer);
    return true;
  }
  function followSong() {
    const target = order[index];
    const singer = luredBy(target);
    if (!singer || pending || !target.hp || distance(target.position, singer.position) <= 1) return false;
    if (target.prone) changePosture();
    let best = distance(target.position, singer.position);
    let first: Point | undefined;
    for (const route of routes(target.position, Infinity)) {
      const gap = distance(route.point, singer.position);
      if (gap >= best) continue;
      best = gap;
      first = route.path[0];
      if (gap === 1) break;
    }
    if (!first || remaining < stepCost(first)) return false;
    return step(first);
  }
  function spellTargets(spell: Spell) {
    const actor = order[index];
    if (finished() || pending || !actor.hp || !isHero(actor) || !actor.spells.includes(spell) ||
      (spell.bonus ? bonusAction : !trigger(spell.name) && action) || effects.incapacitated(actor) || luredBy(actor)) return [];
    if (trigger(spell.name)) {
      if (actor.armed === spell) return [actor];
      return spell.free || (actor.slots && (trigger(spell.name) === 'Reaction' || !slotSpent.has(actor))) ? [actor] : [];
    }
    if (!effects.transfer(actor, spell) && !spell.free && (slotSpent.has(actor) || !actor.slots)) return [];
    return order.filter(other => {
      if (spell.aim === 'self') return actor === other;
      if (spell.name === 'Animal Friendship' && other.enemyKind !== 'crab') return false;
      if (isHero(other) !== (spell.aim === 'ally') || distance(actor.position, other.position) * feetPerSquare > spell.range ||
        cover(actor, other) === 'total') return false;
      if (other !== actor && !['Cure Wounds', 'Inflict Wounds', 'Heroism', 'Longstrider', 'Mage Armor',
        'Burning Hands', 'Thunderwave', 'Color Spray', 'Guiding Bolt', 'Ice Knife', 'Ray of Sickness', 'Chromatic Orb',
        'Entangle', 'Grease', 'Fog Cloud', 'Faerie Fire'].includes(spell.name) && !canSee(actor, other)) return false;
      if (spell.name === 'Mage Armor' && isHero(other)) return !!other.stats.mageArmor;
      if (spell.name === 'Healing Word' || spell.name === 'Cure Wounds') return other.hp < other.maxHp && !chilled.has(other);
      return !!other.hp;
    });
  }

  function cast(spell: Spell, targets: Participant[], element = 'fire') {
    const actor = order[index];
    const valid = spellTargets(spell);
    const missiles = spell.name === 'Magic Missile';
    if (!valid.length || !isHero(actor) || !targets.length || targets.length > spell.targets ||
      (!missiles && new Set(targets).size !== targets.length) || targets.some(t => !valid.includes(t))) return;
    if (trigger(spell.name)) {
      actor.armed = actor.armed === spell ? undefined : spell;
      effects.messages.push([actor, actor.armed ? ' will use ' + spell.name + ' when triggered.' : ' cancels ' + spell.name + '.']);
      return [];
    }
    if (spell.name === 'Chromatic Orb' && !['acid', 'cold', 'fire', 'lightning', 'poison', 'thunder'].includes(element)) return;
    if (missiles) targets = Array.from({ length: 3 }, (_, i) => targets[i] ?? targets[targets.length - 1]);
    if (spell.bonus) bonusAction = 'magic';
    else action = 'magic';
    if (spell.aim === 'enemy') breakSanctuary(actor);
    const movingMark = effects.transfer(actor, spell);
    if (!movingMark) {
      if (spell.free) spell.free--;
      else { actor.slots--; slotSpent.add(actor); }
    }
    const names = [...new Set(targets)].flatMap((target, i) => [i ? ', ' : ' on ', target]);
    effects.messages.push([actor, (movingMark ? ' moves ' : ' casts ') + spell.name, ...names, '.']);
    if (spell.name === 'Goodberry') actor.berries += 10;
    const affected = resolveSpell({
      order, roll, effects, round, bonus: saveBonus, cover, dodge: dodging, hurt: (target, damage, critical) => hurt(target, damage, critical, actor),
      attack: (target, range) => {
        const mode = attackMode(actor, target, {
          name: spell.name, attackBonus: spell.attack, damageBonus: 0, dice: 1, sides: 6, bow: true, range,
        });
        if (mode.assisted) {
          for (const helper of helpers(target, actor)) assistance.delete(helper);
          effects.messages.push([actor, ' attacks with Help.']);
        }
        actor.hiddenDC = undefined;
        mastery.consume(actor, target);
        mocked.delete(actor);
        return mode;
      },
      push: (target, feet) => {
        for (let n = 0; n < feet; n += feetPerSquare) {
          const to = pushedPosition(actor.position, target.position);
          const step = { x: target.position.x + Math.sign(to.x - target.position.x),
            y: target.position.y + Math.sign(to.y - target.position.y) };
          if (!canStep(target.position, step, target)) break;
          target.position = step;
        }
        for (const crab of crabs) if (crab.grappledBy && distance(crab.position, crab.grappledBy.position) > 1) releaseTarget(crab);
      },
    }, actor, spell, targets, element);
    refreshMagic();
    if (spell.name === 'Expeditious Retreat') remaining += actor.speed;
    revealExposed();
    if (!actor.hp || effects.incapacitated(actor)) advanceTurn(actor);
    return affected;
  }

  function eatBerry() {
    const actor = order[index];
    if (finished() || pending || !isHero(actor) || !actor.berries || !actor.hp || bonusAction ||
      actor.hp >= actor.maxHp || chilled.has(actor)) return false;
    bonusAction = 'magic';
    actor.hp++;
    actor.berries--;
    effects.messages.push([actor, ' eats a Goodberry and regains 1 HP.']);
    return true;
  }

  let jumping = false;
  let jumped = false;
  function canJump() {
    const actor = order[index];
    return !finished() && !pending && !jumped && remaining >= 10 && actor.hp > 0 && !actor.prone &&
      !holding(actor) && !!effects.active(actor, 'Jump');
  }
  function toggleJump() {
    if (!jumping && !canJump()) return false;
    jumping = !jumping;
    reachable = undefined;
    return true;
  }
  function landing(to: Point) {
    const from = order[index].position;
    const steps = distance(from, to);
    if (!Number.isInteger(to.x) || !Number.isInteger(to.y) || steps < 1 || steps > 6 ||
        order.some(other => !distance(other.position, to)) || obstacles.some(item => !distance(item, to)) ||
        coverBetween(from, to, obstacles, []) === 'total') return false;
    let previous = from;
    for (let i = 1; i <= steps; i++) {
      const tile = { x: from.x + Math.round((to.x - from.x) * i / steps),
        y: from.y + Math.round((to.y - from.y) * i / steps) };
      if (!allowed(previous, tile)) return false;
      previous = tile;
    }
    return true;
  }

  function retreatDash() {
    const actor = order[index];
    if (finished() || pending || bonusAction || !actor.hp || !effects.active(actor, 'Expeditious Retreat')) return false;
    bonusAction = 'magic';
    remaining += actor.speed;
    reachable = undefined;
    return true;
  }

  function escapeVines() {
    const actor = order[index];
    if (finished() || action || pending || !actor.hp) return false;
    const vines = effects.active(actor, 'Entangle') ?? effects.active(actor, 'Ensnaring Strike');
    if (!vines) return false;
    action = 'escape';
    const total = roll(20) + (isHero(actor) ? actor.stats.athletics ?? 0 : saveBonus(actor, 'Strength'));
    if (total >= vines.spell.dc) effects.remove(vines, actor);
    effects.messages.push([actor, total >= vines.spell.dc ? ' escapes the vines.' : ' remains entangled.']);
    return true;
  }

  function lightAt(tile: Point): Light {
    let light = lighting(tile);
    for (const actor of flames.keys()) {
      if (!actor.hp) continue;
      const gap = distance(tile, actor.position) * feetPerSquare;
      if (gap <= 20) return 'bright';
      if (gap <= 40 && light === 'dark') light = 'dim';
    }
    if (light === 'dark' && [...lit.keys()].some(target => target.hp && distance(target.position, tile) <= 2)) return 'dim';
    return light;
  }

  function canSee(observer: Participant, target: Participant) {
    if (!observer.hp || effects.blinded(observer) || effects.fogBetween(observer.position, target.position) || target.hiddenDC || cover(observer, target) === 'total') return false;
    return !!effects.active(target, 'Faerie Fire') || lightAt(target.position) !== 'dark' || (isHero(observer) &&
      distance(observer.position, target.position) * feetPerSquare <= (observer.stats.darkvision ?? 0));
  }

  function concealment(tile: Point) {
    const light = lightAt(tile);
    const lines = crabs.map(enemy => ({ enemy, reason: effects.blinded(enemy) || effects.fogBetween(enemy.position, tile) ? 'dark' as const : sightLine(enemy.position, tile, obstacles, light) }));
    const seen = lines.filter(line => line.reason === 'seen').length;
    return { light, lines, seen, safe: !seen };
  }

  function revealExposed() {
    for (const hero of heroes) {
      if (hero.hiddenDC && (effects.active(hero, 'Faerie Fire') || !concealment(hero.position).safe)) hero.hiddenDC = undefined;
    }
  }

  function leverStatus() {
    const actor = order[index];
    if (!gate || finished() || pending || !actor.hp || !isHero(actor) || action) return;
    if (distance(actor.position, gate.lever) !== 1) return 'distant';
    if (gateOpen && order.some(other => distance(other.position, gate.doorway) === 0)) return 'occupied';
    return gateOpen ? 'close' : 'open';
  }

  function utilize() {
    const status = leverStatus();
    if (status !== 'open' && status !== 'close') return false;
    action = 'utilize';
    gateOpen = !gateOpen;
    obstacles = barriers();
    reachable = undefined;
    revealExposed();
    return true;
  }

  function helpTargets(skill: 'Stealth' | 'Medicine' = 'Stealth') {
    const actor = order[index];
    if (pending || action || finished() || !isHero(actor) || !actor.hp || heroes.length < 2) return [];
    const trained = skill === 'Medicine' ? actor.stats.medicineTrained : actor.stats.stealthTrained;
    return order.filter(other => {
      if (distance(actor.position, other.position) !== 1) return false;
      if (!isHero(other)) return heroes.some(ally => ally !== actor && ally.hp);
      return other.hp ? trained : dying(other);
    });
  }

  function firstAid(target: Participant) {
    const actor = order[index];
    if (finished() || !isHero(actor) || !isHero(target) || !dying(target) || !helpTargets().includes(target)) return;
    action = 'help';
    const checks = [roll(20)];
    if (medicineHelpers(actor).length) checks.push(roll(20));
    for (const helper of medicineHelpers(actor)) medicineAid.delete(helper);
    const die = Math.max(...checks);
    const total = die + (actor.stats.medicine ?? 0);
    const success = total >= 10;
    if (success) stabilize(target.death);
    return { checks, die, total, success };
  }

  function help(target: Participant, skill: 'Stealth' | 'Medicine' = 'Stealth') {
    if (!helpTargets(skill).includes(target)) return false;
    if (dying(target)) return !!firstAid(target);
    action = 'help';
    const aid = isHero(target) && skill === 'Medicine' ? medicineAid : assistance;
    aid.set(order[index], target);
    return true;
  }

  function medicineHelpers(target: Participant) {
    return [...medicineAid.keys()].filter(helper => medicineAid.get(helper) === target);
  }

  // Only an ally can benefit. Multiple distractions apply to the same next
  // attack, even if disadvantage cancels their benefit.
  function helpers(target: Participant, attacker?: Participant) {
    return [...assistance.keys()].filter(helper => helper !== attacker && assistance.get(helper) === target);
  }

  function hide() {
    const actor = order[index];
    if (pending || action || finished() || !isHero(actor) || !actor.hp || actor.hiddenDC ||
      effects.active(actor, 'Faerie Fire') || !concealment(actor.position).safe) return;
    action = 'hide';
    const checks = [roll(20)];
    const aid = helpers(actor);
    for (const helper of aid) assistance.delete(helper);
    const advantage = aid.length > 0;
    if (advantage !== !!actor.stats.stealthPenalty) checks.push(roll(20));
    const die = advantage ? Math.max(...checks) : Math.min(...checks);
    const total = die + (actor.stats.stealth ?? 0);
    if (total >= hideDC) actor.hiddenDC = total;
    return { checks, die, total, success: total >= hideDC, assisted: advantage };
  }

  // With no known target left, listen for a hidden hero instead of pathfinding
  // directly to a position the crab doesn't know.
  function searchForHeroes() {
    if (finished() || action || pending || isHero(order[index]) || !standing() || heroes.some(hero => hero.hp && !hero.hiddenDC)) return;
    action = 'search';
    const total = roll(20) + saveBonus(order[index], 'Wisdom');
    const found = heroes.filter(hero => total >= hero.hiddenDC!);
    for (const hero of found) hero.hiddenDC = undefined;
    return { total, found };
  }
  const stepCost = (to: Point) => jumping ? 10 : feetPerSquare * (1 + Number(order[index].enemyKind !== 'harpy' && difficult(to)) +
    Number(!!order[index].prone) + Number(!!holding(order[index])));

  function canSecondWind() {
    const actor = order[index];
    return !pending && !finished() && !bonusAction && !chilled.has(actor) && isHero(actor) && actor.hp > 0 && actor.secondWindUses > 0 && actor.hp < actor.maxHp;
  }

  function secondWind() {
    const actor = order[index];
    if (!canSecondWind() || !isHero(actor) || !actor.stats.fighterLevel) return;
    const die = roll(10);
    const healed = Math.min(actor.maxHp - actor.hp, die + actor.stats.fighterLevel);
    actor.hp += healed;
    actor.secondWindUses--;
    bonusAction = 'secondWind';
    return { die, healed, level: actor.stats.fighterLevel };
  }

  function withdraw() {
    const actor = order[index];
    if (pending || finished() || actor.enemyKind !== 'crab' || bonusAction || (action !== 'attack' && action !== 'dash')) return false;
    const adjacent = heroes.some(hero => hero.hp && distance(actor.position, hero.position) === 1);
    if (!adjacent && !(action === 'attack' && moved)) return false;
    actor.withdrawn = true;
    bonusAction = 'withdraw';
    return true;
  }

  function dodging(actor: Participant) {
    return dodgers.has(actor) && actor.hp > 0 && actor.speed > 0;
  }

  function dodge() {
    if (pending || action || finished() || incapacitated() || order[index].speed <= 0) return false;
    action = 'dodge';
    dodgers.add(order[index]);
    return true;
  }

  function disengage() {
    if (pending || action || finished() || incapacitated()) return false;
    action = 'disengage';
    return true;
  }

  function dash() {
    if (pending || action || finished() || incapacitated()) return false;
    action = 'dash';
    remaining += order[index].speed;
    reachable = undefined;
    return true;
  }

  function shillelagh() {
    const actor = order[index];
    if (pending || finished() || bonusAction || !isHero(actor) || !actor.hp || !actor.stats.shillelagh ||
      (holding(actor) && actor.stats.shield)) return false;
    bonusAction = 'Shillelagh';
    actor.hiddenDC = undefined;
    staffs.set(actor, round + 10);
    return true;
  }

  function freeHandWeapons(actor: Hero, items: Weapon[]) {
    if (!holding(actor)) return items;
    return items.filter(item => !item.twoHanded && (!actor.stats.shield ||
      item.name === 'Unarmed strike' || (item.spell && item.spell.name !== 'True Strike')))
      .map(item => {
        if (item.name === 'Spear' || item.name === 'Quarterstaff') return { ...item, sides: 6, greatWeapon: false };
        if (['Longsword', 'Battleaxe', 'Warhammer'].includes(item.name)) return { ...item, sides: 8, greatWeapon: false };
        return item;
      });
  }

  function weapons(actor: Hero) {
    const staff = actor.stats.shillelagh;
    const items = freeHandWeapons(actor, staff && staffs.has(actor) ? [...actor.stats.weapons, staff] : actor.stats.weapons);
    if (!items.length && actor.stats.unarmed) return [actor.stats.unarmed];
    return items;
  }

  function attackOptions(actor: Participant) {
    if (!isHero(actor)) return [monsterWeapon(actor)];
    if (actor === order[index] && extras.length) {
      const available = extras.filter(item => item.extra !== 'Off-hand' || !bonusAction);
      if (available.length) return available;
    }
    return [...weapons(actor), ...freeHandWeapons(actor, actor.stats.cantrips ?? []),
      ...maneuvers(actor.stats.maneuverDC ?? 10, !!holding(actor))];
  }

  function cover(actor: Participant, target: Participant) {
    return coverBetween(actor.position, target.position, obstacles, order);
  }

  function inRange(weaponIndex = 0) {
    if (pending || (action && !extras.length) || finished() || incapacitated()) return [];
    const actor = order[index];
    if (!isHero(actor)) return heroes.filter(hero => hero.hp && !hero.hiddenDC && !effects.active(actor, 'Animal Friendship', hero) && distance(actor.position, hero.position) === 1);
    const weapon = attackOptions(actor)[weaponIndex];
    if (!weapon || (action && !weapon.extra)) return [];
    if (weapon.extra === 'Cleave') return cleaveTargets;
    if (weapon.maneuver) return crabs.filter(crab => {
      if (distance(actor.position, crab.position) !== 1) return false;
      if (weapon.maneuver === 'Grapple') return !crab.grappledBy;
      if (weapon.maneuver === 'Knock Prone') return !crab.prone;
      return canStep(crab.position, pushedPosition(actor.position, crab.position), crab);
    });
    if (weapon.name === 'Produce Flame' && !flames.has(actor) && bonusAction) return [];
    if (weapon.name === 'Sacred Flame') {
      return crabs.filter(crab => canSee(actor, crab) && distance(actor.position, crab.position) * feetPerSquare <= weapon.range!);
    }
    return crabs.filter(crab => distance(actor.position, crab.position) * feetPerSquare <=
      (weapon.longRange ?? feetPerSquare));
  }

  function targets(weaponIndex = 0) {
    return inRange(weaponIndex).filter(target => cover(order[index], target) !== 'total');
  }

  function breakSanctuary(actor: Participant) {
    const ward = effects.active(actor, 'Sanctuary');
    if (ward) effects.remove(ward, actor);
  }

  function attack(target: Participant, weaponIndex = 0, damageType = 'fire', pushFeet = 10, useMastery = true): AttackResult | undefined {
    if (!targets(weaponIndex).includes(target)) return;
    const actor = order[index];
    breakSanctuary(actor);
    const ward = effects.active(target, 'Sanctuary');
    if (ward && !effects.save(actor, 'Wisdom', ward.spell.dc, saveBonus(actor, 'Wisdom'))) {
      const replacement = targets(weaponIndex).find(other => !effects.active(other, 'Sanctuary'));
      if (replacement) {
        const redirected = attack(replacement, weaponIndex);
        if (redirected) redirected.redirected = replacement;
        return redirected;
      }
      action = 'attack';
      return { die: 0, total: 0, checks: [], hit: false, critical: false, damage: 0, knockedOut: false, weapon: 'Sanctuary' };
    }
    let equipped = attackOptions(actor)[weaponIndex];
    if (equipped.spell?.name === 'Sorcerous Burst') {
      if (!burstTypes.includes(damageType)) return;
      equipped = { ...equipped, spell: { ...equipped.spell, damage: damageType } };
    }
    if (equipped.name === 'Produce Flame' && !flames.has(actor)) {
      bonusAction = 'Produce Flame';
      flames.set(actor, round + 100);
      revealExposed();
    }
    extras = [];
    cleaveTargets = [];
    if (equipped.extra === 'Off-hand') bonusAction = 'Off-hand';
    if (!equipped.extra) action = equipped.spell ? 'magic' : 'attack';
    if (equipped.maneuver) {
      const result = maneuver(actor, target, equipped.maneuver, equipped.attackBonus);
      revealExposed();
      return result;
    }
    if (equipped.spell?.save) {
      actor.hiddenDC = undefined;
      return saveSpell(actor, target, equipped.spell, equipped.sides);
    }
    const result = strike(actor, target, equipped, pushFeet, useMastery);
    if (!actor.hp) advanceTurn(actor);
    if (isHero(actor) && !equipped.extra && !finished()) {
      if (equipped.mastery === 'Cleave' && result.hit) {
        cleaveTargets = nearbyTargets(actor, target);
        if (cleaveTargets.length) extras = [cleaveWeapon(equipped)];
      } else if (!actor.stats.shield && !holding(actor)) {
        extras = lightAttacks(equipped, weapons(actor), !!actor.stats.twoWeaponFighting);
      }
    }
    return result;
  }

  function nearbyTargets(actor: Participant, first: Participant) {
    return crabs.filter(other => other !== first && distance(other.position, first.position) === 1 &&
      distance(other.position, actor.position) === 1);
  }

  function refreshSpeed(target: Participant) {
    const reduction = (slowed.has(target) ? 10 : 0) + (mastery.slowed(target) ? 10 : 0);
    target.speed = target.grappledBy || effects.restrained(target) ? 0 : Math.max(0, monsterSpeed(target) - reduction);
    if (!target.speed) dodgers.delete(target);
  }

  function releaseTarget(target: Participant) {
    target.grappledBy = undefined;
    refreshSpeed(target);
    reachable = undefined;
  }

  function release() {
    const target = holding(order[index]);
    if (!target || pending || finished()) return;
    releaseTarget(target);
    return target;
  }

  function changePosture() {
    const actor = order[index];
    if (pending || finished() || !actor.speed) return false;
    const cost = actor.prone ? Math.floor(actor.speed / 2) : 0;
    if (remaining < cost) return false;
    remaining -= cost;
    actor.prone = !actor.prone;
    reachable = undefined;
    return true;
  }

  function maneuver(actor: Participant, target: Participant, kind: Maneuver, dc: number): AttackResult {
    const adjustment = effects.d4(target);
    const check = resist(dc, saveBonus(target, 'Strength') + adjustment, saveBonus(target, 'Dexterity') + adjustment, dodging(target), roll);
    if (!check.resisted) {
      reachable = undefined;
      if (kind === 'Grapple') {
        target.grappledBy = actor;
        target.speed = 0;
        dodgers.delete(target);
      } else if (kind === 'Knock Prone') target.prone = true;
      else {
        target.position = pushedPosition(actor.position, target.position);
        if (target.grappledBy && distance(target.position, target.grappledBy.position) > 1) releaseTarget(target);
      }
    }
    return { ...check, maneuver: kind, weapon: kind, hit: !check.resisted, damage: 0, critical: false, knockedOut: false };
  }

  function escapeGrapple() {
    const actor = order[index];
    if (pending || finished() || action || !actor.grappledBy || !isHero(actor.grappledBy)) return;
    action = 'escape';
    const impaired = effects.active(actor, 'Hex') || effects.active(actor, 'Ray of Sickness');
    const check = resist(actor.grappledBy.stats.maneuverDC ?? 10, saveBonus(actor, 'Strength'), saveBonus(actor, 'Dexterity'),
      false, impaired ? sides => Math.min(roll(sides), roll(sides)) : roll);
    if (check.resisted) {
      releaseTarget(actor);
      remaining = actor.speed;
      if (actor.prone) changePosture();
      if (fleeNextTurn.delete(actor)) retreat = escapeRoute(actor.position);
    } else fleeNextTurn.delete(actor);
    return check;
  }

  function saveSpell(actor: Participant, target: Participant, spell: Cantrip, sides: number) {
    const splash = spell.name === 'Acid Splash' ?
      order.filter(other => other !== target && distance(other.position, target.position) <= 1) : [];
    let sharedDamage: number | undefined;
    // All saves use the same battlefield, even if the first casualty provided cover.
    const protections = new Map([target, ...splash].map(victim => [victim, cover(actor, victim)]));
    function save(victim: Participant): AttackResult {
      const autoFailed = (!victim.hp || effects.asleep(victim)) && spell.save === 'Dexterity';
      const bonus = saveBonus(victim, spell.save!);
      const checks = [autoFailed ? 0 : roll(20)];
      const penalty = effects.restrained(victim);
      if (spell.save === 'Dexterity' && !autoFailed && dodging(victim) !== penalty) checks.push(roll(20));
      const die = penalty ? Math.min(...checks) : Math.max(...checks);
      const protection = protections.get(victim) ?? 0;
      const coverBonus = spell.save === 'Dexterity' && spell.name !== 'Sacred Flame' && protection !== 'total'
        ? protection : 0;
      const total = die + bonus + coverBonus + effects.d4(victim);
      const hit = autoFailed || total < spell.dc;
      const damage = hit ? (sharedDamage ??= roll(sides)) : 0;
      if (hit && spell.name === 'Vicious Mockery') mocked.add(victim);
      const casualty = hurt(victim, damage, false, actor);
      return { die, total, hit, damage, checks, autoFailed, casualty, cover: coverBonus, critical: false, spell, weapon: spell.name, knockedOut: !victim.hp };
    }
    const result = save(target);
    result.splash = splash.map(other => ({ target: other, result: save(other) }));
    if (!actor.hp) advanceTurn(actor);
    return result;
  }

  function attackMode(actor: Participant, target: Participant, equipped: Weapon) {
    const feet = distance(actor.position, target.position) * feetPerSquare;
    // Thrown weapons (including True Strike) use melee attacks at 5 feet.
    const ranged = !!equipped.bow || feet > feetPerSquare ||
      (!!equipped.spell && equipped.spell.name !== 'True Strike' && equipped.range! > feetPerSquare);
    const opponents = isHero(actor) ? crabs : heroes;
    const closeCombat = ranged && !equipped.spell?.save &&
      opponents.some(foe => distance(foe.position, actor.position) === 1 && canSee(foe, actor));
    const attackRoll = !equipped.spell?.save && !equipped.maneuver;
    const nearbyProne = !!target.prone && feet <= feetPerSquare;
    const assisted = attackRoll && isHero(actor) && helpers(target, actor).length > 0;
    const favored = effects.restrained(target) || !!effects.active(target, 'Guiding Bolt') ||
      (!!effects.active(target, 'Faerie Fire') && canSee(actor, target)) || assisted || nearbyProne || mastery.vexed(actor, target) || !canSee(target, actor);
    const penalized = effects.restrained(actor) || !!effects.active(actor, 'Ray of Sickness') || mastery.sapped(actor) || mocked.has(actor) || !!actor.prone || (!!target.prone && !nearbyProne) ||
      !canSee(actor, target) || (!!actor.grappledBy && actor.grappledBy !== target) || (dodging(target) && canSee(target, actor)) ||
      !!equipped.heavyPenalty || closeCombat || feet > (equipped.range ?? feetPerSquare);
    return { ranged, closeCombat, assisted, advantage: attackRoll && favored && !penalized,
      disadvantage: attackRoll && penalized && !favored };
  }

  function activate(hero: Hero, target: Participant) {
    const spell = hero.armed;
    if (!spell || (!spell.free && (slotSpent.has(hero) || !hero.slots))) return;
    if (spell.bonus) {
      if (bonusAction || hero !== order[index]) return;
      bonusAction = 'magic';
    } else {
      if (!hero.reactionReady || !hero.hp) return;
      hero.reactionReady = false;
    }
    if (spell.free) spell.free--;
    else { slotSpent.add(hero); hero.slots--; }
    hero.armed = undefined;
    effects.flashes.push({ target, spell });
    effects.messages.push([hero, ' casts ' + spell.name + '.']);
    return spell;
  }

  function strike(actor: Participant, target: Participant, equipped: Weapon, pushFeet = 10, useMastery = true): AttackResult {
    breakSanctuary(actor);
    if (actor.withdrawn) actor.withdrawn = false;
    const { ranged, advantage, disadvantage, assisted } = attackMode(actor, target, equipped);
    if (assisted) for (const helper of helpers(target, actor)) assistance.delete(helper);
    actor.hiddenDC = undefined;
    mocked.delete(actor);
    mastery.consume(actor, target);
    // A thrown spear uses its one-handed die.
    const weapon = ranged && equipped.name === 'Spear' ?
      { ...equipped, sides: 6, greatWeapon: false } : equipped;
    // Direct targeting already excludes total cover. Reactions happen at melee reach.
    const protection = cover(actor, target);
    const coverBonus = protection === 'total' ? 0 : protection;
    effects.consumeBolt(target);
    const result = resolveAttack({ ...weapon, attackBonus: weapon.attackBonus + effects.d4(actor) },
      target.armorClass + coverBonus, disadvantage, roll, advantage, effects.asleep(target) && !ranged);
    if (result.hit && !result.critical && isHero(target) && target.armed?.name === 'Shield' &&
      result.total < target.armorClass + coverBonus + 5) {
      const shield = activate(target, target);
      if (shield) {
        effects.apply(target, shield, [target], target.position, round - Number(order.indexOf(target) > index));
        return { ...result, hit: false, damage: 0, weapon: weapon.name, advantage, knockedOut: false, effect: 'Shield blocks the hit.' };
      }
    }
    const markedHit = effects.marked(actor, target);
    if (result.hit && isHero(actor) && actor.armed?.bonus && (!weapon.spell || weapon.spell.name === 'True Strike') &&
        (actor.armed.name === 'Ensnaring Strike' ? weapon.name !== 'Unarmed strike' : !ranged)) {
      const smite = activate(actor, target);
      if (smite?.name === 'Ensnaring Strike') {
        const saved = effects.save(target, 'Strength', smite.dc, saveBonus(target, 'Strength'));
        effects.apply(actor, smite, saved ? [] : [target], target.position, round);
      } else if (smite) {
        for (let i = 0; i < (result.critical ? 2 : 1); i++) {
          result.damage += smite.name === 'Divine Smite' ? roll(8) + roll(8) : roll(6);
        }
        if (smite.rounds) effects.apply(actor, smite, [target], target.position, round);
      }
    }
    if (result.hit) {
      const favor = effects.active(actor, 'Divine Favor') && (!weapon.spell || weapon.spell.name === 'True Strike');
      for (let i = 0; i < (result.critical ? 2 : 1); i++) {
        if (markedHit) result.damage += roll(6);
        if (favor && weapon.name !== 'Unarmed strike') result.damage += roll(4);
      }
    }
    let effect: string | undefined;
    if (!result.hit && weapon.mastery === 'Graze' && useMastery) {
      result.damage = Math.max(0, weapon.damageBonus);
      effect = 'Graze deals ' + result.damage + ' damage.';
    }
    if (result.hit) {
      switch (weapon.spell?.name) {
        case 'Shocking Grasp': shocked.add(target); break;
        case 'Ray of Frost':
          slowed.set(target, actor);
          refreshSpeed(target);
          break;
        case 'Chill Touch': chilled.set(target, { caster: actor, until: round + 1 }); break;
        case 'Starry Wisp': lit.set(target, { caster: actor, until: round + 1 }); target.glowing = true; break;
      }
    }
    const casualty = hurt(target, result.damage, result.critical, actor);
    if (result.damage && target.hp && isHero(target) && target.armed?.name === 'Hellish Rebuke' && canSee(target, actor)) {
      const rebuke = activate(target, actor);
      if (rebuke) {
        const saved = effects.save(actor, 'Dexterity', rebuke.dc, saveBonus(actor, 'Dexterity'), dodging(actor));
        const damage = Math.floor((roll(10) + roll(10)) / (saved ? 2 : 1));
        hurt(actor, damage, false, target);
        effects.messages.push([actor, ' takes ' + damage + ' fire damage.' + (actor.hp ? '' : ' Knocked out.')]);
      }
    }
    if (result.hit && target.hp && weapon.mastery && (useMastery || !['Slow', 'Topple'].includes(weapon.mastery))) {
      effect = applyMastery(actor, target, weapon, result.damage, pushFeet);
    }
    revealExposed();
    return { ...result, casualty, advantage, assisted, effect, extra: weapon.extra, cover: coverBonus, spell: weapon.spell,
      weapon: weapon.name, knockedOut: target.hp === 0 };
  }

  function applyMastery(actor: Participant, target: Participant, weapon: Weapon, damage: number, pushFeet: number) {
    switch (weapon.mastery) {
      case 'Sap':
        mastery.sap(actor, target);
        return 'Sap weakens the next attack.';
      case 'Vex':
        if (!damage) return;
        mastery.mark(actor, target);
        return 'Vex grants advantage on the next attack against this target.';
      case 'Slow': {
        if (!damage) return;
        const before = target.speed;
        mastery.slow(actor, target);
        refreshSpeed(target);
        if (target === order[index]) remaining = Math.max(0, remaining - (before - target.speed) * (action === 'dash' ? 2 : 1));
        return 'Slow reduces Speed to ' + target.speed + ' ft.';
      }
      case 'Topple': {
        if (target.prone) return;
        const total = roll(20) + saveBonus(target, 'Constitution') + effects.d4(target);
        const dc = 8 + weapon.attackBonus;
        target.prone = total < dc;
        return 'Topple (Constitution ' + total + ' vs DC ' + dc + '). ' + (target.prone ? 'Knocked prone.' : 'Saved!');
      }
      case 'Push': {
        const dx = Math.sign(target.position.x - actor.position.x);
        const dy = Math.sign(target.position.y - actor.position.y);
        let pushed = 0;
        while (pushed + feetPerSquare <= Math.min(pushFeet, 10)) {
          const to = { x: target.position.x + dx, y: target.position.y + dy };
          if (!canStep(target.position, to, target)) break;
          target.position = to;
          pushed += feetPerSquare;
        }
        if (target.grappledBy && distance(target.position, target.grappledBy.position) > 1) releaseTarget(target);
        if (pushed) return 'Pushed ' + pushed + ' ft.';
        if (pushFeet) return 'Push blocked.';
      }
    }
  }

  function removeParticipant(target: Participant) {
    const removed = order.indexOf(target);
    order.splice(removed, 1);
    if (removed <= index) index--;
    effects.depart(target);
    if (isHero(target)) heroes.splice(heroes.indexOf(target), 1);
    else {
      crabs.splice(crabs.indexOf(target), 1);
      for (const survivor of crabs) {
        if (survivor.enemyKind === 'crab' && roll(100) <= fleeChance) fleeNextTurn.add(survivor);
      }
    }
  }

  function hurt(target: Participant, damage: number, critical = false, source?: Participant): AttackResult['casualty'] {
    if (!damage) return;
    reachable = undefined;
    const previousHP = target.hp;
    const absorbed = Math.min(damage, target.tempHp ?? 0);
    if (absorbed) target.tempHp = (target.tempHp ?? 0) - absorbed;
    target.hp = Math.max(0, target.hp - damage + absorbed);
    if (singing(target) && (!target.hp || !effects.save(target, 'Concentration', Math.min(30, Math.max(10, Math.floor(damage / 2))), saveBonus(target, 'Constitution')))) stopSong(target);
    const singer = luredBy(target);
    if (singer && source !== singer) songSave(singer, target);
    if (!target.hp && singer) songs.get(singer)?.delete(target);
    effects.damage(target, damage, saveBonus(target, 'Wisdom'));
    damage -= absorbed;
    if (!target.hp) {
      assistance.delete(target);
      for (const helper of helpers(target)) assistance.delete(helper);
      medicineAid.delete(target);
      for (const helper of medicineHelpers(target)) medicineAid.delete(helper);
      const captive = holding(target);
      if (captive) releaseTarget(captive);
      target.grappledBy = undefined;
      if (isHero(target)) {
        target.prone = true;
        target.hiddenDC = undefined;
        target.reactionReady = false;
        target.speed = 0;
        dodgers.delete(target);
        damageAtZero(target.death, previousHP, target.maxHp, damage, critical);
        if (!target.death.dead) return previousHP ? 'dying' : 'failure';
        removeParticipant(target);
        return 'dead';
      }
      removeParticipant(target);
    }
  }

  function recoverAfterVictory() {
    if (!finished() || crabs.length) return [];
    return heroes.filter(hero => hero.death.stable).map(hero => {
      const hours = roll(4);
      hero.hp = 1;
      hero.death = deathState();
      hero.speed = hero.stats.speed;
      return { hero, hours };
    });
  }

  function rollDeathSave() {
    const actor = order[index];
    if (finished() || !isHero(actor) || !dying(actor)) return;
    const die = roll(20);
    const bonus = effects.d4(actor);
    const outcome = deathSave(actor.death, die, bonus);
    if (outcome === 'revived') {
      actor.hp = 1;
      actor.reactionReady = true;
      refreshMagic();
      remaining = actor.speed;
    } else {
      if (outcome === 'dead') removeParticipant(actor);
      advanceTurn(actor);
    }
    return { die, bonus, outcome, ...actor.death };
  }

  function canStep(from: Point, to: Point, mover = order[index], dragging?: Participant): boolean {
    const captive = holding(mover);
    const open = (point: Point) => allowed(from, point) &&
      !obstacles.some(item => item.x === point.x && item.y === point.y) &&
      !order.some(actor => actor !== mover && actor !== captive && actor !== dragging && distance(actor.position, point) === 0);
    if (!Number.isInteger(to.x) || !Number.isInteger(to.y) || distance(from, to) !== 1 || !open(to)) return false;
    // Drag at a fixed offset. Validate both paths, including preview steps.
    if (captive) {
      const offset = (p: Point) => ({ x: p.x + captive.position.x - mover.position.x,
        y: p.y + captive.position.y - mover.position.y });
      if (!canStep(offset(from), offset(to), captive, mover)) return false;
    }
    // Both sides of a diagonal must be clear to avoid clipping corners.
    return from.x === to.x || from.y === to.y ||
      (open({ x: from.x, y: to.y }) && open({ x: to.x, y: from.y }));
  }

  function neighbors(from: Point) {
    return offsets.map(([x, y]) => ({ x: from.x + x, y: from.y + y })).filter(to => canStep(from, to));
  }

  // Process routes in 5-foot cost buckets. Entry cost depends only on the
  // destination, so the cheapest predecessor always discovers a tile first.
  function* routes(start: Point, limit: number) {
    const buckets: { point: Point; path: Point[] }[][] = [[{ point: start, path: [] }]];
    const key = (p: Point) => p.x + ',' + p.y;
    const seen = new Set([key(start)]);
    for (let cost = 0; cost < buckets.length; cost += feetPerSquare) {
      for (const route of buckets[cost] ?? []) {
        if (cost) yield route;
        if (cost + feetPerSquare > limit) continue;
        for (const point of neighbors(route.point)) {
          const next = cost + stepCost(point);
          if (next > limit || seen.has(key(point))) continue;
          seen.add(key(point));
          (buckets[next] ??= []).push({ point, path: [...route.path, point] });
        }
      }
    }
  }

  // The renderer requests these every frame. Only steps, attacks and turns change reachability.
  let reachable: ReturnType<typeof movementRoutes> | undefined;
  function movementRoutes() {
    if (jumping) {
      const landings: { point: Point; path: Point[] }[] = [];
      const from = order[index].position;
      for (let x = from.x - 6; x <= from.x + 6; x++) {
        for (let y = from.y - 6; y <= from.y + 6; y++) {
          const point = { x, y };
          if (landing(point)) landings.push({ point, path: [point] });
        }
      }
      return landings;
    }
    return [...routes(order[index].position, remaining)];
  }
  function available() {
    if (pending || finished() || !isHero(order[index]) || luredBy(order[index]) || remaining < feetPerSquare) return [];
    return reachable ??= movementRoutes();
  }

  function commitStep(to: Point) {
    const actor = order[index];
    if (cleaveTargets.length) {
      cleaveTargets = [];
      extras = [];
    }
    const captive = holding(actor);
    if (captive) captive.position = { x: captive.position.x + to.x - actor.position.x,
      y: captive.position.y + to.y - actor.position.y };
    reachable = undefined;
    moved = true;
    const enteredGrease = !effects.area(actor.position, 'Grease');
    actor.position = to;
    remaining -= stepCost(to);
    if (enteredGrease) slip(actor);
    revealExposed();
    if (jumping) { jumping = false; jumped = true; }
  }

  function meleeWeapons(actor: Participant) {
    return isHero(actor) ? weapons(actor).filter(weapon => !weapon.bow) : [monsterWeapon(actor)];
  }

  function step(to: Point) {
    const actor = order[index];
    if (pending || finished() || remaining < stepCost(to) || (jumping ? !canJump() || !landing(to) : !canStep(actor.position, to))) return false;
    if (actor.withdrawn) actor.withdrawn = false;
    // Keep the mover on its original square until all reactions have resolved.
    const reactors = action === 'disengage' ? [] : order.filter(other => other.reactionReady && !luredBy(other) && !shocked.has(other) && isHero(other) !== isHero(actor) &&
      other.grappledBy !== actor && !effects.active(other, 'Animal Friendship', actor) && distance(other.position, actor.position) === 1 && distance(other.position, to) > 1 && canSee(other, actor) &&
      meleeWeapons(other).length > 0);
    if (reactors.length) pending = { to, reactors };
    else commitStep(to);
    return true;
  }

  function resolveReaction(weaponIndex?: number, cleaveTarget?: Participant, pushFeet = 10, useMastery = true): AttackResult | undefined {
    if (!pending) return;
    const reactor = pending.reactors[0];
    const mover = order[index];
    const from = mover.position;
    let result;
    if (weaponIndex !== undefined) {
      const weapon = meleeWeapons(reactor)[weaponIndex];
      if (!weapon) return;
      reactor.reactionReady = false;
      const ward = effects.active(mover, 'Sanctuary');
      if (ward && !effects.save(reactor, 'Wisdom', ward.spell.dc, saveBonus(reactor, 'Wisdom'))) {
        effects.messages.push([reactor, ' loses its opportunity attack to Sanctuary.']);
        return resolveReaction();
      }
      result = strike(reactor, mover, weapon, pushFeet, useMastery);
      if (result.hit && weapon.mastery === 'Cleave' && cleaveTarget && nearbyTargets(reactor, mover).includes(cleaveTarget)) {
        result.cleave = { target: cleaveTarget, result: strike(reactor, cleaveTarget, cleaveWeapon(weapon)) };
      }
    }
    pending.reactors.shift();
    if (!mover.hp) {
      pending = undefined;
      advanceTurn(mover);
    } else if (remaining < stepCost(pending.to) || mover.position !== from) {
      pending = undefined;
      if (retreat) retreat = escapeRoute(mover.position);
    } else if (!pending.reactors.length) {
      commitStep(pending.to);
      pending = undefined;
    }
    return result;
  }

  const nearest = (point: Point) => Math.min(...heroes.filter(hero => hero.hp && !hero.hiddenDC).map(hero => distance(point, hero.position)));

  function escapeRoute(start: Point) {
    let best = nearest(start);
    let path: Point[] = [];
    for (const route of routes(start, remaining)) {
      const gap = nearest(route.point);
      if (gap > best) {
        best = gap;
        path = route.path;
      }
    }
    return path;
  }

  function pursue() {
    if (pending || finished() || isHero(order[index]) || !order[index].speed || order[index].grappledBy || (action && remaining < feetPerSquare)) return false;
    if (retreat) {
      const next = retreat.shift();
      return !!next && step(next);
    }
    const start = order[index].position;
    if (heroes.every(hero => !hero.hp || hero.hiddenDC)) return false;
    if (nearest(start) <= 1) return false;
    // Search beyond this turn's budget so crabs can detour around obstacles.
    let closest = nearest(start);
    let first: Point | undefined;
    for (const route of routes(start, Infinity)) {
      const gap = nearest(route.point);
      if (gap >= closest) continue;
      closest = gap;
      first = route.path[0];
      if (gap === 1) break;
    }
    // Dash only if the next step costs more than the remaining movement.
    if (!first) return false;
    if (remaining < stepCost(first) && !dash()) return false;
    return step(first);
  }

  function slip(actor: Participant) {
    const grease = [...effects.effects].find(e => e.spell.name === 'Grease' &&
      inArea('Grease', e.caster.position, e.center, actor.position));
    if (grease && actor.hp && !actor.prone && !effects.save(actor, 'Dexterity', grease.spell.dc,
      saveBonus(actor, 'Dexterity'), dodging(actor), effects.restrained(actor))) actor.prone = true;
  }

  function advanceTurn(ending = order[index]) {
    const singer = luredBy(ending);
    if (singer) songSave(singer, ending);
    for (const [source, targets] of songs) if (!targets.size) stopSong(source);
    slip(ending);
    effects.finish(ending, round, saveBonus(ending, 'Wisdom'));
    if (isHero(ending) && ending.armed?.bonus) ending.armed = undefined;
    jumping = jumped = false;
    slotSpent.clear();
    mastery.end(ending);
    extras = [];
    cleaveTargets = [];
    if (ending) mocked.delete(ending);
    for (const [target, { caster, until }] of chilled) {
      if (!caster.hp || (caster === ending && round >= until)) chilled.delete(target);
    }
    for (const [target, { caster, until }] of lit) {
      if (!caster.hp || (caster === ending && round >= until)) {
        target.glowing = false;
        lit.delete(target);
      }
    }
    reachable = undefined;
    action = undefined;
    bonusAction = undefined;
    moved = false;
    retreat = undefined;
    // Removing the first mover leaves index at -1, still in the same round.
    if (finished()) return;
    // Stable heroes stay on the map. Skip empty enemy turns while the whole
    // party is down, so a natural 20 can still turn the encounter around.
    do {
      if (index + 1 === order.length) round++;
      index = (index + 1) % order.length;
      const next = order[index];
      if (isHero(next) && next.armed && !next.armed.bonus) next.armed = undefined;
      effects.start(next, round);
      const burn = effects.active(next, 'Searing Smite');
      const vines = effects.active(next, 'Ensnaring Strike');
      for (const effect of [burn, vines]) {
        if (!effect || !next.hp) continue;
        const amount = roll(6);
        hurt(next, amount, false, effect.caster);
        effects.messages.push([next, ' takes ' + amount + ' damage from ' + effect.spell.name + (next.hp ? '.' : ' and falls.')]);
        if (!next.hp || (effect === burn && effects.save(next, 'Constitution', effect.spell.dc, saveBonus(next, 'Constitution')))) {
          effects.remove(effect, next);
        }
      }
      if (!order.includes(next)) {
        if (finished()) return;
        continue;
      }
      if (next.hp && (effects.incapacitated(next) || effects.active(next, 'Command'))) {
        next.reactionReady = !effects.incapacitated(next);
        effects.messages.push([next, ' loses this turn to ' + (effects.active(next, 'Command') ? 'Command' : 'incapacitation') + '.']);
        effects.finish(next, round, saveBonus(next, 'Wisdom'));
        continue;
      }
      if (!skipTurn(next)) break;
    } while (true);
    const actor = order[index];
    assistance.delete(actor);
    medicineAid.delete(actor);
    mastery.start(actor);
    dodgers.delete(actor);
    shocked.delete(actor);
    for (const [target, caster] of slowed) {
      if (!caster.hp || caster === actor) {
        slowed.delete(target);
      }
    }
    for (const crab of crabs) refreshSpeed(crab);
    if (round >= (staffs.get(actor) ?? Infinity)) staffs.delete(actor);
    if (round >= (flames.get(actor) ?? Infinity)) flames.delete(actor);

    actor.reactionReady = actor.hp > 0 && !luredBy(actor);
    remaining = actor.speed;
    if (!isHero(actor) && actor.prone && !actor.grappledBy) changePosture();
    if (!actor.grappledBy && fleeNextTurn.delete(actor)) {
      dash();
      retreat = escapeRoute(actor.position);
    }
  }

  function skipTurn(actor: Participant) {
    return isHero(actor) ? actor.death.stable : !standing();
  }

  return {
    hero: heroes[0], heroes, isHero, crabs, enemies: crabs, order, pursue, targets, attack, dash, difficult, cover, inRange,
    lure, luredBy, singing, followSong,
    get fleeing() { return !!retreat; },
    get reactor() { return pending?.reactors[0]; },
    meleeWeapons, nearbyTargets, resolveReaction, attackMode, dodge, dodging, disengage, holding, release, changePosture, escapeGrapple,
    canSecondWind, secondWind, withdraw, shillelagh, attackOptions, hide, concealment, lightAt, canSee, searchForHeroes,
    eatBerry, toggleJump, canJump, get jumping() { return jumping; },
    effects, spellTargets, cast, retreatDash, escapeVines,
    gate, leverStatus, utilize,
    get gateOpen() { return gateOpen; },
    help, helpTargets, helpers, medicineHelpers, firstAid, rollDeathSave, dying, recoverAfterVictory,
    get defeated() { return finished() && !standing() && (crabs.length > 0 || !heroes.length); },
    get bonusAction() { return bonusAction; },
    get finished() { return finished(); },
    get action() { return action; },
    get active() { return order[index] ?? partyLeader; },
    get round() { return round; },
    get remaining() { return remaining; },
    moves: () => available().map(route => route.point),
    pathTo: (to: Point) => available().find(route => distance(route.point, to) === 0)?.path ?? [],
    move: (to: Point) => isHero(order[index]) && !luredBy(order[index]) && step(to),
    endTurn() {
      if (!finished() && !pending && order[index]?.hp) advanceTurn();
    },
  };
}

export type Battle = ReturnType<typeof startBattle>;
