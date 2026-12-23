import type { OverworldRenderer } from './overworld.ts';
import { frameSize, previewHeight } from './walk.ts';
import { guide, type Entry } from './origin-guide.ts';
import { backgrounds, classes, species, type Species, type CharacterClass, type Background } from './rules.ts';
import { defaultHorns, outfits, type SpriteAppearance } from './sprite.ts';

export const stages = ['name', 'species', 'class', 'background'] as const;
export type Stage = typeof stages[number];
type Grid = Exclude<Stage, 'name'>;

const options = {
  species,
  class: (Object.keys(classes) as CharacterClass[]).sort(),
  background: Object.keys(backgrounds) as Background[],
};

const prompts = {
  species: 'Who are your people?',
  class: 'What is your calling?',
  background: 'What life did you leave behind?',
};

export function opening(stage: Stage | null, ancestry: Species, job: CharacterClass, past: Background): string {
  const fields = `<input type="hidden" name="species" value="${ancestry}">
    <input type="hidden" name="class" value="${job}">
    <input type="hidden" name="background" value="${past}">
    <input type="${stage === 'name' ? 'text' : 'hidden'}" name="name" aria-label="Character name" maxlength="80" required autocomplete="off">`;
  if (!stage) return fields;
  if (stage === 'name') return `<div class="summons">
    <p class="inscription">A voice beyond the veil</p>
    <h2 tabindex="-1">“What is your name?”</h2>
    ${fields}
    <button type="submit">Speak my name →</button>
    <button type="button" id="load">View saved character</button>
  </div>`;
  return `${fields}<div class="audience">
    <button type="button" class="secondary" id="back">← Back</button>
    <button type="button" class="secondary" id="gallery-motion">Pause</button>
    <p class="inscription">Choose your ${stage}</p>
    <h2 tabindex="-1">“${prompts[stage]}”</h2>
    <p id="lore" role="status">Select a ${stage} to see its traits before confirming.</p>
    <p id="gallery-warning" role="status" hidden>Some overworld sprites could not load.</p>
    <div class="gallery ${stage}">${options[stage].map(name => `
      <button type="button" data-option="${name}" aria-haspopup="dialog">
        <span aria-hidden="true">${`<canvas width="${frameSize}" height="${previewHeight}"></canvas>`.repeat(3)}</span>${name}
      </button>`).join('')}
    </div>
    <dialog aria-labelledby="entry-title"></dialog>
  </div>`;
}

const costumes: Record<Background, CharacterClass> = {
  Acolyte: 'Cleric', Criminal: 'Rogue', Sage: 'Wizard', Soldier: 'Fighter',
};

function addTrio(sprites: Map<HTMLCanvasElement, SpriteAppearance>, button: HTMLElement, ancestry: Species, job?: CharacterClass): void {
  const skins: Partial<Record<Species, string[]>> = {
    Orc: ['#759578', '#a8ad75', '#597a68'], Tiefling: ['#b26278', '#9773bd', '#cb684a'],
    Dragonborn: ['#469d98', '#cc8744', '#b74938'], Goliath: ['#897879', '#a4a8ba', '#827e92'],
  };
  // Give each card a stable cast, including when revisiting a grid.
  const row = job ? options.class.indexOf(job) : species.indexOf(ancestry);
  const styles = ['Long', 'Bun', 'Curls', 'Mohawk', 'Bob', 'Locs', 'Short', 'Afro', 'Buzz cut'];
  const hairColors = ['#492e23', '#eee0bd', '#b95732', '#281f32', '#a47a51', '#e3b35e', '#433043'];
  const beards = ['Stubble', 'Trimmed', 'French', 'None', 'Medium', 'Chevron'];
  const hats: Partial<Record<CharacterClass, string>> = {
    Wizard: 'Wizard hat', Rogue: 'Hood', Monk: 'Headband', Cleric: 'Tiara',
    Ranger: 'Hood', Paladin: 'Crown', Bard: 'Headband', Sorcerer: 'Tiara',
  };
  button.querySelectorAll('canvas').forEach((canvas, i) => {
    const hairColor = hairColors[(row + i * 2) % hairColors.length];
    const characterClass = job ?? (['Ranger', 'Fighter', 'Bard'] as const)[i];
    const look: SpriteAppearance = {
      species: ancestry, characterClass, gender: ['Female', 'Male', 'Neutral'][i],
      skinColor: (skins[ancestry] ?? ['#93573f', '#cb9067', '#efbe91'])[(row + i) % 3],
      hairColor, beardColor: hairColor, eyeColor: '#378887',
      hairStyle: styles[(row + i * 4) % styles.length],
      beardStyle: ancestry === 'Dwarf' ? ['None', 'Long', 'Braided'][i] : i === 1 ? beards[row % beards.length] : 'None', hornShape: defaultHorns(ancestry),
      headwear: job && (i === 1 || job === 'Wizard' || job === 'Rogue') ? hats[job] ?? 'None' : 'None',
      eyewear: (characterClass === 'Wizard' || ancestry === 'Gnome') && i === 1 ? 'Round glasses' : 'None',
    };
    sprites.set(canvas, look);
  });
}

