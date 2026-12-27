import { combatStats, weaponLabel } from './icarel/equipment';
import { levelGuide } from './level-guide';
import { backgroundGuide } from './background-guide';
import { backgroundIncrease, scoreGuide } from './score-guide';
import { skillGuide } from './class-guide';
import { bindGrid, commitChoice, stages, type Stage } from './opening';
import './opening.css';
import { hasLevelOneChoices, classCantripCount, classSpellcasting, invocationDescriptions, masteryCount, spellsInSpellbook, tomeSpellsAvailable } from './class-choices';
import './style.css';
import { updateChoices } from './choice-groups';
import { wizardMarkup } from './wizard-view';
import { defaultHorns, outfits, type SpriteAppearance } from './sprite';
import { portraitPixels, portraitSize, portraitTheme } from './portrait';
import { speciesSize } from './heritage';
import { OverworldRenderer } from './overworld';
import { initialCharacterChoices } from './defaults';
import { abilities, abilityRoll, backgrounds, classes, hitPoints, lineageTraits, modifier, originFeatDescription, pointBuyBudget, pointBuySpent, rollAbility, skillOverlaps, skills, speciesTraits, speed, validScores, type Background, type CharacterClass, type Species, type SpellList } from './rules';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('The game root element is missing.');
const root: HTMLElement = app;
const storageKey = 'what-looms-below-character-v1';
const steps = ['General', 'Species', 'Class', 'Origin', 'Abilities', 'Level 1 choices'];
let currentStep = 0;
const selected = (value: FormDataEntryValue | null): string => typeof value === 'string' ? value : '';
const list = (data: FormData, prefix: string, count: number): string[] => Array.from({ length: count }, (_, i) => selected(data.get(`${prefix}${i}`)));
const unique = (values: string[]): boolean => values.every(Boolean) && new Set(values).size === values.length;
const signed = (value: number): string => value >= 0 ? `+${value}` : `${value}`;
const field = (data: FormData, name: string, fallback: string): string => selected(data.get(name)) || fallback;

function updatePointBuyTracker(form: HTMLFormElement): void {
  const tracker = form.querySelector<HTMLElement>('#point-buy-tracker');
  if (!tracker) return;
  const data = new FormData(form);
  const scores = abilities.map((_, index) => Number(data.get(`score${index}`)));
  const spent = pointBuySpent(scores);
  const remaining = spent === null ? null : pointBuyBudget - spent;
  tracker.classList.toggle('overspent', remaining !== null && remaining < 0);
  if (remaining === null) {
    tracker.textContent = 'Points spent: — / 27. Enter a whole number from 8 to 15 for each ability to calculate the total.';
  } else if (remaining < 0) {
    tracker.textContent = `Points spent: ${spent} / ${pointBuyBudget}. Overspent by ${-remaining} ${remaining === -1 ? 'point' : 'points'}. Lower one or more scores.`;
  } else {
    tracker.textContent = `Points spent: ${spent} / ${pointBuyBudget}. Points remaining: ${remaining}.`;
  }
}

const overworld = new OverworldRenderer();

function updatePortrait(form: HTMLFormElement): void {
  if (currentStep !== 1) return;
  const data = new FormData(form);
  paintPortrait(form, readAppearance(data), data);
}

function readAppearance(data: FormData): SpriteAppearance {
  return {
    species: selected(data.get('species')) as Species,
    characterClass: selected(data.get('class')) as CharacterClass,
    headwear: selected(data.get('headwear')) || 'None',
    eyewear: selected(data.get('eyewear')) || 'None',
    primaryColor: selected(data.get('primaryColor')),
    secondaryColor: selected(data.get('secondaryColor')),
    eyeColor: field(data, 'eyeColor', '#448681'),
    hornShape: selected(data.get('hornShape')) || undefined,
    skinColor: field(data, 'skinColor', '#bc8064'),
    hairColor: field(data, 'hairColor', '#342b28'),
    beardColor: field(data, 'beardColor', '#342b28'),
    gender: selected(data.get('gender')) || 'Neutral',
    hairStyle: selected(data.get('hairStyle')) || 'Short',
    beardStyle: selected(data.get('beardStyle')) || 'None',
  };
}

function drawFace(canvas: HTMLCanvasElement, appearance: SpriteAppearance, data: FormData) {
  const context = canvas.getContext('2d')!;
  context.clearRect(0, 0, canvas.width, canvas.height);
  const theme = portraitTheme(appearance.species, selected(data.get('lineage')), selected(data.get('portraitTheme')));
  for (const pixel of portraitPixels(appearance, theme)) {
    context.fillStyle = pixel.color;
    context.fillRect(pixel.x, pixel.y, pixel.width, pixel.height);
  }
}

