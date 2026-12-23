import { levelChoices } from './level-view.ts';
import { backgroundGuide, backgroundKits, gamingSets } from './background-guide.ts';
import { equipmentGuide, skillGuide } from './class-guide.ts';
import { lineages, lineageGuide } from './heritage.ts';
import { portraitOptions, portraitSize } from './portrait.ts';
import { opening, type Stage } from './opening.ts';
import { hasLevelOneChoices } from './class-choices.ts';
import { directions, previewHeight } from './walk.ts';
import { defaultHorns, hornShapes, outfits, hairStyles, beardStyles, headwearStyles } from './sprite.ts';
import { abilities, abilityRoll, backgrounds, classes, artisanTools, languages, musicalInstruments, originFeatDescription, skills, speciesTraits, spells, tools, type Background, type CharacterClass, type Species, type SpellList } from './rules.ts';

const origins = ['Alert', 'Magic Initiate', 'Savage Attacker', 'Skilled'];
const magicAbilities = ['Intelligence', 'Wisdom', 'Charisma'];
const select = (name: string, label: string, values: readonly string[], required = true): string => `<label>${label}<select name="${name}" ${required ? 'required' : ''}><option value="">Choose…</option>${values.map(value => `<option>${value}</option>`).join('')}</select></label>`;
function decision(control: string, flavor: string, effect: string): string {
  return `<div class="decision">${control}<em>${flavor}</em><p>${effect}</p></div>`;
}

const featStories: Record<string, string> = {
  Alert: 'A sudden hush in a crowded room is warning enough.',
  Skilled: 'A string of apprenticeships taught you to turn your hand to almost anything.',
  'Magic Initiate': 'Your first teacher showed you how to draw magic from a few words and a gesture.',
  'Savage Attacker': 'Years at the practice post taught you to find the weak point in a guard.',
};

const magicAbilityHelp = 'Intelligence draws on study, Wisdom on instinct and Charisma on force of will. At level 1, add your chosen modifier to +2 for spell attacks and to 10 for your spell save DC.';

function speciesChoices({ ancestry, data, humanFeat }: WizardView): string {
  const ancestryOptions = lineages[ancestry];
  const fields: string[] = [];
  if (ancestryOptions) fields.push(decision(
    select('lineage', 'Lineage or ancestry', ancestryOptions),
    ...lineageGuide(ancestry, String(data.get('lineage') ?? '')),
  ));
  if (['Elf', 'Gnome', 'Tiefling'].includes(ancestry)) fields.push(decision(
    select('speciesMagicAbility', 'Species spellcasting ability', magicAbilities),
    'How do you reach the magic in your blood?', magicAbilityHelp,
  ));
  if (ancestry === 'Elf') {
    fields.push(decision(select('elfSkill', 'Keen Senses proficiency', ['Insight', 'Perception', 'Survival']),
      'Do you read a face, notice a hidden door or follow a trail?',
      'Add +2 to Insight to read intentions, Perception to spot danger or Survival to track and navigate. Only your chosen skill gains the bonus.'));
    if (data.get('lineage') === 'High Elf') fields.push(decision(
      select('highElfCantrip', 'High Elf cantrip', spells.Wizard.cantrips),
      'A morning ritual keeps one spell at your fingertips.',
      'Cast your chosen Wizard cantrip without spending a spell slot. You can replace it after a long rest. Choose a cantrip you do not already know.',
    ));
  }
  if (ancestry === 'Human') {
    fields.push(decision(select('humanSkill', 'Human skill proficiency', skills),
      'What did you practice long before you set out for adventure?',
      'Gain +2 on checks using one skill at level 1. Choose a skill your class, background and feats do not already grant.'));
    fields.push(decision(select('humanFeat', 'Human Origin feat', origins),
      featStories[humanFeat], originFeatDescription(humanFeat)));
  }
  return fields.join('');
}

