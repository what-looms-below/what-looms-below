import type { Battle, Participant } from './battle';
import type { Point } from './map';

function enemyPortrait(root: string, actor: Participant) {
  const image = new Image();
  image.src = root + 'icarel/' + (actor.enemyKind === 'harpy' ? 'harpy.png' : 'coconut-crab.png');
  if (actor.enemyKind === 'harpy') image.style.objectPosition = 'center';
  image.alt = '';
  return image;
}

export function turnOrder(root: HTMLElement, portrait: (actor: Participant) => HTMLCanvasElement, redraw: () => void, assetRoot: string) {
  const list = root.querySelector<HTMLOListElement>('.turn-order')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.viewport > canvas')!;
  const label = root.querySelector<HTMLElement>('.actor-highlight')!;
  const entries = new Map<Participant, HTMLLIElement>();
  let project: ((point: Point) => Point) | undefined;
  let cursor: Point | undefined;
  let linked: Participant | undefined;
  let highlighted: Participant | undefined;

  function refresh() {
    if (!project) return;
    let actor = linked;
    if (cursor) {
      // Test in canvas pixels so zoom and device resolution don't change the hit area.
      // Use the nearest sprite center where adjacent silhouettes overlap.
      let closest = Infinity;
      for (const candidate of entries.keys()) {
        const center = project(candidate.position);
        const dx = (cursor.x - center.x) * canvas.width / 100;
        const dy = (cursor.y - center.y) * canvas.height / 100;
        const hero = !candidate.home;
        const distance = Math.hypot(dx, dy + (hero ? 11 : 0));
        if (Math.abs(dx) <= 18 && dy >= (hero ? -35 : -13) && dy <= 11 && distance < closest) {
          closest = distance;
          actor = candidate;
        }
      }
    }
    if (actor !== highlighted) {
      if (highlighted) entries.get(highlighted)?.classList.remove('inspected');
      highlighted = actor;
      label.hidden = !actor;
      // Hover can change during projection, and reduced motion has no idle redraw.
      requestAnimationFrame(redraw);
      if (actor) entries.get(actor)?.classList.add('inspected');
    }
    if (!actor) return;
    const center = project(actor.position);
    label.style.left = center.x + '%';
    label.style.top = center.y - 100 * (actor.home ? 15 : 37) / canvas.height + '%';
    const text = actor.home ? actor.name + (actor.withdrawn ? ' · Withdrawn (+2 AC)' : '') :
      actor.name + ' · ' + actor.hp + '/' + actor.maxHp + ' HP';
    if (label.textContent !== text) label.textContent = text;
  }

  function clearHover() {
    cursor = linked = undefined;
    refresh();
  }

  function link(element: HTMLElement, actor: Participant) {
    const inspect = () => {
      cursor = undefined;
      linked = actor;
      refresh();
    };
    const leave = () => {
      if (linked === actor) clearHover();
    };
    element.addEventListener('pointerenter', inspect);
    element.addEventListener('pointerleave', leave);
    element.addEventListener('focusin', inspect);
    element.addEventListener('focusout', leave);
  }

  function offerTarget(actor: Participant, choose: () => void, description: string) {
    const row = entries.get(actor);
    if (!row) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.title = description;
    button.setAttribute('aria-label', description);
    button.onclick = choose;
    row.tabIndex = -1;
    row.append(button);
  }

  function clearAttacks() {
    for (const row of entries.values()) {
      row.querySelector('button')?.remove();
      row.tabIndex = 0;
    }
    clearHover();
  }

  canvas.addEventListener('pointermove', event => {
    if (!entries.size || event.pointerType === 'touch') return;
    linked = undefined;
    cursor = { x: 100 * event.offsetX / canvas.clientWidth, y: 100 * event.offsetY / canvas.clientHeight };
    refresh();
  });
  canvas.addEventListener('pointerleave', clearHover);

  function show(battle?: Battle) {
    if (!battle || battle.finished) {
      clearHover();
      list.hidden = true;
      list.replaceChildren();
      entries.clear();
      return;
    }
    list.hidden = false;
    // Keep portrait nodes stable as participants move and take damage.
    for (const [actor, row] of entries) {
      if (!battle.order.includes(actor)) {
        if (actor === highlighted) clearHover();
        row.remove();
        entries.delete(actor);
      }
    }
    for (const actor of battle.order) {
      let row = entries.get(actor);
      if (!row) {
        row = document.createElement('li');
        row.tabIndex = 0;
        link(row, actor);
        const label = document.createElement('span');
        label.textContent = actor.name;
        const health = document.createElement('div');
        health.className = 'portrait-health';
        health.setAttribute('aria-hidden', 'true');
        const image = battle.isHero(actor) ? portrait(actor) : enemyPortrait(assetRoot, actor);
        image.setAttribute('aria-hidden', 'true');
        row.append(image, health, label);
        if (battle.isHero(actor)) row.append(document.createElement('small'));
        list.append(row);
        entries.set(actor, row);
      }
      const ratio = actor.hp / actor.maxHp;
      const health = row.querySelector<HTMLElement>('.portrait-health')!;
      health.style.setProperty('--remaining', ratio * 100 + '%');
      health.classList.toggle('low', ratio <= .25);
      health.classList.toggle('wounded', ratio > .25 && ratio <= .5);
      row.classList.toggle('withdrawn', !!actor.withdrawn);
      row.classList.toggle('dodging', battle.dodging(actor));
      const conditions = [actor.hiddenDC && 'Hidden', actor.prone && 'Prone', actor.grappledBy && 'Grappled', battle.holding(actor) && 'Holding'].filter(Boolean);
      if (battle.isHero(actor) && !actor.hp) conditions.unshift(actor.death.stable ? 'Stable' : 'Dying');
      if (battle.isHero(actor) && actor.armed) conditions.push('Armed ' + actor.armed.name);
      if (battle.luredBy(actor)) conditions.push('Charmed, incapacitated');
      if (battle.singing(actor)) conditions.push('Luring Song');
      const focus = battle.effects.focus(actor);
      if (focus) conditions.push('◆ ' + focus.spell.name);
      for (const name of battle.effects.duration(actor)) if (name !== focus?.spell.name) conditions.push(name);
      if (actor.tempHp) conditions.push('+' + actor.tempHp + ' temp HP');
      if (battle.medicineHelpers(actor).length) conditions.push('Medicine aid');
      if (battle.helpers(actor).length) conditions.push(battle.isHero(actor) ? 'Stealth aid' : 'Distracted');
      row.querySelector('span')!.textContent = [actor.name, ...conditions].join(' · ');
      row.title = actor.name + ' · Initiative ' + actor.initiative + (actor.withdrawn ? ' · Withdrawn (+2 AC)' : '');
      row.title += actor.reactionReady ? ' · Reaction available' : ' · Reaction spent';
      if (battle.dodging(actor)) row.title += ' · Dodging';
      if (actor.hiddenDC) row.title += ' · Perception DC ' + actor.hiddenDC;
      if (conditions.length) row.title += ' · ' + conditions.join(' · ');
      if (battle.isHero(actor) !== battle.isHero(battle.active) && battle.cover(battle.active, actor) === 'total') {
        row.title += ' · Total cover';
      }
      const amount = row.querySelector('small');
      if (amount) amount.textContent = battle.isHero(actor) && !actor.hp ?
        actor.death.stable ? 'Stable' : 'S ' + actor.death.successes + ' / F ' + actor.death.failures :
        actor.hp + '/' + actor.maxHp;
      const accessibleHp = amount ? amount.textContent : Math.round(ratio * 100) + '%';
      row.setAttribute('aria-label', row.title + ' · ' + accessibleHp + ' HP');
      if (battle.active === actor) {
        row.setAttribute('aria-current', 'step');
        if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
          list.scrollTop = row.offsetTop;
        }
      } else row.removeAttribute('aria-current');
    }
  }

  return { show, link, offerTarget, clearAttacks,
    get highlighted() { return highlighted; },
    position(current: (point: Point) => Point) {
      project = current;
      refresh();
    },
  };
}
