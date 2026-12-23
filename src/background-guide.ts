import { spellGuides } from './spell-guide.ts';

import type { Background } from './rules.ts';

type Note = [flavor: string, effect: string];

export const backgroundKits: Record<Background, [string, ...Note]> = {
  Soldier: ['Patrol gear', 'You still pack for the night watch, right down to the game that kept you awake.',
    'Use the spear in melee or throw it. The shortbow has 20 arrows. Spend one of the Healer’s Kit’s 10 uses to stabilize a dying creature without a Medicine check. You receive your chosen gaming set.'],
  Criminal: ['Break-in tools', 'A bent crowbar and a roll of picks have opened more doors than a letter of introduction.',
    'Thieves’ Tools let you pick locks and disarm traps. A crowbar gives advantage on Strength checks where you can use leverage. Each dagger deals 1d4 piercing damage and can be thrown.'],
  Acolyte: ['Shrine supplies', 'The prayer book still smells of lamp oil and the sea air of Tewse.',
    'Use the supplies and parchment to write or copy texts. A holy symbol can serve as a focus for Cleric or Paladin spells. The robe provides no armor bonus.'],
  Sage: ['Field scholar’s pack', 'A staff for the road, blank pages for discoveries and a book full of other people’s mistakes.',
    'The quarterstaff deals 1d6 bludgeoning damage one-handed or 1d8 two-handed. The supplies and parchment let you put your calligraphy training to use. The robe provides no armor bonus.'],
};

const tongues: Record<string, Note> = {
  'Common Sign Language': ['Across a noisy quay, a raised hand becomes a whole sentence.', 'Exchange messages without speaking. You need to see each other’s signs and share the language.'],
  Draconic: ['You learned the old words by tracing letters cut into a dragonborn ship’s keel.', 'Speak with Draconic speakers and read inscriptions written in Draconic.'],
  Dwarvish: ['A miner taught you the difference between “good stone” and “stand back.”', 'Talk to Dwarvish speakers and read their tunnel signs and craft marks.'],
  Elvish: ['You learned the names of the island’s trees in a song with a hundred verses.', 'Converse in Elvish and read Elvish songs, letters and records.'],
  Giant: ['The words you first heard echoing across a valley sound different up close.', 'Communicate with Giant speakers and read warnings written in Giant.'],
  Gnomish: ['The notes in the margins of a tide clock’s plans finally make sense.', 'Read Gnomish instructions and discuss them with Gnomish speakers.'],
  Goblin: ['A dockside bargain taught you to listen carefully to the last word of a price.', 'Negotiate directly with Goblin speakers and read messages in Goblin.'],
  Halfling: ['Your first lesson was a recipe. The second was a joke at the cook’s expense.', 'Follow conversations and read correspondence in Halfling.'],
  Orc: ['You learned the calls that carry across the tidal flats of Tewse.', 'Understand spoken orders and written messages in Orc and answer in kind.'],
};

const games: Record<string, string> = {
  'Dice Set': 'You learned to read the faces around the cup before looking at the dice.',
  'Dragonchess Set': 'Your first battlefield had three boards and a very patient opponent.',
  'Playing Cards': 'The corners of your favorite deck are soft from a hundred nights on watch.',
  'Three-Dragon Ante Set': 'You learned when to fold by losing a week’s pay to the same smiling corporal.',
};
export const gamingSets = Object.keys(games);

export function backgroundGuide(field: string, value: string): Note {
  if (field.startsWith('language')) return tongues[value] ?? [
    'Who taught you to speak their language on Tewse?', 'Choose a language to see how you might use it.'];
  if (field === 'gamingSet') return [
    games[value] ?? 'What did your company play between watches?',
    'Add +2 to checks using this game at level 1. You keep the proficiency even if you take gold instead of the set.',
  ];
  if (field === 'backgroundMagicAbility') {
    const source: Record<string, string> = {
      Intelligence: 'You remember every line of the text.',
      Wisdom: 'You sense the right moment to speak.',
      Charisma: 'Your conviction gives each word its force.',
    };
    return [source[value] ?? 'Does your magic come from study, intuition or conviction?',
      `Use your ${value || 'chosen ability'} modifier for these spells. At level 1, spell attacks use +2 plus that modifier and the save DC is 10 plus that modifier.`];
  }
  return spellGuides[value] ?? (field.includes('Cantrip')
    ? ['Which small magic became second nature?', 'Choose a cantrip you can cast at will without a spell slot.']
    : ['Which spell did you save for a moment of need?', 'Prepare a level 1 spell. Cast it once per long rest for free, or use spell slots.']);
}
