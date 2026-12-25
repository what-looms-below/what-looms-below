import type { Point } from './map.ts';
import type { SpriteAppearance } from '../sprite.ts';

export const looks = {
  Dwarf: {
    species: 'Dwarf', gender: 'Male', characterClass: 'Bard', skinColor: '#c78860',
    hairStyle: 'Short', hairColor: '#e1d2b7', beardStyle: 'Long', beardColor: '#efddbb',
    eyeColor: '#325449', headwear: 'Headband', eyewear: 'None',
    primaryColor: '#18716b', secondaryColor: '#da792b',
  },
  Human: {
    species: 'Human', gender: 'Female', characterClass: 'Ranger', skinColor: '#986449',
    hairStyle: 'Bun', hairColor: '#442c31', beardStyle: 'None', beardColor: '#442c31',
    eyeColor: '#47302a', headwear: 'None', eyewear: 'None',
  },
} satisfies Record<string, SpriteAppearance>;

export interface Reply {
  label: string;
  next: number | null;
  revisit?: number;
  disabled?: boolean;
}
export interface Line { text: string; replies: Reply[] }
export interface Npc extends Point { name: string; look: keyof typeof looks; lines: Line[] }

const offer = [
  { label: 'Yes', next: 2, revisit: 3 },
  { label: 'No', next: 4 },
];
export const chief: Npc = {
  x: 6.72, y: 4.65, name: 'Chief Gourd', look: 'Dwarf',
  lines: [
    { text: 'Ahoy, {player}! Have you got a moment? Crabs have taken over my coconut storeroom. Can you help me clear them out?',
      replies: [...offer, { label: 'How much does it pay?', next: 1 }] },
    { text: 'A dozen coconuts. I’ll even crack the first one open for you. Deal?', replies: offer },
    { text: 'Thank you, {player}! The door beside me is unlocked. Mind those pincers!', replies: [] },
    { text: 'How did it go, {player}? Have you cleared the crabs out of my coconut storeroom yet?',
      replies: [{ label: 'Yes', next: null, disabled: true }, { label: 'No', next: 5 }] },
    { text: 'Fair enough. Come back if you change your mind. I’ll keep the lid on the barrel until then.', replies: [] },
    { text: 'Take your time. I’ve still got a few coconuts up my sleeve.', replies: [] },
  ],
};

export function conversation(player: string) {
  const greetings = new Map<Npc, number>();
  function line(npc: Npc, index = greetings.get(npc) ?? 0) {
    const { text, replies } = npc.lines[index];
    return { text: text.replaceAll('{player}', () => player), replies };
  }
  function answer(npc: Npc, reply: Reply) {
    if (reply.disabled) return;
    if (reply.revisit !== undefined) greetings.set(npc, reply.revisit);
    if (reply.next !== null) return line(npc, reply.next);
  }
  // Only accepting the job sets a new greeting for the village chief.
  return { line, answer, storageUnlocked: () => greetings.has(chief) };
}

export function nearby<T extends Point>(targets: T[], player: Point, height: (point: Point) => number, range = 1.8) {
  let closest: T | undefined;
  for (const npc of targets) {
    const distance = Math.hypot(npc.x - player.x, npc.y - player.y);
    if (distance < range && Math.abs(height(npc) - height(player)) < 1) {
      closest = npc;
      range = distance;
    }
  }
  return closest;
}
