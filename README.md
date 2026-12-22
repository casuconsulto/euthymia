# euthymia

a mobile-first, touch-first music-making toy — a small DAW
(digital audio workstation) presented as a game with a story: you
were wandering around one day and found a box full of peculiar
gadgets, and started experimenting with them. no tutorial. the box
is the tutorial, and it is withholding judgment.

the name is the point: euthymia is supposed to be the human default
affect, and that default should be curiosity and intrigue. most
software defaults to a settings screen. this one defaults to poking
the gadget to see what it does — front panels carry shapes, not
labels or numbers; the names live on the back panel for when you
want them.

it runs entirely in the browser (web audio, no server, no accounts,
nothing uploaded) and is currently preview-only at
euthymia.preview.casuconsulto.click (preview = the staging copy of
the maintainer's site estate; there is no prod release yet).

## what's in the box

seven compartments, reached from a thumb dock (swipe or arrow keys
also work), around a shared transport, scene grid, and a timeline
"fossil" strip that records where your scenes have been:

- **xy pad** — multitouch pad; a tone bends under your thumb through
  a shared filter, with a ghost trail of previous gestures. can be
  rebound to other targets (drum tone/decay, visual density/spin).
- **sequencer** — 4x4 step grid: tap/drag to edit pitch and
  velocity, scrub a generator to fill it, freeze generated material
  to literal notes.
- **drums** — 2x4 multitouch pads over eight synthesized voices.
  feed it a recording (mic, resampling the box's own output, file
  picker, drag-and-drop) and a sampled face is revealed.
- **piano** — multitouch all-white keyboard, two octaves of scale
  degrees (adjacent key = next degree, so there are no wrong
  notes), with a twelve-dot ring for picking scale/root or building
  a custom scale. glissando works; each finger gets its own voice.
- **visual toy** — four shape-distinct patterns (rings / lattice /
  bloom / shards) on a canvas, sequencable like any other material,
  or generated from the music. brightness is capped and slew-limited
  so it cannot strobe; it can also drive the shared audio filter.
- **scene grid + DSL view** — launch scenes into the timeline, and
  read (or copy/import) the whole box as text in its score language
  (below). sharing lives here too.
- one compartment is still shut: the recorder/notepad is named in
  the dock but not built yet.

## how it works

- **pure logic, thin face.** each gadget's logic is a dependency-free
  module in `src/` (`substrate`, `generate`, `dsl`, `live`,
  `faces`, `drums`, `piano`, `persist`, `shell`, `visual`);
  `index.html` + `web/` is the phone-first face over them. the
  substrate is a layered clock, a typed-port graph
  (audio/control/visual), scenes/tracks/clips, and a transaction
  log with undo/redo.
- **generation first, live-coding second.** clips can be generated
  (euclidean rhythms, seeded probability) and transformed
  (rotate/invert/thin); your edits land as override deltas that
  survive regeneration, until you freeze a clip to literal notes.
  live edits land on the next bar boundary, never mid-bar.
- **recorded values, never gestures.** everything captured — pad
  hits, keys, visual gestures — is stored as musical values plus
  provenance (where it came from), never as screen coordinates or
  controller positions.
- **a score DSL** (domain-specific language). the box has a small text language with
  parse/print round-trip and teaching errors. its vocabulary is
  authored once in `declarations/euthymia.json` (in the declaration
  form of bacchus-nauer, the maintainer's DSL-builder tool);
  `generated/euthymia/` holds the derived artifacts (driver tables,
  cheat sheet, editor grammar/snippets) and `vendor/` the generic
  editor-services runtime. a test tripwires the declaration hash so
  stale generated artifacts fail loudly.
- **the box remembers, locally.** state autosaves to indexeddb
  (last-good backup kept; quota failure degrades visibly). share
  links encode the box in the url fragment (sample audio never
  rides in links, and the link says what was dropped); box files
  export/import with samples included. shared links and imports
  fork — your saved box is backed up, never clobbered without
  asking.
- **accessibility floor.** nothing is depicted by color alone
  (shape/glyph/label always alongside), aria/focus/contrast are
  treated as requirements, system fonts only.

## run / use

prerequisites: Node.js for tests/proof; any static server for the
face. no dependencies to install.

```sh
npm test                      # node --test, 83 tests
python3 -m http.server 8931   # then open localhost:8931 (the face)
npm run proof                 # renders a generated pattern to proof.wav,
                              # prints the scheduled events
```

regenerating the DSL artifacts after editing
`declarations/euthymia.json` is `npm run regen` — it needs Go and a
bacchus-nauer checkout (`BACCHUS_SRC` and `GO` env vars override
their locations), validates the declaration, regenerates
`generated/euthymia/`, runs the drift check, and re-vendors the js
driver. you only need this if you change the language.

## structure

- `src/` — the pure logic modules, one per gadget plus substrate.
- `index.html`, `web/` — the web face.
- `declarations/`, `generated/`, `vendor/` — DSL vocabulary, its
  derived artifacts, and the vendored editor runtime.
- `tests/` — node tests, one file per module.
- `docs/slice-1.md` … `docs/slice-7.md` — per-slice feature lists
  and test-case mapping. `SPEC.md` — the design capture, with
  decisions, proposals, and open questions attributed separately.
- `casu.json`, `casu-plugin.js`, `index.md` — declarations for
  casu, the maintainer's infra/registry tool; not needed to run it.

## notes

- experimental and unfinished by design: the founding box is
  complete, the "brought tools" (recorder/notepad, field guides)
  remain shut.
- how it was built, slice by slice, and who chose what:
  [docs/history.md](docs/history.md).
