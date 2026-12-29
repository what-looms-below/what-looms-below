import type { Battle } from './battle.ts';

type AttackResult = NonNullable<ReturnType<Battle['attack']>>;

export function attackEntry<T>(attacker: T, target: T, result: AttackResult): (T | string)[] {
  const entry = describeAttack(attacker, target, result);
  if (result.assisted) entry.unshift('Help · ');
  if (result.extra) entry.unshift(result.extra + ' · ');
  if (result.effect) entry.push(' ' + result.effect);
  if (result.casualty === 'dead') entry.push(' ', target, ' dies.');
  else if (result.casualty === 'dying') entry.push(' ', target, ' falls unconscious.');
  else if (result.casualty === 'failure') entry.push(' ', target, ' suffers a death save failure.');
  else if (result.knockedOut && result.damage) entry.push(' ', target, ' was knocked out.');
  return entry;
}

function describeAttack<T>(attacker: T, target: T, result: AttackResult): (T | string)[] {
  const protection = result.cover ? ' (cover +' + result.cover + ')' : '';
  if (result.maneuver) {
    const effect = result.maneuver === 'Grapple' ? ' grapples ' :
      result.maneuver === 'Knock Prone' ? ' knocks down ' : ' pushes back ';
    const save = ' (Dexterity save ' + result.total + ' vs DC ' + result.dc + ').';
    return result.hit ? [attacker, effect, target, save] : [target, ' resists ', attacker, '’s ', result.maneuver, save];
  }
  const roll = result.checks.length > 1
    ? ` with ${result.advantage ? 'advantage' : 'disadvantage'} (${result.checks.join(' and ')}, kept ${result.die}) for a total of ${result.total}`
    : ' and rolled a ' + result.total;
  if (result.spell) {
    const { name, damage, save, dc } = result.spell;
    const spell = name === 'True Strike' ? name + ' with ' + result.weapon : name;
    const parts = [attacker, ' cast ' + spell + ' on ', target];
    const advantage = result.checks.length > 1 ? ` with advantage (${result.checks.join(' and ')}, kept ${result.die})` : '';
    if (result.autoFailed) parts.push('. Automatically fails the Dexterity save. ');
    else if (save) parts.push(`. ${save} save${advantage} ${result.total}${protection} vs DC ${dc}. `);
    else parts.push(roll + protection + '. ');
    if (!result.hit) return [...parts, save ? 'Saved!' : 'It missed!'];
    if (result.critical) parts.push('Critical hit! ');
    parts.push(`${result.damage} ${damage} damage.`);
    return parts;
  }
  const weapon = result.weapon.toLowerCase();
  const article = /^[aeiou]/.test(weapon) ? 'an' : 'a';
  const opening = [attacker, ' attacked ', target, ` with ${article} ${weapon}${roll}${protection}. `];
  if (!result.hit) return [...opening, 'It missed!'];

  const damage = result.damage === 0 ? 'no damage' : `${result.damage} damage`;
  const hit = result.critical ? `Critical hit! The attack dealt ${damage}.` :
    result.damage === 0 ? 'It hit but dealt no damage.' : `It hit for ${damage}.`;
  return [...opening, hit];
}
