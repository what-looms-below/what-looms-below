import type { Point } from '../icarel/map.ts';
import { looks } from '../icarel/dialogue.ts';
import { validate, type Level } from './level.ts';

export function editNpc(level: Level, point: Point, save: (level: Level) => void) {
  const people = level.npcs ??= [];
  let selected = people.find(person => person.x === point.x && person.y === point.y);
  if (!selected) {
    selected = { ...point, name: '', look: 'Dwarf', lines: [{ text: 'Hello, {player}!', replies: [] }] };
    people.push(selected);
  }
  const npc = selected;
  const dialog = document.createElement('dialog');
  dialog.className = 'npc-editor';
  dialog.innerHTML = `<form>
    <h2>NPC · ${point.x}, ${point.y}</h2>
    <div class="pair"><label>Name<input required></label><label>Appearance<select></select></label></div>
    <p>Line 1 starts the conversation. Use {player} for the hero’s name. Each reply can change the greeting on the next visit.</p>
    <div class="lines"></div>
    <footer class="pair"><button type="button">+ Line</button>
    <button type="button">Cancel</button><button class="primary">Save NPC</button>
    <output role="alert"></output></footer></form>`;
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  const name = dialog.querySelector('input')!;
  name.value = npc.name;
  name.oninput = () => npc.name = name.value.trim();
  const look = dialog.querySelector('select')!;
  for (const key of Object.keys(looks)) look.add(new Option(key, key));
  look.value = npc.look;
  look.onchange = () => npc.look = look.value as keyof typeof looks;
  const lines = dialog.querySelector('.lines')!;
  const [add, cancel] = dialog.querySelectorAll('footer button');
  cancel.addEventListener('click', () => dialog.close());
  add.addEventListener('click', () => {
    npc.lines.push({ text: '', replies: [] });
    render();
    lines.lastElementChild!.querySelector('textarea')!.focus();
  });
  function remove(index: number) {
    npc.lines.splice(index, 1);
    for (const line of npc.lines) {
      for (const reply of line.replies) {
        if (reply.next === index) reply.next = null;
        if (reply.next !== null && reply.next > index) reply.next--;
        if (reply.revisit === index) delete reply.revisit;
        if (reply.revisit !== undefined && reply.revisit > index) reply.revisit--;
      }
    }
    render();
  }
  function render() {
    lines.replaceChildren();
    npc.lines.forEach((line, index) => {
      const card = document.createElement('fieldset');
      card.innerHTML = `<legend>Line ${index + 1}</legend>
        <textarea required rows="2" aria-label="Line ${index + 1}"></textarea>
        <div class="pair"><button type="button">+ Reply</button><button type="button">Remove line</button></div>`;
      lines.append(card);
      const text = card.querySelector('textarea')!;
      text.value = line.text;
      text.oninput = () => line.text = text.value;
      const [append, drop] = card.querySelectorAll('button');
      drop.hidden = !index;
      drop.onclick = () => remove(index);
      append.onclick = () => {
        line.replies.push({ label: '', next: null });
        render();
        lines.children[index].querySelectorAll('input[type=text]')[line.replies.length - 1].scrollIntoView({ block: 'nearest' });
      };
      line.replies.forEach((reply, i) => {
        const row = document.createElement('div');
        row.className = 'pair reply';
        row.innerHTML = `<label>Reply<input type="text" required></label>
          <label>Go to<select><option value="">End</option></select></label>
          <label>Next visit<select><option value="">Unchanged</option></select></label>
          <label>Disabled<input type="checkbox"></label><button type="button">Remove reply</button>`;
        card.insertBefore(row, append.parentElement);
        const [label, disabled] = row.querySelectorAll('input');
        label.value = reply.label;
        label.oninput = () => reply.label = label.value;
        disabled.checked = !!reply.disabled;
        disabled.onchange = () => reply.disabled = disabled.checked;
        const [next, revisit] = row.querySelectorAll('select');
        for (const menu of [next, revisit]) {
          npc.lines.forEach((_, n) => menu.add(new Option('Line ' + (n + 1), String(n))));
        }
        next.value = String(reply.next ?? '');
        revisit.value = String(reply.revisit ?? '');
        next.onchange = () => reply.next = next.value ? Number(next.value) : null;
        revisit.onchange = () => reply.revisit = revisit.value ? Number(revisit.value) : undefined;
        row.querySelector('button')!.onclick = () => { line.replies.splice(i, 1); render(); };
      });
    });
  }
  dialog.querySelector('form')!.onsubmit = event => {
    event.preventDefault();
    try {
      save(validate(level));
      dialog.close();
    } catch (error) {
      dialog.querySelector('output')!.textContent = error instanceof Error ? error.message : 'Invalid NPC.';
    }
  };
  render();
  dialog.showModal();
}

export function marker(ctx: CanvasRenderingContext2D, point: Point, radius: number, link = false) {
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.fillStyle = link ? '#14385a' : '#52294a';
  ctx.strokeStyle = link ? '#84fff4' : '#ffdb77';
  ctx.lineWidth = radius / 5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffdb77';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + radius * 1.65 + 'px sans-serif';
  ctx.fillText(link ? '↗' : '!', 0, 0);
  ctx.restore();
}
