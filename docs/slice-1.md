# slice 1: substrate + DSL core

authorized by oz 2026-12-15 ~23:53 cst: "build it. use the dsl builder
thing we made if possible." slice choice was oz's (2026-12-15 23:51):
substrate + DSL core, gadgets after, over tacitus's first-sixty-seconds
lean. the dsl builder thing is bacchus-nauer; the score DSL vocabulary is
declared once in `declarations/euthymia.json` and generated artifacts land
in `generated/euthymia/`.

attribution note: the substrate extraction list (everything-is-signals,
instrument/effect as role, layered clock, reversibility, reference vs
embed) is tacitus's proposal from spec section 8, not ratified item by
item; oz authorized building slice 1 after hearing that scope stated.
oz's decisions that bind this slice: scene grid first with timeline
capture; DSL a superset of touch (isomorphic score core, programmatic
shell); computational ranking generation > live-coding > abstraction >
arrangement; parameter recording stores values + provenance, never
controller positions; visuals both authored and accompanying, so the
substrate carries visual clips and visual ports from day one.

## feature list (tdd intake, captured before code)

substrate (`src/substrate.mjs`):

1. layered clock: musical time (bars/beats), grid time (steps), micro
   time (seconds/samples) convert both ways; quantum explicit.
2. signals: one primitive, time series of values; events vs curves is an
   interpretation applied at read time, not a type.
3. graph: nodes with roles (instrument/effect/controller/recorder/
   translator) and typed ports (audio/control/visual); connections
   validate port types; feedback loops require an explicit delay.
4. project model: scenes -> tracks -> clips; tracks carry role + port
   type; visual clips carry mode authored/accompanying.
5. reversibility: transactions with labels, undo/redo over project state.
6. parameter recording: values + provenance (source + binding snapshot);
   controller positions are refused, not stored.
7. timeline capture: scene launches precipitate into timeline segments
   with resolved events; arrangement is refinement of a fossil.
8. definitions: reference (name + pinned version) vs embed (source text
   carried in the project).

generation (`src/generate.mjs`), ranking first:

9. euclidean rhythm generator, seeded probability generator.
10. transforms: rotate, invert, thin. pattern in, pattern out, pure.
11. generated clips carry provenance (generator, slots, seed); override
    deltas survive regeneration; freeze bakes to literal steps and severs
    the program link deliberately.

DSL core (`src/dsl.mjs`), isomorphic score layer + program shell:

12. parse/print round-trip: text -> project -> text is identity on
    canonical text; project -> text -> project preserves resolved steps.
13. generator/transform vocabulary validated against the bacchus
    declaration tables, not a hand-copied list; unknown prims and slots
    are teaching errors naming the candidates.
14. abstraction (third): named definitions, instantiated with slot
    overrides (`def` / `use`).
15. editor services from the vendored bacchus js driver: diagnostics and
    continuations over the generated tables.

live-coding (`src/live.mjs`), ranking second:

16. transport advances in bars; queued program edits apply at the next
    bar boundary, never mid-bar; applied edits are logged with the bar
    they landed on.

proof harness (`tools/proof.mjs`, disposable, tacitus's mitigation):

17. renders a generated pattern to a wav and prints scheduled events.
    explicitly not a gadget face; delete when real faces exist.

## test cases

`tests/` under `node --test`, one file per module, cases named for the
feature numbers above. red before green: tests landed first and failed
against missing modules, then implementation made them pass.

## honest scope

no gadgets, no box/story, no field guides/board, no faust, no ui.
nothing deploys. mobile-first is a product rule; slice 1 has no faces,
so the obligation is only to bake in no desktop-only assumptions.
