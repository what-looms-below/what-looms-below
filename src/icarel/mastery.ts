import type { Participant } from './battle.ts';
import type { Weapon } from './equipment.ts';

export function lightAttacks(first: Weapon, weapons: Weapon[], style: boolean) {
  if (!first.light || first.spell || first.extra) return [];
  return weapons.filter(other => other.light && (other.name !== first.name || (other.quantity ?? 1) > 1))
    .map((other): Weapon => ({
      ...other, extra: other.mastery === 'Nick' ? 'Nick' : 'Off-hand',
      damageBonus: style ? other.damageBonus : Math.min(0, other.damageBonus),
    }));
}

export function cleaveWeapon(weapon: Weapon): Weapon {
  return { ...weapon, spell: undefined, extra: 'Cleave', damageBonus: Math.min(0, weapon.damageBonus) };
}

// Each attacker owns its own expiry, even when two heroes affect the same crab.
export function masteryEffects() {
  const sap = new Map<Participant, Set<Participant>>();
  const slow = new Map<Participant, Set<Participant>>();
  const vex = new Map<Participant, Map<Participant, number>>();
  const turns = new Map<Participant, number>();

  function apply(effect: typeof sap, actor: Participant, target: Participant) {
    const sources = effect.get(target) ?? new Set<Participant>();
    sources.add(actor);
    effect.set(target, sources);
  }

  function start(actor: Participant) {
    turns.set(actor, (turns.get(actor) ?? 0) + 1);
    for (const effect of [sap, slow]) {
      for (const [target, sources] of effect) {
        sources.delete(actor);
        for (const source of sources) if (!source.hp) sources.delete(source);
        if (!sources.size) effect.delete(target);
      }
    }
  }

  function end(actor: Participant) {
    for (const [target, expiry] of vex.get(actor) ?? []) {
      if (expiry <= (turns.get(actor) ?? 0)) vex.get(actor)?.delete(target);
    }
  }

  function mark(actor: Participant, target: Participant) {
    const targets = vex.get(actor) ?? new Map<Participant, number>();
    targets.set(target, (turns.get(actor) ?? 0) + 1);
    vex.set(actor, targets);
  }

  return {
    start, end, mark,
    sap: (actor: Participant, target: Participant) => apply(sap, actor, target),
    slow: (actor: Participant, target: Participant) => apply(slow, actor, target),
    sapped: (actor: Participant) => sap.has(actor),
    slowed: (actor: Participant) => slow.has(actor),
    vexed: (actor: Participant, target: Participant) => vex.get(actor)?.has(target) ?? false,
    consume(actor: Participant, target: Participant) {
      sap.delete(actor);
      vex.get(actor)?.delete(target);
    },
  };
}
