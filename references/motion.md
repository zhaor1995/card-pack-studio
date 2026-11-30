# Motion direction

Define trigger, focus, anticipation, action, aftermath, duration and next condition. The manual tear follows the hand; the automatic sequence directs attention. A pause earns time through a visible change, not a frozen wait.

| Beat | Purpose | Baseline behavior |
| --- | --- | --- |
| Sealed | Invitation | Quiet background, pointer tilt/highlight, ready instruction |
| Tear | Agency/tension | Slit/strip follow drag, vibration grows with progress squared, partial release returns |
| Rupture | Release | Brief compression, seam flash, strip departs, event-triggered impact |
| Ejection | Physical origin | Cards originate at packet mouth, overshoot and settle into fan |
| Ordinary | Establish rhythm | Lift/charge → flip → localized impact → rest |
| Rare | Change expectation | Others dim, rare approaches, longer preparation/turn, stronger bounded impact |
| Ending | Handoff | Hero moves closer, themed wash bridges to ready destination |

Reference portfolio baseline automatic segment: 10.12 s, excluding network/drag. Ordinary starts at 1.38/2.52/3.66/4.80 s with .28 s charge and .45 s turn. Rare begins 6.02 s with .65 s charge/.75 s turn, then about 1.2 s hold. Zoom/transition 8.62–10.12 s. These are tunable examples, not universal UI standards. Ordinary cards do not progressively accelerate or increase shake in that baseline.

## Principles that change implementation

- Feedback ties responses to actual gestures/events. Constant decoration cannot substitute for acknowledged input.
- Anticipation prepares a meaningful action: compression before rupture, raised card before turn. A frozen delay is not preparation.
- Staging gives one focal action precedence through size/depth/contrast/timing. Dim competitors during rare reveal.
- Timing/easing: accelerate launch, decelerate arrival; overshoot and settling can suggest momentum. Not every interface should bounce.
- Follow-through: finite debris, drag/gravity, exponential shake decay. Avoid steady vibration abruptly cut off.
- Rhythm: quiet opening, rupture, repeated ordinary beats, rare contrast. Uniform maximum intensity has no differentiated climax.
- Continuity: ending shares subject/material/color with destination. Preload destination instead of finishing at another spinner.

Match effects to the illustrated world. A powerful burst need not always be rainbow-colored: a warm travel collection can use gold, ivory and muted green, with reduced particle density and a shorter perceived glare. The bundled `effects` settings expose palette, intensity and shake independently. Judge the rare face during the impact, not only after it: the focal subject must recover legibility quickly.

Peak-end theory can inform the emotional high point and ending, but proves no engagement or conversion. Presentation timings must not be applied blindly to high-frequency controls. Skip and reduced-motion modes preserve content without strong transforms/flashes.

## Implementation traps

One cancellable lifecycle owns timers/effects/drag/replay. Preserve remaining visible time across background tabs. Wait for image decode rather than a fixed timeout. Late callbacks after skip must not steal focus. Explicitly turn back 0→90°, hide it at edge, then show front −90→0°; inspect WebKit halfway frames and avoid flattening 3D parents with clipping/filter effects.

## Sources

These explain principles, not this exact choreography:
- [Microsoft animation principles](https://learn.microsoft.com/en-us/windows/win32/lwef/animation-principles)
- [IBM staging/secondary action](https://www.ibm.com/design/language/animation/classic-principles/)
- [Material duration/easing](https://m1.material.io/motion/duration-easing.html)
- [NN/g feedback](https://www.nngroup.com/articles/visibility-system-status/)
- [NN/g peak–end rule](https://www.nngroup.com/articles/peak-end-rule/)
- [Apple purposeful/optional motion](https://developer.apple.com/design/human-interface-guidelines/motion)
