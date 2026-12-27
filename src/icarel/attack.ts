import type { Weapon } from './equipment.ts';

export type Roll = (sides: number) => number;
export const rollDie: Roll = sides => 1 + Math.floor(Math.random() * sides);

export function resolveAttack(weapon: Weapon, ac: number, disadvantage: boolean, roll: Roll) {
  const checks = [roll(20)];
  if (disadvantage) checks.push(roll(20));
  const die = Math.min(...checks);
  const total = die + weapon.attackBonus;
  const critical = die === 20;
  const hit = critical || (die !== 1 && total >= ac);
  if (!hit) return { die, total, hit, critical, damage: 0 };

  const count = weapon.dice * (critical ? 2 : 1);
  function damageRoll() {
    const dice = Array.from({ length: count }, () => Math.max(weapon.greatWeapon ? 3 : 1, roll(weapon.sides)));
    return dice.reduce((a, b) => a + b, 0);
  }
  const first = damageRoll();
  const best = weapon.savage ? Math.max(first, damageRoll()) : first;
  const damage = Math.max(0, best + weapon.damageBonus);
  return { die, total, hit, critical, damage };
}
