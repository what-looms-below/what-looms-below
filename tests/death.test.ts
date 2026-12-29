import test from 'node:test';
import assert from 'node:assert/strict';
import { startPartyBattle } from '../src/icarel/battle.ts';
import { damageAtZero, deathState, stabilize } from '../src/icarel/death.ts';

function encounter(count: number, ...checks: number[]) {
  const members = Array.from({ length: count }, (_, i) => ({
    name: 'Hero ' + i, position: { x: i % 2, y: Math.floor(i / 2) },
    stats: { speed: 30, initiativeBonus: 0, armorClass: 12, hitPoints: 2,
      medicine: 2, medicineTrained: i === 1,
      weapons: [{ name: 'Sword', dice: 1, sides: 6, attackBonus: 3, damageBonus: 2 }] },
  }));
  const rolls = [...members.map((_, i) => 10 - i), 18, 16, 4, ...checks];
  const battle = startPartyBattle(members, [{ x: 1, y: -1 }], () => true, () => {
    const roll = rolls.shift();
    assert.ok(roll);
    return roll;
  });
  assert.equal(battle.attack(battle.hero)?.casualty, 'dying');
  battle.endTurn();
  return battle;
}

test('a lone dying hero gets saves but cannot take actions or reactions', () => {
  const battle = encounter(1, 1, 9);
  assert.equal(battle.hero.reactionReady, false);
  assert.equal(battle.dash(), false);
  assert.deepEqual(battle.moves(), []);
  battle.endTurn();
  assert.equal(battle.rollDeathSave()?.failures, 2);
  assert.equal(battle.rollDeathSave()?.outcome, 'dead');
  assert.ok(battle.defeated);
  assert.ok(!battle.order.includes(battle.hero));
});

test('three successes stabilize without reviving or winning against surviving enemies', () => {
  const battle = encounter(1, 10, 9, 10, 19);
  for (let i = 0; i < 4; i++) battle.rollDeathSave();
  assert.deepEqual(battle.hero.death, { ...deathState(), stable: true });
  assert.ok(battle.defeated);
  assert.equal(battle.hero.hp, 0);
  assert.deepEqual(battle.recoverAfterVictory(), []);
});

test('natural 20 resets saves and restores the current turn at 1 HP, prone', () => {
  const battle = encounter(1, 1, 20);
  battle.rollDeathSave();
  assert.equal(battle.rollDeathSave()?.outcome, 'revived');
  assert.deepEqual(battle.hero.death, deathState());
  assert.equal(battle.hero.hp, 1);
  assert.equal(battle.active, battle.hero);
  assert.ok(battle.hero.prone && battle.hero.reactionReady);
  assert.equal(battle.remaining, 30);
  assert.ok(battle.dash());
});

test('first aid requires adjacency, spends the action on failure and preserves existing saves', () => {
  const battle = encounter(2, 9, 7);
  battle.rollDeathSave();
  battle.active.position = { x: 2, y: 0 };
  assert.equal(battle.firstAid(battle.hero), undefined);
  battle.active.position = { x: 1, y: 0 };
  assert.equal(battle.firstAid(battle.hero)?.success, false);
  assert.equal(battle.hero.death.failures, 1);
  assert.equal(battle.action, 'help');
  assert.equal(battle.firstAid(battle.hero), undefined);
});

test('trained Medicine assistance gives an untrained rescuer advantage on first aid', () => {
  const battle = encounter(3, 1, 2, 8);
  battle.rollDeathSave();
  const rescuer = battle.heroes[2];
  assert.ok(battle.help(rescuer, 'Medicine'));
  battle.endTurn();
  assert.deepEqual(battle.firstAid(battle.hero), { checks: [2, 8], die: 8, total: 10, success: true });
  assert.deepEqual(battle.medicineHelpers(rescuer), []);
  assert.deepEqual(battle.hero.death, { ...deathState(), stable: true });
  battle.endTurn();
  assert.ok(!battle.targets().includes(battle.hero));
  battle.endTurn();
  assert.equal(battle.active, battle.heroes[1]);
  assert.ok(!battle.helpTargets().includes(battle.hero));
});

test('stable heroes recover once after victory', () => {
  const battle = encounter(2, 10, 8, 15, 5, 3);
  battle.rollDeathSave();
  assert.ok(battle.help(battle.hero));
  battle.endTurn();
  battle.endTurn();
  assert.ok(battle.attack(battle.crabs[0])?.knockedOut);
  assert.equal(battle.hero.hp, 0);
  assert.deepEqual(battle.recoverAfterVictory(), [{ hero: battle.hero, hours: 3 }]);
  assert.equal(battle.hero.hp, 1);
  assert.deepEqual(battle.recoverAfterVictory(), []);
});

test('damage breaks stabilization, critical damage adds two failures, massive excess kills outright', () => {
  const state = deathState();
  stabilize(state);
  damageAtZero(state, 0, 8, 1, true);
  assert.equal(state.stable, false);
  assert.equal(state.failures, 2);
  damageAtZero(state, 0, 8, 1, false);
  assert.ok(state.dead);
  const massive = deathState();
  damageAtZero(massive, 3, 8, 11, false);
  assert.ok(massive.dead);
});
