import { crabFrame } from '../src/icarel/crab-art.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { harpyPose } from '../src/icarel/harpy-art.ts';

test('harpy idle cycles the four hover frames and stays above its ground tile', () => {
  const poses = [0, 1, 2, 3].map(step => harpyPose(step / 6));
  assert.deepEqual(poses.map(pose => pose.frame), [0, 1, 2, 3]);
  assert.ok(poses.every(pose => pose.row === 0 && pose.lift > 0));
  assert.deepEqual(harpyPose(2 / 3), harpyPose(0));
});

test('harpy movement animates a separate flight row, while reduced motion has a stable hovering pose', () => {
  const poses = [0, .25, .5, .75, 1].map(progress => harpyPose(0, { kind: 'walk', progress }));
  assert.deepEqual(poses.map(pose => pose.frame), [0, 1, 2, 3, 0]);
  assert.ok(poses.every(pose => pose.row === 1 && pose.lift > 0));
  assert.deepEqual(harpyPose(0), { row: 0, frame: 0, lift: 14 });
  assert.deepEqual(harpyPose(1, undefined, true), { row: 0, frame: 0, lift: 0 });
});

test('attack frames separate the wind-up, contact and recovery', () => {
  const poses = [.1,.5,.9].map(progress => ({ kind: 'slash' as const, progress }));
  assert.deepEqual(poses.map(m => crabFrame(1,m)),[4,5,0]);
  assert.deepEqual(poses.map(m => harpyPose(1,m).lift),[18,5,12]);
  assert.equal(harpyPose(1,poses[1],true).lift,0);
});

test('crabs alternate feet, rest between steps and have a still pose', () => {
  assert.equal(crabFrame(0),0);
  assert.equal(crabFrame(.5),1);
  assert.deepEqual([0,1,2,3].map(step => crabFrame(1,{kind:'walk',progress:step/8})),[0,2,0,3]);
});
