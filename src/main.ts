import './style.css';

class GameApp {
  constructor(private readonly root: HTMLElement) {}

  public start(): void {
    const heading = document.createElement('h1');
    heading.textContent = 'What Looms Below';
    const description = document.createElement('p');
    description.textContent = 'A browser game in the making.';
    this.root.replaceChildren(heading, description);
  }
}

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('The game root element is missing.');
new GameApp(root).start();