function paintPortrait(form: HTMLFormElement, appearance: SpriteAppearance, data: FormData) {
  for (const [id, kind] of [['face-sprite', 'face'], ['overworld-sprite', 'overworld']] as const) {
    const canvas = root.querySelector<HTMLCanvasElement>(`#${id}`);
    if (!canvas) continue;
    const hair = appearance.hairStyle === 'Bald' ? 'bald' : appearance.hairStyle.toLowerCase() + ' hair';
    const beard = appearance.beardStyle === 'None' ? 'no beard' : appearance.beardStyle.toLowerCase() + ' beard';
    const accessories = [appearance.headwear, appearance.eyewear, appearance.hornShape && appearance.hornShape + ' horns'].filter(Boolean).filter(value => value !== 'None');
    const label = kind === 'face' ? 'Face portrait' : 'Overworld sprite';
    canvas.setAttribute('aria-label', [`${label}, ${appearance.gender} ${appearance.species} ${appearance.characterClass}, ${hair}, ${beard}, ${appearance.eyeColor} eyes`, ...accessories].join(', '));
    if (kind === 'face') {
      drawFace(canvas, appearance, data);
    } else {
      const warning = form.querySelector<HTMLElement>('#sprite-error')!;
      overworld.draw(canvas, appearance).then(drawn => {
        if (drawn) warning.hidden = true;
      }).catch(() => {
        warning.hidden = false;
      });
    }
  }
}

function markFields(form: HTMLFormElement, names: readonly string[]): void {
  for (const name of names) {
    const control = form.elements.namedItem(name);
    if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', 'errors');
    }
  }
}
function markDuplicateChoices(form: HTMLFormElement, data: FormData, prefix: string, count: number): void {
  const values = list(data, prefix, count);
  const duplicates = values.filter((value, index) => value && values.indexOf(value) !== index);
  markFields(form, values.flatMap((value, index) => duplicates.includes(value) ? [`${prefix}${index}`] : []));
}