function walkControls(): string {
  const arrows = { up: '↑', left: '←', down: '↓', right: '→' };
  const buttons = directions.map(direction =>
    `<button type="button" class="secondary" data-direction="${direction}" aria-label="Face ${direction}" title="Face ${direction}">${arrows[direction]}</button>`);
  return `<div class="walk-controls" role="group" aria-label="Overworld walking preview">${buttons.join('')}<button type="button" class="secondary" id="walk-toggle">Pause</button></div>`;
}

function designerControls(characterClass: CharacterClass, species: Species): string {
  const outfit = outfits[characterClass];
  return `<div class="designer-controls">
    <h3>Character designer</h3>
    <p>These choices are cosmetic. Your class determines your outfit.</p>
    ${select('gender', 'Gender', ['Neutral', 'Female', 'Male'])}
    <label>Skin color<input type="color" name="skinColor" value="#bc8064"></label>
    <label>Eye color<input type="color" name="eyeColor" value="#448681"></label>
    ${defaultHorns(species) ? select('hornShape', 'Horn shape', hornShapes) : '<span aria-hidden="true"></span>'}
    ${select('hairStyle', 'Hair style', Object.keys(hairStyles))}
    <label>Hair color<input type="color" name="hairColor" value="#342b28"></label>
    ${select('beardStyle', 'Facial hair style', Object.keys(beardStyles))}
    <label>Beard color<input type="color" name="beardColor" value="#342b28"></label>
    ${select('headwear', 'Headwear', Object.keys(headwearStyles))}
    ${select('eyewear', 'Eyewear', ['None', 'Round glasses'])}
    <label>Primary outfit color<input type="color" name="primaryColor" value="${outfit.primaryColor}"></label>
    <label>Secondary outfit color<input type="color" name="secondaryColor" value="${outfit.secondaryColor}"></label>
  </div>`;
}

