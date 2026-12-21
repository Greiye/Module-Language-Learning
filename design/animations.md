# Animation Spec — Module Language Learning

Selected 2026-12-20: items 2–7. Item 1 (dummy telegraph lean) not
selected. Procedural transform animation in Three.js first, no sprite
sheets. Animation timing is tied to QTE windows, so frame data is the
difficulty dial.

## 2. Dodge / riposte motion

- Dodge: player slides 1.2 m in the dodged direction over 180 ms with a
  hop arc, squash on landing, dust puff. Returns to center over 300 ms.
- Riposte: sword swing arc drawn as a fading trail, 220 ms. Hit-stop
  60 ms on contact. Screen shake scaled by damage: reply 25 shakes
  harder than translate 15.
- Dummy recoils opposite the swing, straw particles burst, HP bar drains
  with a white damage ghost segment.

## 3. Bonk feedback

- Dummy arm swings down 200 ms, impact thud, player flash
  red, knockback 0.6 m, brief camera dip.
- Repeat call is slower and the dummy's mouth/glow pulses with each
  syllable so the repeat reads as teaching, not punishment.

## 4. Idle life

- Player breathing: sprite scale y 1.00 to 1.02, 2.4 s cycle. Blink by
  swapping to a closed-eye frame variant if drawn.
- Dummy sway and bob exist. Add hat tip wobble lagging the sway.
- Fireplace flicker exists. Add dust motes drifting in light, lantern
  sway, occasional cat ear flick once the cat exists.

## 5. Character animation (v0.3 cast)

- Talk bounce: small y bob per syllable while dialogue types.
- Reaction faces: pleased, correcting, surprised. Register bonk triggers
  the correcting face plus a head shake, never anger from mom.
- Afu-chan affection gains: heart puff. Mom approval gains: small bow.
- Cat: tail sway, ear flicks, sits and stares until addressed correctly.

## 6. Transitions

- Battle start ritual: dummy hops off its stand, tables slide back,
  camera swings from explore angle to arena angle over 900 ms.
- Battle end: dummy climbs back, tables return, camera eases out.
- Cellar door: creak, light spill widens as it opens.
- Scene fades are short, 250 ms, never blocking input longer than the
  animation itself.

## 7. Kanji strike trail (v0.2)

- Ghost strokes animate in stroke order as the demonstration, with
  numbers, fading by mastery: ghost + numbers, ghost only, blank.
- Player strokes become the sword trail in real time. On completion the
  trail flashes along the drawn path and strikes the dummy.
- Grade S/A/B/C sets trail color and shake. Wrong stroke order breaks
  the trail at the wrong stroke so the error is visible.

## Timing rules

- Telegraph animation duration equals the dodge window. Faster mastery,
  shorter window, shorter animation. One dial.
- No animation locks input except battle start/end transitions.
- Reduced motion setting scales shake and hit-stop to zero.

## Decisions (2026-12-20, Michael)

1. Screen shake: medium.
2. Bonk tone: serious. No comedy stars or wobble. Impact, flash,
   knockback, weight.
3. Battle-start ritual: every fight.
4. All animations held for v0.2.0. No v0.1.2 animation pass.
