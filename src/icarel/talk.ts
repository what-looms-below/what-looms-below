import { portraitPixels, portraitSize, portraitTheme } from '../portrait';
import { conversation, looks, type Npc } from './dialogue';

export function talkBox(root: HTMLElement, player: string) {
  const script = conversation(player);
  const dialog = document.createElement('dialog');
  dialog.className = 'talk-box';
  dialog.setAttribute('aria-labelledby', 'speaker');
  dialog.innerHTML = `<button aria-label="Close conversation">×</button>
    <canvas width="${portraitSize}" height="${portraitSize}"></canvas>
    <h2 id="speaker"></h2><p aria-live="polite"></p><div></div>`;
  root.append(dialog);
  dialog.querySelector('button')!.onclick = () => dialog.close();
  const ctx = dialog.querySelector('canvas')!.getContext('2d')!;
  const options = dialog.querySelector('div')!;
  function open(npc: Npc) {
    const look = looks[npc.look];
    for (const pixel of portraitPixels(look, portraitTheme(look.species, '', ''))) {
      ctx.fillStyle = pixel.color;
      ctx.fillRect(pixel.x, pixel.y, pixel.width, pixel.height);
    }
    dialog.querySelector('h2')!.textContent = npc.name;
    function show(line: ReturnType<typeof script.line>) {
      dialog.querySelector('p')!.textContent = line.text;
      options.replaceChildren();
      for (const reply of line.replies) {
        const button = document.createElement('button');
        button.textContent = reply.label;
        button.disabled = !!reply.disabled;
        button.onclick = () => {
          const next = script.answer(npc, reply);
          if (next) show(next);
          else dialog.close();
        };
        options.append(button);
      }
      if (!options.querySelector(':enabled')) {
        const leave = document.createElement('button');
        leave.textContent = 'Goodbye';
        leave.onclick = () => dialog.close();
        options.append(leave);
      }
      if (!dialog.open) dialog.showModal();
      options.querySelector<HTMLButtonElement>(':enabled')!.focus();
    }
    show(script.line(npc));
  }
  return { open, dialog, storageUnlocked: script.storageUnlocked };
}
