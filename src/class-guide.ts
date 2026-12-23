import { classes, type Ability, type CharacterClass } from './rules.ts';

type SkillGuide = [ability: Ability, flavor: string, use: string];

const skillGuides: Record<string, SkillGuide> = {
  Acrobatics: ['Dexterity', 'The pier pitches underfoot. You keep walking without spilling a drop.', 'keep your balance on slick or unstable ground and perform acrobatic stunts'],
  'Animal Handling': ['Wisdom', 'The ferry horse stops trembling at the sound of your voice.', 'calm an animal, read its intentions or control a mount'],
  Arcana: ['Intelligence', 'You recognize the ward on the hatch before anyone touches it.', 'recall lore about spells, magical symbols and other planes'],
  Athletics: ['Strength', 'One hand on the mooring rope, you haul yourself clear of the surf.', 'climb a difficult surface, jump a gap or swim against a current'],
  Deception: ['Charisma', 'By the time the harbor guard asks for papers, you’ve already sold him the story.', 'pass off a lie, hide your intentions or maintain a disguise'],
  History: ['Intelligence', 'You know whose banner once flew over the ruined fort on Tewse.', 'recall past events, old disputes and the people behind them'],
  Insight: ['Wisdom', 'The captain says the crossing is safe. His eyes keep drifting to the lifeboat.', 'read someone’s mood, motives or sincerity'],
  Intimidation: ['Charisma', 'You set a broken padlock on the table. The smuggler starts talking.', 'influence someone through threats or a show of force'],
  Investigation: ['Intelligence', 'A clean arc in the dust tells you which bookcase swings open.', 'piece clues together, find a hidden mechanism or deduce how it works'],
  Medicine: ['Wisdom', 'You kneel beside a fallen sailor and find a faint pulse.', 'diagnose an illness or stabilize a dying creature with a DC 10 check'],
  Nature: ['Intelligence', 'You know which bright berries on Tewse belong in a pie and which belong in a poisoner’s pouch.', 'recall facts about plants, animals, terrain and weather'],
  Perception: ['Wisdom', 'Between two waves, you hear a boot scrape against stone.', 'spot hidden dangers, hear movement or notice a distant detail'],
  Performance: ['Charisma', 'Even the dice stop rattling when you begin the last verse.', 'hold an audience’s attention with music, acting, dance or storytelling'],
  Persuasion: ['Charisma', 'A few careful words earn your party passage on the last ferry.', 'win cooperation through reason, tact or good faith'],
  Religion: ['Intelligence', 'You recognize the sea-worn carving and remember the offering it calls for.', 'recall sacred rites, divine symbols and religious traditions'],
  'Sleight of Hand': ['Dexterity', 'A key leaves the jailer’s belt as you brush past.', 'palm an object, pick a pocket or conceal a small item'],
  Stealth: ['Dexterity', 'You time each footstep to the crash of breakers below the cliff.', 'hide from sight or move without being heard'],
  Survival: ['Wisdom', 'A trail of crushed ferns leads you back to camp before the fog closes in.', 'follow tracks, find food or navigate the wilderness'],
};

export function skillsForAbility(ability: Ability): string[] {
  return Object.keys(skillGuides).filter(name => skillGuides[name][0] === ability);
}

export function skillGuide(name: string, bonus = 2): [string, string] {
  if (!Object.hasOwn(skillGuides, name)) return [
    'What did your training teach you to do under pressure?',
    'Choose a skill to see when you can use it and which ability usually applies.',
  ];
  const [ability, story, use] = skillGuides[name];
  return [story, `At level 1, add +${bonus} to ${ability} (${name}) checks to ${use}.`];
}

type GearGuide = [title: string, flavor: string, effect: string];

