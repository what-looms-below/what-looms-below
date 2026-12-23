import { abilities, backgrounds, classes, hitPoints, modifier, type Ability, type Background, type CharacterClass, type Species } from './rules.ts';
import { skillsForAbility } from './class-guide.ts';

const examples: Record<Ability, string> = {
  Strength: 'Lifting, pushing and most melee weapon attacks and damage.',
  Dexterity: 'Initiative, ranged weapon attacks and defense in light armor.',
  Constitution: 'Endurance, hit points and saves to maintain concentration.',
  Intelligence: 'Reasoning, recalling lore and Wizard spellcasting.',
  Wisdom: 'Awareness, judgment and Cleric, Druid and Ranger spellcasting.',
  Charisma: 'Social influence and Bard, Paladin, Sorcerer and Warlock spellcasting.',
};

export function backgroundIncrease(ability: Ability, background: Background, data: FormData): number {
  if (!backgrounds[background].abilities.some(option => option === ability)) return 0;
  if (data.get('bonusMode') === '+1 to all three') return 1;
  if (data.get('bonus2') === data.get('bonus1')) return 0;
  if (data.get('bonus2') === ability) return 2;
  if (data.get('bonus1') === ability) return 1;
  return 0;
}

const signed = (n: number) => n >= 0 ? '+' + n : String(n);

export function scoreGuide(data: FormData, ability: Ability): string {
  const raw = Number(data.get('score' + abilities.indexOf(ability)));
  const rolled = data.get('method') === 'Rolled scores';
  if (!Number.isInteger(raw) || raw < (rolled ? 3 : 8) || raw > (rolled ? 18 : 15)) {
    return '<p>Enter a valid score to see its modifier.</p>';
  }
  const background = data.get('background') as Background;
  const job = data.get('class') as CharacterClass;
  const increase = backgroundIncrease(ability, background, data);
  const score = raw + increase;
  const mod = modifier(score);
  const trained = new Set<string>(backgrounds[background].skills);
  const expertise = new Set<string>();
  for (const [key, value] of data) {
    if (/^(classSkill\d|elfSkill|humanSkill|skilled\d)$/.test(key)) trained.add(String(value));
    if (job === 'Rogue' && /^expertise\d$/.test(key)) expertise.add(String(value));
  }
  const save = classes[job].saves.split(', ').includes(ability);
  const skills = skillsForAbility(ability).map(skill => {
    const bonus = !trained.has(skill) ? 0 : expertise.has(skill) ? 4 : 2;
    return `<li>${skill} <strong>${signed(mod + bonus)}</strong>${bonus ? (bonus === 4 ? ' · expertise' : ' · trained') : ''}</li>`;
  });
  const hp = ability === 'Constitution' ? `<li>Starting HP <strong>${hitPoints(job, score, data.get('species') as Species)}</strong></li>` : '';
  return `<strong>${increase ? raw + ' + ' + increase + ' = ' : ''}${score} · Modifier ${signed(mod)}</strong>
    <p>${examples[ability]}</p><ul>${skills.join('')}${hp}
    <li>Saving throw <strong>${signed(mod + (save ? 2 : 0))}</strong>${save ? ' · trained' : ''}</li></ul>`;
}
