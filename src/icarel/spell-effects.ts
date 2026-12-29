import type { Hero, Participant } from './battle.ts';
import { concentrationDC, type Spell } from './level-one.ts';
import type { Roll } from './attack.ts';
import type { Point } from './map.ts';

interface Effect {
  caster: Hero;
  spell: Spell;
  targets: Set<Participant>;
  center: Point;
  until: number;
  asleep: Set<Participant>;
}

const mark = (name: string) => name === 'Hex' || name === 'Hunter’s Mark';
export const gap = (a: Point, b: Point) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export function inArea(name: string, origin: Point, center: Point, point: Point) {
  const x = point.x - center.x, y = point.y - center.y;
  switch (name) {
    case 'Sleep': case 'Ice Knife': return gap(center, point) <= 1;
    case 'Fog Cloud': return Math.hypot(x, y) <= 4;
    case 'Entangle': case 'Faerie Fire': return x >= -1 && x <= 2 && y >= -1 && y <= 2;
    case 'Grease': return x >= 0 && x <= 1 && y >= 0 && y <= 1;
    case 'Burning Hands': case 'Color Spray': case 'Thunderwave': {
      const dx = center.x - origin.x, dy = center.y - origin.y;
      const a = point.x - origin.x, b = point.y - origin.y;
      if (gap(origin, point) > 3) return false;
      if (name === 'Thunderwave') {
        return Math.abs(dx) >= Math.abs(dy) ? a * dx > 0 && Math.abs(b - Math.sign(dy)) <= 1 :
          b * dy > 0 && Math.abs(a - Math.sign(dx)) <= 1;
      }
      const forward = a * dx + b * dy;
      return forward > 0 && 2 * Math.abs(a * dy - b * dx) <= forward;
    }
    default: return x === 0 && y === 0;
  }
}

