import type { Battle } from './battle.ts';

type AttackResult = NonNullable<ReturnType<Battle['attack']>>;

export function attackEntry(attacker: string, target: string, result: AttackResult) {
  const weapon = result.weapon.toLowerCase();
  const article = /^[aeiou]/.test(weapon) ? 'an' : 'a';
  const opening = `${attacker} attacked ${target} with ${article} ${weapon} and rolled a ${result.total}.`;
  if (!result.hit) return opening + ' It missed!';

  const damage = result.damage === 0 ? 'no damage' : `${result.damage} damage`;
  const hit = result.critical ? `Critical hit! The attack dealt ${damage}.` :
    result.damage === 0 ? 'It hit but dealt no damage.' : `It hit for ${damage}.`;
  return opening + ' ' + hit + (result.knockedOut ? ` ${target} was knocked out.` : '');
}
