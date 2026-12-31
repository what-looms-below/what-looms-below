import { backgrounds, classes, type Background, type CharacterClass } from './rules.ts';

// Group by what the character is gaining. A prepared Wizard spell must also
// be in the spellbook, and an equipped instrument can match a proficiency.
function choiceGroup(name: string) {
  const prefix = name.replace(/\d+$/, '');
  switch (prefix) {
    case 'humanSkill':
    case 'elfSkill':
    case 'skilled':
    case 'classSkill':
    case 'classTool':
    case 'gamingSet':
      return 'proficiency';
    case 'rogueLanguage':
      return 'language';
    case 'swap':
      return undefined;
    default:
      return prefix !== name ? prefix : undefined;
  }
}

interface Choice {
  name: string;
  value: string;
  options: Iterable<{ value: string; disabled: boolean }>;
}

interface Training { background: Background; characterClass: CharacterClass }

// Fixed grants are known when the opening cards are confirmed. A later
// draft choice must never prevent an edit on an earlier page.
function reserveTraining(group: Choice[], { background, characterClass }: Training) {
  const origin = backgrounds[background];
  const job = classes[characterClass];
  const fixed = new Set<string>(origin.skills);
  if (background !== 'Soldier') fixed.add(origin.tool);
  if (characterClass === 'Rogue') fixed.add('Thieves’ Tools');
  if (characterClass === 'Druid') fixed.add('Herbalism Kit');
  const pages = [
    group.filter(s => /^(humanSkill|elfSkill|skilled)/.test(s.name)),
    group.filter(s => /^class/.test(s.name)),
    group.filter(s => s.name === 'gamingSet'),
  ];
  for (const [step,page] of pages.entries()) {
    const taken = new Set(fixed);
    const available = new Set<string>(job.skills.filter(skill => !fixed.has(skill)));
    for (const select of page) {
      if (!select.value) continue;
      const lastClassSlot = step === 0 && available.has(select.value) && available.size <= job.count;
      if (taken.has(select.value) || lastClassSlot) select.value = '';
      else {
        taken.add(select.value);
        available.delete(select.value);
      }
    }
    for (const select of page) {
      for (const option of select.options) {
        const reserved = step === 0 && available.size <= job.count &&
          available.has(option.value) && !job.skills.some(skill => skill === select.value);
        option.disabled = !!option.value && option.value !== select.value && (taken.has(option.value) || reserved);
      }
    }
    for (const value of taken) fixed.add(value);
  }
}

export function updateChoices(selects: Iterable<Choice>, training?: Training) {
  const groups = new Map<string, Choice[]>();
  for (const select of selects) {
    const group = choiceGroup(select.name);
    if (!group) continue;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(select);
  }
  for (const [name,group] of groups) {
    if (name === 'proficiency' && training) {
      reserveTraining(group,training);
      continue;
    }
    const taken = new Set(group.map(select => select.value).filter(Boolean));
    for (const select of group) {
      for (const option of select.options) {
        option.disabled = option.value !== select.value && taken.has(option.value);
      }
    }
  }
}
