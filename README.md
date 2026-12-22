# euthymia

a mobile-first, touch-first, multimodal DAW presented as a game with a
story: you were wandering around one day and found a box full of peculiar
gadgets, and started experimenting with them. no tutorial. the box is
the tutorial, and it is withholding judgment.

euthymia is supposed to be the human default affect, and that default
should be curiosity and intrigue. most software defaults to a settings
screen. this one defaults to poking the gadget to see what it does.

## status: slice 7 built (visual toy) on slices 1-6

design capture is [SPEC.md](SPEC.md), with oz's decisions, tacitus's
proposals, and open questions attributed separately. slice 1 was oz's
choice (2026-12-15): substrate + DSL core first, gadgets after. build
authorized the same night: "build it. use the dsl builder thing we made
if possible." the dsl builder thing is bacchus-nauer, and it was used.

what exists:

- `src/substrate.mjs` — layered clock (musical/grid/micro), signals
  (events vs curves as interpretation), typed-port graph
  (audio/control/visual, role not type, feedback requires delay),
  scenes/tracks/clips, transaction log with undo/redo, parameter
  recording (values + provenance, never controller positions), timeline
  capture from scene launches, reference-vs-embed definitions.
- `src/generate.mjs` — generation first per oz's ranking: euclidean and
  seeded-probability generators, rotate/invert/thin transforms, generated
  clips with provenance, override deltas that survive regeneration,
  freeze to literal.
- `src/dsl.mjs` — the score DSL: isomorphic core plus program shell,
  parse/print round-trip, teaching errors. the generator/transform
  vocabulary comes from the bacchus declaration tables, not a hand copy.
- `src/live.mjs` — live-coding second: transport plus edits that land
  on the next bar boundary, never mid-bar.
- `declarations/euthymia.json` — the one authored vocabulary, in
  bacchus-nauer declaration form. `generated/euthymia/` holds the
  derived artifacts (driver tables, cheat sheet, llm prompt, vscode
  grammar/snippets, registry). `vendor/bacchus-driver.mjs` is the
  generic editor-services runtime, vendored, not edited here.
- `tools/proof.mjs` — disposable proof harness: renders a generated
  pattern to wav and prints scheduled events. not a gadget face; delete
  when real faces exist.

slice 2 (oz's choice 2026-12-16, over program-layer
variables/conditionals) adds the first faces:

- `src/faces.mjs` — pure face logic: xy binding + recording modes
  (write/touch/latch, default touch; values + provenance, never pad
  positions), ghost playback inverted through the binding snapshot,
  sequencer tap/drag editing (generated edits land as override deltas),
  scene launch into the timeline fossil, opening state machine with
  dump-the-box-out skip from every state.
- `index.html` + `web/` — phone-first web face: thin first-sixty-seconds
  opening (wandering, brought tools, find the box, xy awake first,
  sequencer ticking), scene grid home base with timeline fossil strip,
  xy pad (multitouch, tone bends under thumb, ghost + trail), 4x4
  sequencer (playhead, drag pitch/velocity, generator scrub, freeze),
  read-only live DSL view. system fonts only, lowercase, shapes over
  labels on front panels. web audio, one shared filter the pad bends.
- preview only, never prod: euthymia.preview.casuconsulto.click via the
  deploy driver. under-development pill on the preview.