const kits: Record<CharacterClass, GearGuide> = {
  Barbarian: ['Axe and handaxes', 'Four short handles ride at your belt. The long one rests on your shoulder.', 'The greataxe deals 1d12 slashing damage. Throw a handaxe for 1d6. Without armor, your Armor Class (AC) is 10 + your Dexterity and Constitution modifiers.'],
  Bard: ['Traveling performer', 'The case is scuffed from a hundred nights playing the taverns of Tewse.', 'Leather armor gives AC 11 + your Dexterity modifier. Use the instrument as a Bard spellcasting focus and the daggers for melee or thrown attacks.'],
  Cleric: ['Shrine guardian', 'Your holy symbol hangs where the faithful can see it above the shield.', 'The chain shirt and shield give AC 15 + your Dexterity modifier (maximum +2). The mace deals 1d6 bludgeoning damage. The holy symbol serves as a Cleric spellcasting focus.'],
  Druid: ['Staff and shield', 'Salt has bleached the wood of your staff, but the buds still open each spring.', 'Leather armor and shield give AC 13 + your Dexterity modifier. Your quarterstaff doubles as a Druid spellcasting focus. The kit supplies tools for herbalism.'],
  Fighter: ['Heavy infantry', 'The weight of a mail shirt feels as familiar as the grip of your sword.', 'Chain mail gives AC 16 and disadvantage on Stealth checks. Below Strength 13 it reduces speed by 2 squares. The two-handed greatsword deals 2d6 slashing damage. Throw javelins to reach distant foes.'],
  Monk: ['Wayfarer’s kit', 'You can carry everything you own over one shoulder and still have both hands free.', 'The spear and daggers work with Martial Arts. Without armor or a shield your AC is 10 + your Dexterity and Wisdom modifiers. You receive your chosen tool or instrument.'],
  Paladin: ['Oathkeeper’s arms', 'Your shield still bears the mark of the day you took up service.', 'Chain mail and shield give AC 18. Chain mail imposes disadvantage on Stealth checks and costs 2 squares of speed below Strength 13. Wield the longsword one-handed for 1d8 slashing damage.'],
  Ranger: ['Trail hunter', 'Your bow is strung and the first arrow sits loose in the quiver.', 'Studded leather gives AC 12 + your Dexterity modifier. The longbow deals 1d8 piercing damage. Both light blades can use Dexterity in melee. The Druidic Focus works for Ranger spells.'],
  Rogue: ['Burglar’s kit', 'A roll of fine steel picks tucks neatly into the lining of your coat.', 'Leather armor gives AC 11 + your Dexterity modifier. Your blades and shortbow qualify for Sneak Attack when its conditions are met. Thieves’ Tools let you attempt to open locks and disarm traps.'],
  Sorcerer: ['Crystal focus', 'The crystal warms in your palm whenever a spell rises to your lips.', 'Use the crystal as a Sorcerer spellcasting focus. The spear and daggers can be thrown. Without armor or a protective spell, your AC is 10 + your Dexterity modifier.'],
  Warlock: ['Occult scholar', 'A dark orb rests between the pages of a book you never remember buying.', 'Leather armor gives AC 11 + your Dexterity modifier. The orb serves as a Warlock spellcasting focus. The sickle and daggers give you melee options.'],
  Wizard: ['Apprentice’s spellbook', 'Six spells fill the first pages. The rest are waiting for you.', 'The quarterstaff serves as a Wizard spellcasting focus and a melee weapon. Your spellbook holds your six starting spells. The robe provides no armor bonus.'],
};

const archer: GearGuide = ['Mobile archer', 'You learned to loose an arrow from a rocking deck and draw steel before boarding.', 'Studded leather gives AC 12 + your Dexterity modifier without a Stealth penalty. The longbow deals 1d8 piercing damage. Both light blades can use Dexterity in melee.'];

export function equipmentGuide(job: CharacterClass, index: number): GearGuide {
  const options = classes[job].equipment;
  if (index === options.length - 1) return [
    'Gold only', 'You leave the quartermaster with a heavy purse and an empty pack.',
    `Take ${options[index]} in place of the class equipment package. You keep your background benefits. The creator records the gold but has no equipment shop yet.`,
  ];
  return job === 'Fighter' && index === 1 ? archer : kits[job];
}