export function spellEffects(roll: Roll, changed: () => void) {
  const effects = new Set<Effect>();
  const flashes: { target: Participant; spell: Spell }[] = [];
  const messages: (Participant | string)[][] = [];
  const active = (actor: Participant, name: string, caster?: Participant) =>
    [...effects].find(e => e.spell.name === name && e.targets.has(actor) && (!caster || e.caster === caster));
  const focus = (caster: Participant) => [...effects].find(e => e.caster === caster && e.spell.concentration);
  const area = (point: Point, name: string) => [...effects].some(e =>
    e.spell.name === name && inArea(name, e.caster.position, e.center, point));
  function fogBetween(from: Point, to: Point) {
    const dx = to.x - from.x, dy = to.y - from.y;
    for (const effect of effects) {
      if (effect.spell.name !== 'Fog Cloud') continue;
      const x = effect.center.x - from.x, y = effect.center.y - from.y;
      const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(x - dx * t, y - dy * t) <= 4) return true;
    }
    return false;
  }
  const d4 = (actor: Participant) => (active(actor, 'Bless') ? roll(4) : 0) - (active(actor, 'Bane') ? roll(4) : 0);
  const incapacitated = (target: Participant) => !!(active(target, 'Sleep') || active(target, 'Hideous Laughter'));
  const asleep = (target: Participant) => !!active(target, 'Sleep')?.asleep.has(target);
  const blinded = (target: Participant) => !!active(target, 'Color Spray') || incapacitated(target);
  const restrained = (target: Participant) => !!(active(target, 'Entangle') || active(target, 'Ensnaring Strike'));
  const duration = (actor: Participant) => [...effects].filter(e => e.targets.has(actor)).map(e => e.spell.name);
  const marked = (actor: Participant, target: Participant) => {
    const e = focus(actor);
    return !!e && mark(e.spell.name) && e.targets.has(target);
  };
  const transfer = (actor: Hero, spell: Spell) => {
    const e = focus(actor);
    return !!e && e.spell === spell && mark(spell.name) && ![...e.targets].some(t => t.hp);
  };
  function end(e: Effect) {
    effects.delete(e);
    if (e.spell.concentration) messages.push([e.caster, ' stops concentrating on ' + e.spell.name + '.']);
    changed();
  }
  function stop(actor: Participant) {
    const effect = focus(actor);
    if (effect) end(effect);
    return !!effect;
  }
  function remove(e: Effect, target: Participant) {
    e.targets.delete(target);
    if (!e.targets.size && !['Entangle', 'Grease', 'Fog Cloud'].includes(e.spell.name)) end(e);
    else changed();
  }
  function depart(actor: Participant) {
    for (const effect of effects) {
      if (effect.targets.has(actor) && !mark(effect.spell.name)) remove(effect, actor);
    }
  }
  function apply(caster: Hero, spell: Spell, targets: Participant[], center: Point, round: number) {
    const existing = focus(caster);
    if (existing && transfer(caster, spell)) {
      existing.targets = new Set(targets);
      return;
    }
    if (spell.concentration) stop(caster);
    if (!spell.rounds || (!targets.length && !['Entangle', 'Grease', 'Fog Cloud'].includes(spell.name))) return;
    const effect = { caster, spell, targets: new Set(targets), center: { ...center },
      until: round + spell.rounds, asleep: new Set<Participant>() };
    effects.add(effect);
    for (const target of targets) {
      if (incapacitated(target) && effects.has(effect)) {
        stop(target);
        target.reactionReady = false;
      }
    }
    changed();
  }
  function save(target: Participant, ability: string, dc: number, bonus: number, advantage = false, disadvantage = false) {
    const die = roll(20);
    const kept = advantage === disadvantage ? die : advantage ? Math.max(die, roll(20)) : Math.min(die, roll(20));
    const total = kept + bonus + d4(target);
    const success = total >= dc;
    messages.push([target, ' rolls ' + total + ' vs DC ' + dc + ' ' + ability + (success ? ' and saves.' : ' and fails.')]);
    return success;
  }
  function damage(target: Participant, amount: number, wisdom: number) {
    const e = focus(target);
    if (e && (!target.hp || !save(target, 'Concentration', concentrationDC(amount), e.caster.stats.conSave ?? 0))) end(e);
    const sleep = active(target, 'Sleep');
    if (sleep) remove(sleep, target);
    const laughter = active(target, 'Hideous Laughter');
    if (laughter && (!target.hp || save(target, 'Wisdom', laughter.spell.dc, wisdom, true))) remove(laughter, target);
    const charm = active(target, 'Animal Friendship');
    if (charm) remove(charm, target);
  }
  function start(actor: Participant, round: number) {
    for (const e of effects) {
      if (e.caster === actor && e.until <= round && !['Guiding Bolt', 'Color Spray', 'Ray of Sickness', 'Command'].includes(e.spell.name)) end(e);
    }
    const heroism = active(actor, 'Heroism');
    if (heroism && actor.hp) actor.tempHp = Math.max(actor.tempHp ?? 0, heroism.spell.modifier);
  }
  function finish(actor: Participant, round: number, wisdom: number) {
    for (const e of effects) {
      const name = e.spell.name;
      if (e.caster === actor && e.until <= round && ['Guiding Bolt', 'Color Spray', 'Ray of Sickness'].includes(name)) end(e);
      if (!e.targets.has(actor)) continue;
      if (name === 'Command') end(e);
      if (name === 'Sleep' && !e.asleep.has(actor)) {
        if (save(actor, 'Wisdom', e.spell.dc, wisdom)) remove(e, actor);
        else { e.asleep.add(actor); actor.prone = true; }
      }
      if (name === 'Hideous Laughter' && save(actor, 'Wisdom', e.spell.dc, wisdom)) remove(e, actor);
    }
  }
  function consumeBolt(target: Participant) {
    for (const e of effects) if (e.spell.name === 'Guiding Bolt' && e.targets.has(target)) end(e);
  }
  return { depart, fogBetween, flashes, effects, active, focus, stop, apply, start, finish, area, d4, save, damage, messages, duration,
    incapacitated, asleep, blinded, restrained, marked, transfer, consumeBolt, remove };
}
export type Effects = ReturnType<typeof spellEffects>;