function validatePage(form: HTMLFormElement, pageIndex: number): boolean {
  const page = form.querySelector<HTMLElement>(`.wizard-page[data-step="${pageIndex}"]`);
  const errorBox = root.querySelector<HTMLElement>('#errors')!;
  const data = new FormData(form);
  let message = '';
  page?.querySelectorAll('[aria-invalid="true"]').forEach(control => { control.removeAttribute('aria-invalid'); control.removeAttribute('aria-describedby'); });
  page?.querySelector('.background-details')?.classList.remove('has-error');
  const missing = page ? [...page.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[required]')].filter(control => !control.value.trim()) : [];
  if (missing.length) { markFields(form, missing.map(control => control.name)); message = 'Complete the highlighted fields before continuing.'; }
  if (!message && pageIndex === 1 && selected(data.get('species')) === 'Human') {
    const feat = selected(data.get('humanFeat'));
    const prefix = feat === 'Skilled' ? 'skilled' : feat === 'Magic Initiate' ? 'humanMagicCantrip' : '';
    const count = feat === 'Skilled' ? 3 : 2;
    if (prefix && !unique(list(data, prefix, count))) { markDuplicateChoices(form, data, prefix, count); message = 'Choose different options for the highlighted feat choices.'; }
  }
  const equipment = pageIndex === 2 ? 'classEquipment' : pageIndex === 3 ? 'backgroundEquipment' : null;
  if (equipment && !data.has(equipment)) {
    page?.querySelectorAll(`[name="${equipment}"]`).forEach(radio => radio.setAttribute('aria-invalid', 'true'));
    if (!message) message = 'Choose a starting equipment option.';
  }
  if (!message && pageIndex === 2) {
    const characterClass = selected(data.get('class')) as CharacterClass;
    if (!unique(list(data, 'classSkill', classes[characterClass].count))) { markDuplicateChoices(form, data, 'classSkill', classes[characterClass].count); message = 'Choose different class skill proficiencies.'; }
    if (!message && characterClass === 'Bard' && !unique(list(data, 'classTool', 3))) { markDuplicateChoices(form, data, 'classTool', 3); message = 'Choose three different musical instruments.'; }
  }
  if (!message && pageIndex === 3 && !unique(list(data, 'language', 2))) { markDuplicateChoices(form, data, 'language', 2); message = 'Choose two different languages.'; }
  if (!message && pageIndex === 3 && ['Acolyte', 'Sage'].includes(selected(data.get('background'))) && !unique(list(data, 'backgroundMagicCantrip', 2))) {
    markDuplicateChoices(form, data, 'backgroundMagicCantrip', 2); message = 'Choose two different background cantrips.';
  }
  if (!message && pageIndex === 3) {
    const background = selected(data.get('background')) as Background;
    const characterClass = selected(data.get('class')) as CharacterClass;
    const ancestry = selected(data.get('species')) as Species;
    const proficiencies = [
      ...backgrounds[background].skills.map(skill => ({ skill, source: `${background} background` })),
      ...list(data, 'classSkill', classes[characterClass].count).map(skill => ({ skill, source: `${characterClass} class` })),
    ];
    if (ancestry === 'Elf') proficiencies.push({ skill: selected(data.get('elfSkill')), source: 'Elf Keen Senses' });
    if (ancestry === 'Human') {
      proficiencies.push({ skill: selected(data.get('humanSkill')), source: 'Human Skillful' });
      if (selected(data.get('humanFeat')) === 'Skilled') proficiencies.push(...list(data, 'skilled', 3).filter(value => skills.includes(value)).map(skill => ({ skill, source: 'Skilled feat' })));
    }
    const overlaps = skillOverlaps(proficiencies);
    if (overlaps.length) {
      if (overlaps.some(overlap => overlap.sources.includes(`${background} background`))) page?.querySelector('.background-details')?.classList.add('has-error');
      message = `Overlapping skill ${overlaps.length === 1 ? 'proficiency' : 'proficiencies'}: ${overlaps.map(overlap => `${overlap.skill} (${overlap.sources.join(' and ')})`).join('; ')}. Go back to Species or Class to change a skill, or choose a different background on General.`;
    }
    if (!message && ancestry === 'Human' && selected(data.get('humanFeat')) === 'Magic Initiate') {
      const humanList = selected(data.get('humanMagicList'));
      if ((background === 'Acolyte' && humanList === 'Cleric') || (background === 'Sage' && humanList === 'Wizard')) {
        page?.querySelector('.background-details')?.classList.add('has-error');
        message = `Magic Initiate is selected twice with the ${humanList} spell list. Return to Species and choose a different spell list, or choose a different background on General.`;
      }
    }
    if (!message && ancestry === 'Human' && ['Alert', 'Savage Attacker'].includes(selected(data.get('humanFeat'))) && selected(data.get('humanFeat')) === backgrounds[background].feat) {
      page?.querySelector('.background-details')?.classList.add('has-error');
      message = `${backgrounds[background].feat} is already selected as your Human feat. Return to Species and choose another feat, or choose a different background on General.`;
    }
  }
  if (!message && pageIndex === 4) {
    const scores = abilities.map((_, i) => Number(data.get(`score${i}`)));
    const spent = pointBuySpent(scores);
    if (selected(data.get('method')) === 'Point buy' && spent !== null && spent > pointBuyBudget) { markFields(form, abilities.map((_, i) => `score${i}`)); message = `You have overspent by ${spent - pointBuyBudget} ${spent - pointBuyBudget === 1 ? 'point' : 'points'}. Lower one or more scores before continuing.`; }
    else if (!validScores(scores, selected(data.get('method')))) { markFields(form, abilities.map((_, i) => `score${i}`)); message = 'Check your highlighted ability scores and the chosen score method.'; }
    else if (selected(data.get('method')) === 'Rolled scores' && scores.some((score, index) => {
      const roll = abilityRoll(selected(data.get(`dice${index}`)).split(',').map(Number));
      return !roll || roll.total !== score;
    })) { markFields(form, abilities.map((_, i) => `score${i}`)); message = 'Each rolled score must match its four dice. Reroll any missing or invalid roll.'; }
    else if (selected(data.get('bonusMode')) === '+2 and +1' && selected(data.get('bonus1')) === selected(data.get('bonus2'))) { markFields(form, ['bonus1', 'bonus2']); message = 'Choose two different abilities for the background increases.'; }
  }
  if (message) { errorBox.textContent = message; errorBox.hidden = false; errorBox.focus(); return false; }
  errorBox.hidden = true;
  return true;
}

function render(previous?: FormData, stage: Stage = 'name'): void {
  const data = previous ?? initialCharacterChoices();
  const characterClass = field(data, 'class', 'Fighter') as CharacterClass;
  const ancestry = field(data, 'species', 'Human') as Species;
  const background = field(data, 'background', 'Soldier') as Background;
  const order = field(data, 'order', 'Warden');
  const humanFeat = field(data, 'humanFeat', 'Skilled');
  const method = field(data, 'method', 'Standard array');
  const magicList = field(data, 'humanMagicList', 'Cleric') as SpellList;
  root.innerHTML = wizardMarkup({ data, stage, step: currentStep, steps, characterClass, ancestry, background, order, humanFeat, method, magicList });
  const form = root.querySelector<HTMLFormElement>('#creator')!;
  for (const [key, value] of data.entries()) {
    const control = form.elements.namedItem(key);
    if ((control instanceof HTMLInputElement || control instanceof HTMLSelectElement) && typeof value === 'string') control.value = value;
  }
  // Defaults are selected only on initial render or when a controlling choice changes.
  for (const [name, fallback] of Object.entries({ class: characterClass, species: ancestry, background, method, bonusMode: '+2 and +1', order, humanFeat, humanMagicList: magicList, gender: 'Neutral', hairStyle: 'Short', beardStyle: 'None', headwear: 'None', eyewear: 'None', hornShape: defaultHorns(ancestry) || '' })) {
    const control = form.elements.namedItem(name);
    if (control instanceof HTMLSelectElement && !control.value) control.value = fallback;
  }
  const selects = form.querySelectorAll('select');
  updateChoices(selects);
  overworld.bind(form, () => updatePortrait(form));
  updatePortrait(form);
  const updateScores = () => {
    if (currentStep !== 4) return;
    updatePointBuyTracker(form);
    const draft = new FormData(form);
    for (const card of form.querySelectorAll<HTMLElement>('[data-score-guide]')) {
      const content = scoreGuide(draft, abilities[Number(card.dataset.scoreGuide)]);
      if (card.innerHTML !== content) card.innerHTML = content;
    }
  };
  updateScores();
  form.addEventListener('input', event => {
    updatePortrait(form);
    updateScores();
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) { event.target.removeAttribute('aria-invalid'); event.target.removeAttribute('aria-describedby'); }
    if (currentStep === 4 && event.target instanceof HTMLInputElement && event.target.name.startsWith('score')) {
      root.querySelector<HTMLElement>('#errors')!.hidden = true;
    }
  });
  form.addEventListener('change', event => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === 'radio') {
      form.querySelectorAll(`[name="${target.name}"]`).forEach(radio => radio.removeAttribute('aria-invalid'));
      // Only a Bard's package changes the fields that follow.
      if (target.name === 'classEquipment' && characterClass === 'Bard') {
        render(new FormData(form));
        root.querySelector<HTMLInputElement>('[name="classEquipment"]:checked')?.focus();
      }
      return;
    }
    if (!(target instanceof HTMLSelectElement)) return;
    const card = target.closest('.decision');
    const guide = card?.hasAttribute('data-level-guide') ? levelGuide
      : card?.hasAttribute('data-background-guide') ? backgroundGuide
      : card?.hasAttribute('data-skill-guide') ? (_: string, value: string) => skillGuide(value)
      : null;
    if (card && guide) {
      const [story, effect] = guide(target.name, target.value);
      card.querySelector('em')!.textContent = story;
      card.querySelector('p')!.textContent = effect;
    }
    updateChoices(selects);
    target.removeAttribute('aria-invalid');
    target.removeAttribute('aria-describedby');
    if (['method', 'bonusMode', 'order', 'divineOrder', 'invocation', 'humanFeat', 'humanMagicList', 'lineage'].includes(target.name)) {
      const next = new FormData(form);
      if (target.name === 'invocation') for (const key of [...next.keys()]) if (/^tome/.test(key)) next.delete(key);
      if (target.name === 'humanMagicList') for (const key of [...next.keys()]) if (/^humanMagic(Cantrip|Spell)/.test(key)) next.delete(key);
      if (target.name === 'method' && target.value === 'Rolled scores') {
        abilities.forEach((_, index) => {
          const roll = rollAbility();
          next.set(`dice${index}`, roll.dice.join(','));
          next.set(`score${index}`, String(roll.total));
        });
      }
      render(next);
      root.querySelector<HTMLSelectElement>(`select[name="${target.name}"]`)?.focus();
    }
  });
  form.querySelectorAll<HTMLButtonElement>('[data-roll]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.roll);
    const roll = rollAbility();
    const next = new FormData(form);
    next.set(`dice${index}`, roll.dice.join(','));
    next.set(`score${index}`, String(roll.total));
    render(next);
    root.querySelector<HTMLButtonElement>(`[data-roll="${index}"]`)?.focus();
  }));
  form.querySelectorAll<HTMLButtonElement>('[data-swap]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.swap);
    const next = new FormData(form);
    const destinationValue = selected(next.get(`swap${index}`));
    if (!destinationValue) {
      const control = form.elements.namedItem(`swap${index}`);
      if (control instanceof HTMLSelectElement) { control.setAttribute('aria-invalid', 'true'); control.focus(); }
      return;
    }
    const destination = Number(destinationValue);
    for (const prefix of ['dice', 'score']) {
      const first = selected(next.get(`${prefix}${index}`));
      next.set(`${prefix}${index}`, selected(next.get(`${prefix}${destination}`)));
      next.set(`${prefix}${destination}`, first);
    }
    next.delete(`swap${index}`);
    render(next);
    root.querySelector<HTMLButtonElement>(`[data-swap="${index}"]`)?.focus();
  }));
  const navigate = (nextStep: number, nextStage: Stage = 'name', next = new FormData(form)): void => {
    if (nextStep > currentStep && !validatePage(form, currentStep)) return;
    currentStep = nextStep;
    render(next, nextStage);
    window.scrollTo(0, 0);
    root.querySelector<HTMLElement>('.wizard-page:not([hidden]) h2')?.focus();
  };
  if (currentStep === 0 && stage !== 'name') {
    bindGrid(form, stage, ancestry, overworld, name => {
      const next = new FormData(form);
      commitChoice(next, stage, name);
      navigate(stage === 'background' ? 1 : 0, stages[stages.indexOf(stage) + 1], next);
    });
  }
  root.querySelector<HTMLButtonElement>('#next')?.addEventListener('click', () => navigate(currentStep + 1));
  root.querySelector<HTMLButtonElement>('#back')?.addEventListener('click', () => currentStep === 0
    ? navigate(0, stages[stages.indexOf(stage) - 1])
    : navigate(currentStep - 1, currentStep === 1 ? 'background' : 'name'));
  root.querySelectorAll<HTMLButtonElement>('[data-goto]').forEach(button => button.addEventListener('click', () => {
    const destination = Number(button.dataset.goto);
    if (destination <= currentStep) navigate(destination);
  }));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (currentStep === 0 && stage === 'name' && validatePage(form, 0)) navigate(0, 'species');
    else if (currentStep === (hasLevelOneChoices(characterClass) ? steps.length - 1 : 4) && validatePage(form, currentStep)) createCharacter(form);
  });
  root.querySelector<HTMLButtonElement>('#load')?.addEventListener('click', loadCharacter);
}

