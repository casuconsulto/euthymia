# slice 2: first gadget faces (xy pad + sequencer)

chosen by oz 2026-12-16 ~00:36 cst over program-layer
variables/conditionals. slice 1 built the substrate + DSL core; slice 2
puts the first two founding gadgets' faces on it: the xy pad
(performative) and the nanoloop-like sequencer (editorial), over the
scene-grid home base, with a read-only DSL view. the thin
first-sixty-seconds opening (approved sketch, spec section 11) is
attempted; if it balloons it is recorded as next slice, honestly.

attribution note: oz's binding decisions — scene grid first, timeline
captures the performance (capture never homework); xy recording stores
parameter values + provenance, never pad positions, write/touch/latch
toggle defaulting to touch, playback ghost on the pad; DSL is a
representation of what is visually present; sparse front-panel labels,
shapes over names; story is invitation, dump-the-box-out skip always
available. tacitus proposals built on: one gadget full-screen on a
phone with minimal substrate chrome; xy binding x=cutoff / y=resonance
as the founding binding; drag modes for pitch/velocity; generated-clip
provenance shown as a shape, override deltas from touch.

## feature list (tdd intake, captured before code)

face logic (`src/faces.mjs`, pure, node-tested; the dom/audio shell in
`web/app.mjs` stays thin over it):

1. xy binding: pad coordinates map to parameter values through a
   declared binding (x/y -> param, range, curve); the inverse map
   recovers pad coordinates from parameter values for the ghost.
2. xy recording: gestures become parameter points + provenance
   (source "xy-pad", binding snapshot) via substrate `recordParam`;
   no x/y positions are stored. modes: touch records only while held
   and springs back on release; latch records from first touch until
   the loop returns; write replaces from the playhead. default touch.
3. ghost playback: recorded parameter points at a loop position invert
   through the binding snapshot to a pad point; editorial edits to the
   values move the ghost (it shows current values, not the finger).
4. sequencer editing: tap toggles a step; on a generated clip the edit
   lands as an override delta (survives regeneration), on a literal
   clip it edits steps. drag adjusts pitch or velocity by mode,
   clamped; generated steps report provenance + overridden state.
5. scene launch + capture: launching a scene appends a launch record;
   timeline capture (substrate) precipitates segments; the fossil is
   readable without any homework step.
6. dsl face: the visible project prints through slice-1 `print` —
   touch edits show up in the text; the text is representation, not a
   second model.
7. opening state machine: wandering -> box found -> lid open -> xy
   awake -> sequencer ticking -> scene grid; skip (dump the box out)
   reaches the grid from every state; story never locks the DAW.

web face (`index.html` + `web/`):

8. phone layout first: one gadget full-screen, touch targets >= 44px,
   system font stack only (no external fonts), lowercase, sparse
   shape-labels on front panels, under-development pill fixed
   bottom-right on preview, no page scroll.
9. xy pad: pointer surface, tone bends under thumb (web audio voice
   through the bound filter), multitouch points if cheap, ghost point
   + trail on playback, write/touch/latch toggle present (back-panel
   row; discovery is presentation, not permission).
10. sequencer: 4x4 / 16-step grid, playhead, tap toggle, drag
    pitch/velocity, generator scrub + freeze for generated clips.
11. scene grid home: clips launch as scenes; timeline strip shows the
    captured fossil; drum compartment ajar (teaser, later slice).
12. dsl view: read-only, live-updating.
13. audio: web audio, starts on first gesture, lookahead scheduler,
    one shared filter voice so the xy pad bends the sounding thing;
    audio priority, sane cpu.

## test cases

`tests/faces.test.mjs` under `node --test`, cases named for the
feature numbers above. red before green where feasible. browser
verification at phone width after preview deploy: page loads, no
console errors, xy responds to pointer, steps toggle, audio context
starts on gesture. oz's phone is decisive for touch feel/audio.

## honest scope

no piano/drum/visual gadgets, no recorder/notepad, no faust, no dsl
text editing (desktop work), no accounts/guides/board. preview deploy
only, never prod.
