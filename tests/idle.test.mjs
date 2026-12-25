import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idleOffset, feetCompensation, talkBounce, reactionLean } from '../core/idle.js';

test('breathing scaleY stays within 1.000..1.015, bob within +/-0.01m', () => {
  for (let t = 0; t < 10; t += 0.05) {
    const o = idleOffset(t, { phase: 1.3 });
    assert.ok(o.scaleY >= 1 && o.scaleY <= 1.015 + 1e-9, `scaleY ${o.scaleY}`);
    assert.ok(Math.abs(o.yOffset) <= 0.01 + 1e-9);
    assert.ok(Math.abs(o.sway) <= 0.01 + 1e-9);
  }
});

test('phase offsets desync characters; reduced motion is still', () => {
  assert.notEqual(idleOffset(0.6, { phase: 0 }).scaleY,
    idleOffset(0.6, { phase: 2.6 }).scaleY);
  assert.deepEqual(idleOffset(1.2, { reduced: true }),
    { scaleY: 1, yOffset: 0, sway: 0 });
  assert.equal(reactionLean('good', 100, true), 0);
});

test('talk damps breathing, battle deepens it', () => {
  const peak = opts => Math.max(...Array.from({ length: 200 },
    (_, i) => idleOffset(i * 0.05, opts).scaleY));
  assert.ok(peak({ talk: true }) < peak({}));
  assert.ok(peak({ battle: true }) > peak({}));
});

test('feet compensation cancels centre-scale sink', () => {
  // scaleY 1.015 on a 2.1m sprite would sink feet 0.01575m uncompensated
  assert.ok(Math.abs(feetCompensation(1.015, 2.1) - 0.01575) < 1e-9);
  assert.equal(feetCompensation(1, 2.1), 0);
});

test('talk bounce and reactions are bounded one-shots', () => {
  assert.equal(talkBounce(-1), 0); assert.equal(talkBounce(9999), 0);
  assert.ok(talkBounce(90) > 0 && talkBounce(90) <= 0.08);
  assert.equal(reactionLean('good', 9999), 0);
  assert.ok(Math.abs(reactionLean('good', 300) - 0.12) < 1e-9);
  assert.ok(reactionLean('bonkArm', 100) < 0);
});
