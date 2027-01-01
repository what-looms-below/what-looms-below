import { talkBox } from '../icarel/talk';
import { views, turn } from '../icarel/map';
import { createChapelArt } from './art';
import { OverworldRenderer } from '../overworld';
import { heroArt } from '../icarel/scene';
import type { SpriteAppearance } from '../sprite';
import { facingDirection, stride, walkFramesPerSecond } from '../walk';
import { scenes, move, nearby, type Room } from './rooms';
import '../icarel/play.css';
import './chapel.css';

const bindings: Record<string, string> = {
  arrowup: 'z', arrowleft: 'q', arrowdown: 's', arrowright: 'd',
  z: 'z', q: 'q', s: 's', d: 'd',
};

export async function playChapel(root: HTMLElement, hero: { name: string; appearance: SpriteAppearance }) {
  root.innerHTML = `<div class="icarel chapel">
    <div class="village-title"><a href="./">← Character</a><h1 aria-live="polite"></h1><span id="traveler"></span></div>
    <div class="viewport">
      <canvas width="1600" height="900"></canvas>
      <p role="status">Loading chapel…</p>
      <button class="talk-prompt" hidden><kbd>E</kbd> <strong></strong></button>
      <button class="travel" hidden><kbd>F</kbd> <strong></strong></button>
    </div>
    <footer class="toolbar">
      <div class="pad" aria-label="Walk">
        <button data-key="z" aria-label="Walk up">↑</button><button data-key="q" aria-label="Walk left">←</button>
        <button data-key="s" aria-label="Walk down">↓</button><button data-key="d" aria-label="Walk right">→</button>
      </div>
      <span class="walk-help">ZQSD / arrows &nbsp; Walk</span>
      <div class="rotation">
        <button id="prev" aria-label="Rotate left">↶ A</button>
        <output></output>
        <button id="next-view" aria-label="Rotate right">E ↷</button>
      </div>
    </footer>
  </div>`;
  root.querySelector('#traveler')!.textContent = hero.name;
  const title = root.querySelector('h1')!;
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const status = root.querySelector('p')!;
  const prompt = root.querySelector<HTMLButtonElement>('.talk-prompt')!;
  const travel = root.querySelector<HTMLButtonElement>('.travel')!;
  const rotation = root.querySelector<HTMLElement>('.rotation')!;
  const clockwise = root.querySelector<HTMLButtonElement>('#next-view')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const keys = new Map<string, string>();
  let room: Room = 'bedroom';
  let position = scenes[room].spawn;
  let facing = { x: 0, y: 1 };
  let angle = 0;
  let elapsed = 0;
  let loading = false;
  const loaded = await Promise.all([
    heroArt(new OverworldRenderer(), hero.appearance), createChapelArt(),
  ]).catch(error => { console.error(error); });
  if (!loaded) {
    status.textContent = 'Could not load the chapel or hero. Reload to try again.';
    return;
  }
  const [player, art] = loaded;
  const talk = talkBox(root, hero.name, art.portrait);
  const { dialog } = talk;

  function draw(ambientOnly = false) {
    const scene = scenes[room];
    const target = nearby(scene, position);
    const frame = elapsed && !reduced.matches ? 1 + Math.floor(elapsed * walkFramesPerSecond) % stride : 0;
    const anchor = art.paint(ctx, room, angle, position, target, reduced.matches ? 0 : performance.now() / 1000, () => {
      player.draw(ctx, { x: 0, y: 0 }, facingDirection(turn(facing, angle)), frame, 0, false);
    }, dialog.open);
    if (ambientOnly) return;
    travel.hidden = !target || 'look' in target;
    travel.disabled = !!target && 'locked' in target;
    travel.querySelector('kbd')!.hidden = travel.disabled;
    prompt.hidden = !target || !('look' in target);
    clockwise.textContent = prompt.hidden ? 'E ↷' : '↷';
    if (!target) return;
    if (!('look' in target)) {
      travel.querySelector('strong')!.textContent = 'locked' in target
        ? target.name + ' · Locked' : scenes[target.to].name + ' →';
    } else {
      prompt.querySelector('strong')!.textContent = target.name;
      // The canvas is letterboxed on tall displays.
      const scale = Math.min(canvas.clientWidth / canvas.width, canvas.clientHeight / canvas.height);
      const margin = prompt.offsetWidth / 2;
      const left = canvas.clientWidth / 2 + (anchor.x - canvas.width / 2) * scale;
      const top = canvas.clientHeight / 2 + (anchor.y - canvas.height / 2) * scale;
      prompt.style.left = Math.max(margin, Math.min(canvas.clientWidth - margin, left)) + 'px';
      prompt.style.top = Math.max(prompt.offsetHeight, top) + 'px';
    }
  }

  async function enter(next: Room) {
    loading = true;
    keys.clear();
    elapsed = 0;
    travel.hidden = prompt.hidden = true;
    status.hidden = false;
    try {
      await art.prepare(next);
      const scene = scenes[next];
      position = scene.arrivals[room] ?? scene.spawn;
      if (!scene.indoor) angle = 0;
      room = next;
      facing = turn({ x: 0, y: 1 }, -angle);
      rotation.hidden = !scene.indoor;
      rotation.querySelector('output')!.textContent = views[angle];
      title.textContent = scene.name;
      canvas.setAttribute('aria-label', scene.description);
      status.hidden = true;
      loading = false;
      draw();
    } catch (error) {
      console.error(error);
      status.textContent = 'Could not load the scene. Reload to try again.';
    }
  }

  function rotate(delta: number) {
    if (loading || dialog.open || !scenes[room].indoor) return;
    angle = (angle + delta + 4) % 4;
    rotation.querySelector('output')!.textContent = views[angle];
    draw();
  }
  root.querySelector<HTMLButtonElement>('#prev')!.onclick = () => rotate(-1);
  clockwise.onclick = () => rotate(1);
  travel.onclick = () => {
    const target = nearby(scenes[room], position);
    if (!loading && !dialog.open && target && 'to' in target) void enter(target.to);
  };
  prompt.onclick = () => {
    const target = nearby(scenes[room], position);
    if (!loading && !dialog.open && target && 'look' in target) {
      keys.clear();
      talk.open(target);
      draw();
    }
  };
  dialog.addEventListener('close', () => draw());
  new ResizeObserver(() => { if (!loading) draw(); }).observe(canvas);

  let last = 0;
  let pending = false;
  function tick(time: number) {
    pending = false;
    if (loading) return;
    const held = new Set(keys.values());
    const x = Number(held.has('d')) - Number(held.has('q'));
    const y = Number(held.has('s')) - Number(held.has('z'));
    const dt = Math.min(.05, (time - last) / 1000);
    last = time;
    if (x || y) facing = turn({ x, y }, -angle);
    const next = move(scenes[room], position, x, y, dt, angle);
    elapsed = next.x === position.x && next.y === position.y ? 0 : elapsed + dt;
    position = next;
    draw();
    pending = keys.size > 0;
    if (pending) requestAnimationFrame(tick);
  }
  function press(id: string, key: string) {
    if (loading || dialog.open) return;
    keys.set(id, key);
    if (!pending) {
      last = performance.now() - 16;
      tick(last + 16);
    }
  }
  window.addEventListener('keydown', event => {
    if (dialog.open || loading || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (bindings[key]) {
      event.preventDefault();
      press(event.code, bindings[key]);
    } else if (!event.repeat) {
      if (key === 'e' && !prompt.hidden) prompt.click();
      else if (key === 'f' && !travel.hidden) travel.click();
      else if (key === 'a' || key === 'e') rotate(key === 'a' ? -1 : 1);
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    button.onpointerdown = event => {
      button.setPointerCapture(event.pointerId);
      press(String(event.pointerId), button.dataset.key!);
    };
    button.onlostpointercapture = event => keys.delete(String(event.pointerId));
  }
  await enter(room);
  // Walking already repaints every frame. Idle scenery runs at a lower cadence.
  let ambient: number | undefined;
  function syncMotion() {
    window.clearInterval(ambient);
    if (document.hidden) return;
    if (!loading) draw();
    if (!reduced.matches) ambient = window.setInterval(() => {
      if (!pending && !loading && !dialog.open && room !== 'bedroom') draw(true);
    }, 1000 / 15);
  }
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();
}