slice 3 (oz's choice 2026-12-16, over persistence/shareable state)
opens the ajar compartment:

- `src/drums.mjs` — pure drum logic: eight voices with per-voice
  parameter space (pitch/decay/tone/trim), companion as source gadget
  (synthesized primary; sampled face undiscovered until fed a
  recording of your own — tacitus's gloss on oz's effort decision),
  pads as controller pointed at any trigger-speaking target (seam
  proven in tests), velocity from pressure with position fallback,
  hits recorded as triggers + provenance into drum clips (never pad
  state), quantize toggle, xy rebind to companion tone/decay.
- web face: 2x4 pads (multitouch, light on hit and playback),
  synthesized percussive voices in web audio, drum track seeded in
  both scenes and precipitating into the fossil, feed paths — mic,
  resample the box output, file picker + drag-and-drop — any of which
  reveals the sampled face. xy target toggle pulse/drums.
- dsl vocabulary grew (voice/hit keywords, voices catalog) in the
  bacchus declaration; generated artifacts regenerated, drift green.

slice 4 (oz's choice 2026-12-16, over the piano gadget) makes the
box remember, and handable:

- `src/persist.mjs` — versioned box envelope (project + ui + sample
  custody), v0 migration, corrupt/future payloads teach instead of
  crashing, share-link encode/decode (deflate + base64url, fragment
  only, buffers never ride in links and the note names what was
  dropped), url size honesty with file fallback.
- web shell: autosave to indexeddb (last-good backup kept, quota
  failure degrades visibly, never silent), returning users land in
  their box (wander again from the share panel), share panel on the
  dsl view — copy share link, export/import box file (picker +
  drag-and-drop, samples included), copy/import dsl text, start
  fresh. shared links and imports fork: your saved box is backed
  up, never clobbered without asking. state local-only; nothing
  uploaded, no accounts.

slice 5 (oz's choice 2026-12-17, over the visual toy) opens the
piano compartment:

- `src/piano.mjs` — pure piano logic: scale catalog as tone sets
  (modes, harmonic/melodic minor, pentatonics, blues, whole tone,
  diminished, chromatic), keyboard geometry (two octaves of scale
  degrees + root cap, adjacent key = next degree, key width signals
  density), twelve-dot ring semantics (transpose rotates, tap a
  filled dot mode-shifts, toggle dots for a custom scale), velocity
  from pressure or key position, notes recorded as pitches +
  provenance into note clips (never key coordinates), pre-piano
  boxes gain the gadget on load.
- web face: multitouch all-white keyboard with glissando, sustained
  voice per finger through the shared filter (xy bends it), mini-ring
  constellation picker + big ring (drag/tap/long-press), no names or
  numbers on the front panel, exact scale/root on the back panel,
  keys track in both scenes + sequencer grid, playback lights keys.
- dsl vocabulary grew (`piano`/`note`/`notes`, scales catalog) in
  the bacchus declaration (0.3); generated artifacts regenerated,
  drift green.

slice 6 (oz's call 2026-12-17 ~00:15 cst, "make it easier to use
and like more sensible", chosen over the visual toy) re-houses the
face as one shell, three bands — audit first in docs/slice-6.md:

- `src/shell.mjs` — pure shell logic: compartment order + swipe
  wrap, context model (capture state derived in one place), tempo
  clamp/step, snapshot undo ring, record-arm unification (legacy
  drum/piano flags migrate, explicit off wins).
- web face: context band (play, scene, step pips, tempo steppers,
  one global record arm, undo, save dot), gadget stage with one
  back-panel grammar, thumb dock of labeled compartments replacing
  six shrinking glyph tabs, swipe/arrow navigation, toast line,
  named not-yet compartments, aria/focus/contrast floor. no
  function removed; tempo becomes changeable (addition, named).

slice 7 (oz said go 2026-12-21 ~19:49 cst) opens the last founding
compartment — the visual toy:

- `src/visual.mjs` — pure visual logic: four shape-distinct founding
  patterns (rings/lattice/bloom/shards; identity by shape, never
  color alone), visual clips as equal compositional material on a
  visual-port track (authored = pattern/seed/params + 16-step cue
  lane, sequencable; accompanying = params generated from the music
  — oz's "both"), gesture capture as parameter results + provenance
  (never coordinates), fossilize accompaniment into authored cues
  (tacitus gloss), frame plan as bounded seeded draw ops,
  brightness cap + slew (no strobe by construction), visual→sound
  translator (brightness/motion/centroid → shared filter, damped,
  slew-limited, bounded), analyser features + musical state from
  the score, xy binding (x density · y spin), pre-visual boxes gain
  the gadget on load (alpha authored, beta accompanying).
- web face: ◐ compartment joins the thumb dock (seven doors;
  recorder the one named shut compartment), canvas 2d stage
  (audio priority — resolution/frames drop first), pattern shapes
  with no front-panel names, cue lane, touch bend surface
  (ephemeral unless playing + armed), back panel names
  pattern/mode/seed with mode + record/quantize mirrors +
  visual→sound toggle + fossilize + clear, seed/param sliders
  behind an expandable. visual mini row (dots, not bars) in scene
  cards; cues fossilize into the timeline with pattern + mode.
- dsl vocabulary grew (`visual`/`cue`/`vparam`, patterns +
  visual-params catalogs) in the bacchus declaration (0.4);
  generated artifacts regenerated, drift green.

no recorder/notepad, no field guides yet. the founding box is
complete; the brought tools remain shut.

## running

```sh
npm test          # node --test, 82 tests
python3 -m http.server 8931   # then open localhost:8931 (the face)
npm run proof     # writes proof.wav, prints scheduled events
npm run regen     # regenerate bacchus artifacts (needs go + bacchus-nauer)
```

regeneration: edit `declarations/euthymia.json`, run `npm run regen`
(it builds the bacchus generator from `~/workspace/bacchus-nauer`,
validates, generates into `generated/euthymia/`, runs the drift check,
and re-vendors the js driver). `BACCHUS_SRC` and `GO` env vars override
the locations. a test tripwires the declaration hash so stale generated
artifacts fail loudly.

feature lists and test-case mapping: [docs/slice-1.md](docs/slice-1.md),
[docs/slice-2.md](docs/slice-2.md),
[docs/slice-3.md](docs/slice-3.md),
[docs/slice-4.md](docs/slice-4.md),
[docs/slice-5.md](docs/slice-5.md),
[docs/slice-6.md](docs/slice-6.md),
[docs/slice-7.md](docs/slice-7.md).
