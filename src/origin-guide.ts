import { backgrounds, classes, originFeatDescription, speed, type Background, type CharacterClass, type Species } from './rules.ts';
import { classSpellcasting } from './class-choices.ts';

type Trait = [title: string, flavor: string, effect: string];
export interface Entry {
  lore: string;
  traits: Trait[];
  facts?: string;
}

function darkvision(squares: number, flavor: string): Trait {
  return ['Darkvision', flavor, `See up to ${squares} squares without light. Darkness looks dim and colorless, and dim light looks bright.`];
}

const peoples: Record<Species, Entry> = {
  Dragonborn: {
    lore: 'Sailors off Tewse can tell a dragonborn ship by the scorched rail where the crew lean out to salute the shore.',
    traits: [
      darkvision(12, 'Dragon eyes catch the faintest glint of scale.'),
      ['Draconic Ancestry', 'The color of an ancestor’s scales hints at the power in your lungs.', 'Choose a dragon ancestor. You take half damage from its element and breathe that same element.'],
      ['Breath Weapon', 'A deep breath brings the old fury rushing up.', 'Twice per long rest, replace an attack with a 3-square cone or 6-square line. Deal 1d10 damage, halved on a Dexterity save against 10 + your Constitution modifier.'],
    ],
  },
  Dwarf: {
    lore: 'Under the cliffs of Tewse, dwarven miners tap messages through the rock. On quiet nights you can hear them from the beach.',
    traits: [
      darkvision(24, 'After ages of mining deep underground, dwarves leave the lanterns to visitors.'),
      ['Poison Resistance', 'Bitter water and mineral fumes have left you hard to poison.', 'Take half poison damage and roll with advantage on saves to avoid or end the Poisoned condition.'],
      ['Dwarven Toughness', 'You grew up carrying stone before you could swing a pick.', 'Gain 1 extra maximum hit point now and 1 more each time you gain a level.'],
      ['Stonecunning', 'Bare rock carries a footfall as clearly as a bell.', 'Twice per long rest, use a bonus action to sense vibrations within 12 squares for 10 minutes while touching stone. You can locate creatures moving on the same surface.'],
    ],
  },
  Elf: {
    lore: 'Elves on Tewse give directions by trees that vanished generations ago. Their grandchildren still know the way.',
    traits: [
      darkvision(12, 'Moonless paths are as familiar as the midday road.'),
      ['Fey Ancestry', 'You know the sweet pull of a borrowed thought.', 'Roll with advantage on saves to avoid or end being Charmed.'],
      ['Keen Senses', 'A snapped twig, a held breath, a glance away. Little escapes you.', 'Gain proficiency in Insight, Perception or Survival.'],
      ['Trance', 'You walk your memories while others dream.', 'Finish a long rest in 4 hours of conscious meditation. Magic cannot put you to sleep.'],
      ['Elven Lineage', 'Your kin taught you a small piece of their magic.', 'Gain a cantrip. Drow see 24 squares in darkness, High Elves can change their Wizard cantrip after a long rest, and Wood Elves move 7 squares.'],
    ],
  },
  Gnome: {
    lore: 'Listen at a gnome’s door on Tewse. The ticking might be a tide clock, or a very good imitation by a pet starling.',
    traits: [
      darkvision(12, 'A dark burrow holds no surprises for your eyes.'),
      ['Gnomish Cunning', 'Your mind finds a loose thread in even the neatest illusion.', 'Roll with advantage on Intelligence, Wisdom and Charisma saving throws.'],
      ['Gnomish Lineage', 'Some learn to talk to birds. Others build birds that talk.', 'Forest Gnomes learn Minor Illusion and Speak with Animals. Rock Gnomes learn Mending and Prestidigitation and can make three tiny clockwork devices.'],
    ],
  },
  Goliath: {
    lore: 'When storms wash away the cliff road on Tewse, goliaths carry the first loads of timber up the bare rock.',
    traits: [
      ['Powerful Build', 'A full pack feels light on shoulders descended from giants.', 'Count as one size larger for carrying capacity. Gain advantage on checks to escape a grapple.'],
      ['Giant Ancestry', 'An echo of the giants answers in moments of peril.', 'Twice per long rest, use your chosen gift to teleport, add fire or cold damage, knock a foe prone, reduce damage or retaliate with thunder.'],
    ],
  },
  Halfling: {
    lore: 'Halfling ferrymen on Tewse wager pies on the tide. Somehow there is always enough pie for the passengers.',
    traits: [
      ['Brave', 'You can keep a steady hand in a shaking boat.', 'Gain advantage on saves to avoid or end being Frightened.'],
      ['Halfling Nimbleness', 'You slip between boots without missing a step.', 'Move through the space of any creature larger than you. You cannot stop there.'],
      ['Luck', 'A stumble can put you just where you need to be.', 'Reroll a natural 1 on an attack, ability check or saving throw. Use the new roll.'],
      ['Naturally Stealthy', 'One broad back is all the cover you need.', 'You can hide when obscured only by a creature at least one size larger.'],
    ],
  },
  Human: {
    lore: 'A human on Tewse might haul nets at dawn, mend a roof by noon and spend the evening learning a third trade.',
    traits: [
      ['Resourceful', 'A night’s sleep brings a fresh idea.', 'Gain Heroic Inspiration after a long rest. Spend it to reroll a die immediately and use the new result.'],
      ['Skillful', 'You picked up a trick along the way.', 'Gain proficiency in one skill of your choice.'],
      ['Versatile', 'One apprenticeship was never enough.', 'Choose an extra Origin feat in addition to your background feat.'],
    ],
  },
  Orc: {
    lore: 'Orc runners on Tewse race the incoming tide across the flats. The best arrive with dry boots.',
    traits: [
      darkvision(24, 'Even at midnight you can pick out a distant trail.'),
      ['Adrenaline Rush', 'Danger sends a second pulse through your legs.', 'Twice per short or long rest, Dash as a bonus action and gain 2 temporary hit points.'],
      ['Relentless Endurance', 'You find one last breath when the fight seems over.', 'Once per long rest, when reduced to 0 HP without being killed outright, drop to 1 HP instead.'],
    ],
  },
  Tiefling: {
    lore: 'In the fog on Tewse, a tiefling’s voice can guide a boat home long before the harbor lights appear.',
    traits: [
      darkvision(12, 'Your eyes remember a world without a sun.'),
      ['Otherworldly Presence', 'Even the shutters tremble when you raise your voice.', 'Learn Thaumaturgy, a cantrip that can amplify your voice or cause small supernatural effects.'],
      ['Fiendish Legacy', 'A trace of another realm runs in your blood.', 'Choose Abyssal (poison), Chthonic (necrotic) or Infernal (fire). Take half damage of that type and learn its associated attack cantrip.'],
    ],
  },
};

