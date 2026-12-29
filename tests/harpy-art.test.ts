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
