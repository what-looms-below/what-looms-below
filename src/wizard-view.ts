import { classCantripCount, classSpellcasting, invocations, masteryCount, tomeCantrips, tomeRituals } from './class-choices.ts';
import { directions, previewHeight } from './walk.ts';
import { defaultHorns, hornShapes, outfits, hairStyles, beardStyles, headwearStyles } from './sprite.ts';
import { abilities, abilityRoll, backgrounds, classes, artisanTools, languages, meleeWeapons, musicalInstruments, originFeatDescription, rareLanguages, rogueWeapons, skills, species, speciesTraits, spells, tools, weapons, type Background, type CharacterClass, type Species, type SpellList } from './rules.ts';

const origins = ['Alert', 'Magic Initiate', 'Savage Attacker', 'Skilled'];
const magicAbilities = ['Intelligence', 'Wisdom', 'Charisma'];
const lineages: Partial<Record<Species, string[]>> = {
  Dragonborn: ['Black (Acid)', 'Blue (Lightning)', 'Brass (Fire)', 'Bronze (Lightning)', 'Copper (Acid)', 'Gold (Fire)', 'Green (Poison)', 'Red (Fire)', 'Silver (Cold)', 'White (Cold)'],
  Elf: ['Drow', 'High Elf', 'Wood Elf'], Gnome: ['Forest Gnome', 'Rock Gnome'], Goliath: ['Cloud’s Jaunt', 'Fire’s Burn', 'Frost’s Chill', 'Hill’s Tumble', 'Stone’s Endurance', 'Storm’s Thunder'], Tiefling: ['Abyssal', 'Chthonic', 'Infernal'],
};
const select = (name: string, label: string, values: readonly string[], required = true): string => `<label>${label}<select name="${name}" ${required ? 'required' : ''}><option value="">Choose…</option>${values.map(value => `<option>${value}</option>`).join('')}</select></label>`;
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

