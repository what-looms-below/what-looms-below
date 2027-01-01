import type { Background } from './rules.ts';

export function startingLevel(background: Background) {
  return background === 'Acolyte'
    ? { href: '?chapel', label: 'Explore the chapel' }
    : { href: '?icarel', label: 'Explore Icarel' };
}
