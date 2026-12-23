import { invocationDescriptions } from './class-choices.ts';
import { skillGuide } from './class-guide.ts';
import { backgroundGuide } from './background-guide.ts';
import { spellGuides } from './spell-guide.ts';

type Note = [flavor: string, effect: string];

const styles: Record<string, Note> = {
  Archery: ['You learned to aim between the rise and fall of the deck.', 'Add +2 to attack rolls with ranged weapons such as bows and crossbows. Damage stays the same.'],
  Defense: ['You turn your shoulder just enough for the blow to glance off a plate.', 'Gain +1 Armor Class while wearing light, medium or heavy armor. Chain mail, for example, gives you AC 17 instead of 16.'],
  'Great Weapon Fighting': ['Even the short end of your swing carries weight.', 'When attacking with both hands on a Two-Handed or Versatile melee weapon, you can count each damage die showing 1 or 2 as a 3.'],
  'Two-Weapon Fighting': ['The first blade draws the guard. The second slips past it.', 'Add your ability modifier to the damage of the extra attack granted by the Light property if you aren’t already adding it.'],
};
export const fightingStyles = Object.keys(styles);

const orders: Record<string, Note> = {
  Warden: ['When axes reach the grove, you stand between the blades and the trees.', 'Gain proficiency with martial weapons and training in medium armor. You still choose two Druid cantrips.'],
  Magician: ['Even the veins of a leaf hold a lesson in magic.', 'Choose a third Druid cantrip. Add your Wisdom modifier (minimum +1) to Intelligence checks using Arcana or Nature.'],
  Protector: ['You keep watch at the shrine while the faithful sleep.', 'Gain proficiency with martial weapons and training in heavy armor. You still choose three Cleric cantrips.'],
  Thaumaturge: ['You learned the meaning of the old miracles by tracing each rune in the shrine.', 'Choose a fourth Cleric cantrip. Add your Wisdom modifier (minimum +1) to Intelligence checks using Arcana or Religion.'],
};

const bargains: Record<string, string> = {
  'Armor of Shadows': 'A second skin of shadow turns aside an unexpected blade.',
  'Eldritch Mind': 'When pain scatters your thoughts, a voice from beyond holds the spell together.',
  'Pact of the Blade': 'The weapon in your hand feels as familiar as your own name.',
  'Pact of the Chain': 'Somewhere just out of sight, a small pair of eyes opens at your call.',
  'Pact of the Tome': 'A book opens to a page that was blank when you went to sleep.',
};

const masteryEffects = {
  Cleave: ['The swing carries through to a second foe.', 'Once per turn after a melee hit, attack another creature within 1 square of the first and within your reach. On a hit, omit your ability modifier from the damage unless it is negative.'],
  Graze: ['Even a glancing pass draws blood.', 'When you miss, you can still deal the weapon’s damage type equal to the ability modifier used for the attack. This damage cannot be increased.'],
  Nick: ['Two quick cuts fit into the time most fighters need for one.', 'Once per turn, make the extra attack from the Light property during your Attack action instead of spending a bonus action. You still need two different Light weapons.'],
  Push: ['A well-placed blow sends your foe stumbling back.', 'When you hit a Large or smaller creature, you can push it up to 2 squares straight away from you.'],
  Sap: ['The impact leaves your opponent struggling to steady their aim.', 'On a hit, the target has disadvantage on its next attack roll before the start of your next turn.'],
  Slow: ['You strike where it will shorten a stride.', 'When you hit and deal damage, you can reduce the target’s speed by 2 squares until the start of your next turn. Repeated uses of Slow do not stack.'],
  Topple: ['You catch your foe just as their weight shifts.', 'On a hit you can force a Constitution save. On failure the target falls prone. At level 1 the save DC is 10 plus the ability modifier used for the attack.'],
  Vex: ['Your first strike leaves an opening for the next.', 'After you hit and deal damage, you have advantage on your next attack against the same creature before the end of your next turn.'],
};