function describe(name: string, entry: Entry): string {
  return `<h2 id="entry-title" tabindex="-1" autofocus>${name}</h2>
    <p class="tale">${entry.lore}</p>
    ${entry.facts ? `<p class="facts">${entry.facts}</p>` : ''}
    ${entry.traits.map(([title, flavor, effect]) => `<article>
      <h3>${title}</h3><em>${flavor}</em><p>${effect}</p>
    </article>`).join('')}
    <div class="verdict"><button type="button" class="secondary" data-close>Back</button>
    <button type="button" data-confirm>Confirm ${name} →</button></div>`;
}

export function bindGrid(form: HTMLFormElement, stage: Grid, ancestry: Species, renderer: OverworldRenderer, confirm: (name: string) => void): void {
  const sprites = new Map<HTMLCanvasElement, SpriteAppearance>();
  const dialog = form.querySelector('dialog')!;
  const lore = form.querySelector<HTMLElement>('#lore')!;
  const hint = lore.textContent;
  form.querySelectorAll<HTMLButtonElement>('[data-option]').forEach(button => {
    const name = button.dataset.option!;
    const entry = stage === 'species' ? guide.species(name as Species) :
      stage === 'class' ? guide.class(name as CharacterClass) : guide.background(name as Background);
    addTrio(sprites, button, stage === 'species' ? name as Species : ancestry,
      stage === 'class' ? name as CharacterClass : stage === 'background' ? costumes[name as Background] : undefined);
    const preview = () => { lore.textContent = entry.lore; };
    const reset = () => { lore.textContent = hint; };
    button.onmouseenter = button.onfocus = preview;
    button.onmouseleave = button.onblur = reset;
    button.onclick = () => {
      dialog.innerHTML = describe(name, entry);
      dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => dialog.close();
      dialog.querySelector<HTMLButtonElement>('[data-confirm]')!.onclick = () => {
        dialog.close();
        confirm(name);
      };
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  });
  renderer.drawGallery(sprites, form.querySelector<HTMLButtonElement>('#gallery-motion')!,
    form.querySelector<HTMLElement>('#gallery-warning')!);
}

// Commit only on confirmation. Keep custom dyes and unrelated later choices.
export function commitChoice(data: FormData, stage: Grid, name: string): void {
  const previous = data.get(stage);
  if (previous === name) return;
  if (stage === 'class') {
    for (const key of ['primaryColor', 'secondaryColor'] as const) {
      if (data.get(key) === outfits[previous as CharacterClass][key]) data.delete(key);
    }
  }
  const dependent = {
    class: /^(classSkill|classEquipment|classTool|bardInstrument|expertise|mastery|druidCantrip|druidSpell|classCantrip|classSpell|spellbook|divineOrder|invocation|tome|fightingStyle|order|rogueLanguage)/,
    background: /^(bonus1|bonus2|backgroundEquipment|backgroundMagic|gamingSet)/,
    species: /^(lineage|speciesMagicAbility|elfSkill|highElfCantrip|human|hornShape)/,
  };
  for (const key of [...data.keys()]) if (dependent[stage].test(key)) data.delete(key);
  data.set(stage, name);
}