function createCharacter(form: HTMLFormElement): void {
  const data = new FormData(form);
  const characterClass = selected(data.get('class')) as CharacterClass;
  const ancestry = selected(data.get('species')) as Species;
  const background = selected(data.get('background')) as Background;
  const errors: string[] = [];
  const required = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[required]')];
  if (required.some(element => !element.value.trim() || element.validity.valueMissing)) errors.push('Complete all required fields.');
  const scores = abilities.map((_, i) => Number(data.get(`score${i}`)));
  const method = selected(data.get('method'));
  if (!validScores(scores, method)) errors.push('Check your ability scores and the chosen score method.');
  const scoreMap = Object.fromEntries(abilities.map((ability, i) => [ability, scores[i] + backgroundIncrease(ability, background, data)])) as Record<typeof abilities[number], number>;
  if (selected(data.get('bonusMode')) !== '+1 to all three') {
    const plusTwo = selected(data.get('bonus2')) as typeof abilities[number];
    const plusOne = selected(data.get('bonus1')) as typeof abilities[number];
    if (plusTwo === plusOne || !backgrounds[background].abilities.some(value => value === plusTwo) || !backgrounds[background].abilities.some(value => value === plusOne)) errors.push('Choose two different background abilities for +2 and +1.');
  }
  if (Object.values(scoreMap).some(score => score > 20)) errors.push('Ability scores cannot exceed 20 after background increases.');
  const checkChoices = (prefix: string, count: number, label: string): string[] => {
    const values = list(data, prefix, count);
    if (!unique(values)) { markDuplicateChoices(form, data, prefix, count); errors.push(`${label} must be distinct.`); }
    return values;
  };
  const languageChoices = checkChoices('language', 2, 'Languages');
  const classSkills = checkChoices('classSkill', classes[characterClass].count, 'Class skills');
  const startingSkills = [...backgrounds[background].skills, ...classSkills];
  if (ancestry === 'Human') startingSkills.push(selected(data.get('humanSkill')));
  if (ancestry === 'Elf') startingSkills.push(selected(data.get('elfSkill')));
  if (ancestry === 'Human' && selected(data.get('humanFeat')) === 'Skilled') startingSkills.push(...checkChoices('skilled', 3, 'Skilled choices').filter(value => skills.includes(value)));
  if (ancestry === 'Human' && selected(data.get('humanFeat')) === 'Skilled') {
    const knownTools = [background === 'Soldier' ? selected(data.get('gamingSet')) : backgrounds[background].tool, ...(characterClass === 'Rogue' ? ['Thieves’ Tools'] : characterClass === 'Druid' ? ['Herbalism Kit'] : [])];
    if (list(data, 'skilled', 3).some(value => knownTools.includes(value))) errors.push('Skilled must grant new tool proficiencies.');
  }
  if (new Set(startingSkills).size !== startingSkills.length) errors.push('Choose different skill proficiencies; a proficiency cannot be gained twice.');
  const expertise = characterClass === 'Rogue' ? checkChoices('expertise', 2, 'Expertise choices') : [];
  if (expertise.some(value => !startingSkills.includes(value))) { markFields(form, expertise.flatMap((value, i) => startingSkills.includes(value) ? [] : [`expertise${i}`])); errors.push('Rogue Expertise must be in proficient skills.'); }
  if (characterClass === 'Rogue' && languageChoices.includes(selected(data.get('rogueLanguage')))) { markFields(form, ['rogueLanguage']); errors.push('The Rogue’s extra language must be different from your other languages.'); }
  const mastery = masteryCount(characterClass);
  if (mastery) checkChoices('mastery', mastery, 'Weapon mastery choices');
  const classTools = characterClass === 'Bard' ? checkChoices('classTool', 3, 'Musical instrument proficiencies') : characterClass === 'Monk' ? [selected(data.get('classTool0'))] : [];
  const backgroundTool = background === 'Soldier' ? selected(data.get('gamingSet')) : backgrounds[background].tool;
  if (classTools.includes(backgroundTool)) errors.push('Choose a class tool proficiency that differs from your background tool.');
  if (ancestry === 'Human' && selected(data.get('humanFeat')) === 'Skilled' && list(data, 'skilled', 3).some(value => classTools.includes(value))) errors.push('Skilled must grant new tool proficiencies.');
  const casting = classSpellcasting[characterClass];
  if (casting) {
    const count = classCantripCount(characterClass, selected(data.get('divineOrder')));
    if (count) checkChoices('classCantrip', count, 'Class cantrips');
    const prepared = checkChoices('classSpell', casting.preparedCount, 'Prepared spells');
    if (characterClass === 'Wizard') {
      const book = checkChoices('spellbook', 6, 'Spellbook spells');
      if (!spellsInSpellbook(prepared, book)) errors.push('Wizard prepared spells must be in your spellbook.');
    }
    if (characterClass === 'Warlock' && selected(data.get('invocation')) === 'Pact of the Tome') {
      const cantrips = checkChoices('tomeCantrip', 3, 'Book of Shadows cantrips');
      const rituals = checkChoices('tomeRitual', 2, 'Book of Shadows rituals');
      const lineage = selected(data.get('lineage'));
      const speciesCantrips: Record<string, string[]> = { Drow: ['Dancing Lights'], 'Wood Elf': ['Druidcraft'], 'Forest Gnome': ['Minor Illusion'], 'Rock Gnome': ['Mending', 'Prestidigitation'], Abyssal: ['Poison Spray', 'Thaumaturgy'], Chthonic: ['Chill Touch', 'Thaumaturgy'], Infernal: ['Fire Bolt', 'Thaumaturgy'] };
      const otherCantrips = [...list(data, 'classCantrip', count), ...list(data, 'backgroundMagicCantrip', 2), ...list(data, 'humanMagicCantrip', 2), selected(data.get('highElfCantrip')), ...(speciesCantrips[lineage] ?? [])];
      const otherSpells = [...prepared, selected(data.get('backgroundMagicSpell')), selected(data.get('humanMagicSpell')), ...(lineage === 'Forest Gnome' ? ['Speak with Animals'] : [])];
      if (!tomeSpellsAvailable(cantrips, otherCantrips) || !tomeSpellsAvailable(rituals, otherSpells)) errors.push('Book of Shadows spells must not already be prepared.');
    }
  }
  if (characterClass === 'Druid') { checkChoices('druidCantrip', selected(data.get('order')) === 'Magician' ? 3 : 2, 'Druid cantrips'); checkChoices('druidSpell', 4, 'Prepared Druid spells'); }
  if (background === 'Acolyte' || background === 'Sage') checkChoices('backgroundMagicCantrip', 2, 'Background cantrips');
  if (ancestry === 'Human' && selected(data.get('humanFeat')) === 'Magic Initiate') {
    checkChoices('humanMagicCantrip', 2, 'Human feat cantrips');
    if ((background === 'Acolyte' && selected(data.get('humanMagicList')) === 'Cleric') || (background === 'Sage' && selected(data.get('humanMagicList')) === 'Wizard')) errors.push('A second Magic Initiate feat must use a different spell list.');
  }
  if (ancestry === 'Human' && ['Alert', 'Savage Attacker'].includes(selected(data.get('humanFeat'))) && selected(data.get('humanFeat')) === backgrounds[background].feat) errors.push('That Origin feat cannot be selected twice.');
  const errorBox = root.querySelector<HTMLElement>('#errors')!;
  if (errors.length) { errorBox.textContent = errors.join(' '); errorBox.hidden = false; errorBox.focus(); return; }
  errorBox.hidden = true;
  const entries = Object.fromEntries([...data.entries()].map(([key, value]) => [key, String(value)]));
  const character = { version: 1, name: selected(data.get('name')).trim(), class: characterClass, level: 1, species: ancestry, background, size: speciesSize(ancestry), speed: speed(ancestry, selected(data.get('lineage'))), hitPoints: hitPoints(characterClass, scoreMap.Constitution, ancestry), proficiencyBonus: 2, scores: scoreMap, skills: startingSkills, expertise, languages: ['Common', ...languageChoices, ...(characterClass === 'Rogue' ? ['Thieves’ Cant', selected(data.get('rogueLanguage'))] : characterClass === 'Druid' ? ['Druidic'] : [])], choices: entries };
  try { localStorage.setItem(storageKey, JSON.stringify(character)); } catch { errors.push('Your browser could not save this character locally.'); }
  showCharacter(character, errors[0]);
}

