import test from 'node:test';
import assert from 'node:assert/strict';
import { clampPoint, inside, size, unproject } from '../src/arena-map.ts';
import { project } from '../src/icarel/map.ts';
import { startPartyBattle } from '../src/icarel/battle.ts';
import { harpyClaw } from '../src/icarel/harpy.ts';

test('each arena tile can be picked from all four camera angles', () => {
  for (let angle = 0; angle < 4; angle++) {
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const center = project({ x, y }, 0, angle);
        const tile = unproject(center.x + 5, center.y - 3, angle);
        assert.equal(Math.round(tile.x) + 0, x);
        assert.equal(Math.round(tile.y) + 0, y);
      }
    }
  }
});

test('panning clamps the camera but placement rejects tiles outside the arena', () => {
  assert.equal(size, 64);
  assert.deepEqual(clampPoint({ x: -12, y: 80 }), { x: 0, y: 63 });
  assert.ok(inside({ x: 63, y: 0 }));
  assert.ok(!inside({ x: 64, y: 0 }));
  assert.ok(!inside({ x: 0, y: -1 }));
});

const stats = { speed: 30, initiativeBonus: 0, armorClass: 16, hitPoints: 25,
  saves: { Wisdom: 0 }, weapons: [{ name: 'Sword', attackBonus: 5, damageBonus: 3, dice: 1, sides: 8 }] };
const hero = { position: { x: 0, y: 0 }, stats, name: 'Hero' };
const home = { x: 5, y: 0, kind: 'harpy' };
const allowed = (_from: { x: number; y: number }, to: { x: number; y: number }) => inside(to);

test('mixed enemy spawns use their own stats, weapon and initiative', () => {
  const rolls = [5, 10, 15];
  const battle = startPartyBattle([hero], [home, { x: 4, y: 1 }, { x: 6, y: 0, kind: 'harpy' }], allowed, () => rolls.shift()!);
  const [first, crab, second] = battle.enemies;
  assert.equal(first.initiative, 11);
  assert.equal(second.initiative, 11);
  assert.equal(crab.initiative, 15);
  assert.equal(first.hp, 38);
  assert.equal(first.armorClass, 11);
  assert.equal(first.speed, 40);
  assert.deepEqual(battle.attackOptions(first), [harpyClaw]);
  assert.equal(crab.speed, 15);
});

test('Luring Song forces movement, prevents actions, and a successful repeat save ends the charm', () => {
  const rolls = [1, 15, 2, 20];
  const battle = startPartyBattle([hero], [home], allowed, () => rolls.shift()!);
  const [enemy] = battle.enemies;
  assert.equal(battle.active, enemy);
  assert.ok(battle.lure());
  assert.equal(battle.luredBy(battle.hero), enemy);
  assert.equal(battle.lure(), false);
  battle.endTurn();
  assert.equal(battle.active, battle.hero);
  assert.equal(battle.move({ x: 0, y: 1 }), false);
  assert.deepEqual(battle.targets(), []);
  assert.equal(battle.dash(), false);
  assert.equal(battle.dodge(), false);
  for (let i = 0; i < 4; i++) assert.ok(battle.followSong());
  assert.equal(battle.followSong(), false);
  assert.equal(Math.max(Math.abs(battle.hero.position.x - home.x), Math.abs(battle.hero.position.y - home.y)), 1);
  battle.endTurn();
  assert.equal(battle.luredBy(battle.hero), undefined);
  assert.equal(battle.lure(), false);
});

test('harpy flight uses five feet across rubble and cannot withdraw like a crab', () => {
  const rolls = [1, 15];
  const battle = startPartyBattle([hero], [home], allowed, () => rolls.shift()!, () => true);
  assert.ok(battle.pursue());
  assert.equal(battle.remaining, 35);
  assert.ok(battle.dash());
  assert.equal(battle.withdraw(), false);
});

test('damage that breaks concentration frees the enchanted hero', () => {
  const attacker = { ...hero, position: { x: 5, y: 1 }, name: 'Ally' };
  const rolls = [1, 5, 15, 2, 20, 15, 4, 1];
  const battle = startPartyBattle([hero, attacker], [home], allowed, () => rolls.shift()!);
  assert.ok(battle.lure());
  assert.equal(battle.luredBy(battle.hero), battle.enemies[0]);
  battle.endTurn();
  assert.equal(battle.active, battle.heroes[1]);
  assert.ok(battle.attack(battle.enemies[0])?.hit);
  assert.equal(battle.luredBy(battle.hero), undefined);
  assert.equal(battle.singing(battle.enemies[0]), false);
});
