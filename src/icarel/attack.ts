import type { Weapon } from './equipment.ts';

export type Roll = (sides: number) => number;
export const rollDie: Roll = sides => 1 + Math.floor(Math.random() * sides);

export function resolveAttack(weapon: Weapon, ac: number, disadvantage: boolean, roll: Roll, advantage = false, criticalOnHit = false) {
  const checks = [roll(20)];
  if (disadvantage !== advantage) checks.push(roll(20));
  const die = advantage ? Math.max(...checks) : Math.min(...checks);
  const total = die + weapon.attackBonus;
  const hit = die === 20 || (die !== 1 && total >= ac);
  const critical = hit && (die === 20 || criticalOnHit);
  if (!hit) return { die, total, hit, critical, checks, damage: 0 };

  const count = weapon.dice * (critical ? 2 : 1);
  function damageRoll() {
    const dice = Array.from({ length: count }, () => Math.max(weapon.greatWeapon ? 3 : 1, roll(weapon.sides)));
    if (weapon.spell?.name === 'Sorcerous Burst') {
      for (const value of dice) {
        if (value === 8 && dice.length - count < weapon.spell.modifier) dice.push(roll(8));
      }
    }
    return dice.reduce((a, b) => a + b, 0);
  }
  const first = damageRoll();
  const best = weapon.savage ? Math.max(first, damageRoll()) : first;
  const damage = Math.max(0, best + weapon.damageBonus);
  return { die, total, hit, critical, checks, damage };
}