function casting(name: CharacterClass, flavor: string): Trait {
  const magic = classSpellcasting[name];
  const pact = name === 'Warlock';
  const slots = pact ? 'one slot per short or long rest' : 'two slots per long rest';
  return [pact ? 'Pact Magic' : 'Spellcasting', flavor,
    `Cast with ${magic?.ability ?? 'Wisdom'}. Prepare ${magic?.preparedCount ?? 4} level 1 spells and use ${slots}.`];
}

function mastery(types: string): Trait {
  return ['Weapon Mastery', 'You know how to turn the weight and balance of a weapon to your advantage.', `Choose ${types}. You can use their mastery properties in combat.`];
}

const callings: Record<CharacterClass, Entry> = {
  Fighter: {
    lore: 'On the quays of Tewse, fighters practice on wet planks. A duel on dry ground feels almost unfair.',
    traits: [
      ['Fighting Style', 'Drills have worn your favorite technique into muscle memory.', 'Choose Archery, Defense, Great Weapon Fighting or Two-Weapon Fighting. Defense, for example, grants +1 Armor Class in armor.'],
      ['Second Wind', 'One measured breath gets you back on your feet.', 'As a bonus action regain 1d10 + 1 HP. Recover one of two uses on a short rest and both on a long rest.'],
      mastery('three weapon types'),
    ],
  },
  Barbarian: {
    lore: 'Barbarians on Tewse dare the winter surf to knock them down. Some even dare it twice.',
    traits: [
      ['Rage', 'The roar of battle drowns out pain.', 'While out of heavy armor, spend a bonus action to rage. Gain +2 damage on Strength weapon or unarmed hits, advantage on Strength checks and saves, and resistance to bludgeoning, piercing and slashing. Start with two uses.'],
      ['Unarmored Defense', 'You can take a blow and roll with it.', 'Without armor your Armor Class is 10 + Dexterity and Constitution modifiers. You may carry a shield.'],
      mastery('two melee weapon types'),
    ],
  },
  Bard: {
    lore: 'Every tavern on Tewse knows a different ending to the same shipwreck ballad. Bards collect them all.',
    traits: [
      ['Bardic Inspiration', 'A familiar refrain steadies a friend’s hand.', 'As a bonus action inspire an ally within 12 squares who sees or hears you. Within an hour they can add 1d6 to a failed d20 test. Uses per long rest equal your Charisma modifier, minimum one.'],
      casting('Bard', 'You weave magic into verse and rhythm.'),
    ],
  },
  Cleric: {
    lore: 'Clerics keep a lamp burning on Tewse for every fishing boat still out at sea.',
    traits: [
      casting('Cleric', 'An answered prayer passes through your hands.'),
      ['Divine Order', 'You serve at the shrine or stand guard at its door.', 'Protector grants martial weapons and heavy armor. Thaumaturge grants an extra Cleric cantrip and a Wisdom bonus to Arcana and Religion checks (minimum +1).'],
    ],
  },
  Druid: {
    lore: 'Druids on Tewse read the coming weather in the silence of the gulls.',
    traits: [
      casting('Druid', 'Roots stir at your whisper.'),
      ['Druidic', 'The wild has more than one language.', 'Learn the secret Druidic language and always have Speak with Animals prepared.'],
      ['Primal Order', 'Protect the grove with spell or steel.', 'Warden grants martial weapons and medium armor. Magician adds a Druid cantrip and your Wisdom modifier to Arcana and Nature checks (minimum +1).'],
    ],
  },
  Monk: {
    lore: 'At low tide on Tewse, monks practice their footwork on stones slick with kelp.',
    traits: [
      ['Martial Arts', 'Every step sets up the next strike.', 'Unarmored and shieldless, with only Monk weapons or empty hands, you can use Dexterity to attack and deal damage, use a d6 damage die and make a bonus unarmed strike.'],
      ['Unarmored Defense', 'You read the shift of a shoulder before the blow lands.', 'Without armor or a shield your Armor Class is 10 + Dexterity and Wisdom modifiers.'],
    ],
  },
  Paladin: {
    lore: 'Paladins on Tewse speak their vows into the wind so even the far shore might hear.',
    traits: [
      ['Lay on Hands', 'Warmth flows from your palms into a wound.', 'As a bonus action touch a creature to restore HP from a pool of 5 per long rest. Spend 5 to remove Poisoned instead.'],
      casting('Paladin', 'Conviction gives your words power.'), mastery('two weapon types'),
    ],
  },
  Ranger: {
    lore: 'Rangers can follow a trail across the shingle of Tewse by the damp undersides of overturned stones.',
    traits: [
      casting('Ranger', 'You call on the wild to aid the hunt.'),
      ['Favored Enemy', 'Once you have the scent, there is little hope of escape.', 'Always prepare Hunter’s Mark and cast it twice per long rest for free. Hits against your mark deal an extra 1d6 force damage.'],
      mastery('two weapon types'),
    ],
  },
  Rogue: {
    lore: 'Rogues in Tewse’s harbors know which boards creak and which customs officers sleep through the bells.',
    traits: [
      ['Expertise', 'You have practiced two tricks to perfection.', 'Double your proficiency bonus on checks with two proficient skills.'],
      ['Sneak Attack', 'You strike when their guard slips.', 'Once per turn add 1d6 damage on a finesse or ranged weapon hit with advantage, or without disadvantage if an active ally is adjacent to the target.'],
      ['Thieves’ Cant', 'A casual greeting can hide a warning.', 'Learn Thieves’ Cant and one additional language.'],
      mastery('two eligible weapon types'),
    ],
  },
  Sorcerer: {
    lore: 'On Tewse, a sorcerer’s first spell is often mistaken for a sudden squall.',
    traits: [
      casting('Sorcerer', 'Magic comes as naturally as breathing.'),
      ['Innate Sorcery', 'For a moment, the storm inside breaks loose.', 'Twice per long rest use a bonus action to gain advantage on Sorcerer spell attacks and +1 to your Sorcerer spell save DC for 1 minute.'],
    ],
  },
  Warlock: {
    lore: 'Ask a warlock on Tewse what the sea gave them. Then ask what it took.',
    traits: [
      ['Eldritch Invocation', 'Your bargain has left a lasting mark.', 'Choose a magical gift. Pact of the Tome, for example, gives you a book with three cantrips and two level 1 rituals.'],
      casting('Warlock', 'A distant patron lends you a sliver of power.'),
    ],
  },
  Wizard: {
    lore: 'Wizards on Tewse wax the edges of every spellbook. Salt spray has ruined more spells than any rival.',
    traits: [
      casting('Wizard', 'Your first spellbook holds six carefully copied spells.'),
      ['Ritual Adept', 'With time enough, you can work straight from the page.', 'Cast a ritual from your spellbook without preparing it or using a slot. Add 10 minutes to its casting time.'],
      ['Arcane Recovery', 'A quiet hour with your notes renews your focus.', 'Once per long rest, recover a level 1 spell slot after a short rest.'],
    ],
  },
};

