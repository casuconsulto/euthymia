# slice 7 — the visual toy, last founding gadget

oz said go 2026-12-21 ~19:49 cst. the compartment named shut since
slice 6 opens. decisions binding (oz, spec sections 6–8): some toys
specifically visual, producing visuals; audio-reactive and
programmatic; sound driving visuals driving sound possible; visuals
sequencable; visuals BOTH equal compositional material (clips in the
scene grid, launched with scenes, captured to timeline/fossil) and
performance accompaniment generated from the music ("both",
2026-12-13); performative toys recordable, recording not the intent;
scene grid home, timeline captures; shapes over labels on the front
panel, exact names back-panel/dsl; sparse canon, mystery over
confusion, state legible.

tacitus proposals built on, labeled: authored/accompanying as a
property of the clip (spec section 8 gloss), accompanying
fossilizable into authored; four founding patterns (rings, lattice,
bloom, shards — shape-distinct, never color-only, oz is
protanomalous); a 16-step cue lane as the visual sequencer face;
canvas 2d over webgl (phone perf, audio priority — visuals drop
frames/resolution first); visual→sound translator reading computed
frame features (brightness/motion/centroid) rather than pixels,
damped and limited both ways (brightness/strobe limiting for brains,
gain limiting for ears — spec section 8).

## design

- **clip model** (`src/visual.mjs`, pure): a visual clip is plain
  data on a visual-port track — pattern, seed, params
  (density/spin/spread/react, 0..1), mode authored|accompanying,
  cues (sequenced intensity at steps, with provenance), paramPoints
  (recorded gesture results: parameter values + provenance, never
  coordinates — capture law). authored = programmatic pattern/seed/
  params + cues, audio reactivity scaled by `react`. accompanying =
  params derived from the music (analyser bands + musical state:
  voices on, pitch center, step), cues ignored while accompanying.
- **fossilize accompaniment** (tacitus gloss): sampled per-step
  intensity becomes authored cues with provenance
  `accompanying-fossil`; mode flips to authored. the way a
  performative gesture fossilizes into automation.
- **gesture capture**: touch on the canvas bends density/spin (the
  founding binding); when playing + armed, the *parameter results*
  record into paramPoints with provenance `visual-touch` + binding
  snapshot. coordinates never land. ephemeral by default when not
  armed — performative, recording possible not intended (oz).
- **translator**: frame features (brightness, motion, centroid —
  computed from the frame plan, deterministic, no pixel readback)
  drive the shared filter: brightness→cutoff multiplier,
  motion→resonance, centroid→cutoff tilt. one-pole damping, slew
  limiting, hard bounds. toggle on the back panel; off by default
  (the loop is a door, not a draft). brightness itself is capped
  and slew-limited in the frame plan: no strobe hazards, flash
  rate bounded by construction.
- **frame plan** (pure): `visualFrame(...)` returns bounded draw
  ops (shape, position, radius, rotation, alpha, hue) from
  pattern+seed+params+features+position. deterministic per seed;
  op count capped (dom/canvas budget); shapes differ per pattern
  so identity never rides on color alone. the web face executes
  ops on one canvas, resolution scaled down before frame rate,
  frames dropped before audio ever notices.
- **analyser**: master → analyser tap. `audioFeatures` (pure)
  turns frequency bins into level/bass/mid/treble/centroid.
  musical state (pure) counts voices/pitch at the current step
  from the scene itself, so accompaniment works even before audio
  permission / in silence.
- **shell**: visual joins the thumb dock (◐ visual) between piano
  and dsl; scene-grid shelf door opens; recorder stays the one
  named shut compartment. scene cards gain a visual mini row
  (cue steps / mode shape). fossil strip names visual segments via
  captureTimeline events (port visual, pattern+mode named).
- **xy bindable**: xy target gains `visual` (x density · y spin on
  the active scene's clip), same grammar as pulse/drums.
- **dsl**: `clip <name> mode <authored|accompanying> visual pattern
  <p> seed <n> density <f> spin <f> spread <f> react <f>` plus
  `cue <step> <value> source <src>` and
  `vparam <param> points <at:value>... source <src>` lines.
  bacchus declaration 0.4: keywords visual/cue/vparam, catalogs
  patterns + visual-params; regenerated, drift green.
- **persistence**: visual track/clip ride the slice-4 envelope and
  share links as plain data; pre-visual boxes gain the gadget on
  load (alpha authored with seed cues, beta accompanying — both
  modes present in the founding box, oz's "both" made visible).

front panel: canvas + pattern shapes (○ ▦ ✿ △ glyphs, no names) +
cue lane. back panel: exact readout (pattern · mode · seed),
mode toggle, record/quantize mirror (one arm), translator toggle,
fossilize (accompanying only), clear cues. settings beyond three
items go behind an expandable (standing rule): seed + param
sliders live in a details fold on the back panel.

## feature list / test cases

pure visual logic (`src/visual.mjs`, node-tested):
- [ ] pattern catalog: four shape-distinct patterns, unknown
      pattern/mode/param are teaching errors
- [ ] clip model: defaults, param clamping, seed kept
- [ ] cues: record/toggle/drag, provenance, sorted, step wraps
- [ ] gesture capture: param results + provenance land, coordinates
      refused, thinning keeps the fossil small
- [ ] effective params: authored base + paramPoints interpolation +
      cue intensity; accompanying derives from music, ignores cues
- [ ] accompany mapping: louder/brighter music → denser/brighter
      params, bounded, step/voice/pitch all move something
- [ ] fossilize: accompaniment samples → authored cues, provenance
      names the fossil, original untouched until applied
- [ ] translator math: damped (no jump), slew-limited, bounded
      cutoff/resonance under adversarial feature swings
- [ ] brightness guard: cap + max change per second (no strobe)
- [ ] audio features: bins → bands/centroid, silence is zeros
- [ ] musical state: voices/pitch/step read from a scene
- [ ] frame plan: deterministic per seed, op cap, shape per
      pattern distinct, alpha/brightness bounded, density scales ops
- [ ] ensureVisual: pre-visual box gains track per scene, both
      modes seeded, idempotent
- [ ] xy binding: x/y → density/spin values, applied to clip

substrate/dsl/persist/shell:
- [ ] resolveClip projects visual cues to steps (scene mini)
- [ ] captureTimeline fossilizes visual cues, pattern+mode named
- [ ] dsl round-trip: visual clip + cues + vparams, both modes;
      unknown pattern teaches
- [ ] envelope/share carry visual clip; old box gains gadget
- [ ] dock order gains visual; swipe wraps through it

web face (jsdom proof against the real face):
- [ ] dock has seven labeled compartments, visual opens, canvas +
      pattern shapes + cue lane present, no names on front panel
- [ ] back panel names pattern/mode/seed; mode toggle flips clip
- [ ] pattern shape tap changes pattern; cue tap toggles a cue
- [ ] touch gesture bends params; armed+playing records param
      results with provenance and no coordinates
- [ ] translator toggle arms the visual→sound path (state legible)
- [ ] fossilize turns accompanying into authored cues
- [ ] scene launch carries visual clip; fossil names it
- [ ] xy target visual bends density/spin
- [ ] zero console errors; layout math: no horizontal overflow
      sources at 390px (css audit), desktop max-width sane

proof level: node suite + jsdom face proof minimum; headless
chromium at 390×844 + desktop if a route opens (policy-gated in
slices 5/6 — label honestly). oz's phone check decisive: canvas
feel, gesture bend, translator audibility, brightness comfort.
preview deploy via driver, token-verified; pill stays; prod flip
oz's, nothing prod.
