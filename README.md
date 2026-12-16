# euthymia

a mobile-first, touch-first, multimodal DAW presented as a game with a
story: you were wandering around one day and found a box full of peculiar
gadgets, and started experimenting with them. no tutorial. the box is
the tutorial, and it is withholding judgment.

euthymia is supposed to be the human default affect, and that default
should be curiosity and intrigue. most software defaults to a settings
screen. this one defaults to poking the gadget to see what it does.

## status: slice 2 built (first gadget faces) on slice 1 (substrate + DSL core)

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

no piano/drum/visual gadgets, no recorder/notepad, no field guides yet.

## running

```sh
npm test          # node --test, 38 tests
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
[docs/slice-2.md](docs/slice-2.md).