const pasts: Record<Background, [string, string]> = {
  Acolyte: ['You tended a seaside shrine on Tewse, lighting candles for those who never came ashore.', 'The prayers you learned by heart still draw an answer.'],
  Criminal: ['You knew the price of every lock in the ports of Tewse, and the cost of opening it quietly.', 'You learned to spot a raid before the first boot hit the stairs.'],
  Sage: ['You spent years comparing old charts of Tewse, looking for a headland that appears on only one.', 'A spell scribbled in the margin set you on a new path.'],
  Soldier: ['You stood watch through long nights on Tewse, counting the flashes of distant signal fires.', 'You learned to make the first blow count.'],
};

export const guide = {
  species(name: Species): Entry {
    return { ...peoples[name], facts: `Base speed · ${speed(name, '') / 5} squares` };
  },
  class(name: CharacterClass): Entry {
    const job = classes[name];
    return { ...callings[name], facts: `Hit die d${job.hitDie} · Saves: ${job.saves} · Choose ${job.count} skills. Training: ${job.proficiencies}.` };
  },
  background(name: Background): Entry {
    const { feat, skills, tool, abilities } = backgrounds[name];
    const [lore, flavor] = pasts[name];
    return { lore, traits: [
      [feat, flavor, originFeatDescription(feat)],
      ['Proficiencies', 'Old habits stay with you long after you leave.', `Gain proficiency in ${skills.join(' and ')}, plus ${tool}.`],
      ['Ability increases', 'Your early years shaped your strengths.', `Among ${abilities.join(', ')}, raise one by 2 and another by 1, or raise all three by 1. No score can exceed 20.`],
    ] };
  },
};