// Mastery is tied to weapon type, independent of the class learning it.
export const weaponMasteries: Record<string, keyof typeof masteryEffects> = {
  Club: 'Slow', Dagger: 'Nick', Greatclub: 'Push', Handaxe: 'Vex', Javelin: 'Slow',
  'Light Hammer': 'Nick', Mace: 'Sap', Quarterstaff: 'Topple', Sickle: 'Nick', Spear: 'Sap',
  Dart: 'Vex', 'Light Crossbow': 'Slow', Shortbow: 'Vex', Sling: 'Slow',
  Battleaxe: 'Topple', Flail: 'Sap', Glaive: 'Graze', Greataxe: 'Cleave', Greatsword: 'Graze',
  Halberd: 'Cleave', Lance: 'Topple', Longsword: 'Sap', Maul: 'Topple', Morningstar: 'Sap',
  Pike: 'Push', Rapier: 'Vex', Scimitar: 'Nick', Shortsword: 'Vex', Trident: 'Topple',
  'War Pick': 'Sap', Warhammer: 'Push', Whip: 'Slow', Blowgun: 'Vex', 'Hand Crossbow': 'Vex',
  'Heavy Crossbow': 'Push', Longbow: 'Slow', Musket: 'Slow', Pistol: 'Vex',
};

const rareTongues: Record<string, string> = {
  Abyssal: 'You learned the names demons whisper when they think no mortal can hear.',
  Celestial: 'A weathered inscription above a shrine door taught you the first words of the heavens.',
  'Deep Speech': 'You recognize the strange cadence of voices from far beyond the familiar world.',
  Infernal: 'You can finally read the fine print in a devil’s contract.',
  Primordial: 'You hear a familiar rhythm in the speech of elementals.',
  Sylvan: 'You can follow the laughter and riddles of the fey.',
  Undercommon: 'In markets far below Tewse, you know how to ask the price.',
};

export function levelGuide(field: string, value: string): Note {
  if (field.startsWith('mastery')) {
    const property = weaponMasteries[value];
    if (!property) return ['Which weapon did you practice with until it felt like part of your arm?', 'Choose a weapon to see its mastery property. Training does not add the weapon to your pack.'];
    const [story, effect] = masteryEffects[property];
    return [story, `${property} · ${effect}`];
  }
  if (field === 'fightingStyle') return styles[value] ?? ['How do you fight when the first blow falls?', 'Choose one style to see which attacks or armor it benefits.'];
  if (field === 'order' || field === 'divineOrder') return orders[value] ?? ['How do you serve?', 'Choose martial training or additional magic.'];
  if (field === 'invocation') return value ? [bargains[value], invocationDescriptions[value]]
    : ['What did your patron offer in exchange?', 'Choose one gift. Pact of the Tome also opens five spell choices below.'];
  if (field === 'rogueLanguage') {
    if (!value) return ['Whose secrets did you learn to overhear?', 'Besides Thieves’ Cant, learn one language different from your two Origin choices.'];
    return rareTongues[value] ? [rareTongues[value], `Learn ${value} in addition to Thieves’ Cant. You can understand and converse with other ${value} speakers.`]
      : backgroundGuide('language', value);
  }
  if (field.startsWith('expertise')) {
    if (!value) return ['Which skill became second nature on the streets of Tewse?', 'Choose a skill you are already proficient in. Expertise doubles its proficiency bonus.'];
    const [story, rule] = skillGuide(value, 4);
    return [story, 'Expertise doubles your proficiency bonus from +2 to +4. ' + rule];
  }
  if (value) return spellGuides[value];
  if (field.includes('Cantrip')) return ['Which small magic comes as easily as breathing?', 'Choose a cantrip to see its effect. Casting it costs no spell slot.'];
  if (field.startsWith('tomeRitual')) return ['What rite did your patron write in the margins?', 'Choose a new ritual. Ritual casting adds 10 minutes to the casting time and costs no slot.'];
  if (field.startsWith('spellbook')) return ['Which spell did you copy into these pages?', 'Record a level 1 spell here. Choose four of your six entries to prepare below.'];
  return ['Which spell will you keep ready on the road?', 'Choose a level 1 spell to see what it does. Preparing a spell does not spend a slot.'];
}
