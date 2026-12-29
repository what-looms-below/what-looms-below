import type { Weapon } from './equipment.ts';
import type { Point } from './map.ts';
import type { Roll } from './attack.ts';

export type Maneuver = NonNullable<Weapon['maneuver']>;

export function maneuvers(dc: number, holding: boolean): Weapon[] {
  const choices: Maneuver[] = ['Shove 5 ft', 'Knock Prone'];
  if (!holding) choices.push('Grapple');
  return choices.map(maneuver => ({
    name: maneuver, maneuver, attackBonus: dc, damageBonus: 0, dice: 0, sides: 1,
  }));
}

export function pushedPosition(from: Point, target: Point) {
  return { x: 2 * target.x - from.x, y: 2 * target.y - from.y };
}

// Coconut crabs have neither Athletics nor Acrobatics proficiency. They use
// their better modifier for both the initial save and the escape check.
export function resist(dc: number, strength: number, dexterity: number, dodge: boolean, roll: Roll) {
  const dex = dexterity >= strength;
  const checks = [roll(20)];
  if (dex && dodge) checks.push(roll(20));
  const die = Math.max(...checks);
  const total = die + Math.max(strength, dexterity);
  return { die, checks, total, dc, dex, resisted: total >= dc };
}