const choices = (name: string, title: string, count: number, values: readonly string[]): string => `<fieldset><legend>${title}</legend><div class="fields">${Array.from({ length: count }, (_, i) => select(`${name}${i}`, `Choice ${i + 1}`, values)).join('')}</div></fieldset>`;
const heading = (number: string, title: string, description: string): string => `<div class="section-heading"><span>${number}</span><div><h2 tabindex="-1">${title}</h2><p>${description}</p></div></div>`;
/** Keep parenthesized details together when turning short rule summaries into lists. */
function summaryItems(summary: string): string[] {
  const items: string[] = [];
  let start = 0;
  let depth = 0;
  for (let index = 0; index < summary.length; index++) {
    if (summary[index] === '(') depth++;
    else if (summary[index] === ')') depth = Math.max(0, depth - 1);
    else if (summary[index] === ';' && depth === 0) {
      items.push(summary.slice(start, index).trim());
      start = index + 1;
    }
  }
  items.push(summary.slice(start).trim());
  return items.filter(Boolean).map(item => item.replaceAll(';', ','));
}
const summaryList = (items: readonly string[]): string => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
const pipPositions: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function dieFace(value: number): string {
  return `<span class="die-face" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<span class="${pipPositions[value].includes(i) ? 'pip' : ''}"></span>`).join('')}</span>`;
}
function rolledScore(ability: string, index: number, data: FormData): string {
  const raw = data.get(`dice${index}`);
  const roll = typeof raw === 'string' ? abilityRoll(raw.split(',').map(Number)) : null;
  if (!roll) return `<div class="roll-card"><label>${ability}<input type="number" name="score${index}" required readonly value=""></label><p>Roll required.</p><button type="button" class="secondary roll-button" data-roll="${index}">Roll ${ability}</button></div>`;
  const kept = roll.dice.filter((_, dieIndex) => dieIndex !== roll.droppedIndex);
  const dropped = roll.dice[roll.droppedIndex];
  const text = `${ability}: rolled ${roll.dice.join(', ')}; dropped ${dropped}; total ${roll.total}`;
  return `<div class="roll-card"><label>${ability}<input type="number" name="score${index}" required readonly value="${roll.total}"></label><input type="hidden" name="dice${index}" value="${roll.dice.join(',')}"><div class="dice-display" role="img" aria-label="${text}"><div class="dice-bowl">${kept.map(dieFace).join('')}</div><div class="discarded-die">${dieFace(dropped)}<span>DROPPED</span></div></div><div class="roll-actions"><button type="button" class="secondary roll-button" data-roll="${index}">Reroll ${ability}</button><label>Swap with<select name="swap${index}"><option value="">Choose…</option>${abilities.map((other, otherIndex) => otherIndex === index ? '' : `<option value="${otherIndex}">${other}</option>`).join('')}</select></label><button type="button" class="secondary roll-button" data-swap="${index}">Swap ${ability}</button></div></div>`;
}

export interface WizardView {
  stage?: Stage;
  data: FormData;
  step: number;
  steps: readonly string[];
  characterClass: CharacterClass;
  ancestry: Species;
  background: Background;
  order: string;
  humanFeat: string;
  method: string;
  magicList: SpellList;
}

function classSkills({ characterClass, background, data }: WizardView): string {
  const job = classes[characterClass];
  const cards = Array.from({ length: job.count }, (_, i) => {
    const name = `classSkill${i}`;
    const [story, rule] = skillGuide(String(data.get(name) ?? ''));
    return `<div class="decision" data-skill-guide>
      ${select(name, `Skill ${i + 1}`, job.skills)}
      <div aria-live="polite"><em>${story}</em><p>${rule}</p></div>
    </div>`;
  });
  return `<fieldset><legend>Choose ${job.count} ${characterClass} skills</legend>
    <p class="class-hint">Proficiency adds +2 to the usual ability check at level 1. Choose different skills.
    Your ${background} background already grants ${backgrounds[background].skills.join(' and ')}.</p>
    <div class="class-options">${cards.join('')}</div>
  </fieldset>`;
}

function classTools({ characterClass }: WizardView): string {
  if (characterClass === 'Bard') return `<div class="decision tool-training">
    ${choices('classTool', 'Choose three musical instrument proficiencies', 3, musicalInstruments)}
    <em>You learned to play whatever the innkeeper could spare.</em>
    <p>Add +2 to ability checks that use these instruments. Training does not put all three in your pack.</p>
  </div>`;
  if (characterClass === 'Monk') return `<div class="tool-training">${decision(
    select('classTool0', 'Artisan’s tool or musical instrument proficiency', [...artisanTools, ...musicalInstruments]),
    'Between drills, your hands learned a quieter discipline.',
    'Add +2 to ability checks using your chosen tool or instrument. The Wayfarer’s kit includes it.',
  )}</div>`;
  return '';
}

function equipmentCards(name: 'classEquipment' | 'backgroundEquipment', data: FormData, options: readonly string[],
  guide: (index: number) => [string, string, string]): string {
  return options.map((contents, i) => {
    const letter = String.fromCharCode(65 + i);
    const value = `${letter}: ${contents}`;
    const [title, flavor, effect] = guide(i);
    return `<label class="decision gear">
      <span class="gear-title"><input type="radio" name="${name}" value="${value}" required ${data.get(name) === value ? 'checked' : ''}>${letter} · ${title}</span>
      <em>${flavor}</em>
      <span class="gear-effect">${effect}</span>
      <span class="contents">${contents}</span>
    </label>`;
  }).join('');
}

function backgroundFields({ data, background }: WizardView, magic: SpellList | null): string {
  const field = (name: string, label: string, options: readonly string[]) => {
    const [story, rule] = backgroundGuide(name, String(data.get(name) ?? ''));
    return `<div class="decision" data-background-guide>
      ${select(name, label, options)}
      <div aria-live="polite"><em>${story}</em><p>${rule}</p></div>
    </div>`;
  };
  const gear = equipmentCards('backgroundEquipment', data, [backgrounds[background].equipment, '50 GP'],
    index => index === 0 ? backgroundKits[background] : [
      'Gold only', 'You sold your old kit before leaving home.',
      'Start with 50 GP instead of the background items and their coins. Keep your training, feat and class equipment. The creator has no shop yet.',
    ]);
  return `<fieldset><legend>Background equipment · choose one</legend>
    <p class="class-hint">This adds to what you chose on the Class step. GP means gold pieces.</p>
    <div class="class-options equipment">${gear}</div>
    ${background === 'Soldier' ? field('gamingSet', 'Gaming set proficiency', gamingSets) : ''}
  </fieldset>
  <fieldset><legend>Languages · Common plus two standard languages</legend>
    <p class="class-hint">You already know Common. Choose two different languages to communicate directly with others who know them. This grants no bonus to social checks.</p>
    <div class="class-options">${field('language0', 'First language', languages)}${field('language1', 'Second language', languages)}</div>
  </fieldset>
  ${magic ? `<fieldset><legend>Magic Initiate · ${magic}</legend>
    <p class="class-hint">Choose two different cantrips to cast at will and one level 1 spell with one free cast per long rest. All three use the ability you choose here.</p>
    <div class="class-options">
      ${field('backgroundMagicAbility', 'Spellcasting ability', magicAbilities)}
      ${field('backgroundMagicSpell', 'Level 1 spell', spells[magic].level1)}
      ${field('backgroundMagicCantrip0', 'First cantrip', spells[magic].cantrips)}
      ${field('backgroundMagicCantrip1', 'Second cantrip', spells[magic].cantrips)}
    </div>
  </fieldset>` : ''}`;
}

function classEquipment({ characterClass, data }: WizardView): string {
  const current = String(data.get('classEquipment') ?? '');
  const cards = equipmentCards('classEquipment', data, classes[characterClass].equipment, i => equipmentGuide(characterClass, i));
  return `<fieldset><legend>Starting equipment · choose one</legend>
    <p class="class-hint">Armor Class (AC) is the number an attack roll must meet or beat to hit you. GP means gold pieces.</p>
    <div class="class-options equipment">${cards}</div>
    ${characterClass === 'Bard' && current.startsWith('A:') ? decision(
      select('bardInstrument', 'Starting equipment instrument', musicalInstruments),
      'Which sound announces your arrival on Tewse?',
      'You receive one instrument. Choose one you trained with to use your +2 proficiency bonus on checks with it.',
    ) : ''}
  </fieldset>`;
}

export function wizardMarkup(view: WizardView): string {
  const { data, step, characterClass, ancestry, background, humanFeat, method, magicList } = view;
  const steps = hasLevelOneChoices(characterClass) ? view.steps : view.steps.slice(0, 5);
  const lineage = String(data.get('lineage') ?? '');
  const backgroundMagic: SpellList | null = background === 'Acolyte' ? 'Cleric' : background === 'Sage' ? 'Wizard' : null;
  const magicFields = (prefix: string, spellList: SpellList): string => `<div class="subsection"><h3>Magic Initiate · ${spellList}</h3>${select(`${prefix}Ability`, 'Spellcasting ability', magicAbilities)}${choices(`${prefix}Cantrip`, 'Choose two cantrips', 2, spells[spellList].cantrips)}${select(`${prefix}Spell`, 'Level 1 spell', spells[spellList].level1)}</div>`;
  const page = (index: number, content: string): string => `<section class="wizard-page" data-step="${index}" ${index === step ? '' : 'hidden'}>${content}</section>`;
  return `<div class="shell${step === 0 ? ` opening ${view.stage ?? 'name'}-scene` : ''}"><header><nav aria-label="Site"><a href="?icarel">Explore Icarel →</a> &nbsp; <a href="./dev-tools/">Dev tools</a></nav><p class="eyebrow">WHAT LOOMS BELOW <span> / </span> CHARACTER CREATION</p><h1>Begin your story<span>.</span></h1><p class="intro">Create a level 1 adventurer using the SRD 5.2.1 rules. Your character stays on this device.</p></header>
  <nav class="stepper" aria-label="Character creation progress"><ol>${steps.map((name, index) => `<li class="${index === step ? 'active' : index < step ? 'completed' : ''}"><button type="button" class="step-link" data-goto="${index}" ${index === step ? 'aria-current="step"' : ''} ${index > step ? 'disabled' : ''}><span>${String(index + 1).padStart(2, '0')}</span>${name}</button></li>`).join('')}</ol></nav>
  <form id="creator" novalidate>
  ${page(0, opening(step === 0 ? view.stage ?? 'name' : null, ancestry, characterClass, background))}
  ${page(1, `${heading('02', 'Species & appearance', 'Choose your heritage and make your adventurer your own.')}
    <p class="selection-summary">Species: <strong>${ancestry}</strong> · Change this on the General step.</p>
    <div class="heritage">${speciesChoices(view)}</div>
    ${ancestry === 'Human' && humanFeat === 'Magic Initiate' ? `
      <div class="heritage">${decision(select('humanMagicList', 'Spell list', ['Cleric', 'Druid', 'Wizard']),
        'Did you learn at a shrine, in the wilds or from a spellbook?',
        'Clerics call on divine power, Druids shape nature and Wizards study arcane magic. Your list determines which spells you can choose. Use a different list from any background Magic Initiate feat.')}</div>
      <p class="magic-guide">${magicAbilityHelp} Cast cantrips at will. Your level 1 spell has one free cast per long rest.</p>
      ${magicFields('humanMagic', magicList)}` : ''}
    ${ancestry === 'Human' && humanFeat === 'Skilled' ? choices('skilled', 'Skilled · choose three different skills or tools', 3, [...skills, ...tools]) : ''}
    <details class="rule-note"><summary>${ancestry} traits</summary>${summaryList(summaryItems(speciesTraits[ancestry]))}</details>
    <div class="designer"><div class="sprite-previews">
    <div class="sprite-card"><div class="sprite-stage overworld-stage"><canvas id="overworld-sprite" width="64" height="${previewHeight}" role="img" aria-label="Overworld sprite"></canvas></div><p>OVERWORLD</p></div>
    <div class="sprite-card"><div class="sprite-stage face-stage"><canvas id="face-sprite" width="${portraitSize}" height="${portraitSize}" role="img" aria-label="Face portrait"></canvas></div><p>PORTRAIT</p></div>${walkControls()}
    <label class="portrait-theme">Portrait background &amp; frame
      <select name="portraitTheme">
        <option value="Automatic">Automatic · ${lineages[ancestry]?.includes(lineage) ? lineage : ancestry}</option>
        ${portraitOptions.map(name => `<option>${name}</option>`).join('')}
      </select>
    </label><p class="sprite-description">${ancestry} · ${characterClass} <span> / </span> ${outfits[characterClass].description}</p><p class="sprite-description" id="sprite-error" role="status" hidden>Overworld artwork could not load. Check your connection and try again.</p><a class="sprite-description" href="./sprite-credits.txt" target="_blank" rel="noopener">Sprite credits</a></div>${designerControls(characterClass, ancestry)}</div>`)}
  ${page(2, `${heading('03', 'Class', 'Choose skills and starting equipment for your class.')}
    <p class="selection-summary">Class: <strong>${characterClass}</strong> · Change this on the General step.</p>
    <div class="rule-note">${summaryList([...summaryItems(classes[characterClass].proficiencies), `Saving throws: ${classes[characterClass].saves}`])}</div>
    ${classSkills(view)}
    ${classTools(view)}
    ${classEquipment(view)}`)}
  ${page(3, `${heading('04', 'Origin', 'Choose equipment and languages for your background.')}<p class="selection-summary">Background: <strong>${background}</strong> · Change this on the General step.</p><div class="background-details" aria-live="polite"><h3>${background} benefits</h3><dl><div><dt>Ability score increases</dt><dd>Choose from ${backgrounds[background].abilities.join(', ')}: increase one by 2 and a different one by 1, or increase all three by 1. You’ll make this choice on the next step.</dd></div><div><dt>Origin feat · ${backgrounds[background].feat}</dt><dd>${originFeatDescription(backgrounds[background].feat)}</dd></div><div><dt>Skill proficiencies</dt><dd>${backgrounds[background].skills.join(' and ')} — add your proficiency bonus (+2 at level 1) to checks using these skills.</dd></div><div><dt>Tool proficiency</dt><dd>${background === 'Soldier' ? 'One gaming set of your choice' : backgrounds[background].tool}.</dd></div></dl></div>
    ${backgroundFields(view, backgroundMagic)}`)}
  ${page(4, `${heading('05', 'Ability scores', 'Assign scores, then apply your background increases.')}<div class="fields">${select('method', 'Score method', ['Standard array', 'Point buy', 'Rolled scores'])}</div><p class="rule-note">${method === 'Standard array' ? 'Assign 15, 14, 13, 12, 10 and 8 once each.' : method === 'Point buy' ? 'Spend up to 27 points; scores range from 8 to 15. Costs: 8–13 cost 0–5, 14 costs 7, 15 costs 9.' : 'Each ability rolls four six-sided dice. The lowest die is dropped; the remaining three are added together. Swap rolls to assign them to different abilities.'}</p>${method === 'Point buy' ? '<div id="point-buy-tracker" class="point-tracker" role="status" aria-live="polite"></div>' : ''}<p class="class-hint">A score of 10 or 11 gives a +0 modifier. Every two points change it by 1. For example, 14 Intelligence gives +2 to Arcana, History, Investigation, Nature and Religion. Training adds another +2 at level 1. The totals below include your background increases and proficiencies, before situational bonuses.</p>
    <div class="fields scores ${method === 'Rolled scores' ? 'rolled-scores' : ''}">
    ${abilities.map((ability, i) => `<div class="score-card">
      ${method === 'Rolled scores' ? rolledScore(ability, i, data) : `<label>${ability}<input type="number" name="score${i}" required min="8" max="15" value="${[15, 14, 13, 12, 10, 8][i]}"></label>`}
      <div class="score-guide" data-score-guide="${i}" aria-live="polite"></div>
    </div>`).join('')}</div><p class="rule-note ability-bonus-info"><strong>${background} background:</strong> You can increase ${backgrounds[background].abilities.join(', ')}. Increase one by 2 and a different one by 1, or increase all three by 1 (maximum score 20).</p><div class="fields ability-bonus">${select('bonusMode', 'Background increase', ['+2 and +1', '+1 to all three'])}${(data.get('bonusMode') || '+2 and +1') === '+2 and +1' ? select('bonus2', '+2 ability', backgrounds[background].abilities) + select('bonus1', '+1 ability', backgrounds[background].abilities) : ''}</div>`)}
  ${steps.length > 5 ? page(5, `${heading('06', 'Level 1 choices', `Make your starting ${characterClass} choices.`)}<div class="rule-note">${summaryList(summaryItems(classes[characterClass].features))}</div>
    ${levelChoices(view)}`) : ''}
  <div id="errors" class="errors" role="alert" tabindex="-1" hidden></div>${step === 0 ? '' : `<div class="actions"><button type="button" class="secondary" id="back">← Back</button>${step < steps.length - 1 ? '<button type="button" id="next">Continue <span>→</span></button>' : '<button type="submit">Create character <span>→</span></button>'}</div>`}</form><section id="sheet" class="sheet" hidden aria-live="polite"></section><footer>${step === 0 ? '<nav aria-label="Site"><a href="?icarel">Explore Icarel →</a> &nbsp; <a href="./dev-tools/">Dev tools</a></nav>' : ''}Rules based on <a href="https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf">SRD 5.2.1</a>. See the project README for attribution.</footer></div>`;
}
