import { classCantripCount, classSpellcasting, invocations, masteryCount, tomeCantrips, tomeRituals } from './class-choices.ts';
import { fightingStyles, levelGuide, weaponMasteries } from './level-guide.ts';
import { abilities, backgrounds, languages, meleeWeapons, modifier, rareLanguages, rogueWeapons, skills, spells, weapons, type Ability } from './rules.ts';
import { backgroundIncrease } from './score-guide.ts';
import type { WizardView } from './wizard-view.ts';

function castingGuide({ data, background, characterClass }: WizardView, ability: Ability): string {
  const base = Number(data.get('score' + abilities.indexOf(ability)));
  const bonus = modifier(base + backgroundIncrease(ability, background, data));
  const stats = base ? `Spell attacks ${bonus + 2 >= 0 ? '+' : ''}${bonus + 2} · Spell save DC ${10 + bonus}.` : '';
  const slots = characterClass === 'Warlock' ? 'One level 1 slot per short or long rest.' : 'Two level 1 slots per long rest.';
  return `<p class="rule-note"><strong>${ability} magic</strong> · ${stats} ${slots}
    Cantrips use no slots. You can concentrate on only one spell at a time.</p>`;
}

export function levelChoices(view: WizardView): string {
  const { characterClass: job, data, order, background } = view;
  const divineOrder = String(data.get('divineOrder') || '');
  const invocation = String(data.get('invocation') || '');
  const sections: string[] = [];

  function field(name: string, label: string, options: readonly string[]): string {
    const selected = name === 'order' ? order : String(data.get(name) ?? '');
    const current = options.includes(selected) ? selected : '';
    const [story, effect] = levelGuide(name, current);
    const items = options.map(value => {
      const caption = name.startsWith('mastery') ? `${value} · ${weaponMasteries[value]}` : value;
      return `<option value="${value}">${caption}</option>`;
    });
    return `<div class="decision" data-level-guide>
      <label>${label}<select name="${name}" required><option value="">Choose…</option>${items.join('')}</select></label>
      <div aria-live="polite"><em>${story}</em><p>${effect}</p></div>
    </div>`;
  }

  function group(prefix: string, title: string, label: string, count: number, options: readonly string[], hint: string) {
    if (!count) return;
    const cards = Array.from({ length: count }, (_, i) => field(prefix + i, `${label} ${i + 1}`, options));
    sections.push(`<fieldset><legend>${title} · Choose ${count}</legend>
      <p class="class-hint">${hint}</p><div class="class-options">${cards.join('')}</div></fieldset>`);
  }

  if (job === 'Fighter') sections.push(field('fightingStyle', 'Fighting Style', fightingStyles));
  if (job === 'Cleric') sections.push(field('divineOrder', 'Divine Order', ['Protector', 'Thaumaturge']));
  if (job === 'Druid') sections.push(field('order', 'Primal Order', ['Magician', 'Warden']));
  if (job === 'Warlock') sections.push(field('invocation', 'Eldritch Invocation', invocations));
  if (job === 'Rogue') {
    sections.push(field('rogueLanguage', 'Thieves’ Cant · additional language', [...languages, ...rareLanguages]));
    const trained = new Set<string>(backgrounds[background].skills);
    for (const [key, value] of data) {
      if (/^(classSkill\d|elfSkill|humanSkill|skilled\d)$/.test(key) && skills.includes(String(value))) trained.add(String(value));
    }
    group('expertise', 'Expertise', 'Skill', 2, [...trained].sort(),
      'You have practiced these skills beyond ordinary training. Choose two of your proficient skills to double their proficiency bonus.');
  }
  const eligible = job === 'Barbarian' ? meleeWeapons : job === 'Rogue' ? rogueWeapons : weapons;
  group('mastery', 'Weapon Mastery', 'Weapon', masteryCount(job), eligible,
    'Choose different weapon types. Each unlocks its listed property when you wield that weapon. You still need to obtain the weapon itself.');

  const casting = classSpellcasting[job];
  if (casting || job === 'Druid') {
    const list = casting ?? spells.Druid;
    const cantripCount = job === 'Druid' ? (order === 'Magician' ? 3 : 2) : classCantripCount(job, divineOrder);
    sections.push(castingGuide(view, casting?.ability ?? 'Wisdom'));
    group(job === 'Druid' ? 'druidCantrip' : 'classCantrip', `${job} cantrips`, 'Cantrip', cantripCount, list.cantrips,
      'These are the spells you know by heart. Cast them at will, even after spending your last spell slot.');
    if (job === 'Wizard') {
      group('spellbook', 'Spellbook', 'Book entry', 6, list.level1,
        'Your book holds six different level 1 spells. Prepare four below. You can cast rituals from your book without preparing them by taking 10 extra minutes.');
    }
    const extra = job === 'Druid' ? ' Speak with Animals is always prepared.' :
      job === 'Ranger' ? ' Hunter’s Mark is always prepared.' :
      job === 'Wizard' ? ' Choose only spells recorded in your spellbook above.' : '';
    group(job === 'Druid' ? 'druidSpell' : 'classSpell', `Prepared ${job} spells`, 'Level 1 spell', casting?.preparedCount ?? 4,
      list.level1.filter(value => job !== 'Druid' || value !== 'Speak with Animals'),
      'These spells are ready to cast. You can spend multiple slots on the same spell.' + extra);
    if (job === 'Warlock' && invocation === 'Pact of the Tome') {
      group('tomeCantrip', 'Book of Shadows · cantrips', 'Book cantrip', 3, tomeCantrips,
        'Choose three cantrips you do not already know from any source. They count as Warlock spells while you carry the book.');
      group('tomeRitual', 'Book of Shadows · rituals', 'Ritual', 2, tomeRituals,
        'Choose two level 1 rituals you do not already have prepared. Ritual casting takes 10 extra minutes and uses no spell slot.');
    }
  }
  return sections.join('');
}
