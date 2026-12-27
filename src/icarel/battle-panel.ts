import { startBattle, type Battle, type Participant } from './battle';
import { weaponLabel, type HeroStats } from './equipment';
import { rollAnimation } from './die';
import { turnOrder } from './turn-order';
import type { Location } from './locations';
import type { Point } from './map';
import type { Motion } from './battle-motion';
import { attackEntry } from './battle-log';

export function battlePanel(root: HTMLElement, heroName: string, stats: HeroStats, portrait: HTMLCanvasElement, reduced: MediaQueryList,
  redraw: () => void, retry: () => void, clearInput: () => void) {
  const bar = root.querySelector<HTMLElement>('.battle-bar')!;
  const order = turnOrder(root, portrait, redraw);
  const turn = bar.querySelector('strong')!;
  const end = bar.querySelector<HTMLButtonElement>('#end-turn')!;
  const attack = bar.querySelector<HTMLButtonElement>('#attack')!;
  const weapon = bar.querySelector<HTMLSelectElement>('#weapon')!;
  const overlay = root.querySelector<HTMLElement>('.attack-targets')!;
  const markers = new Map<Participant, HTMLButtonElement>();
  const history = root.querySelector<HTMLDetailsElement>('.battle-history')!;
  const log = history.querySelector<HTMLElement>('[role=log]')!;
  const die = root.querySelector<HTMLElement>('.battle-die')!;
  const defeat = root.querySelector<HTMLElement>('.defeat')!;
  const restart = defeat.querySelector('button')!;
  restart.onclick = retry;
  stats.weapons.forEach((item, index) => weapon.add(new Option(weaponLabel(item), String(index))));
  let battle: Battle | undefined;
  let loggedRound = 0;
  let rolling = false;
  let motion: Motion | undefined;
  const playerTurn = () => !rolling && !motion && (!battle || battle.active === battle.hero);
  const targeting = () => markers.size > 0;

  function write(message: string, outcome = '') {
    const follow = log.scrollTop + log.clientHeight >= log.scrollHeight - 4;
    const entry = document.createElement('div');
    entry.className = outcome;
    entry.textContent = message;
    log.append(entry);
    if (follow) log.scrollTop = log.scrollHeight;
  }

  function controls() {
    if (!battle) return;
    const ready = playerTurn() && !battle.finished;
    end.disabled = !ready || targeting();
    const inRange = ready && battle.targets(weapon.selectedIndex).length > 0;
    attack.disabled = !inRange;
    attack.textContent = targeting() ? 'Cancel' : 'Attack';
    attack.title = ready && !battle.attacked && !inRange ? 'No enemies in range' : '';
    weapon.disabled = !ready || battle.attacked || targeting();
  }

  weapon.onchange = () => { controls(); redraw(); };

  function clearTargets() {
    order.clearAttacks();
    markers.clear();
    overlay.replaceChildren();
  }

  function cancel() {
    if (!targeting()) return;
    clearTargets();
    update();
    redraw();
    attack.focus();
  }

  function positionActors(project: (point: Point) => Point) {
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

  async function walkTo(to: Point) {
    if (!battle || !playerTurn() || targeting()) return;
    const current = battle;
    for (const tile of current.pathTo(to)) {
      const from = current.hero.position;
      if (!current.move(tile)) break;
      turn.textContent = 'Round ' + current.round + ' · Moving · ' + current.remaining + ' ft';
      await animate({ kind: 'walk', actor: current.hero, from, to: tile }, 235);
    }
    update();
    redraw();
  }

  async function strike(current: Battle, victim: Participant) {
    const enemy = current.active !== current.hero;
    const actor = current.active;
    const from = actor.position, to = victim.position;
    const ranged = !enemy && (stats.weapons[weapon.selectedIndex].bow ||
      Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) > 1);
    turn.textContent = actor.name + ' → ' + victim.name;
    clearInput();
    await animate({ kind: ranged ? 'shoot' : 'slash', actor, from, to }, ranged ? 710 : enemy ? 360 : 460);
    const result = current.attack(victim, weapon.selectedIndex);
    if (!result) return;
    rolling = true;
    controls();
    await rollAnimation(die, result.die, actor.name + ' · ' + result.weapon, reduced.matches, enemy);
    rolling = false;
    const entry = attackEntry(enemy ? actor.name : heroName, enemy ? heroName : victim.name, result);
    write(entry, result.critical ? 'critical' : result.hit ? 'hit' : 'miss');
    if (enemy) current.endTurn();
    update();
    redraw();
  }

  function update() {
    if (!battle || rolling) return;
    const current = battle;
    controls();
    order.show(current);
    if (current.finished) {
      bar.hidden = true;
      if (current.hero.hp === 0) {
        defeat.hidden = false;
        restart.focus();
      } else write('Victory! Coconut Storage is clear.', 'critical');
      return;
    }
    if (loggedRound !== current.round) {
      loggedRound = current.round;
      write('Round ' + loggedRound, 'round');
    }
    turn.textContent = 'Round ' + current.round + ' · ' +
      (playerTurn() ? 'Your turn' : current.active.name) + ' · ' + current.remaining + ' ft';
    bar.querySelector('.health')!.textContent = current.hero.hp + '/' + current.hero.maxHp + ' HP · AC ' + stats.armorClass;
    if (!playerTurn()) window.setTimeout(async () => {
      if (current !== battle) return;
      const actor = current.active;
      while (!current.targets().length) {
        const from = actor.position;
        if (!current.pursue()) break;
        turn.textContent = 'Round ' + current.round + ' · ' + actor.name + ' · ' + current.remaining + ' ft';
        await animate({ kind: 'walk', actor, from, to: actor.position }, 210);
      }
      if (current.targets().length) {
        if (reduced.matches) redraw();
        void strike(current, current.hero);
        return;
      }
      current.endTurn();
      update();
      redraw();
    }, reduced.matches ? 100 : 180);
  }

  attack.onclick = event => {
    if (targeting()) return cancel();
    if (!battle || !playerTurn()) return;
    const current = battle;
    clearInput();
    for (const victim of current.targets(weapon.selectedIndex)) {
      const button = document.createElement('button');
      button.title = victim.name;
      button.setAttribute('aria-label', 'Attack ' + button.title);
      order.link(button, victim);
      const choose = () => {
        if (!markers.has(victim)) return;
        clearTargets();
        void strike(current, victim);
      };
      button.onclick = choose;
      order.offerAttack(victim, choose);
      markers.set(victim, button);
      overlay.append(button);
    }
    if (!targeting()) return;
    turn.textContent = 'Choose an enemy or portrait · Esc to cancel';
    controls();
    redraw();
    if (event.detail === 0) overlay.querySelector('button')?.focus({ preventScroll: true });
  };
  end.onclick = () => {
    if (!battle || !playerTurn() || battle.finished) return;
    clearInput();
    battle.endTurn();
    update();
    redraw();
  };

  function enter(place: Location, spawn: Point) {
    clearTargets();
    const homes = place.world?.objects.filter(prop => prop.kind === 'crab') ?? [];
    battle = undefined;
    order.show(undefined);
    defeat.hidden = bar.hidden = history.hidden = true;
    log.replaceChildren();
    if (place.interior !== 'cellar' || !homes.length) return spawn;
    const position = { x: Math.round(spawn.x), y: Math.round(spawn.y) };
    const current = startBattle(position, stats, homes, place.canMove);
    battle = current;
    weapon.selectedIndex = 0;
    bar.hidden = history.hidden = false;
    history.open = true;
    loggedRound = 0;
    const first = current.active === current.hero ? heroName : current.active.name;
    write(first + ' takes the first turn.');
    update();
    return position;
  }

  return { enter, playerTurn, targeting, positionActors, cancel, walkTo,
    get motion() { return motion; },
    get highlighted() { return order.highlighted; },
    get battle() { return battle; },
    get rolling() { return rolling; },
    get fighting() { return !!battle && (!battle.finished || rolling); },
  };
}
