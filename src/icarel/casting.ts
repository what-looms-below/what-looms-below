import type { Hero, Participant } from './battle.ts';
import { deathState } from './death.ts';
import type { Roll } from './attack.ts';
import type { Spell } from './level-one.ts';
import { gap, inArea, type Effects } from './spell-effects.ts';

export interface CastContext {
  order: Participant[];
  roll: Roll;
  effects: Effects;
  round: number;
  bonus: (actor: Participant, ability: string) => number;
  cover: (a: Participant, b: Participant) => number | 'total';
  dodge: (actor: Participant) => boolean;
  attack: (target: Participant, range: number) => { advantage: boolean; disadvantage: boolean };
  hurt: (target: Participant, damage: number, critical?: boolean) => unknown;
  push: (target: Participant, feet: number) => void;
}

export function affected(order: Participant[], caster: Hero, spell: Spell, target: Participant, cover: CastContext['cover']) {
  return order.filter(other => inArea(spell.name, caster.position, target.position, other.position) &&
    cover(['Thunderwave', 'Color Spray', 'Burning Hands'].includes(spell.name) ? caster : target, other) !== 'total');
}

export function resolveSpell(ctx: CastContext, caster: Hero, spell: Spell, chosen: Participant[], element: string) {
  const { order, roll, effects, cover, bonus, round } = ctx;
  const { name, dc } = spell;
  const target = chosen[0];
  const center = { ...target.position };
  const group = affected(order, caster, spell, target, cover);
  const applied: Participant[] = [];
  const flashes = new Set([...group, ...chosen]);
  const log = effects.messages;
  const dice = (n: number, sides: number) => Array.from({ length: n }, () => roll(sides));
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  function saves(actor: Participant, ability: string) {
    if ((!actor.hp || effects.asleep(actor)) && ['Strength', 'Dexterity'].includes(ability)) return false;
    const protection = cover(caster, actor);
    const dex = ability === 'Dexterity';
    return effects.save(actor, ability, dc, bonus(actor, ability) + (dex && protection !== 'total' ? protection : 0),
      dex && ctx.dodge(actor), dex && effects.restrained(actor));
  }
  function damage(actor: Participant, amount: number, type: string, crit = false) {
    const casualty = ctx.hurt(actor, amount, crit);
    const outcome = casualty === 'dead' ? ' dies.' : casualty === 'failure' ? ' suffers a death save failure.' :
      casualty === 'dying' ? ' falls unconscious.' : ' is knocked out.';
    log.push([actor, ' takes ' + amount + ' ' + type + ' damage.', ...(!actor.hp && amount ? [' ', actor, outcome] : [])]);
  }
  function attack(actor: Participant, count: number, sides: number, type: string) {
    const mode = ctx.attack(actor, spell.range);
    effects.consumeBolt(actor);
    const values = dice(mode.advantage || mode.disadvantage ? 2 : 1, 20);
    const die = mode.disadvantage ? Math.min(...values) : Math.max(...values);
    const total = die + spell.attack + effects.d4(caster);
    const protection = cover(caster, actor);
    const hit = die === 20 || (die !== 1 && protection !== 'total' && total >= actor.armorClass + protection);
    log.push([caster, ' rolls ' + total + (mode.advantage ? ' with advantage' : mode.disadvantage ? ' with disadvantage' : '') +
      (hit ? ' and hits ' : ' and misses '), actor, '.']);
    if (!hit) return [];
    const critical = die === 20 || (effects.asleep(actor) && gap(caster.position, actor.position) === 1);
    if (critical) log.push(['Critical hit!']);
    const rolls = dice(count * (critical ? 2 : 1), sides);
    const extra = effects.marked(caster, actor) ? sum(dice(critical ? 2 : 1, 6)) : 0;
    damage(actor, sum(rolls) + extra, type, critical);
    return rolls;
  }

  if (spell.concentration && !effects.transfer(caster, spell)) effects.stop(caster);
  switch (name) {
    case 'Cure Wounds': case 'Healing Word': {
      const healed = Math.min(target.maxHp - target.hp, Math.max(0, sum(dice(2, name === 'Cure Wounds' ? 8 : 4)) + spell.modifier));
      target.hp += healed;
      if ('death' in target && healed) target.death = deathState();
      log.push([target, ' regains ' + healed + ' HP.']);
      break;
    }
    case 'False Life':
      caster.tempHp = Math.max(caster.tempHp ?? 0, sum(dice(2, 4)) + 4);
      log.push([caster, ' has ' + caster.tempHp + ' temporary HP.']);
      break;
    case 'Bane': applied.push(...chosen.filter(actor => !saves(actor, 'Charisma'))); break;
    case 'Magic Missile':
      for (const actor of new Set(chosen)) {
        const count = chosen.filter(t => t === actor).length;
        damage(actor, sum(dice(count, 4)) + count, 'force');
      }
      break;
    case 'Guiding Bolt': case 'Ray of Sickness': {
      const bolt = name === 'Guiding Bolt';
      if (attack(target, bolt ? 4 : 2, bolt ? 6 : 8, bolt ? 'radiant' : 'poison').length && target.hp) applied.push(target);
      break;
    }
    case 'Chromatic Orb': {
      const rolls = attack(target, 3, 8, element);
      const next = order.find(other => other !== target && !('stats' in other) && gap(other.position, center) <= 6 &&
        cover(target, other) !== 'total');
      if (new Set(rolls).size < rolls.length && next) {
        flashes.add(next);
        attack(next, 3, 8, element);
      }
      break;
    }
    case 'Ice Knife': {
      attack(target, 1, 10, 'piercing');
      const amount = sum(dice(2, 6));
      for (const actor of group) if (order.includes(actor) && !saves(actor, 'Dexterity')) damage(actor, amount, 'cold');
      break;
    }
    case 'Inflict Wounds': case 'Burning Hands': case 'Thunderwave': case 'Dissonant Whispers': {
      const [count, sides, type, ability] = name === 'Thunderwave' ? [2, 8, 'thunder', 'Constitution'] as const :
        name === 'Inflict Wounds' ? [2, 10, 'necrotic', 'Constitution'] as const :
        name === 'Burning Hands' ? [3, 6, 'fire', 'Dexterity'] as const : [3, 6, 'psychic', 'Wisdom'] as const;
      const amount = sum(dice(count, sides));
      for (const actor of group) {
        const saved = saves(actor, ability);
        damage(actor, saved ? Math.floor(amount / 2) : amount, type);
        if (!saved && actor.hp && name === 'Thunderwave') ctx.push(actor, 10);
        if (!saved && actor.hp && name === 'Dissonant Whispers' && actor.reactionReady) {
          actor.reactionReady = false;
          ctx.push(actor, actor.speed);
        }
      }
      break;
    }
    case 'Fog Cloud': break;
    case 'Color Spray': case 'Entangle': case 'Faerie Fire': case 'Grease': case 'Sleep':
    case 'Hideous Laughter': case 'Command': case 'Animal Friendship': {
      const ability = name === 'Color Spray' ? 'Constitution' : name === 'Entangle' ? 'Strength' :
        name === 'Faerie Fire' || name === 'Grease' ? 'Dexterity' : 'Wisdom';
      for (const actor of group) {
        if (!actor.hp || (name === 'Entangle' && actor === caster) || saves(actor, ability)) continue;
        if (name === 'Grease' || name === 'Hideous Laughter') actor.prone = true;
        if (name !== 'Grease') applied.push(actor);
      }
      break;
    }
    default: applied.push(...chosen);
  }
  effects.apply(caster, spell, applied, center, round);
  caster.hiddenDC = undefined;
  return [...flashes];
}
