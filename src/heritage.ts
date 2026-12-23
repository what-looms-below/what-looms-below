import { lineageTraits, type Species } from './rules.ts';

export const lineages: Partial<Record<Species, string[]>> = {
  Dragonborn: ['Black (Acid)', 'Blue (Lightning)', 'Brass (Fire)', 'Bronze (Lightning)', 'Copper (Acid)', 'Gold (Fire)', 'Green (Poison)', 'Red (Fire)', 'Silver (Cold)', 'White (Cold)'],
  Elf: ['Drow', 'High Elf', 'Wood Elf'],
  Gnome: ['Forest Gnome', 'Rock Gnome'],
  Goliath: ['Cloud’s Jaunt', 'Fire’s Burn', 'Frost’s Chill', 'Hill’s Tumble', 'Stone’s Endurance', 'Storm’s Thunder'],
  Tiefling: ['Abyssal', 'Chthonic', 'Infernal'],
};

const memories: Record<string, string> = {
  Drow: 'Deep beneath Tewse, you learned to lead friends through the dark with a handful of floating lights.',
  'High Elf': 'The first thing you read each morning was a spell. By breakfast it was yours.',
  'Wood Elf': 'As a child you raced the wind through the pines and coaxed buds open with a word.',
  'Forest Gnome': 'The first gossip you ever heard came from a pair of sparrows.',
  'Rock Gnome': 'The toys you built from scraps could march, whistle and light a candle.',
  'Cloud’s Jaunt': 'You remember stepping into a bank of fog and out on the other side of a ravine.',
  'Fire’s Burn': 'The heat of a giant’s forge travels down your arm as you strike.',
  'Frost’s Chill': 'Frost spreads from your blow and stiffens your foe’s limbs.',
  'Hill’s Tumble': 'Your blows carry the weight of a landslide.',
  'Stone’s Endurance': 'For a heartbeat your skin holds as firm as granite.',
  'Storm’s Thunder': 'When you are struck, the sky strikes back.',
  Abyssal: 'A green mist gathers on your lips when you speak in anger.',
  Chthonic: 'A graveyard chill lingers in your fingertips.',
  Infernal: 'Sparks leap from your hands like embers from a hearth.',
};

export function lineageGuide(species: Species, choice: string): [string, string] {
  if (!lineages[species]?.includes(choice)) {
    if (species === 'Dragonborn') return ['Your scales carry the mark of an ancient dragon.', 'Choose the damage type for both your breath weapon and your resistance.'];
    if (species === 'Goliath') return ['Which giant’s gift runs in your family?', 'Choose a power you can use twice per long rest at level 1.'];
    return ['Which traditions did your kin pass down on Tewse?', 'Choose a lineage to see its magic and other benefits here.'];
  }
  if (species === 'Dragonborn') {
    const [color, element] = choice.slice(0, -1).split(' (');
    return [`A ${color.toLowerCase()} dragon’s power stirs beneath your scales.`,
      `Take half ${element.toLowerCase()} damage. Twice per long rest, breathe a 3-square cone or 6-square line for 1d10 ${element.toLowerCase()} damage. A Dexterity save against 10 + your Constitution modifier halves the damage.`];
  }
  const effect = lineageTraits[choice].replace(/(\d+) ft\./g, (_, feet) => `${Number(feet) / 5} squares`);
  return [memories[choice], species === 'Goliath' ? `${effect} Use twice per long rest at level 1.` : effect];
}

export function speciesSize(species: Species) {
  return species === 'Gnome' || species === 'Halfling' ? 'Small' : 'Medium';
}
