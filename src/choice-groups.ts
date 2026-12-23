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

export function updateChoices(selects: Iterable<Choice>) {
  const groups = new Map<string, Choice[]>();
  for (const select of selects) {
    const group = choiceGroup(select.name);
    if (!group) continue;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(select);
  }
  for (const group of groups.values()) {
    const taken = new Set(group.map(select => select.value).filter(Boolean));
    for (const select of group) {
      for (const option of select.options) {
        option.disabled = option.value !== select.value && taken.has(option.value);
      }
    }
  }
}