export function wizardMarkup(view: WizardView): string {
  const { data, step, steps, characterClass, ancestry, background, order, humanFeat, method, magicList } = view;
  const backgroundMagic: SpellList | null = background === 'Acolyte' ? 'Cleric' : background === 'Sage' ? 'Wizard' : null;
  const equipmentOptions = classes[characterClass].equipment.map((value, i) => `${String.fromCharCode(65 + i)}: ${value}`);
  const magicFields = (prefix: string, spellList: SpellList): string => `<div class="subsection"><h3>Magic Initiate · ${spellList}</h3>${select(`${prefix}Ability`, 'Spellcasting ability', magicAbilities)}${choices(`${prefix}Cantrip`, 'Choose two cantrips', 2, spells[spellList].cantrips)}${select(`${prefix}Spell`, 'Level 1 spell', spells[spellList].level1)}</div>`;
  const spellcasting = classSpellcasting[characterClass];
  const divineOrder = String(data.get('divineOrder') || 'Protector');
  const invocation = String(data.get('invocation') || '');
  const mastery = masteryCount(characterClass);
  const classTools = characterClass === 'Bard' ? choices('classTool', 'Choose three musical instrument proficiencies', 3, musicalInstruments) + (String(data.get('classEquipment') || '').startsWith('A:') ? select('bardInstrument', 'Starting equipment instrument', musicalInstruments) : '') : characterClass === 'Monk' ? select('classTool0', 'Artisan’s tool or musical instrument proficiency', [...artisanTools, ...musicalInstruments]) : '';
  const spellChoices = spellcasting ? (classCantripCount(characterClass, divineOrder) ? choices('classCantrip', characterClass + ' cantrips', classCantripCount(characterClass, divineOrder), spellcasting.cantrips) : '') + (characterClass === 'Wizard' ? choices('spellbook', 'Spellbook · choose six level 1 Wizard spells', 6, spellcasting.level1) : '') + choices('classSpell', characterClass + ' prepared spells' + (characterClass === 'Wizard' ? ' · choose from your spellbook' : ''), spellcasting.preparedCount, spellcasting.level1) : '';
  const tomeChoices = invocation === 'Pact of the Tome' ? choices('tomeCantrip', 'Book of Shadows · choose three new cantrips', 3, tomeCantrips) + choices('tomeRitual', 'Book of Shadows · choose two new level 1 rituals', 2, tomeRituals) : '';
  const page = (index: number, content: string): string => `<section class="wizard-page" data-step="${index}" ${index === step ? '' : 'hidden'}>${content}</section>`;
  return `<div class="shell"><header><nav aria-label="Site"><a href="?icarel">Explore Icarel →</a> &nbsp; <a href="./dev-tools/">Dev tools</a></nav><p class="eyebrow">WHAT LOOMS BELOW <span> / </span> CHARACTER CREATION</p><h1>Begin your story<span>.</span></h1><p class="intro">Create a level 1 adventurer using the SRD 5.2.1 rules. Your character stays on this device.</p></header>
  <nav class="stepper" aria-label="Character creation progress"><ol>${steps.map((name, index) => `<li class="${index === step ? 'active' : index < step ? 'completed' : ''}"><button type="button" class="step-link" data-goto="${index}" ${index === step ? 'aria-current="step"' : ''} ${index > step ? 'disabled' : ''}><span>${String(index + 1).padStart(2, '0')}</span>${name}</button></li>`).join('')}</ol></nav>
  <form id="creator" novalidate>
  ${page(0, `${heading('01', 'General information', 'Choose the foundations of your adventurer. You can make detailed choices in the following steps.')}<div class="fields"><label>Character name<input name="name" maxlength="80" required autocomplete="off" placeholder="Your character’s name"></label>${select('alignment', 'Alignment', ['Lawful Good', 'Neutral Good', 'Chaotic Good', 'Lawful Neutral', 'Neutral', 'Chaotic Neutral', 'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'])}</div><div class="general-choices"><div class="general-choice">${select('species', 'Species', species)}${summaryList(summaryItems(speciesTraits[ancestry]))}<small>Lineage and appearance are selected on the Species step.</small></div><div class="general-choice">${select('class', 'Class', Object.keys(classes))}${summaryList([`Hit die: d${classes[characterClass].hitDie}`, `Saving throws: ${classes[characterClass].saves}`, ...summaryItems(classes[characterClass].features)])}<small>Choose class skills and equipment on the Class step.</small></div><div class="general-choice">${select('background', 'Origin background', Object.keys(backgrounds))}${summaryList([`Origin feat: ${backgrounds[background].feat}`, `Skill proficiencies: ${backgrounds[background].skills.join(' and ')}`, `Eligible abilities: ${backgrounds[background].abilities.join(', ')}`])}<small>Background details, equipment, and languages are on the Origin step.</small></div></div>`)}
  ${page(1, `${heading('02', 'Species & appearance', 'Choose your lineage and make your adventurer your own.')}<p class="selection-summary">Species: <strong>${ancestry}</strong> · Change this on the General step.</p><div class="fields">${lineages[ancestry] ? select('lineage', 'Lineage or ancestry', lineages[ancestry]!) : ''}${['Human', 'Tiefling'].includes(ancestry) ? select('size', 'Size', ['Medium', 'Small']) : ''}${['Elf', 'Gnome', 'Tiefling'].includes(ancestry) ? select('speciesMagicAbility', 'Species spellcasting ability', magicAbilities) : ''}${ancestry === 'Elf' ? select('elfSkill', 'Keen Senses proficiency', ['Insight', 'Perception', 'Survival']) : ''}${ancestry === 'Elf' && data.get('lineage') === 'High Elf' ? select('highElfCantrip', 'High Elf cantrip', spells.Wizard.cantrips) : ''}${ancestry === 'Human' ? select('humanSkill', 'Human skill proficiency', skills) + select('humanFeat', 'Human Origin feat', origins) : ''}</div><div class="rule-note">${summaryList(summaryItems(speciesTraits[ancestry]))}</div><div class="designer"><div class="sprite-previews"><div class="sprite-card"><div class="sprite-stage overworld-stage"><canvas id="overworld-sprite" width="64" height="${previewHeight}" role="img" aria-label="Overworld sprite"></canvas></div><p>OVERWORLD</p></div><div class="sprite-card"><div class="sprite-stage face-stage"><canvas id="face-sprite" width="64" height="64" role="img" aria-label="Face portrait"></canvas></div><p>PORTRAIT</p></div>${walkControls()}<p class="sprite-description">${ancestry} · ${characterClass} <span> / </span> ${outfits[characterClass].description}</p><p class="sprite-description" id="sprite-error" role="status" hidden>Overworld artwork could not load. Check your connection and try again.</p><a class="sprite-description" href="./sprite-credits.txt" target="_blank" rel="noopener">Sprite credits</a></div>${designerControls(characterClass, ancestry)}</div>${ancestry === 'Human' && humanFeat === 'Magic Initiate' ? `<div class="fields">${select('humanMagicList', 'Human Magic Initiate spell list', ['Cleric', 'Druid', 'Wizard'])}</div>${magicFields('humanMagic', magicList)}` : ''}${ancestry === 'Human' && humanFeat === 'Skilled' ? choices('skilled', 'Skilled · choose three skills or tools', 3, [...skills, ...tools]) : ''}`)}
  ${page(2, `${heading('03', 'Class', 'Choose skills and equipment for your class.')}<p class="selection-summary">Class: <strong>${characterClass}</strong> · Change this on the General step.</p><div class="fields">${select('classEquipment', 'Class equipment', equipmentOptions)}</div><div class="rule-note">${summaryList([...summaryItems(classes[characterClass].proficiencies), `Saving throws: ${classes[characterClass].saves}`])}</div>${choices('classSkill', `Choose ${classes[characterClass].count} ${characterClass} skills`, classes[characterClass].count, classes[characterClass].skills)}${classTools}`)}
  ${page(3, `${heading('04', 'Origin', 'Choose equipment and languages for your background.')}<p class="selection-summary">Background: <strong>${background}</strong> · Change this on the General step.</p><div class="fields">${background === 'Soldier' ? select('gamingSet', 'Gaming set proficiency', ['Dice Set', 'Dragonchess Set', 'Playing Cards', 'Three-Dragon Ante Set']) : ''}${select('backgroundEquipment', 'Background equipment', [`A: ${backgrounds[background].equipment}`, 'B: 50 GP'])}</div><div class="background-details" aria-live="polite"><h3>${background} benefits</h3><dl><div><dt>Ability score increases</dt><dd>Choose from ${backgrounds[background].abilities.join(', ')}: increase one by 2 and a different one by 1, or increase all three by 1. You’ll make this choice on the next step.</dd></div><div><dt>Origin feat · ${backgrounds[background].feat}</dt><dd>${originFeatDescription(backgrounds[background].feat)}</dd></div><div><dt>Skill proficiencies</dt><dd>${backgrounds[background].skills.join(' and ')} — add your proficiency bonus (+2 at level 1) to checks using these skills.</dd></div><div><dt>Tool proficiency</dt><dd>${background === 'Soldier' ? 'One gaming set of your choice' : backgrounds[background].tool}.</dd></div></dl></div>${choices('language', 'Languages · Common plus two standard languages', 2, languages)}${backgroundMagic ? magicFields('backgroundMagic', backgroundMagic) : ''}`)}
  ${page(4, `${heading('05', 'Ability scores', 'Assign scores, then apply your background increases.')}<div class="fields">${select('method', 'Score method', ['Standard array', 'Point buy', 'Rolled scores'])}</div><p class="rule-note">${method === 'Standard array' ? 'Assign 15, 14, 13, 12, 10 and 8 once each.' : method === 'Point buy' ? 'Spend up to 27 points; scores range from 8 to 15. Costs: 8–13 cost 0–5, 14 costs 7, 15 costs 9.' : 'Each ability rolls four six-sided dice. The lowest die is dropped; the remaining three are added together. Swap rolls to assign them to different abilities.'}</p>${method === 'Point buy' ? '<div id="point-buy-tracker" class="point-tracker" role="status" aria-live="polite"></div>' : ''}<div class="fields scores ${method === 'Rolled scores' ? 'rolled-scores' : ''}">${abilities.map((ability, i) => method === 'Rolled scores' ? rolledScore(ability, i, data) : `<label>${ability}<input type="number" name="score${i}" required min="8" max="15" value="${[15, 14, 13, 12, 10, 8][i]}"></label>`).join('')}</div><p class="rule-note ability-bonus-info"><strong>${background} background:</strong> You can increase ${backgrounds[background].abilities.join(', ')}. Increase one by 2 and a different one by 1, or increase all three by 1 (maximum score 20).</p><div class="fields ability-bonus">${select('bonusMode', 'Background increase', ['+2 and +1', '+1 to all three'])}${(data.get('bonusMode') || '+2 and +1') === '+2 and +1' ? select('bonus2', '+2 ability', backgrounds[background].abilities) + select('bonus1', '+1 ability', backgrounds[background].abilities) : ''}</div>`)}
  ${page(5, `${heading('06', 'Level 1 choices', `Make your starting ${characterClass} choices.`)}<div class="rule-note">${summaryList(summaryItems(classes[characterClass].features))}</div><div class="fields">${characterClass === 'Fighter' ? select('fightingStyle', 'Fighting Style', ['Archery', 'Defense', 'Great Weapon Fighting', 'Two-Weapon Fighting']) : ''}${characterClass === 'Druid' ? select('order', 'Primal Order', ['Magician', 'Warden']) : ''}${characterClass === 'Cleric' ? select('divineOrder', 'Divine Order', ['Protector', 'Thaumaturge']) : ''}${characterClass === 'Warlock' ? select('invocation', 'Eldritch Invocation', invocations) : ''}${characterClass === 'Rogue' ? select('rogueLanguage', 'Thieves’ Cant: additional language', [...languages, ...rareLanguages]) : ''}</div>${characterClass === 'Rogue' ? choices('expertise', 'Expertise · choose two proficient skills', 2, skills) : ''}${mastery ? choices('mastery', `Weapon Mastery · choose ${mastery} weapon types`, mastery, characterClass === 'Barbarian' ? meleeWeapons : characterClass === 'Rogue' ? rogueWeapons : weapons) : ''}${characterClass === 'Druid' ? choices('druidCantrip', `Druid cantrips · choose ${order === 'Magician' ? 3 : 2}`, order === 'Magician' ? 3 : 2, spells.Druid.cantrips) + choices('druidSpell', 'Prepared Druid spells · choose four', 4, spells.Druid.level1.filter(value => value !== 'Speak with Animals')) : ''}${spellChoices}${tomeChoices}`)}
  <div id="errors" class="errors" role="alert" tabindex="-1" hidden></div><div class="actions">${step > 0 ? '<button type="button" class="secondary" id="back">← Back</button>' : '<button type="button" class="secondary" id="load">View saved character</button>'}${step < steps.length - 1 ? '<button type="button" id="next">Continue <span>→</span></button>' : '<button type="submit">Create character <span>→</span></button>'}</div></form><section id="sheet" class="sheet" hidden aria-live="polite"></section><footer>Rules based on <a href="https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf">SRD 5.2.1</a>. See the project README for attribution.</footer></div>`;
}
