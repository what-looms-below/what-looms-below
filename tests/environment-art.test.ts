import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameFor } from '../src/icarel/atlas.ts';
import { views, type Kind } from '../src/icarel/map.ts';

test('Icarel prop sheets have transparent, square, whole-pixel cells', () => {
  for (const sheet of ['houses', 'scenery', 'furniture', 'wall-decor']) {
    const png = readFileSync(new URL('../public/icarel/' + sheet + '.png', import.meta.url));
    const width = png.readUInt32BE(16);
    assert.equal(png.readUInt32BE(20), width, sheet);
    assert.equal(width % (sheet === 'houses' ? 2 : 3), 0, sheet);
    assert.equal(png[25], 6, sheet + ' needs RGBA colour');
  }
});

test('quarter turns show the correct building, market and furniture faces', () => {
  const cells = (kind: Kind) => views.map((_, angle) => frameFor(kind, angle).index);
  assert.deepEqual(cells('hall'), [0, 0, 1, 1]);
  assert.deepEqual(cells('house'), [2, 2, 3, 3]);
  assert.deepEqual(cells('stall'), [3, 5, 5, 3]);
  assert.deepEqual(cells('chair'), [1, 2, 2, 1]);
  assert.deepEqual(cells('chest'), [3, 4, 4, 3]);
});
