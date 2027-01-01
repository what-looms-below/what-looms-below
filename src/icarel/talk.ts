import { conversation, type Speaker, type Line } from './dialogue';
import { paintPanel } from './dialogue-panel';

export function talkBox<Look>(root: HTMLElement, player: string, portrait: (look: Look) => HTMLCanvasElement) {
  const script = conversation(player);
  // The dialog supplies modal focus and Escape handling. All visible UI is
  // painted by the game. Transparent buttons expose each painted option.
  const dialog = document.createElement('dialog');
  dialog.className = 'talk-box';
  dialog.innerHTML = '<div><canvas aria-hidden="true"></canvas><button aria-label="Close conversation"></button><span></span></div>';
  root.querySelector('.viewport')!.append(dialog);
  const close = dialog.querySelector('button')!;
  close.onclick = () => dialog.close();
  const canvas = dialog.querySelector('canvas')!;
  const options = dialog.querySelector('span')!;
  let repaint = () => {};
  new ResizeObserver(() => { if (dialog.open) repaint(); }).observe(dialog);
  function open(npc: Speaker & { look: Look }) {
    const history: Line[] = [];
    function show(line: Line) {
      const replies = [...line.replies];
      if (!replies.some(reply => !reply.disabled)) replies.push({ label: 'Goodbye', next: null });
      dialog.setAttribute('aria-label', npc.name + '. ' + line.text);
      options.replaceChildren();
      let selected = replies.findIndex(reply => !reply.disabled);
      const buttons = replies.map((reply, index) => {
        const button = document.createElement('button');
        button.textContent = reply.label;
        button.disabled = !!reply.disabled;
        button.onpointerenter = event => {
          if (!button.disabled && event.pointerType === 'mouse') button.focus({ preventScroll: true });
        };
        button.onfocus = () => { selected = index; repaint(); };
        button.onclick = () => {
          const next = script.answer(npc, reply);
          if (!next) return dialog.close();
          // Committed quest choices must not be reversible via navigation.
          if (reply.revisit !== undefined) history.length = 0;
          else history.push(line);
          show(next);
        };
        options.append(button);
        return button;
      });
      repaint = () => {
        const hits = paintPanel(canvas, npc, { ...line, replies }, selected, portrait(npc.look));
        hits.forEach(({ top, height }, i) => {
          buttons[i].style.top = top / canvas.height * 100 + '%';
          buttons[i].style.height = height / canvas.height * 100 + '%';
        });
      };
      dialog.onkeydown = event => {
        const key = event.key;
        if (key === 'Backspace') {
          event.preventDefault();
          if (event.repeat) return;
          const previous = history.pop();
          if (previous) show(previous);
          else dialog.close();
        } else if (key.startsWith('Arrow')) {
          event.preventDefault();
          const delta = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
          do selected = (selected + delta + replies.length) % replies.length;
          while (buttons[selected].disabled);
          buttons[selected].focus();
        } else if (key === 'Enter' && event.repeat) event.preventDefault();
      };
      if (!dialog.open) dialog.showModal();
      repaint();
      buttons[selected].focus({ preventScroll: true });
      dialog.scrollTop = 0;
    }
    show(script.line(npc));
  }
  return { open, dialog, storageUnlocked: script.storageUnlocked };
}
