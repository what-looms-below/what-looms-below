import { spellPanel } from './spell-panel';
import { startBattle, type Battle, type Participant } from './battle';
import { weaponLabel, type HeroStats } from './equipment';
import { rollAnimation } from './die';
import { turnOrder } from './turn-order';
import type { Location } from './locations';
import type { Point } from './map';
import type { Motion } from './battle-motion';
import { attackEntry } from './battle-log';
import { burstTypes } from './cantrips';
import { coverLabel } from './cover';
import { cellarLight, hideDC } from './visibility';
import type { CoverObject } from './cover';

export function battlePanel(root: HTMLElement, portrait: (actor: Participant) => HTMLCanvasElement, reduced: MediaQueryList,
  redraw: () => void, retry: () => void, clearInput: () => void, assetRoot = './') {
  const bar = root.querySelector<HTMLElement>('.battle-bar')!;
  const order = turnOrder(root, portrait, redraw, assetRoot);
  const turn = bar.querySelector('strong')!;
  const end = bar.querySelector<HTMLButtonElement>('#end-turn')!;
  const attack = bar.querySelector<HTMLButtonElement>('#attack')!;
  const help = bar.querySelector<HTMLButtonElement>('#battle-help')!;
  const aidSkill = bar.querySelector<HTMLSelectElement>('#aid-skill')!;
  aidSkill.onchange = () => controls();
  function chosenSkill(current: Battle) {
    const actor = current.active;
    return current.isHero(actor) && actor.stats.medicineTrained &&
      (!actor.stats.stealthTrained || aidSkill.value === 'Medicine') ? 'Medicine' : 'Stealth';
  }
  let helping = false;
  const utilize = bar.querySelector<HTMLButtonElement>('#utilize')!;
  const dash = bar.querySelector<HTMLButtonElement>('#dash')!;
  const hide = bar.querySelector<HTMLButtonElement>('#hide')!;
  const legend = root.querySelector<HTMLElement>('.sight-key')!;
  const hideHere = legend.querySelector<HTMLButtonElement>('#hide-here')!;
  const sightStatus = legend.querySelector<HTMLElement>('.sight-status')!;
  let pinned = false;
  let hovering = false;
  let focused = false;
  const posture = bar.querySelector<HTMLButtonElement>('#posture')!;
  const release = bar.querySelector<HTMLButtonElement>('#release')!;
  const dodge = bar.querySelector<HTMLButtonElement>('#dodge')!;
  const disengage = bar.querySelector<HTMLButtonElement>('#disengage')!;
  const wind = bar.querySelector<HTMLButtonElement>('#second-wind')!;
  const weapon = bar.querySelector<HTMLSelectElement>('#weapon')!;
  const burst = bar.querySelector<HTMLSelectElement>('#burst-type')!;
  for (const type of burstTypes) burst.add(new Option(type, type));
  burst.value = 'fire';
  const staff = bar.querySelector<HTMLButtonElement>('#staff')!;
  const overlay = root.querySelector<HTMLElement>('.attack-targets')!;
  const markers = new Map<Participant, HTMLButtonElement>();
  const history = root.querySelector<HTMLDetailsElement>('.battle-history')!;
  const log = history.querySelector<HTMLElement>('[role=log]')!;
  const die = root.querySelector<HTMLElement>('.battle-die')!;
  const defeat = root.querySelector<HTMLElement>('.defeat')!;
  const restart = defeat.querySelector('button')!;
  const prompt = root.querySelector<HTMLDialogElement>('.reaction')!;
  const cleaveTarget = prompt.querySelector<HTMLSelectElement>('#cleave-target')!;
  const reactionPush = prompt.querySelector<HTMLSelectElement>('#reaction-push')!;
  const pushDistance = bar.querySelector<HTMLSelectElement>('#push-distance')!;
  const useMastery = bar.querySelector<HTMLInputElement>('#use-mastery')!;
  const reactionMastery = prompt.querySelector<HTMLInputElement>('#reaction-mastery')!;
  function masteryControl(box: HTMLInputElement, mastery?: string) {
    box.parentElement!.hidden = !mastery || !['Graze', 'Slow', 'Topple'].includes(mastery);
    if (box.dataset.mastery !== mastery) box.checked = true;
    box.dataset.mastery = mastery ?? '';
  }
  for (const select of [pushDistance, reactionPush]) {
    for (const feet of [10, 5, 0]) select.add(new Option(feet ? 'Push ' + feet + ' ft' : 'No push', String(feet)));
  }
  restart.onclick = retry;
  let heroName: string | undefined;
  let equipped: Participant | undefined;
  const displayName = (actor: Participant) => heroName && actor === battle?.hero ? heroName : actor.name;
  let battle: Battle | undefined;
  let loggedRound = 0;
  let rolling = false;
  let motion: Motion | undefined;
  const playerTurn = () => !rolling && !motion && !battle?.reactor && (!battle || (battle.active.hp > 0 && battle.isHero(battle.active) && !battle.luredBy(battle.active)));
  const targeting = () => markers.size > 0;
  const magic = spellPanel(root, assetRoot, {
    current: () => battle, ready: playerTurn, targeting, offer: offerTarget, cancel,
    clear: () => { clearInput(); clearTargets(); },
    describe: message => { turn.textContent = message; },
    refresh: () => { if (targeting()) controls(); else update(); redraw(); },
  });
  function showSight() {
    const active = battle?.active;
    const available = !!battle && !battle.finished && !battle.action && !targeting() &&
      !!active?.hp && battle.isHero(active) && !active.hiddenDC;
    if (!available) pinned = false;
    hide.disabled = !available || !playerTurn();
    hide.setAttribute('aria-pressed', String(pinned));
    legend.hidden = !available || !(pinned || hovering || focused);
    if (legend.hidden || !battle || !active) return;
    legend.querySelector('small')!.hidden = pinned;
    hideHere.hidden = !pinned;
    hideHere.disabled = !battle.concealment(active.position).safe || !playerTurn();
  }
  function describeSight(tile?: Point) {
    if (!battle || legend.hidden) return;
    const active = battle.active;
    const view = battle.concealment(tile ?? active.position);
    const watchers = view.lines.filter(line => line.reason === 'seen').map(line => line.enemy.name);
    const penalty = battle.isHero(active) && active.stats.stealthPenalty;
    const light = view.light === 'dark' ? 'Darkness' : view.light === 'dim' ? 'Dim light' : 'Bright light';
    const assisted = battle.helpers(active).length > 0;
    const modifier = assisted ? penalty ? ' · Help cancels disadvantage' : ' · Advantage' : penalty ? ' · Disadvantage' : '';
    const result = view.safe ? 'Can hide · DC ' + hideDC + modifier :
      'Seen by ' + watchers.join(', ');
    const text = (tile ? 'Destination · ' : 'Here · ') + light + ' · ' + result;
    if (sightStatus.textContent !== text) sightStatus.textContent = text;
  }
  function refreshSight() { showSight(); redraw(); }
  hide.onpointerenter = () => { hovering = true; refreshSight(); };
  hide.onpointerleave = () => { hovering = false; refreshSight(); };
  hide.onfocus = () => { focused = true; refreshSight(); };
  hide.onblur = () => { focused = false; refreshSight(); };
  hide.onclick = () => {
    pinned = !pinned;
    if (!pinned) hovering = focused = false;
    refreshSight();
    if (pinned && !hideHere.disabled) hideHere.focus({ preventScroll: true });
  };
  hideHere.onclick = async () => {
    if (!battle || !playerTurn() || !pinned) return;
    const actor = battle.active;
    const result = battle.hide();
    if (!result) return;
    clearInput();
    rolling = true;
    controls();
    await rollAnimation(die, result.die, actor.name + ' · Stealth', reduced.matches, false);
    rolling = false;
    const dice = result.checks.length > 1 ? (result.assisted ? ' with advantage (' : ' with disadvantage (') +
      result.checks.join(' and ') + ')' : result.assisted ? ' with Help' : '';
    write([actor, ' rolled ' + result.total + ' for Stealth' + dice + ' vs DC ' + hideDC +
      (result.success ? ' and hid.' : ' and failed to hide.')], result.success ? 'hit' : 'miss');
    update();
    redraw();
  };

  function write(message: string | (string | Participant)[], outcome = '') {
    const follow = log.scrollTop + log.clientHeight >= log.scrollHeight - 4;
    const entry = document.createElement('div');
    entry.className = outcome;
    for (const part of typeof message === 'string' ? [message] : message) {
      if (typeof part === 'string') {
        entry.append(part);
      } else {
        const name = document.createElement('strong');
        name.className = battle?.isHero(part) ? 'hero-name' : 'enemy-name';
        name.textContent = displayName(part);
        entry.append(name);
      }
    }
    log.append(entry);
    if (follow) log.scrollTop = log.scrollHeight;
  }

  function controls() {
    if (!battle) return;
    showSight();
    const actor = battle.active;
    const options = battle.attackOptions(actor);
    if (battle.isHero(actor) && (equipped !== actor || weapon.options.length !== options.length)) {
      equipped = actor;
      weapon.replaceChildren();
      for (const label of ['Weapons', 'Cantrips', 'Unarmed actions']) {
        const group = document.createElement('optgroup');
        group.label = label;
        options.forEach((item, index) => {
          const category = item.maneuver ? 'Unarmed actions' : item.spell ? 'Cantrips' : 'Weapons';
          if (category === label) group.append(new Option(weaponLabel(item), String(index)));
        });
        if (group.childElementCount) weapon.append(group);
      }
    }
    const selected = options[weapon.selectedIndex];
    const spell = selected?.spell;
    const ready = playerTurn() && !battle.finished;
    magic.update(battle, ready);
    end.disabled = !ready || targeting();
    const inRange = ready && battle.targets(weapon.selectedIndex).length > 0;
    attack.disabled = magic.choosing || helping || !inRange;
    aidSkill.hidden = !battle.isHero(actor) || !actor.stats.medicineTrained || !actor.stats.stealthTrained ||
      !battle.heroes.some(other => other !== actor && other.hp);
    aidSkill.disabled = !ready || targeting() || !!battle.action;
    help.disabled = !helping && (!ready || targeting() || !battle.helpTargets(chosenSkill(battle)).length);
    help.textContent = helping ? 'Cancel' : 'Help';
    help.title = battle.heroes.length < 2 ? 'Help requires another hero' :
      'Choose a target within 5 ft to distract an enemy, assist a skill, or give first aid (DC 10 Medicine)';
    const maneuver = options[weapon.selectedIndex]?.maneuver;
    attack.textContent = targeting() && !helping && !magic.choosing ? 'Cancel' : selected?.extra ?? (maneuver ? (maneuver === 'Grapple' ? 'Grapple' : 'Shove') : spell ? 'Cast' : 'Attack');
    const blocked = ready && !inRange && battle.inRange(weapon.selectedIndex).length > 0;
    if (blocked) attack.textContent = 'Total cover';
    attack.title = blocked ? 'Move to get a clear shot' : ready && !inRange ? 'No eligible enemies in range' :
      selected?.extra === 'Off-hand' ? 'Spend your bonus action' : selected?.extra ? 'No bonus action needed' : '';
    masteryControl(useMastery, selected?.mastery);
    useMastery.disabled = !ready || targeting() || !!battle.action;
    const actionSpent = !ready || !!battle.action || targeting();
    weapon.disabled = !ready || (!!battle.action && !selected?.extra) || targeting();
    pushDistance.hidden = selected?.mastery !== 'Push';
    pushDistance.disabled = weapon.disabled;
    burst.hidden = spell?.name !== 'Sorcerous Burst';
    burst.disabled = weapon.disabled;
    staff.hidden = !battle.isHero(actor) || !actor.stats.shillelagh || (!!battle.holding(actor) && !!actor.stats.shield);
    staff.disabled = !ready || !!battle.bonusAction || targeting();
    const lever = battle.leverStatus();
    utilize.hidden = !battle.gate;
    utilize.disabled = actionSpent || !(lever === 'open' || lever === 'close');
    utilize.textContent = lever === 'occupied' ? 'Door occupied' : lever === 'open' ? 'Utilize · Open door' :
      lever === 'close' ? 'Utilize · Close door' : 'Utilize';
    utilize.title = lever === 'occupied' ? 'Clear the doorway first' :
      'Stand within 5 ft of the pickaxe lever and spend your action to operate the stone door';
    dash.disabled = actionSpent;
    posture.disabled = !ready || targeting() || !actor.speed || (!!actor.prone && battle.remaining < Math.floor(actor.speed / 2));
    posture.textContent = actor.prone ? 'Stand up' : 'Drop prone';
    release.hidden = !battle.holding(actor);
    release.disabled = !ready || targeting();
    dodge.disabled = actionSpent || actor.speed <= 0;
    disengage.disabled = actionSpent;
    dodge.textContent = battle.dodging(actor) ? 'Dodging' : 'Dodge';
    disengage.textContent = battle.action === 'disengage' ? 'Disengaged' : 'Disengage';
    dash.title = 'Spend your action to move an extra ' + actor.speed + ' ft this turn';
    dash.textContent = battle.action === 'dash' ? 'Dashed' : 'Dash';
    wind.hidden = true;
    if (battle.isHero(actor) && actor.stats.fighterLevel) {
      wind.hidden = false;
      wind.disabled = !ready || targeting() || !battle.canSecondWind();
      wind.textContent = 'Second Wind (' + actor.secondWindUses + ')';
      wind.title = 'Bonus action · Regain 1d10 + ' + actor.stats.fighterLevel + ' HP';
    }
  }

  weapon.onchange = () => { controls(); redraw(); };
  staff.onclick = () => {
    if (!battle || !playerTurn() || targeting() || !battle.shillelagh()) return;
    write([battle.active, ' cast Shillelagh.']);
    equipped = undefined;
    update();
    weapon.selectedIndex = battle.attackOptions(battle.active).findIndex(item => item.name === 'Shillelagh');
    controls();
    redraw();
  };

  function clearTargets(keepSpell = false) {
    if (!keepSpell) magic.reset();
    helping = false;
    order.clearAttacks();
    markers.clear();
    overlay.replaceChildren();
  }

  function cancel() {
    if (!legend.hidden) {
      pinned = hovering = focused = false;
      refreshSight();
      return;
    }
    if (!targeting() && battle?.jumping) { battle.toggleJump(); update(); redraw(); return; }
    if (!targeting()) return;
    const trigger = magic.choosing ? magic.cast : helping ? help : attack;
    clearTargets();
    update();
    redraw();
    trigger.focus();
  }

  function positionActors(project: (point: Point) => Point, destination?: Point) {
    magic.position(project);
    describeSight(destination);
    order.position(project);
    for (const [victim, button] of markers) {
      const { x, y } = project(victim.position);
      button.style.left = x + '%';
      button.style.top = y + '%';
    }
  }

  async function animate(action: Omit<Motion, 'progress'>, milliseconds: number) {
    if (reduced.matches) return;
    motion = { ...action, progress: 0 };
    controls();
    const start = performance.now();
    await new Promise<void>(resolve => {
      function frame(now: number) {
        const progress = Math.max(0, Math.min(1, (now - start) / milliseconds));
        motion = { ...action, progress };
        redraw();
        if (progress === 1 || reduced.matches) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    motion = undefined;
  }

  function chooseReaction(current: Battle, actor: Participant) {
    const select = prompt.querySelector('select')!;
    const weapons = current.meleeWeapons(actor);
    select.replaceChildren(...weapons.map(item => new Option(weaponLabel(item))));
    const nearby = current.nearbyTargets(actor, current.active);
    cleaveTarget.replaceChildren(new Option('No Cleave'), ...nearby.map(other => new Option('Cleave ' + other.name)));
    function syncMastery() {
      const mastery = weapons[select.selectedIndex]?.mastery;
      cleaveTarget.hidden = mastery !== 'Cleave' || !nearby.length;
      reactionPush.hidden = mastery !== 'Push';
      masteryControl(reactionMastery, mastery);
    }
    select.onchange = syncMastery;
    syncMastery();
    prompt.querySelector('div')!.textContent = current.active.name + ' is leaving ' +
      displayName(actor) + '’s reach. Attack now or keep your reaction?';
    prompt.returnValue = 'pass';
    return new Promise<number | undefined>(resolve => {
      prompt.onclose = () => resolve(prompt.returnValue === 'attack' ? select.selectedIndex : undefined);
      prompt.showModal();
    });
  }

  async function reactions(current: Battle) {
    const mover = current.active;
    clearInput();
    controls();
    order.show(current);
    redraw();
    while (current.reactor) {
      const actor = current.reactor;
      const enemy = !current.isHero(actor);
      const slot = enemy ? 0 : await chooseReaction(current, actor);
      if (slot === undefined) {
        current.resolveReaction();
        continue;
      }
      turn.textContent = displayName(actor) + ' · Opportunity attack';
      await animate({ kind: 'slash', actor, from: actor.position, to: mover.position }, enemy ? 360 : 460);
      const secondary = enemy ? undefined : current.nearbyTargets(actor, mover)[cleaveTarget.selectedIndex - 1];
      const result = current.resolveReaction(slot, secondary, Number(reactionPush.value), reactionMastery.checked);
      if (result) await showAttack(current, actor, mover, result, true);
      if (result?.cleave) await showAttack(current, actor, result.cleave.target, result.cleave.result, false);
    }
    return mover.hp > 0;
  }

  async function walkTo(to: Point) {
    if (!battle || !playerTurn() || targeting()) return;
    const current = battle;
    for (const tile of current.pathTo(to)) {
      const from = current.active.position;
      const hidden = current.active.hiddenDC;
      const leap = current.jumping;
      if (!current.move(tile)) break;
      if (current.reactor && !await reactions(current)) break;
      if (hidden && !current.active.hiddenDC) write([current.active, ' is back in sight.']);
      turn.textContent = 'Round ' + current.round + ' · Moving · ' + current.remaining + ' ft';
      await animate({ kind: leap ? 'jump' : 'walk', actor: current.active, from, to: tile }, leap ? 450 : 235);
    }
    update();
    redraw();
  }

  async function strike(current: Battle, victim: Participant) {
    const actor = current.active;
    const enemy = !current.isHero(actor);
    const from = actor.position, to = victim.position;
    const item = current.attackOptions(actor)[enemy ? 0 : weapon.selectedIndex];
    const { ranged } = current.attackMode(actor, victim, item);
    turn.textContent = actor.name + ' → ' + victim.name;
    clearInput();
    const element = item.name === 'Sorcerous Burst' ? burst.value : item.spell?.damage;
    await animate({ kind: ranged ? 'shoot' : 'slash', actor, from, to, element }, ranged ? 710 : enemy ? 360 : 460);
    const result = current.attack(victim, enemy ? 0 : weapon.selectedIndex, burst.value, Number(pushDistance.value), useMastery.checked);
    if (!result) return;
    if (victim.position !== to && result.hit) {
      await animate({ kind: 'walk', actor: victim, from: to, to: victim.position }, 210);
    }
    if (result.weapon === 'Sanctuary') write([actor, ' cannot attack ', victim, ' through Sanctuary.']);
    else await showAttack(current, actor, result.redirected ?? victim, result, false);
    if (enemy && actor.hp) finishCrabTurn(current);
    update();
    redraw();
  }

  async function showAttack(current: Battle, actor: Participant, victim: Participant,
    result: NonNullable<ReturnType<Battle['attack']>>, opportunity: boolean) {
    const enemy = !current.isHero(actor);
    rolling = true;
    controls();
    redraw();
    const roller = result.spell?.save || result.maneuver ? victim : actor;
    const check = result.maneuver ? 'Dexterity save' : result.spell?.save ? result.spell.save + ' save' : result.spell?.name ?? result.weapon;
    await rollAnimation(die, result.die, roller.name + ' · ' + check, reduced.matches, enemy);
    rolling = false;
    const entry = attackEntry(actor, victim, result);
    if (opportunity) entry.unshift('Opportunity attack · ');
    write(entry, result.critical ? 'critical' : result.hit ? 'hit' : 'miss');
    for (const extra of result.splash ?? []) {
      write(attackEntry(actor, extra.target, extra.result), extra.result.hit ? 'hit' : 'miss');
    }
    order.show(current);
  }

  function finishCrabTurn(current: Battle) {
    if (current.withdraw()) write([current.active, ' withdraws.']);
    current.endTurn();
  }

  function logDash(actor: Participant) {
    write([actor, ' used Dash for an extra ' + actor.speed + ' ft of movement.']);
  }

  function update() {
    if (!battle || rolling) return;
    const current = battle;
    for (const flash of current.effects.flashes.splice(0)) magic.show(flash.target, flash.spell);
    for (const entry of current.effects.messages.splice(0)) write(entry);
    controls();
    order.show(current);
    if (current.finished) {
      bar.hidden = true;
      if (current.defeated) {
        defeat.hidden = false;
        restart.focus();
      } else {
        write(heroName ? 'Victory! Coconut Storage is clear.' : 'Victory!', 'critical');
        for (const { hero, hours } of current.recoverAfterVictory()) {
          write([hero, ' regains 1 HP after ' + hours + (hours === 1 ? ' hour.' : ' hours.')]);
        }
      }
      return;
    }
    if (loggedRound !== current.round) {
      loggedRound = current.round;
      write('Round ' + loggedRound, 'round');
    }
    turn.textContent = 'Round ' + current.round + ' · ' +
      (playerTurn() && heroName ? 'Your turn' : current.active.name) + ' · ' + current.remaining + ' ft';
    const subject = heroName ? current.hero : current.active;
    bar.querySelector('.health')!.textContent = current.isHero(subject) ? subject.hp + '/' + subject.maxHp + ' HP · AC ' + subject.armorClass : subject.name;
    if (current.dying(current.active)) {
      void resolveDying(current);
      return;
    }
    if (!playerTurn()) window.setTimeout(async () => {
      if (current !== battle) return;
      const actor = current.active;
      if (current.luredBy(actor)) {
        write([actor, ' is drawn toward the harpy.']);
        while (current.luredBy(actor) && current.active === actor) {
          const from = actor.position;
          if (!current.followSong()) break;
          if (current.reactor && !await reactions(current)) { update(); redraw(); return; }
          if (actor.position !== from) await animate({ kind: 'walk', actor, from, to: actor.position }, 210);
        }
        if (current.active === actor) current.endTurn();
        update();
        redraw();
        return;
      }
      current.escapeVines();
      const escape = current.escapeGrapple();
      if (current.lure()) {
        current.endTurn();
        update();
        redraw();
        return;
      }
      const search = current.searchForHeroes();
      if (search) {
        write([actor, ' searches (Perception ' + search.total + ').']);
        for (const found of search.found) write([actor, ' finds ', found, '.']);
      }
      if (escape) {
        write([actor, escape.resisted ? ' escapes the grapple' : ' fails to escape',
          ' (Acrobatics ' + escape.total + ' vs DC ' + escape.dc + ').']);
      }
      if (current.fleeing && !escape) write([actor, ' uses Dash to flee.']);
      while (!current.targets().length) {
        const from = actor.position;
        const hidden = current.heroes.filter(hero => hero.hiddenDC);
        const previousAction = current.action;
        if (!current.pursue()) break;
        if (current.reactor && !await reactions(current)) {
          update();
          redraw();
          return;
        }
        if (!previousAction && current.action === 'dash') logDash(actor);
        for (const hero of hidden) if (!hero.hiddenDC) write([actor, ' spots ', hero, '.']);
        turn.textContent = 'Round ' + current.round + ' · ' + actor.name + ' · ' + current.remaining + ' ft';
        await animate({ kind: 'walk', actor, from, to: actor.position }, 210);
      }
      if (current.targets().length) {
        if (reduced.matches) redraw();
        void strike(current, current.targets()[0]);
        return;
      }
      finishCrabTurn(current);
      update();
      redraw();
    }, reduced.matches ? 100 : 180);
  }

  function offerTarget(victim: Participant, button: HTMLButtonElement, label: string, resolve: () => void) {
    button.setAttribute('aria-label', label);
    order.link(button, victim);
    const choose = () => {
      if (markers.get(victim) !== button) return;
      clearTargets(magic.choosing);
      resolve();
    };
    button.onclick = choose;
    order.offerTarget(victim, choose, label);
    markers.set(victim, button);
    overlay.append(button);
  }

  async function resolveDying(current: Battle) {
    const actor = current.active;
    const result = current.rollDeathSave()!;
    rolling = true;
    turn.textContent = displayName(actor) + ' · Death save';
    await rollAnimation(die, result.die, turn.textContent, reduced.matches, false);
    if (current !== battle) return;
    const outcome = result.dead ? 'dies.' : result.stable ? 'stabilizes.' :
      result.outcome === 'revived' ? 'regains 1 HP.' :
      'has ' + result.successes + ' successes and ' + result.failures + ' failures.';
    const modifier = result.bonus ? ' (' + (result.die + result.bonus) + ' total)' : '';
    write([actor, ' rolled ' + result.die + modifier + ' on a death save and ' + outcome]);
    rolling = false;
    update();
    redraw();
  }

  async function administer(current: Battle, target: Participant) {
    const actor = current.active;
    const result = current.firstAid(target);
    if (!result) return;
    rolling = true;
    controls();
    await rollAnimation(die, result.die, displayName(actor) + ' · Medicine', reduced.matches, false);
    if (current !== battle) return;
    const aid = result.checks.length > 1 ? ' with Help (' + result.checks.join(' and ') + ')' : '';
    write([actor, ' rolled ' + result.total + aid + ' vs DC 10 Medicine and ' +
      (result.success ? 'stabilized ' : 'failed to stabilize '), target, '.']);
    rolling = false;
    update();
    redraw();
  }

  help.onclick = event => {
    if (targeting()) return cancel();
    if (!battle || !playerTurn()) return;
    const current = battle;
    const skill = chosenSkill(current);
    const targets = current.helpTargets(skill);
    if (!targets.length) return;
    clearInput();
    helping = true;
    for (const target of targets) {
      const ally = current.isHero(target);
      const button = document.createElement('button');
      const aid = current.dying(target);
      button.dataset.help = aid ? 'First aid' : ally ? skill : 'Distract';
      button.title = aid ? 'Stabilize ' + target.name + ' (DC 10 Medicine)' :
        ally ? 'Help ' + target.name + ' with ' + skill : 'Distract ' + target.name;
      offerTarget(target, button, button.title, () => {
        if (aid) return void administer(current, target);
        if (current.help(target, skill)) {
          write([current.active, ally ? ' helps ' : ' distracts ', target, ally ? ' with ' + skill + '.' : '.']);
        }
        update();
        redraw();
      });
    }
    turn.textContent = 'Help · Choose an adjacent target · Esc to cancel';
    controls();
    redraw();
    if (event.detail === 0) overlay.querySelector('button')?.focus({ preventScroll: true });
  };

  attack.onclick = event => {
    if (targeting()) return cancel();
    if (!battle || !playerTurn()) return;
    const current = battle;
    clearInput();
    const item = current.attackOptions(current.active)[weapon.selectedIndex];
    let threatened = false;
    for (const victim of current.targets(weapon.selectedIndex)) {
      const button = document.createElement('button');
      const degree = current.cover(current.active, victim);
      const { spell } = item;
      const ignored = spell?.name === 'Sacred Flame' || spell?.save === 'Wisdom';
      button.title = victim.name + (degree ? ' · ' + coverLabel[degree] + (ignored ? ' ignored' : '') : '');
      const mode = current.attackMode(current.active, victim, item);
      if (mode.assisted) button.title += mode.advantage ? ' · Help' : ' · Help cancels disadvantage';
      if (mode.advantage) button.title += ' · Advantage';
      if (mode.disadvantage) {
        threatened ||= mode.closeCombat;
        button.title += mode.closeCombat ? ' · Disadvantage (adjacent enemy)' : ' · Disadvantage';
        button.classList.add('disadvantage');
      }
      if (degree && !ignored) button.dataset.cover = '+' + degree;
      offerTarget(victim, button, 'Attack ' + button.title, () => void strike(current, victim));
    }
    if (!targeting()) return;
    turn.textContent = item.maneuver ? item.maneuver + ' · Choose an adjacent enemy' :
      threatened ? 'Adjacent enemy · Ranged attacks have disadvantage' :
      item.name === 'Acid Splash' ? 'Choose an enemy · Also hits everyone within 5 ft, including allies' :
      'Choose an enemy or portrait · Esc to cancel';
    controls();
    redraw();
    if (event.detail === 0) overlay.querySelector('button')?.focus({ preventScroll: true });
  };
  posture.onclick = () => {
    if (!battle || !playerTurn() || targeting() || !battle.changePosture()) return;
    clearInput();
    write([battle.active, battle.active.prone ? ' drops prone.' : ' stands up.']);
    update();
    redraw();
  };
  release.onclick = () => {
    if (!battle || !playerTurn() || targeting()) return;
    const target = battle.release();
    if (!target) return;
    clearInput();
    write([battle.active, ' releases ', target, '.']);
    equipped = undefined;
    update();
    redraw();
  };
  wind.onclick = () => {
    if (!battle || !playerTurn() || targeting()) return;
    const result = battle.secondWind();
    if (!result) return;
    clearInput();
    write([battle.active, ' used Second Wind (' + result.die + ' + ' + result.level +
      ') and regained ' + result.healed + ' HP.'], 'hit');
    update();
    redraw();
  };
  function defend(action: 'dodge' | 'disengage') {
    if (!battle || !playerTurn() || targeting() || !battle[action]()) return;
    clearInput();
    write([battle.active, action === 'dodge' ? ' dodges.' : ' disengages.']);
    update();
    redraw();
  }
  dodge.onclick = () => defend('dodge');
  disengage.onclick = () => defend('disengage');
  utilize.onclick = () => {
    if (!battle || !playerTurn() || targeting() || !battle.utilize()) return;
    clearInput();
    write([battle.active, ' pulls the lever and ' + (battle.gateOpen ? 'opens' : 'closes') + ' the stone door.']);
    update();
    redraw();
  };
  dash.onclick = () => {
    if (!battle || !playerTurn() || targeting() || !battle.dash()) return;
    clearInput();
    logDash(battle.active);
    update();
    redraw();
  };
  end.onclick = () => {
    if (!battle || !playerTurn() || battle.finished) return;
    clearInput();
    battle.endTurn();
    update();
    redraw();
  };

  function reset() {
    pinned = hovering = focused = false;
    legend.hidden = true;
    equipped = undefined;
    clearTargets();
    root.querySelector('.spell-layer')!.replaceChildren();
    battle = undefined;
    order.show(undefined);
    defeat.hidden = bar.hidden = history.hidden = true;
    log.replaceChildren();
  }

  function enter(place: Location, spawn: Point, stats: HeroStats, name: string) {
    reset();
    const homes = place.world?.objects.filter(prop => prop.kind === 'crab') ?? [];
    if (place.interior !== 'cellar' || !homes.length) return spawn;
    const position = { x: Math.round(spawn.x), y: Math.round(spawn.y) };
    const world = place.world!;
    const cover: CoverObject[] = [];
    for (const prop of world.objects) {
      if (prop.kind === 'bin' || prop.kind === 'workbench' || prop.kind === 'wreck') {
        cover.push({ x: prop.x, y: prop.y, kind: prop.kind === 'wreck' ? 'pillar' : 'barrel' });
      }
    }
    const current = startBattle(position, stats, homes, place.canMove, undefined, undefined, cover,
      cellarLight(world.width, world.height));
    begin(current, name);
    return position;
  }

  function begin(current: Battle, name?: string) {
    heroName = name;
    battle = current;
    bar.hidden = history.hidden = false;
    history.open = true;
    loggedRound = 0;
    write([current.active, ' takes the first turn.']);
    update();
  }

  return { enter, begin, reset, playerTurn, targeting, positionActors, cancel, walkTo,
    get previewHide() { return !legend.hidden; },
    get motion() { return motion; },
    get highlighted() { return order.highlighted; },
    get battle() { return battle; },
    get rolling() { return rolling; },
    get fighting() { return !!battle && (!battle.finished || rolling); },
  };
}
