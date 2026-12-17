# slice 6 — interface pass, designed whole

oz, 2026-12-17 ~00:15 cst: "we're definitely going to have to work on
the interface for this and make it easier to use and like more
sensible." chosen ~00:40 cst over the visual toy. his specific
friction points are not yet enumerated; this slice audits first, in
the open, so he can react to findings instead of vibes. audit by
tacitus against the slice-5 face (`index.html`, `web/style.css`,
`web/app.mjs` @ `e1db07c`).

## audit — what five slices of accretion actually built

### navigation
- six glyph-only tabs across the top, shrunk slice by slice from 48px
  to 38px wide at phone width to make room for each new gadget. below
  the 44px touch floor, at the top of the screen (worst thumb reach),
  and glyphs only: ◦ ◎ ▦ ◍ ♩ { }. a first-time hand has no theory for
  ◦ = home. mystery curdled into illegibility.
- no swipe between gadgets, no spatial model: the box fiction says
  compartments, the chrome says browser tabs. the scene grid's
  compartment row duplicates two tabs (drums, piano) and holds two
  dead dashed compartments (⌬, ◐) that do nothing and say nothing —
  dead ends wearing the same clothes as doors.
- "back" is a tab glyph. nothing says where you are except one
  highlighted glyph.

### state legibility
- the chrome readout is scene name + bar count (bar count hidden
  under 430px). tempo is nowhere: not shown, not changeable — a DAW
  ground fact with no face. record-armed state lives separately on
  drums and piano (`drumRecord` vs `pianoRecord`, two truths), xy
  recording mode/target only visible inside the xy view, quantize
  duplicated per gadget, saved status only readable inside the dsl
  view. at a glance, mid-performance, you cannot tell what will be
  captured if you touch something. that is the worst finding: the
  capture law is the product, and its state is scattered.
- feedback is thin: scene launch, save, sample reveal, fork outcomes
  write into notes inside whichever view owns them; from another
  gadget, nothing happened as far as you can tell.

### touch ergonomics
- the under-development pill overlaps bottom controls; slices 3/4/5
  each patched around it with per-view `padding-bottom: 58px`. three
  patches for one pill is the accretion smell in miniature.
- ring dots are 30px targets; segmented buttons 44px tall but some
  labels cramped; share panel is seven undifferentiated buttons in a
  wrap; piano hint is a paragraph of instructions doing a label's job
  (sparse-docs fiction leaking into usability debt).
- no `:focus-visible` style anywhere; toggles don't expose
  `aria-pressed`; tabs don't expose selected state. muted text
  `#54684d` on `#0a0d0b` is ~2.9:1 — below any floor.

### consistency
- record/quantize/clear exist on drums and piano in different
  orders with different state; xy has mode/target but no record
  concept; sequencer has neither. same words, different grammar per
  compartment.
- undo exists in the substrate transaction log and nowhere in the
  face. a wrong clear is permanent-feeling even though autosave
  keeps a backup you can't reach.

### what is not broken (keep)
- scene grid as home, fossil strip, opening story + skip, shapes on
  front panels (pads, keys, ring constellations), exact names on
  back panels, one gadget full-screen, playback continuing across
  switches, persistence/share/fork semantics. the pass re-houses
  these; it does not redesign the gadgets' front panels.

## design — one shell, three bands

tacitus design, oz to react. the face becomes a designed whole:

1. **context band (top, slim, always)**: play/pause, scene name,
   step pips (16, playhead readable from any gadget), tempo with
   −/+ steppers (ground fact gets a face; 60–180), record-arm dot
   (one global arm, tap to toggle), quantize state, save dot,
   undo. everything capture-relevant readable at a glance, from
   every gadget, without opening anything.
2. **gadget stage (middle)**: one gadget full-screen, unchanged
   front panels. each gadget's back panel follows one grammar:
   readout left, toggles middle (record · quantize · gadget modes),
   destructive (clear) right, same order everywhere it applies.
   one global record arm and one quantize truth across drums,
   piano, xy.
3. **thumb dock (bottom)**: the compartments as a dock — glyph +
   micro-label (grid · xy · seq · drums · piano · dsl), ≥56px
   targets in thumb reach, active compartment lit and named.
   labels on navigation are not front-panel labels; the fiction
   forbids naming the gadgets' insides, not finding the door.
   swipe horizontally on the context band or dock to move between
   compartments; arrow keys on desktop. the under-development pill
   sits above the dock, never over controls; per-view padding
   patches deleted.

scene grid shelf: all compartments present as doors (xy, seq,
drums, piano, dsl) plus the two not-yet compartments named faintly
as not yet (visual, recorder/notepad) — a closed compartment you can
read beats a dead glyph. toast line above the dock carries transient
truth (scene launched, saved, sample revealed, undo) from any view.

accessibility floor: `aria-pressed`/`aria-selected` kept in sync,
`:focus-visible` rings, muted contrast raised, reduced-motion
respected, targets ≥44px (ring dots get 40px hit discs).

undo: snapshot ring in the shell (pure logic in `src/shell.mjs`),
fed by the same mutation check autosave uses; undo restores the
previous box state and says so. coarse (per settled change, not per
gesture) and honest about it.

no function removed. tempo becomes changeable (addition, named).
record arm unified (drums+piano+xy share it; ui state migrates).

## feature list / test cases

pure shell logic (`src/shell.mjs`, node-tested):
- [ ] compartment order + next/prev wrap; unknown view falls home
- [ ] context model: playing/scene/step/tempo/arm/quantize/save
      derived in one place, labels lowercase
- [ ] tempo clamp + step (60–180, integer)
- [ ] undo stack: push dedupes, undo/redo walk, new push truncates
      redo, limit enforced, empty undo is a no-op with a reason
- [ ] record-arm unification: legacy drum/piano flags migrate to
      one arm without losing an explicit off

shell face (jsdom proof against the real face):
- [ ] dock has six labeled compartments ≥44px, active named,
      tap switches, playback state survives switches
- [ ] context band shows scene, tempo, arm, quantize, save, undo;
      tempo steppers change project tempo and persist in envelope
- [ ] one arm: toggling record on drums reflects on piano + context
- [ ] swipe on dock/context moves compartments; arrows too
- [ ] toast announces scene launch + save from any view
- [ ] pill does not overlap dock or controls (layout math in css:
      pill bottom offset clears dock height)
- [ ] aria-pressed/selected sync on toggles and dock
- [ ] opening, persistence, share, fork intact (slice 2–5 behavior)
- [ ] zero console errors; no page scroll at phone width

proof level: node suite + jsdom shell proof minimum; headless
chromium at 390×844 if a route opens (policy-gated slice 5 — label
honestly). oz's phone check decisive, as always.
