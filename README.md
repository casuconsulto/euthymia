# euthymia

a mobile-first, touch-first, multimodal DAW presented as a game with a
story: you were wandering around one day and found a box full of peculiar
gadgets, and started experimenting with them. no tutorial. the box is
the tutorial, and it is withholding judgment.

euthymia is supposed to be the human default affect, and that default
should be curiosity and intrigue. most software defaults to a settings
screen. this one defaults to poking the gadget to see what it does.

## status: slice 1 built (substrate + DSL core)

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

no gadgets, no box, no story, no field guides yet. nothing is deployed.

## running

```sh
npm test          # node --test, 29 tests
npm run proof     # writes proof.wav, prints scheduled events
npm run regen     # regenerate bacchus artifacts (needs go + bacchus-nauer)
```

regeneration: edit `declarations/euthymia.json`, run `npm run regen`
(it builds the bacchus generator from `~/workspace/bacchus-nauer`,
validates, generates into `generated/euthymia/`, runs the drift check,
and re-vendors the js driver). `BACCHUS_SRC` and `GO` env vars override
the locations. a test tripwires the declaration hash so stale generated
artifacts fail loudly.

feature list and test-case mapping: [docs/slice-1.md](docs/slice-1.md).
