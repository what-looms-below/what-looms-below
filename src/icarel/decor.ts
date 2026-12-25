export const ornaments = {
  oars: 'Crossed oars', hammer: 'Warhammer', net: 'Beaded net', lantern: 'Lantern',
  saws: 'Saw rack', tools: 'Shipwright tools', sail: 'Sail banner', pennant: 'Red pennant', shells: 'Seashell shelves',
};
export type Ornament = keyof typeof ornaments;
export type Interior = 'house' | 'cellar';

// Distances run clockwise along each wall in the 280-pixel floor plan.
// Leave room for the windows, posts, stairs and door.
export const mounts = {
  house: [[[155, 64], [225, 58]], [[195, 126]], [[70, 100]], [[52, 72], [210, 100]]],
  cellar: [[[58, 52], [109, 40], [191, 111]], [[72, 110], [157, 50]], [[148, 88], [230, 72]], [[70, 110], [210, 110]]],
} as const;
export type Decorations = (Ornament | null)[];

export function validDecorations(room: Interior, value: unknown): value is Decorations {
  return Array.isArray(value) && value.length === mounts[room].flat().length &&
    value.every(kind => kind === null || (typeof kind === 'string' && Object.hasOwn(ornaments, kind)));
}

export function wallSlots(room: Interior, wall: number) {
  const offset = mounts[room].slice(0, wall).flat().length;
  return mounts[room][wall].map(([center, width], i) => ({ center, width, slot: offset + i }));
}