type Character = { version: number; name: string; class: CharacterClass; level: number; species: Species; background: Background; size: string; speed: number; hitPoints: number; proficiencyBonus: number; scores: Record<typeof abilities[number], number>; skills: string[]; expertise: string[]; languages: string[]; choices: Record<string, string> };
function showCharacter(character: Character, warning?: string): void {
  const sheet = root.querySelector<HTMLElement>('#sheet')!;
  sheet.replaceChildren(); sheet.hidden = false;
  const add = (tag: string, text: string, parent: HTMLElement = sheet): HTMLElement => { const element = document.createElement(tag); element.textContent = text; parent.append(element); return element; };
  add('p', 'YOUR LEVEL 1 CHARACTER').className = 'eyebrow';
  add('h2', character.name);
  const explore = document.createElement('a');
  explore.href = '?icarel';
  explore.textContent = 'Explore Icarel →';
  if (!warning) sheet.append(explore);
  add('p', `${character.species} ${character.class} · ${character.background}`);
  const { headwear, eyewear, primaryColor, secondaryColor } = character.choices;
  if (primaryColor && secondaryColor) {
    const accessories = [headwear, eyewear].filter(item => item && item !== 'None');
    add('p', [outfits[character.class].description, primaryColor, secondaryColor, ...accessories].join(' · '));
  }
  if (character.choices.eyeColor) add('p', `Eyes: ${character.choices.eyeColor}${character.choices.hornShape ? ' · Horns: ' + character.choices.hornShape : ''}`);
  if (character.choices.skinColor) add('p', `Appearance: ${character.choices.gender ? character.choices.gender + ', ' : ''}skin ${character.choices.skinColor}, ${character.choices.hairStyle.toLowerCase()} hair (${character.choices.hairColor}), ${character.choices.beardStyle.toLowerCase()} beard${character.choices.beardStyle === 'None' ? '' : ' (' + (character.choices.beardColor || character.choices.hairColor) + ')'}.`);
  if (warning) add('p', warning);
  add('p', `Hit points ${character.hitPoints}  ·  Speed ${character.speed} ft.  ·  ${character.size}  ·  Proficiency bonus +2`);
  const combat = combatStats(character);
  add('p', 'AC ' + combat.armorClass + ' · Weapons (to hit · damage)');
  for (const weapon of combat.weapons) add('p', weaponLabel(weapon));
  add('h3', 'Ability scores');
  add('p', abilities.map(ability => `${ability} ${character.scores[ability]} (${signed(modifier(character.scores[ability]))})`).join('  ·  '));
  add('h3', 'Proficiencies & languages');
  add('p', `Skills: ${character.skills.join(', ')}${character.expertise.length ? ` · Expertise: ${character.expertise.join(', ')}` : ''}`);
  add('p', `Saving throws: ${classes[character.class].saves}. ${classes[character.class].proficiencies}.`);
  add('p', `Background tool proficiency: ${character.background === 'Soldier' ? character.choices.gamingSet : backgrounds[character.background].tool}.`);
  add('p', `Languages: ${character.languages.join(', ')}.`);
  add('h3', 'Features');
  add('p', speciesTraits[character.species]); add('p', classes[character.class].features); add('p', `Background feat: ${backgrounds[character.background].feat}.`);
  const featName = backgrounds[character.background].feat.startsWith('Magic Initiate') ? 'Magic Initiate' : backgrounds[character.background].feat;
  add('p', `${featName}: ${originFeatDescription(featName)}`);
  if (character.species === 'Human' && character.choices.humanFeat) add('p', `${character.choices.humanFeat}: ${originFeatDescription(character.choices.humanFeat)}`);
  const lineage = character.choices.lineage;
  if (lineage && lineageTraits[lineage]) add('p', `${lineage}: ${lineageTraits[lineage]}`);
  if (character.species === 'Dragonborn' && lineage) add('p', `Draconic ancestry: ${lineage}.`);
  if (character.class === 'Warlock' && invocationDescriptions[character.choices.invocation]) add('p', `${character.choices.invocation}: ${invocationDescriptions[character.choices.invocation]}`);
  if (character.class === 'Cleric') add('p', character.choices.divineOrder === 'Protector' ? 'Protector: martial weapon proficiency and heavy armor training.' : 'Thaumaturge: an extra Cleric cantrip and a bonus to Arcana and Religion checks equal to your Wisdom modifier (minimum +1).');
  if (character.class === 'Druid') add('p', character.choices.order === 'Warden' ? 'Warden: martial weapon proficiency and medium armor training.' : 'Magician: an extra Druid cantrip and a bonus to Arcana and Nature checks equal to your Wisdom modifier (minimum +1).');
  add('h3', 'Your choices');
  const descriptions: Record<string, string> = { lineage: 'Lineage', speciesMagicAbility: 'Species spellcasting ability', highElfCantrip: 'High Elf cantrip', humanFeat: 'Human feat', fightingStyle: 'Fighting Style', order: 'Primal Order', gamingSet: 'Gaming set', divineOrder: 'Divine Order', invocation: 'Eldritch Invocation', bardInstrument: 'Starting instrument', backgroundEquipment: 'Background equipment', classEquipment: 'Class equipment', humanMagicList: 'Human Magic Initiate list', backgroundMagicAbility: 'Background spellcasting ability', humanMagicAbility: 'Human feat spellcasting ability', backgroundMagicSpell: 'Background feat spell', humanMagicSpell: 'Human feat spell' };
  for (const [key, label] of Object.entries(descriptions)) if (character.choices[key]) add('p', `${label}: ${character.choices[key]}`);
  for (const [prefix, label] of [['classTool', 'Class tool proficiencies'], ['classCantrip', 'Class cantrips'], ['classSpell', 'Class prepared spells'], ['spellbook', 'Wizard spellbook'], ['tomeCantrip', 'Book of Shadows cantrips'], ['tomeRitual', 'Book of Shadows rituals'], ['mastery', 'Weapon masteries'], ['druidCantrip', 'Druid cantrips'], ['druidSpell', 'Druid prepared spells'], ['backgroundMagicCantrip', 'Background feat cantrips'], ['humanMagicCantrip', 'Human feat cantrips'], ['skilled', 'Skilled proficiencies']] as const) {
    const values = Object.entries(character.choices).filter(([key]) => new RegExp(`^${prefix}\\d+$`).test(key)).map(([, value]) => value);
    if (values.length) add('p', `${label}: ${values.join(', ')}`);
  }
  const casting = classSpellcasting[character.class];
  if (casting) add('p', `${character.class} spell save DC ${8 + 2 + modifier(character.scores[casting.ability])}; spell attack ${signed(2 + modifier(character.scores[casting.ability]))}${character.class === 'Ranger' ? '; Hunter’s Mark is always prepared' : ''}.`);
  if (character.class === 'Druid') add('p', `Druid spell save DC ${8 + 2 + modifier(character.scores.Wisdom)}; spell attack ${signed(2 + modifier(character.scores.Wisdom))}; Speak with Animals is always prepared.`);
  const exportButton = document.createElement('button'); exportButton.type = 'button'; exportButton.className = 'secondary'; exportButton.textContent = 'Download character JSON';
  exportButton.addEventListener('click', () => { const url = URL.createObjectURL(new Blob([JSON.stringify(character, null, 2)], { type: 'application/json' })); const link = document.createElement('a'); link.href = url; link.download = 'character.json'; link.click(); URL.revokeObjectURL(url); });
  sheet.append(exportButton); sheet.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
function loadCharacter(): void {
  try { const saved = localStorage.getItem(storageKey); if (saved) { const character = JSON.parse(saved) as Character; if (character.version === 1 && character.name && character.class in classes && character.species in speciesTraits && character.background in backgrounds) { showCharacter(character); return; } } } catch { /* Storage may be unavailable or malformed. */ }
  const errors = root.querySelector<HTMLElement>('#errors')!; errors.hidden = false; errors.textContent = 'No saved character is available on this device.'; errors.focus();
}
function villageHero() {
  const data = initialCharacterChoices();
  const starter = { Strength: 17, Dexterity: 15, Constitution: 13, Wisdom: 10 };
  let stats = combatStats({ class: 'Fighter', background: 'Soldier', species: 'Human',
    scores: starter, choices: Object.fromEntries(data) as Record<string, string>, speed: 30,
    proficiencyBonus: 2, hitPoints: hitPoints('Fighter', starter.Constitution, 'Human') });
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null') as Character | null;
    if (saved?.version === 1 && Object.hasOwn(classes, saved.class) && Object.hasOwn(speciesTraits, saved.species)) {
      for (const [key, value] of Object.entries(saved.choices)) {
        if (typeof value === 'string') data.set(key, value);
      }
      data.set('name', saved.name);
      data.set('class', saved.class);
      data.set('species', saved.species);
      if (saved.scores && saved.hitPoints > 0 && saved.speed > 0) stats = combatStats(saved);
    }
  } catch { /* Use the starter hero when storage is unavailable. */ }
  const appearance = readAppearance(data);
  const outfit = outfits[appearance.characterClass];
  appearance.primaryColor ||= outfit.primaryColor;
  appearance.secondaryColor ||= outfit.secondaryColor;
  const portrait = document.createElement('canvas');
  portrait.width = portrait.height = portraitSize;
  drawFace(portrait, appearance, data);
  return { name: field(data, 'name', 'Intrepid Hero'), appearance, stats, portrait };
}

if (new URLSearchParams(location.search).has('playtest') && parent !== window) {
  async function receiveLevel(event: MessageEvent) {
    if (event.origin !== location.origin || event.source !== parent || !event.data?.playtest) return;
    window.removeEventListener('message', receiveLevel);
    const { readProject } = await import('./editor/project');
    const { play } = await import('./icarel/play');
    const hero = villageHero();
    await play(root, hero, readProject(event.data.playtest));
  }
  window.addEventListener('message', receiveLevel);
} else if (new URLSearchParams(location.search).has('icarel')) {
  const hero = villageHero();
  void import('./icarel/play').then(({ play }) => play(root, hero));
} else render();
