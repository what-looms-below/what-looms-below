import { portraitTheme, renderPortrait } from './portrait.ts';
import { hero } from './roster.ts';
import type { OverworldRenderer } from './overworld.ts';
import { frameSize, previewHeight } from './walk.ts';
import { guide, type Entry } from './origin-guide.ts';
import { backgrounds, classes, species, type Species, type CharacterClass, type Background } from './rules.ts';
import { outfits, type SpriteAppearance } from './sprite.ts';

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
    ${stage === 'background' ? '<button type="button" class="secondary" id="gallery-motion">Pause</button>' : ''}
    <p class="inscription">Choose your ${stage}</p>
    <h2 tabindex="-1">“${prompts[stage]}”</h2>
    <p id="lore" role="status">Select a ${stage} to see its traits before confirming.</p>
    <p id="gallery-warning" role="status" hidden>Some character images could not load.</p>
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
  button.querySelectorAll('canvas').forEach((canvas, i) => {
    const characterClass = job ?? (['Ranger', 'Fighter', 'Bard'] as const)[i];
    sprites.set(canvas, hero(ancestry, characterClass, ['3', '1', '2'][i]));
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
  const warning = form.querySelector<HTMLElement>('#gallery-warning')!;
  if (stage === 'background') {
    renderer.drawGallery(sprites, form.querySelector<HTMLButtonElement>('#gallery-motion')!, warning);
    return;
  }
  renderer.stop();
  for (const [canvas, look] of sprites) {
    void renderPortrait(canvas, look, portraitTheme(look.species, '', '')).catch(() => { warning.hidden = false; });
  }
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
    species: /^(skinDye|hairDye|lineage|speciesMagicAbility|elfSkill|highElfCantrip|human|hornShape)/,
  };
  for (const key of [...data.keys()]) if (dependent[stage].test(key)) data.delete(key);
  data.set(stage, name);
}
