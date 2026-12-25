// Idle breathing math (v1.1.1): pure, engine-agnostic so hosts can reuse
// it and tests can pin the parameters. Renderer applies the offsets:
// scaleY about plane centre + yOffset compensating so feet stay planted,
// plus a tiny sway rotation. Talk bounce / reaction lean are separate
// one-shot offsets combined by the renderer, not baked in here.
export const IDLE_DEFAULTS = Object.freeze({
  period: 2.4,      // seconds per breath
  breathAmp: 0.015, // scaleY ranges 1.000 .. 1.015
  bobAmp: 0.01,     // metres, +/- around base Y
  swayAmp: 0.01,    // radians, tiny
  phase: 0,         // per-character offset so the room does not sync
});

// t: seconds. opts: overrides + {reduced, talk, battle}
// talk: speaker's breathing is damped (talk bounce carries the motion).
// battle: faster, deeper breathing (stance). reduced: no motion at all.
export function idleOffset(t, opts = {}) {
  const o = { ...IDLE_DEFAULTS, ...opts };
  if (o.reduced) return { scaleY: 1, yOffset: 0, sway: 0 };
  const period = o.battle ? o.period * 0.62 : o.period;
  const breathAmp = o.breathAmp * (o.battle ? 1.4 : 1) * (o.talk ? 0.45 : 1);
  const bobAmp = o.bobAmp * (o.talk ? 0.45 : 1);
  const angle = (2 * Math.PI * t) / period + o.phase;
  const s = Math.sin(angle);
  const scaleY = 1 + breathAmp * ((s + 1) / 2);
  return {
    scaleY,
    // bob plus feet-planted compensation for centre-anchored scaling:
    // caller adds (scaleY - 1) * height / 2 via feetCompensation().
    yOffset: bobAmp * s,
    sway: o.swayAmp * Math.sin(angle * 0.5 + o.phase),
  };
}

export function feetCompensation(scaleY, height) {
  return ((scaleY - 1) * height) / 2;
}

// One-shot talk bounce: 3 small hops over durMs, returns metres >= 0.
export function talkBounce(elapsedMs, durMs = 550, amp = 0.08) {
  if (elapsedMs < 0 || elapsedMs >= durMs) return 0;
  const k = elapsedMs / durMs;
  return Math.abs(Math.sin(k * Math.PI * 3)) * amp * (1 - k * 0.35);
}

// One-shot reaction lean (radians). kind: good | bonk | sway3 | hit |
// bonkArm | hop. Durations match the old tween timings.
const REACTIONS = {
  good:    { dur: 600, amp: 0.12,  fn: k => Math.sin(k * Math.PI) },
  bonk:    { dur: 600, amp: 0.09,  fn: k => Math.sin(k * Math.PI * 4) },
  sway3:   { dur: 600, amp: 0.07,  fn: k => Math.sin(k * Math.PI * 3) },
  hit:     { dur: 320, amp: 0.34,  fn: k => Math.sin(k * Math.PI) },
  bonkArm: { dur: 200, amp: -0.5,  fn: k => Math.sin(k * Math.PI) },
  hop:     { dur: 900, amp: 0.18,  fn: k => Math.sin(k * Math.PI * 2) },
};
export function reactionLean(kind, elapsedMs, reduced = false) {
  const r = REACTIONS[kind];
  if (!r || reduced || elapsedMs < 0 || elapsedMs >= r.dur) return 0;
  return r.amp * r.fn(elapsedMs / r.dur);
}
export const reactionDuration = kind => REACTIONS[kind]?.dur ?? 0;
