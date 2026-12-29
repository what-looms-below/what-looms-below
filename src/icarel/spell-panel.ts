import { trigger } from './level-one';
import type { Battle, Participant } from './battle';
import type { Spell } from './level-one';
import { affected } from './casting';
import type { Point } from './map';

interface Controls {
  current: () => Battle | undefined;
  ready: () => boolean;
  targeting: () => boolean;
  clear: () => void;
  cancel: () => void;
  offer: (target: Participant, button: HTMLButtonElement, label: string, resolve: () => void) => void;
  refresh: () => void;
  describe: (message: string) => void;
}

export function spellPanel(root: HTMLElement, assetRoot: string, controls: Controls) {
  const panel = root.querySelector<HTMLElement>('.spell-panel')!;
  const select = panel.querySelector('select')!;
  const cast = panel.querySelector('button')!;
  const icon = panel.querySelector('i')!;
  const element = panel.querySelector<HTMLSelectElement>('#orb-type')!;
  const finish = panel.querySelector<HTMLButtonElement>('#finish-spell')!;
  const stop = root.querySelector<HTMLButtonElement>('#drop-focus')!;
  const dash = root.querySelector<HTMLButtonElement>('#magic-dash')!;
  const jump = root.querySelector<HTMLButtonElement>('#magic-jump')!;
  const berry = root.querySelector<HTMLButtonElement>('#eat-berry')!;
  const escape = root.querySelector<HTMLButtonElement>('#escape-vines')!;
  const layer = root.querySelector<HTMLElement>('.spell-layer')!;
  const sheet = 'url("' + assetRoot + 'icarel/level-one.png")';
  let choosing = false;
  let previous: Participant | undefined;
  let selected: Participant[] = [];
  let project: ((point: Point) => Point) | undefined;

  function sprite(node: HTMLElement, frame: number) {
    node.style.backgroundImage = sheet;
    node.style.backgroundPosition = (frame % 4) * 100 / 3 + '% ' + Math.floor(frame / 4) * 100 / 3 + '%';
  }
  function show(actor: Participant, spell: Spell) {
    if (!project) return;
    const node = document.createElement('i');
    sprite(node, spell.icon);
    const point = project(actor.position);
    node.style.left = point.x + '%';
    node.style.top = point.y + '%';
    layer.append(node);
    window.setTimeout(() => node.remove(), 850);
  }
  function update(battle: Battle, ready: boolean) {
    const actor = battle.active;
    const busy = !ready || controls.targeting();
    const focus = battle.effects.focus(actor);
    stop.hidden = !focus;
    stop.disabled = busy;
    stop.textContent = 'End ' + (focus?.spell.name ?? '');
    jump.hidden = !battle.effects.active(actor, 'Jump');
    jump.disabled = busy || (!battle.jumping && !battle.canJump());
    jump.textContent = battle.jumping ? 'Cancel jump' : 'Jump';
    jump.setAttribute('aria-pressed', String(battle.jumping));
    berry.hidden = !battle.isHero(actor) || !actor.berries;
    berry.disabled = busy || !!battle.bonusAction || actor.hp >= actor.maxHp;
    if (battle.isHero(actor)) berry.textContent = 'Eat berry (' + actor.berries + ')';
    dash.hidden = !battle.effects.active(actor, 'Expeditious Retreat');
    dash.disabled = busy || !!battle.bonusAction;
    escape.hidden = !battle.isHero(actor) || !battle.effects.restrained(actor);
    escape.disabled = busy || !!battle.action;
    panel.hidden = !battle.isHero(actor) || !actor.spells.length;
    if (!battle.isHero(actor) || !actor.spells.length) return;
    const previousIndex = previous === actor ? select.selectedIndex : 0;
    previous = actor;
    select.replaceChildren();
    for (const spell of actor.spells) {
      const transfer = battle.effects.transfer(actor, spell);
      const cost = transfer ? 'Move' : spell.free ? spell.free + ' free' : actor.slots + (actor.slots === 1 ? ' slot' : ' slots');
      const timing = trigger(spell.name) ?? (spell.bonus ? 'Bonus' : '');
      const label = spell.name + (spell.concentration ? ' ◆' : '') + (timing ? ' · ' + timing : '') + ' · ' + cost;
      const option = new Option(label, spell.name);
      option.title = spell.description;
      select.add(option);
    }
    select.selectedIndex = Math.max(0, previousIndex);
    const spell = actor.spells[select.selectedIndex];
    sprite(icon, spell.icon);
    select.title = spell.description + (spell.range ? ' · ' + spell.range + ' ft' : '') +
      (spell.concentration ? ' · Concentration' : '');
    element.hidden = spell.name !== 'Chromatic Orb';
    select.disabled = element.disabled = busy;
    cast.disabled = !choosing && (busy || !battle.spellTargets(spell).length);
    const timing = trigger(spell.name);
    cast.textContent = choosing ? 'Cancel' : actor.armed === spell ? 'Disarm' :
      timing ? 'Arm · ' + timing : 'Cast L1';
    cast.title = select.title + (spell.concentration && focus ? ' · Replaces ' + focus.spell.name : '');
    finish.hidden = !choosing || !selected.length;
    finish.textContent = 'Cast now (' + selected.length + ')';
  }
  function clearPreview() {
    layer.querySelectorAll('.spell-preview').forEach(node => node.remove());
  }
  function preview(battle: Battle, group: Participant[]) {
    clearPreview();
    if (!project || group.length < 2) return;
    for (const actor of group) {
      const node = document.createElement('span');
      node.className = 'spell-preview';
      const p = project(actor.position);
      node.style.left = p.x + '%';
      node.style.top = p.y + '%';
      node.textContent = battle.isHero(actor) ? 'Ally' : 'Hit area';
      layer.append(node);
    }
  }
  function reset() { clearPreview(); choosing = false; selected = []; }
  function commit(battle: Battle, spell: Spell) {
    const result = battle.cast(spell, selected, element.value);
    if (result) for (const target of result) show(target, spell);
    controls.clear();
    controls.refresh();
  }
  function choose(battle: Battle, spell: Spell) {
    const actor = battle.active;
    if (!battle.isHero(actor)) return;
    clearPreview();
    choosing = true;
    const missiles = spell.name === 'Magic Missile';
    for (const target of battle.spellTargets(spell)) {
      if (!missiles && selected.includes(target)) continue;
      const button = document.createElement('button');
      button.classList.add(spell.aim === 'enemy' ? 'hostile-spell' : 'friendly-spell');
      const count = selected.filter(t => t === target).length;
      if (count) button.dataset.help = count + ' dart' + (count > 1 ? 's' : '');
      const group = affected(battle.order, actor, spell, target, battle.cover);
      button.title = spell.name + ' · ' + group.map(t => t.name).join(', ');
      button.onpointerenter = button.onfocus = () => {
        controls.describe(button.title);
        preview(battle, group);
      };
      button.onpointerleave = button.onblur = clearPreview;
      controls.offer(target, button, button.title, () => {
        selected.push(target);
        if (selected.length >= spell.targets) commit(battle, spell);
        else choose(battle, spell);
      });
    }
    if (!controls.targeting()) return commit(battle, spell);
    controls.describe(spell.name + ' · ' + spell.description + (spell.targets > 1 ? ' · Choose up to 3' : '') +
      (spell.concentration && battle.effects.focus(actor) ? ' · Replaces concentration' : ''));
    controls.refresh();
  }
  finish.onclick = () => {
    const battle = controls.current();
    if (battle && choosing && battle.isHero(battle.active)) commit(battle, battle.active.spells[select.selectedIndex]);
  };
  select.onchange = () => controls.refresh();
  cast.onclick = event => {
    if (choosing) return controls.cancel();
    const battle = controls.current();
    if (!battle || !controls.ready() || !battle.isHero(battle.active) || controls.targeting()) return;
    const spell = battle.active.spells[select.selectedIndex];
    if (!battle.spellTargets(spell).length) return;
    controls.clear();
    if (spell.aim === 'self') {
      selected = [battle.active];
      return commit(battle, spell);
    }
    choose(battle, spell);
    if (event.detail === 0) root.querySelector<HTMLButtonElement>('.attack-targets button')?.focus({ preventScroll: true });
  };
  stop.onclick = () => {
    const battle = controls.current();
    if (battle && controls.ready() && !controls.targeting()) battle.effects.stop(battle.active);
    controls.refresh();
  };
  jump.onclick = () => { controls.current()?.toggleJump(); controls.refresh(); };
  berry.onclick = () => { controls.current()?.eatBerry(); controls.refresh(); };
  dash.onclick = () => { controls.current()?.retreatDash(); controls.refresh(); };
  escape.onclick = () => { controls.current()?.escapeVines(); controls.refresh(); };
  return { show, update, reset, cast, get choosing() { return choosing; },
    position(fn: (point: Point) => Point) { project = fn; } };
}
